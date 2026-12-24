import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Dedicated module-scope v1beta client for Gemini 3.8 TTS (SDK >= 3.0 defaults to v1)
let cachedAudioAi: GoogleGenAI | null = null;
let cachedApiKey = '';
function getAudioAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAudioAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAudioAi;
}

type AllowedLang = 'zh-TW' | 'en' | 'vi' | 'id' | 'tl' | 'th';
type AllowedVoiceStyle = 'bright-sweet' | 'gentle-warm' | 'cheerful-bestie';

const LANG_TTS_CONFIG: Record<AllowedLang, { bcp47: string; localeHint: string }> = {
  'zh-TW': { bcp47: 'cmn-TW', localeHint: 'Natural Taiwanese Mandarin accent' },
  en: { bcp47: 'en-US', localeHint: 'Natural friendly international English' },
  vi: { bcp47: 'vi-VN', localeHint: 'Natural clear Vietnamese' },
  id: { bcp47: 'id-ID', localeHint: 'Natural warm Bahasa Indonesia' },
  tl: { bcp47: 'fil-PH', localeHint: 'Natural friendly Tagalog/Filipino' },
  th: { bcp47: 'th-TH', localeHint: 'Natural sweet polite Thai female tone' },
};

const VOICE_STYLE_CONFIG: Record<AllowedVoiceStyle, { voice: string; style: string }> = {
  'bright-sweet': {
    voice: 'Kore',
    style:
      'Sweet, bright, upbeat young female presenter for short-form video; crisp articulation, cheerful smile, lively pace',
  },
  'gentle-warm': {
    voice: 'Zephyr',
    style:
      'Gentle, warm, sweet female narrator; soothing, friendly, clear everyday tutorial delivery with reassuring warmth',
  },
  'cheerful-bestie': {
    voice: 'Kore',
    style:
      'Sweet, energetic, charming girl-next-door female voice sharing a favorite life hack with a friend; expressive and warm',
  },
};

// Lightweight in-memory rate limiter (35 requests / 60s per IP)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 35;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/promo-tts/status', (_req, res) => {
    res.json({
      available: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: 'gemini-3.8-flash-lite-tts',
    });
  });

  app.post('/api/promo-tts', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: '請求過於頻繁，請稍候再試。' });
      return;
    }

    const audioAi = getAudioAi();
    if (!audioAi) {
      res.status(503).json({
        error: '目前環境未設定語音合成金鑰，請直接使用內建六國甜美女聲或在 AI Studio 設定金鑰。',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawLang = typeof body?.lang === 'string' ? body.lang : '';
    const rawStyle = typeof body?.voiceStyle === 'string' ? body.voiceStyle : 'bright-sweet';
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!(rawLang in LANG_TTS_CONFIG)) {
      res.status(400).json({ error: '不支援的語系參數。' });
      return;
    }
    if (!(rawStyle in VOICE_STYLE_CONFIG)) {
      res.status(400).json({ error: '不支援的語氣風格參數。' });
      return;
    }
    if (!rawText || rawText.length > 280) {
      res.status(400).json({ error: '旁白字數需介於 1 至 280 字之間。' });
      return;
    }

    const lang = rawLang as AllowedLang;
    const voiceStyle = rawStyle as AllowedVoiceStyle;
    const langCfg = LANG_TTS_CONFIG[lang];
    const styleCfg = VOICE_STYLE_CONFIG[voiceStyle];

    try {
      let interaction;
      let lastErr: unknown;
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          interaction = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-lite-tts',
            input: [
              {
                type: 'text',
                text: rawText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: `${styleCfg.style}. ${langCfg.localeHint}.`,
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: langCfg.bcp47,
                  voice: styleCfg.voice,
                },
              ],
            },
            store: false,
          });
          break;
        } catch (attemptErr) {
          lastErr = attemptErr;
          const status = (attemptErr as { status?: number })?.status;
          // Do not retry auth/quota/client errors
          if (status && status >= 400 && status < 500) {
            throw attemptErr;
          }
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 800));
          }
        }
      }

      if (!interaction) {
        throw lastErr ?? new Error('TTS_NO_RESPONSE');
      }

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: '語音引擎未回傳音訊資料，請稍後重試。' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const status = (err as { status?: number; statusCode?: number })?.status ??
        (err as { statusCode?: number })?.statusCode;
      const errMsg = err instanceof Error ? err.message : 'TTS_ERROR';
      if (status === 429 || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ error: 'AI 語音額度暫時達上限，請稍後再試或檢查 Settings > Secrets 的計費金鑰。' });
        return;
      }
      if (
        status === 401 ||
        status === 403 ||
        errMsg.includes('401') ||
        errMsg.includes('403') ||
        errMsg.includes('UNAUTHENTICATED') ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('PERMISSION_DENIED')
      ) {
        res.status(401).json({ error: '請先在 AI Studio 的 Settings > Secrets 確認已設定有效的 Gemini API 金鑰。' });
        return;
      }
      res.status(500).json({ error: 'AI 女聲合成暫時發生錯誤，請重試一次。' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
