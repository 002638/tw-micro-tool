import {
  FiveSceneScripts,
  getBundledPromoAudioUrl,
  PromoVoiceStyleId,
} from '../data/promoVoiceData';
import { LangCode } from '../i18n/types';

const DB_NAME = 'tw-promo-voice-cache-v1';
const STORE_NAME = 'scene_clips';
const DB_VERSION = 1;

export interface CachedSceneVoiceEntry {
  key: string;
  lang: LangCode;
  sceneIndex: number;
  voiceStyle: PromoVoiceStyleId;
  script: string;
  mimeType: string;
  buffer: ArrayBuffer;
  updatedAt: number;
}

export type SceneVoiceSource = 'custom' | 'bundled' | 'missing';

export interface ResolvedSceneVoiceTrack {
  sceneIndex: number;
  source: SceneVoiceSource;
  voiceStyle: PromoVoiceStyleId | null;
  scriptMatches: boolean;
  buffer: ArrayBuffer | null;
  mimeType: string;
}

function makeClipKey(lang: LangCode, sceneIndex: number): string {
  return `${lang}:${sceneIndex}`;
}

function openVoiceDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedSceneVoice(
  lang: LangCode,
  sceneIndex: number
): Promise<CachedSceneVoiceEntry | null> {
  const db = await openVoiceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(makeClipKey(lang, sceneIndex));
      req.onsuccess = () => resolve((req.result as CachedSceneVoiceEntry | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedSceneVoice(
  lang: LangCode,
  sceneIndex: number,
  voiceStyle: PromoVoiceStyleId,
  script: string,
  mimeType: string,
  buffer: ArrayBuffer
): Promise<void> {
  const db = await openVoiceDb();
  if (!db) return;
  const entry: CachedSceneVoiceEntry = {
    key: makeClipKey(lang, sceneIndex),
    lang,
    sceneIndex,
    voiceStyle,
    script: script.trim(),
    mimeType,
    buffer: buffer.slice(0),
    updatedAt: Date.now(),
  };
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearCachedLangVoices(lang: LangCode): Promise<void> {
  const db = await openVoiceDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (let i = 0; i < 5; i += 1) {
        store.delete(makeClipKey(lang, i));
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadBundledSceneVoice(
  lang: LangCode,
  sceneIndex: number
): Promise<{ buffer: ArrayBuffer; mimeType: string } | null> {
  const mp3Url = getBundledPromoAudioUrl(lang, sceneIndex);
  const wavUrl = mp3Url.replace(/\.mp3$/i, '.wav');

  for (const candidate of [
    { url: mp3Url, fallbackMime: 'audio/mpeg' },
    { url: wavUrl, fallbackMime: 'audio/wav' },
  ]) {
    try {
      const res = await fetch(candidate.url, { cache: 'force-cache' });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) continue;
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 512) continue;
      return {
        buffer: buf,
        mimeType: contentType.startsWith('audio/') ? contentType : candidate.fallbackMime,
      };
    } catch {
      // Try next extension
    }
  }
  return null;
}

export async function resolveLangVoiceTracks(
  lang: LangCode,
  currentScripts: FiveSceneScripts,
  defaultScripts: FiveSceneScripts
): Promise<ResolvedSceneVoiceTrack[]> {
  const results = await Promise.all(
    [0, 1, 2, 3, 4].map(async (sceneIndex): Promise<ResolvedSceneVoiceTrack> => {
      const targetScript = currentScripts[sceneIndex].trim();
      const cached = await getCachedSceneVoice(lang, sceneIndex);
      if (cached && cached.buffer && cached.buffer.byteLength > 256) {
        return {
          sceneIndex,
          source: 'custom',
          voiceStyle: cached.voiceStyle,
          scriptMatches: cached.script === targetScript,
          buffer: cached.buffer,
          mimeType: cached.mimeType,
        };
      }

      const bundled = await loadBundledSceneVoice(lang, sceneIndex);
      if (bundled) {
        return {
          sceneIndex,
          source: 'bundled',
          voiceStyle: 'bright-sweet',
          scriptMatches: defaultScripts[sceneIndex].trim() === targetScript,
          buffer: bundled.buffer,
          mimeType: bundled.mimeType,
        };
      }

      return {
        sceneIndex,
        source: 'missing',
        voiceStyle: null,
        scriptMatches: false,
        buffer: null,
        mimeType: 'audio/wav',
      };
    })
  );

  return results;
}

export async function checkPromoTtsAvailability(): Promise<{
  available: boolean;
  model: string;
}> {
  try {
    const res = await fetch('/api/promo-tts/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { available: false, model: '' };
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { available: false, model: '' };
    const data = (await res.json()) as { available?: boolean; model?: string };
    return {
      available: Boolean(data.available),
      model: typeof data.model === 'string' ? data.model : '',
    };
  } catch {
    return { available: false, model: '' };
  }
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function synthesizeSceneVoiceApi(params: {
  lang: LangCode;
  voiceStyle: PromoVoiceStyleId;
  text: string;
  signal?: AbortSignal;
}): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
  const res = await fetch('/api/promo-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lang: params.lang,
      voiceStyle: params.voiceStyle,
      text: params.text.trim(),
    }),
    signal: params.signal,
  });

  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('目前為純靜態網站環境（GitHub Pages），如需即時改詞重配請於 AI Studio 工作室執行，或直接匯入音檔。');
  }

  const payload = (await res.json()) as {
    audioBase64?: string;
    mimeType?: string;
    error?: string;
  };

  if (!res.ok || !payload.audioBase64) {
    throw new Error(payload.error || 'AI 甜美女聲合成失敗，請稍後再試。');
  }

  return {
    buffer: base64ToArrayBuffer(payload.audioBase64),
    mimeType: payload.mimeType || 'audio/wav',
  };
}
