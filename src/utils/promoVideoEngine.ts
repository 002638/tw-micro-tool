import QRCode from 'qrcode';
import {
  normalizePromoSiteUrl,
  PROMO_VISUAL_COPY,
  stripProtocolForDisplay,
} from '../data/promoKitData';
import {
  buildPromoDynamicTimeline,
  DEFAULT_PROMO_VOICE_SCRIPTS,
  FiveSceneScripts,
  getActiveCcCue,
  PROMO_SCENE_SLOTS,
  PromoDynamicTimeline,
  SceneSpeechAnalysis,
  SpeechPauseCandidate,
  TimedCcCue,
} from '../data/promoVoiceData';
import { LangCode } from '../i18n/types';
import { encodeCode39 } from './code39';

export const PROMO_VIDEO_WIDTH = 1080;
export const PROMO_VIDEO_HEIGHT = 1920;
export const PROMO_VIDEO_DURATION_SEC = 29;
export const PROMO_VIDEO_FPS = 30;

export interface PromoVideoSceneMeta {
  index: number;
  startSec: number;
  endSec: number;
  label: string;
}

export const PROMO_VIDEO_SCENES: PromoVideoSceneMeta[] = PROMO_SCENE_SLOTS;

const DISPLAY_FONT = '"Zen Maru Gothic", "Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const BODY_FONT = '"Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

const FALLBACK_TIMELINE = buildPromoDynamicTimeline(DEFAULT_PROMO_VOICE_SCRIPTS['zh-TW']);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = '#EFE9E0',
  strokeW = 3
) {
  ctx.save();
  ctx.shadowColor = 'rgba(45, 49, 66, 0.08)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();

  roundRect(ctx, x, y, w, h, r);
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line.trim());
      line = ch === ' ' ? '' : ch;
    } else {
      line = test;
    }
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length > maxLines) {
    const out = lines.slice(0, maxLines);
    let last = out[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    out[maxLines - 1] = `${last}…`;
    return out;
  }
  return lines;
}

export async function createPromoQrImage(siteUrl: string): Promise<HTMLCanvasElement> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, normalizePromoSiteUrl(siteUrl), {
    width: 440,
    margin: 2,
    color: { dark: '#2D3142', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  return qrCanvas;
}

// ============================================================================
// PCM Waveform Speech Analyzer (Silence Trim + Pause Valley Detection)
// ============================================================================

const speechAnalysisCache = new WeakMap<ArrayBuffer, SceneSpeechAnalysis>();

/**
 * Analyzes a decoded AudioBuffer's RMS amplitude envelope to locate:
 * - True active speech start & end (removing dead leading/trailing silence)
 * - Natural mid-sentence breathing pauses / low-energy valleys for exact CC clause splits
 */
export function analyzeAudioBufferSpeech(buffer: AudioBuffer): SceneSpeechAnalysis {
  const rawDurationSec = buffer.duration;
  const sr = buffer.sampleRate;
  const data = buffer.getChannelData(0);

  const hopSamples = Math.max(1, Math.floor(sr * 0.01)); // 10ms hop
  const winSamples = Math.max(hopSamples, Math.floor(sr * 0.02)); // 20ms RMS window
  const frameCount = Math.max(1, Math.floor((data.length - winSamples) / hopSamples) + 1);
  const rms = new Float32Array(frameCount);

  let peakRms = 0;
  for (let f = 0; f < frameCount; f += 1) {
    const start = f * hopSamples;
    const end = Math.min(data.length, start + winSamples);
    let sumSq = 0;
    for (let s = start; s < end; s += 1) {
      const v = data[s];
      sumSq += v * v;
    }
    const val = Math.sqrt(sumSq / Math.max(1, end - start));
    rms[f] = val;
    if (val > peakRms) peakRms = val;
  }

  if (peakRms < 0.002 || rawDurationSec < 0.2) {
    return {
      rawDurationSec,
      trimStartSec: 0,
      trimEndSec: rawDurationSec,
      activeDurationSec: rawDurationSec,
      pauses: [],
    };
  }

  // Estimate noise floor from 15th percentile of RMS frames
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const noiseFloor = sorted[Math.floor(sorted.length * 0.15)] ?? 0;

  const speechThreshold = Math.max(0.008, noiseFloor * 2.8, peakRms * 0.045);

  // Locate first active speech frame (2 consecutive active frames ignores isolated clicks)
  let firstActiveFrame = 0;
  for (let f = 0; f < frameCount - 1; f += 1) {
    if (rms[f] >= speechThreshold && rms[f + 1] >= speechThreshold * 0.85) {
      firstActiveFrame = f;
      break;
    }
  }

  // Locate last active speech frame
  let lastActiveFrame = frameCount - 1;
  for (let f = frameCount - 1; f >= 1; f -= 1) {
    if (rms[f] >= speechThreshold * 0.85 && rms[f - 1] >= speechThreshold * 0.75) {
      lastActiveFrame = f;
      break;
    }
  }

  if (lastActiveFrame <= firstActiveFrame) {
    firstActiveFrame = 0;
    lastActiveFrame = frameCount - 1;
  }

  // Keep gentle breath guard before opening consonant and natural room tail after final syllable
  const trimStartSec = Math.max(0, firstActiveFrame * 0.01 - 0.045);
  const trimEndSec = Math.min(rawDurationSec, (lastActiveFrame + 1) * 0.01 + 0.095);
  const activeDurationSec = Math.max(0.25, trimEndSec - trimStartSec);

  // Detect interior breathing pauses / low-energy valleys for accurate 2-clause CC switching
  const pauseThreshold = Math.max(speechThreshold * 1.45, peakRms * 0.095);
  const searchStartFrame = Math.min(
    frameCount - 1,
    Math.ceil((trimStartSec + Math.min(0.45, activeDurationSec * 0.2)) / 0.01)
  );
  const searchEndFrame = Math.max(
    searchStartFrame,
    Math.floor((trimEndSec - Math.min(0.45, activeDurationSec * 0.2)) / 0.01)
  );

  const pauses: SpeechPauseCandidate[] = [];
  let inDip = false;
  let dipStart = 0;
  let dipMinRms = Infinity;
  let dipMinFrame = 0;

  for (let f = searchStartFrame; f <= searchEndFrame; f += 1) {
    const low = rms[f] <= pauseThreshold;
    if (low) {
      if (!inDip) {
        inDip = true;
        dipStart = f;
        dipMinRms = rms[f];
        dipMinFrame = f;
      } else if (rms[f] < dipMinRms) {
        dipMinRms = rms[f];
        dipMinFrame = f;
      }
    } else if (inDip) {
      const dipFrames = f - dipStart;
      // Require >= 70ms dip to distinguish real clause pauses from brief plosive stop-consonants
      if (dipFrames >= 7) {
        const midFrame = (dipStart + f - 1) / 2;
        const anchorFrame = midFrame * 0.65 + dipMinFrame * 0.35;
        const depth = clamp01(1 - dipMinRms / Math.max(0.0001, pauseThreshold));
        pauses.push({
          timeSec: anchorFrame * 0.01,
          durationSec: dipFrames * 0.01,
          depth,
        });
      }
      inDip = false;
    }
  }

  return {
    rawDurationSec,
    trimStartSec,
    trimEndSec,
    activeDurationSec,
    pauses,
  };
}

function getAudioContextCtor(): typeof AudioContext | null {
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

/**
 * Decodes and analyzes up to 5 raw voice clip ArrayBuffers using a WeakMap cache
 * so repeated timeline updates for unchanged clips resolve in 0ms.
 */
export async function analyzeVoiceRawTracks(
  rawTracks: (ArrayBuffer | null)[]
): Promise<(SceneSpeechAnalysis | null)[]> {
  const result: (SceneSpeechAnalysis | null)[] = rawTracks.map((raw) =>
    raw ? speechAnalysisCache.get(raw) ?? null : null
  );

  const indicesToDecode: number[] = [];
  for (let i = 0; i < rawTracks.length; i += 1) {
    const raw = rawTracks[i];
    if (raw && raw.byteLength >= 256 && !result[i]) {
      indicesToDecode.push(i);
    }
  }

  if (indicesToDecode.length === 0) {
    return result;
  }

  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) return result;

  let tempCtx: AudioContext | null = null;
  try {
    tempCtx = new AudioCtx();
    await Promise.all(
      indicesToDecode.map(async (idx) => {
        const raw = rawTracks[idx];
        if (!raw || !tempCtx) return;
        try {
          const decoded = await tempCtx.decodeAudioData(raw.slice(0));
          const analysis = analyzeAudioBufferSpeech(decoded);
          speechAnalysisCache.set(raw, analysis);
          result[idx] = analysis;
        } catch {
          result[idx] = null;
        }
      })
    );
  } finally {
    if (tempCtx) {
      try {
        await tempCtx.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  return result;
}

// ============================================================================
// Canvas Visual Rendering (Dynamic 5-Scene Vertical 9:16 Video)
// ============================================================================

function drawPhoneShell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): { ix: number; iy: number; iw: number; ih: number } {
  ctx.save();
  ctx.shadowColor = 'rgba(45, 49, 66, 0.22)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;
  roundRect(ctx, x, y, w, h, 58);
  ctx.fillStyle = '#2D3142';
  ctx.fill();
  ctx.restore();

  const b = 18;
  const ix = x + b;
  const iy = y + b;
  const iw = w - b * 2;
  const ih = h - b * 2;

  roundRect(ctx, ix, iy, iw, ih, 44);
  ctx.fillStyle = '#FAF8F5';
  ctx.fill();

  // Dynamic Island speaker bar
  roundRect(ctx, x + w / 2 - 64, iy + 14, 128, 22, 11);
  ctx.fillStyle = '#2D3142';
  ctx.fill();

  return { ix, iy, iw, ih };
}

function drawSceneHeaderAndSubtitle(
  ctx: CanvasRenderingContext2D,
  tag: string,
  title: string,
  caption: string,
  tagBg: string,
  tagColor: string,
  enter: number,
  hideBottomStaticCard: boolean
) {
  const W = PROMO_VIDEO_WIDTH;
  const offsetY = (1 - easeOutCubic(enter)) * 42;

  ctx.save();
  ctx.globalAlpha = clamp01(enter * 1.4);

  // Top progress tag
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 30px ${BODY_FONT}`;
  const tw = Math.min(ctx.measureText(tag).width + 64, W - 120);
  roundRect(ctx, (W - tw) / 2, 110 + offsetY, tw, 60, 30);
  ctx.fillStyle = tagBg;
  ctx.fill();
  ctx.fillStyle = tagColor;
  ctx.fillText(tag, W / 2, 141 + offsetY);

  // Main Scene Title
  ctx.font = `800 58px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#2D3142';
  const titleLines = wrapText(ctx, title, W - 110, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 232 + i * 72 + offsetY);
  });

  // Static caption card (only shown when burned-in dynamic CC subtitles are turned off)
  if (!hideBottomStaticCard) {
    const capY = 1656;
    drawCard(ctx, 72, capY, W - 144, 144, 28, '#FFFFFF', '#EFE9E0', 3);
    ctx.font = `800 32px ${BODY_FONT}`;
    ctx.fillStyle = '#2D3142';
    const capLines = wrapText(ctx, caption, W - 210, 2);
    const startY = capLines.length === 1 ? capY + 72 : capY + 50;
    capLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, startY + i * 44);
    });
  }

  ctx.restore();
}

/**
 * Draws a high-contrast, Shorts/TikTok safe-zone dynamic CC subtitle bar synchronized to speech cues.
 */
function drawDynamicCcSubtitle(
  ctx: CanvasRenderingContext2D,
  ccCues: TimedCcCue[],
  tSec: number
): void {
  const cue = getActiveCcCue(ccCues, tSec);
  if (!cue || !cue.text.trim()) return;

  const W = PROMO_VIDEO_WIDTH;
  const elapsed = Math.max(0, tSec - cue.startSec);
  const remaining = Math.max(0, cue.endSec - tSec);
  const fadeIn = easeOutCubic(clamp01(elapsed / 0.16));
  const fadeOut = clamp01(remaining / 0.14);
  const alpha = Math.min(fadeIn, Math.max(0.28, fadeOut));
  const slideY = (1 - fadeIn) * 12;

  const boxX = 64;
  const boxW = W - 128;
  const boxH = 148;
  const boxY = 1654 + slideY;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Deep espresso high-contrast rounded subtitle plate
  ctx.save();
  ctx.shadowColor = 'rgba(22, 24, 34, 0.32)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, boxX, boxY, boxW, boxH, 30);
  ctx.fillStyle = 'rgba(30, 33, 48, 0.93)';
  ctx.fill();
  ctx.restore();

  roundRect(ctx, boxX, boxY, boxW, boxH, 30);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.stroke();

  // Subtle speech progress accent line along bottom inside edge
  const cueDur = Math.max(0.3, cue.endSec - cue.startSec);
  const progW = Math.max(24, (boxW - 72) * clamp01(elapsed / cueDur));
  roundRect(ctx, boxX + 36, boxY + boxH - 12, progW, 5, 2.5);
  ctx.fillStyle = '#FFD166';
  ctx.fill();

  // Crisp bold CC subtitle text (1-2 lines centered)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 35px ${BODY_FONT}`;
  const lines = wrapText(ctx, cue.text, boxW - 88, 2);
  ctx.fillStyle = '#FFFFFF';
  const baseLineY = lines.length === 1 ? boxY + 69 : boxY + 46;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, baseLineY + idx * 46);
  });

  ctx.restore();
}

export interface DrawPromoFrameOptions {
  showCcSubtitles?: boolean;
  ccCues?: TimedCcCue[];
  timeline?: PromoDynamicTimeline;
}

/**
 * Draws any timestamp `tSec` of the 9:16 dynamic promotional tutorial video onto `ctx`.
 * All 5 scene boundaries and internal animation cues automatically adapt to `timeline`.
 */
export function drawPromoVideoFrame(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  lang: LangCode,
  siteUrl: string,
  qrCanvas: HTMLCanvasElement | null,
  options?: DrawPromoFrameOptions
): void {
  const W = PROMO_VIDEO_WIDTH;
  const H = PROMO_VIDEO_HEIGHT;
  const copy = PROMO_VISUAL_COPY[lang];
  const displayUrl = stripProtocolForDisplay(siteUrl);
  const timeline = options?.timeline ?? FALLBACK_TIMELINE;
  const ccCues = options?.ccCues ?? timeline.ccCues;
  const showCc = Boolean(options?.showCcSubtitles && ccCues.length > 0);
  const scenes = timeline.scenes;

  // Base Creamy Oat Background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, W, H);

  // Subtle breathing pastel backdrop orbs
  const pulse = Math.sin(tSec * 1.4) * 18;
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#FF8A80';
  ctx.beginPath();
  ctx.arc(140, 240 + pulse, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ECDC4';
  ctx.beginPath();
  ctx.arc(W - 110, H - 300 - pulse, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(W - 150, 420 - pulse, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top timeline progress bar (dynamic 5-segment story indicator)
  const segGap = 12;
  const barW = W - 96;
  const segW = (barW - segGap * 4) / 5;
  scenes.forEach((scene, i) => {
    const sx = 48 + i * (segW + segGap);
    roundRect(ctx, sx, 46, segW, 10, 5);
    ctx.fillStyle = 'rgba(45, 49, 66, 0.12)';
    ctx.fill();

    const fillRatio = clamp01((tSec - scene.startSec) / Math.max(0.25, scene.durationSec));
    if (fillRatio > 0) {
      roundRect(ctx, sx, 46, Math.max(10, segW * fillRatio), 10, 5);
      ctx.fillStyle = i === 3 ? '#FF5964' : i % 2 === 0 ? '#FF8A80' : '#4ECDC4';
      ctx.fill();
    }
  });

  // Determine active dynamic scene slot
  let activeScene = scenes[scenes.length - 1];
  for (const s of scenes) {
    if (tSec < s.endSec) {
      activeScene = s;
      break;
    }
  }
  const local = Math.max(0, tSec - activeScene.startSec);
  const p = clamp01(local / Math.max(0.5, activeScene.durationSec));

  // =========================================================================
  // SCENE 1: HOOK — Playful Pastel Bento Pop-in
  // =========================================================================
  if (activeScene.index === 0) {
    const pop = easeOutBack(clamp01(local / 0.55));
    const fade = easeOutCubic(clamp01((local - 0.1) / 0.45));

    // Big Hero Bento Badge
    ctx.save();
    ctx.translate(W / 2, 360);
    ctx.scale(pop, pop);
    drawCard(ctx, -112, -112, 224, 224, 54, '#FFF0EE', '#FFD6D2', 6);
    ctx.font = '120px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍱', 0, 8);
    ctx.restore();

    // Hook Headlines
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `800 42px ${BODY_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText(copy.videoHookTop, W / 2, 550);

    ctx.font = `800 70px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#2D3142';
    const hookLines = wrapText(ctx, copy.videoHookMain, W - 120, 2);
    hookLines.forEach((l, i) => ctx.fillText(l, W / 2, 646 + i * 84));

    ctx.font = `700 32px ${BODY_FONT}`;
    ctx.fillStyle = '#6B7280';
    const subLines = wrapText(ctx, copy.videoHookSub, W - 130, 2);
    subLines.forEach((l, i) => ctx.fillText(l, W / 2, 816 + i * 46));

    // Animated 6 Bento Tool Preview Cards grid (staggered across opening half of scene)
    const previewItems = [
      { emoji: '🧾', label: '聚餐分帳', bg: '#FFF0EE' },
      { emoji: '💱', label: '多國匯率', bg: '#FFF8E1' },
      { emoji: '⚖️', label: '台斤坪數', bg: '#E9FAF8' },
      { emoji: '📱', label: '載具條碼', bg: '#EAF7FD' },
      { emoji: '🆘', label: '1955 大字卡', bg: '#FFECEE' },
      { emoji: '🛡️', label: '證件浮水印', bg: '#F3EEFD' },
    ];
    previewItems.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const startP = 0.08 + idx * 0.045;
      const itemAnim = easeOutBack(clamp01((p - startP) / 0.14));
      const cx = 104 + col * 452;
      const cy = 958 + row * 192;

      ctx.save();
      ctx.globalAlpha = clamp01((p - startP) / 0.08);
      ctx.translate(cx + 210, cy + 80);
      ctx.scale(0.85 + 0.15 * itemAnim, 0.85 + 0.15 * itemAnim);
      drawCard(ctx, -210, -80, 420, 160, 30, '#FFFFFF', '#F0ECE6', 3);
      roundRect(ctx, -182, -46, 92, 92, 24);
      ctx.fillStyle = item.bg;
      ctx.fill();
      ctx.font = '48px sans-serif';
      ctx.fillText(item.emoji, -136, 4);
      ctx.textAlign = 'left';
      ctx.font = `800 34px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(item.label, -64, 2);
      ctx.textAlign = 'center';
      ctx.restore();
    });

    // Value strip positioned cleanly above CC safe zone
    ctx.font = `800 28px ${BODY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText(copy.freeBadges.join('  ·  '), W / 2, showCc ? 1598 : 1708);
    ctx.restore();

    if (showCc) drawDynamicCcSubtitle(ctx, ccCues, tSec);
    return;
  }

  // =========================================================================
  // SCENE 2: Bill Splitter + Multi-Currency Remittance
  // =========================================================================
  if (activeScene.index === 1) {
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene2Tag,
      copy.videoScene2Title,
      copy.videoScene2Caption,
      '#FFF0EE',
      '#D94E43',
      clamp01(local / 0.5),
      showCc
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    const billEnter = easeOutCubic(clamp01(p / 0.14));
    const countRatio = easeOutCubic(clamp01((p - 0.08) / 0.24));
    const animatedPerPerson = Math.round(465 * countRatio);

    drawCard(ctx, phone.ix + 32, phone.iy + 68 + (1 - billEnter) * 40, phone.iw - 64, 510, 32, '#FFFFFF', '#F0ECE6', 3);
    roundRect(ctx, phone.ix + 56, phone.iy + 94, phone.iw - 112, 78, 22);
    ctx.fillStyle = '#FF8A80';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('🧾 聚餐團購一鍵分帳 · Bill Splitter', phone.ix + 82, phone.iy + 134);

    roundRect(ctx, phone.ix + 56, phone.iy + 194, phone.iw - 112, 160, 26);
    ctx.fillStyle = '#FFF8E1';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFD166';
    ctx.stroke();

    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#9A6700';
    ctx.fillText('NT$ 1,860 ÷ 4 人 · 每人應付', phone.ix + 86, phone.iy + 236);
    ctx.font = `800 68px ${MONO_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText(`NT$ ${animatedPerPerson.toLocaleString('en-US')}`, phone.ix + 86, phone.iy + 306);

    const btnPress = p > 0.34 && p < 0.41 ? 0.95 : 1;
    ctx.save();
    ctx.translate(phone.ix + phone.iw / 2, phone.iy + 448);
    ctx.scale(btnPress, btnPress);
    roundRect(ctx, -(phone.iw - 112) / 2, -40, phone.iw - 112, 80, 40);
    ctx.fillStyle = p >= 0.38 ? '#147D75' : '#4ECDC4';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `800 28px ${BODY_FONT}`;
    ctx.fillStyle = p >= 0.38 ? '#FFFFFF' : '#173533';
    ctx.fillText(p >= 0.38 ? '✓ 已複製 LINE 收款訊息！' : '一鍵複製 LINE 收款訊息 + 圖卡', 0, 2);
    ctx.restore();

    const fxEnter = easeOutBack(clamp01((p - 0.4) / 0.16));
    const fxY = phone.iy + 610 + (1 - fxEnter) * 140;
    ctx.save();
    ctx.globalAlpha = clamp01((p - 0.38) / 0.09);
    drawCard(ctx, phone.ix + 32, fxY, phone.iw - 64, 520, 32, '#FFFFFF', '#F0ECE6', 3);
    ctx.textAlign = 'left';
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('💱 台幣多國匯率與匯款實領', phone.ix + 64, fxY + 56);

    roundRect(ctx, phone.ix + 60, fxY + 96, phone.iw - 120, 76, 20);
    ctx.fillStyle = '#FFF0EE';
    ctx.fill();
    ctx.font = `800 34px ${MONO_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText('NT$ 10,000', phone.ix + 88, fxY + 135);

    const fxData = [
      ['🇻🇳 VND 越南盾', '7,920,000 ₫'],
      ['🇮🇩 IDR 印尼盾', '5,080,000 Rp'],
      ['🇵🇭 PHP 菲披索', '18,200 ₱'],
      ['🇹🇭 THB 泰銖', '10,650 ฿'],
    ];
    fxData.forEach(([label, val], idx) => {
      const ry = fxY + 216 + idx * 70;
      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(phone.ix + 64, ry - 34);
        ctx.lineTo(phone.ix + phone.iw - 64, ry - 34);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#F0ECE6';
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.font = `700 26px ${BODY_FONT}`;
      ctx.fillStyle = '#4B5563';
      ctx.fillText(label, phone.ix + 68, ry);
      ctx.textAlign = 'right';
      ctx.font = `800 28px ${MONO_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(val, phone.ix + phone.iw - 68, ry);
    });
    ctx.restore();

    ctx.restore();
    if (showCc) drawDynamicCcSubtitle(ctx, ccCues, tSec);
    return;
  }

  // =========================================================================
  // SCENE 3: Taiwan Converter + Electricity & Overtime
  // =========================================================================
  if (activeScene.index === 2) {
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene3Tag,
      copy.videoScene3Title,
      copy.videoScene3Caption,
      '#E9FAF8',
      '#147D75',
      clamp01(local / 0.5),
      showCc
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    const c1 = easeOutCubic(clamp01(p / 0.13));
    drawCard(ctx, phone.ix + 32, phone.iy + 68 + (1 - c1) * 40, phone.iw - 64, 396, 32, '#FFFFFF', '#B8EDE8', 3);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText('⚖️ 台灣生活萬用換算', phone.ix + 64, phone.iy + 124);

    const convRows = [
      { k: '菜市場台斤', v: '1 台斤 = 600 公克', bg: '#E9FAF8' },
      { k: '租屋坪數', v: '10 坪 = 33.06 ㎡', bg: '#EAF7FD' },
      { k: '民國年 / 幾折', v: '民國 115 = 2026 · 85折 = 15% OFF', bg: '#FFF8E1' },
    ];
    convRows.forEach((r, idx) => {
      const ry = phone.iy + 168 + idx * 88;
      roundRect(ctx, phone.ix + 58, ry, phone.iw - 116, 72, 18);
      ctx.fillStyle = r.bg;
      ctx.fill();
      ctx.font = `700 22px ${BODY_FONT}`;
      ctx.fillStyle = '#6B7280';
      ctx.fillText(r.k, phone.ix + 80, ry + 37);
      ctx.textAlign = 'right';
      ctx.font = `800 24px ${MONO_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(r.v, phone.ix + phone.iw - 80, ry + 37);
      ctx.textAlign = 'left';
    });

    const c2 = easeOutCubic(clamp01((p - 0.24) / 0.14));
    ctx.save();
    ctx.globalAlpha = clamp01((p - 0.22) / 0.08);
    const y2 = phone.iy + 492 + (1 - c2) * 50;
    drawCard(ctx, phone.ix + 32, y2, phone.iw - 64, 306, 32, '#FFFFFF', '#FFD6D2', 3);
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText('⚡ 租屋電費 vs 台電級距', phone.ix + 64, y2 + 54);

    const barProgress = easeOutCubic(clamp01((p - 0.32) / 0.2));
    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#4B5563';
    ctx.fillText('房東 $5.5 / 度（220 度）', phone.ix + 64, y2 + 114);
    roundRect(ctx, phone.ix + 64, y2 + 136, (phone.iw - 128) * 0.92 * barProgress, 34, 17);
    ctx.fillStyle = '#FF8A80';
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.font = `800 26px ${MONO_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText('NT$ 1,210', phone.ix + phone.iw - 64, y2 + 114);

    ctx.textAlign = 'left';
    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#4B5563';
    ctx.fillText('台電夏月級距試算', phone.ix + 64, y2 + 210);
    roundRect(ctx, phone.ix + 64, y2 + 232, (phone.iw - 128) * 0.42 * barProgress, 34, 17);
    ctx.fillStyle = '#4ECDC4';
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.font = `800 26px ${MONO_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText('NT$ 478', phone.ix + phone.iw - 64, y2 + 210);
    ctx.textAlign = 'left';
    ctx.restore();

    const c3 = easeOutBack(clamp01((p - 0.5) / 0.14));
    ctx.save();
    ctx.globalAlpha = clamp01((p - 0.48) / 0.08);
    const y3 = phone.iy + 826 + (1 - c3) * 60;
    drawCard(ctx, phone.ix + 32, y3, phone.iw - 64, 304, 32, '#FFFFFF', '#FFE39A', 3);
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#9A6700';
    ctx.fillText('💰 勞基法加班費試算', phone.ix + 64, y3 + 54);
    roundRect(ctx, phone.ix + 60, y3 + 98, phone.iw - 120, 168, 22);
    ctx.fillStyle = '#FFF8E1';
    ctx.fill();
    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#6B7280';
    ctx.fillText('月薪 NT$ 36,000 · 平日加班 3 小時', phone.ix + 88, y3 + 142);
    ctx.font = `800 54px ${MONO_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('+NT$ 653', phone.ix + 88, y3 + 214);
    ctx.restore();

    ctx.restore();
    if (showCc) drawDynamicCcSubtitle(ctx, ccCues, tSec);
    return;
  }

  // =========================================================================
  // SCENE 4: E-Invoice Barcode + 1955 Full-Screen Big Card
  // =========================================================================
  if (activeScene.index === 3) {
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene4Tag,
      copy.videoScene4Title,
      copy.videoScene4Caption,
      '#FFECEE',
      '#C62834',
      clamp01(local / 0.5),
      showCc
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    const barEnter = easeOutCubic(clamp01(p / 0.12));
    drawCard(ctx, phone.ix + 32, phone.iy + 68 + (1 - barEnter) * 40, phone.iw - 64, 420, 32, '#FFFFFF', '#4ECDC4', 4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText('📱 雲端發票載具條碼卡', phone.ix + 64, phone.iy + 124);

    roundRect(ctx, phone.ix + 58, phone.iy + 168, phone.iw - 116, 260, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#E5E7EB';
    ctx.stroke();

    const code = '/TW2026A';
    const encoded = encodeCode39(code, 8);
    const barWArea = phone.iw - 188;
    const uW = barWArea / encoded.totalUnits;
    const bx = phone.ix + 94;
    ctx.fillStyle = '#000000';
    for (const bar of encoded.bars) {
      ctx.fillRect(bx + bar.x * uW, phone.iy + 196, Math.max(1.5, bar.width * uW), 144);
    }

    const beamPos = (Math.sin(local * 2.8) + 1) / 2;
    const beamY = phone.iy + 206 + beamPos * 124;
    ctx.fillStyle = 'rgba(255, 89, 100, 0.72)';
    ctx.fillRect(phone.ix + 78, beamY, phone.iw - 156, 5);

    ctx.textAlign = 'center';
    ctx.font = `800 36px ${MONO_FONT}`;
    ctx.fillStyle = '#111827';
    ctx.fillText(code, phone.ix + phone.iw / 2, phone.iy + 388);

    const cardEnter = easeOutBack(clamp01((p - 0.3) / 0.14));
    const cardY = phone.iy + 518 + (1 - cardEnter) * 100;
    ctx.save();
    ctx.globalAlpha = clamp01((p - 0.28) / 0.08);
    drawCard(ctx, phone.ix + 32, cardY, phone.iw - 64, 616, 36, '#2D3142', '#FF5964', 5);

    const nums = ['110 報警', '119 救護', '1955 移工專線'];
    nums.forEach((n, idx) => {
      const nx = phone.ix + 60 + idx * 224;
      roundRect(ctx, nx, cardY + 34, 206, 66, 20);
      ctx.fillStyle = idx === 2 ? '#FFD166' : '#FF5964';
      ctx.fill();
      ctx.font = `800 24px ${BODY_FONT}`;
      ctx.fillStyle = idx === 2 ? '#2D3142' : '#FFFFFF';
      ctx.fillText(n, nx + 103, cardY + 68);
    });

    const showSecondCard = p > 0.64;
    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#FFD166';
    ctx.fillText(
      showSecondCard ? '🏥 急難求助大字卡 · Emergency' : '🍽️ 飲食禁忌大字卡 · Halal / No Pork',
      phone.ix + phone.iw / 2,
      cardY + 158
    );

    ctx.font = `800 72px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      showSecondCard ? '請幫我叫救護車' : '我不吃豬肉',
      phone.ix + phone.iw / 2,
      cardY + 266
    );
    ctx.font = `800 56px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      showSecondCard ? '並打給 119' : '和豬油，謝謝！',
      phone.ix + phone.iw / 2,
      cardY + 354
    );

    ctx.font = `800 30px ${BODY_FONT}`;
    ctx.fillStyle = '#FF9E96';
    ctx.fillText(
      showSecondCard ? 'Please call an ambulance (119)' : 'No Pork & No Lard (Halal)',
      phone.ix + phone.iw / 2,
      cardY + 450
    );

    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#D1D5DB';
    ctx.fillText(
      showSecondCard ? 'Tolong panggil ambulans · Gọi xe cấp cứu' : 'Saya tidak makan babi · Không ăn thịt heo',
      phone.ix + phone.iw / 2,
      cardY + 506
    );
    ctx.restore();

    ctx.restore();
    if (showCc) drawDynamicCcSubtitle(ctx, ccCues, tSec);
    return;
  }

  // =========================================================================
  // SCENE 5: PWA Offline + Real Scannable QR Code + CTA
  // =========================================================================
  const pop = easeOutBack(clamp01(local / 0.6));
  const qrPop = easeOutBack(clamp01((local - 0.25) / 0.6));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.translate(W / 2, 206);
  ctx.scale(pop, pop);
  drawCard(ctx, -74, -74, 148, 148, 36, '#E9FAF8', '#4ECDC4', 5);
  ctx.font = '78px sans-serif';
  ctx.fillText('🍱', 0, 6);
  ctx.restore();

  ctx.font = `800 58px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#2D3142';
  const endTitleLines = wrapText(ctx, copy.videoScene5Title, W - 120, 2);
  endTitleLines.forEach((l, i) => ctx.fillText(l, W / 2, 366 + i * 70));

  ctx.font = `700 30px ${BODY_FONT}`;
  ctx.fillStyle = '#6B7280';
  ctx.fillText(copy.videoScene5Sub, W / 2, 514);

  // Real Scannable QR Code Center Card
  ctx.save();
  ctx.translate(W / 2, 886);
  ctx.scale(qrPop, qrPop);
  drawCard(ctx, -276, -276, 552, 552, 46, '#FFFFFF', '#4ECDC4', 6);
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, -212, -212, 424, 424);
  }
  ctx.restore();

  // Prominent URL Pill
  drawCard(ctx, 96, 1224, W - 192, 102, 51, '#FFFFFF', '#FF8A80', 4);
  ctx.font = `800 33px ${MONO_FONT}`;
  ctx.fillStyle = '#D94E43';
  ctx.fillText(displayUrl, W / 2, 1276);

  // CTA Button Banner
  const ctaBounce = 1 + Math.sin(local * 4.2) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 1424);
  ctx.scale(ctaBounce, ctaBounce);
  roundRect(ctx, -400, -52, 800, 104, 52);
  ctx.fillStyle = '#FF8A80';
  ctx.fill();
  ctx.font = `800 36px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(copy.videoScene5Cta, 0, 2);
  ctx.restore();

  // 6 Languages footer strip
  ctx.font = `700 26px ${BODY_FONT}`;
  ctx.fillStyle = '#147D75';
  ctx.fillText(
    '繁體中文 · English · Tiếng Việt · Bahasa ID · Tagalog · ภาษาไทย',
    W / 2,
    showCc ? 1564 : 1660
  );

  if (showCc) drawDynamicCcSubtitle(ctx, ccCues, tSec);
}

// ============================================================================
// Web Audio Scheduling (1.0x Natural Trimmed Voices + Auto-Ducked Gentle BGM)
// ============================================================================

async function decodeVoiceRawBuffers(
  audioCtx: AudioContext,
  rawTracks: (ArrayBuffer | null)[]
): Promise<(AudioBuffer | null)[]> {
  return Promise.all(
    rawTracks.map(async (raw) => {
      if (!raw || raw.byteLength < 256) return null;
      try {
        return await audioCtx.decodeAudioData(raw.slice(0));
      } catch {
        return null;
      }
    })
  );
}

function scheduleGentleBgm(
  audioCtx: AudioContext,
  targetNode: AudioNode,
  fromSec: number,
  totalDurationSec: number,
  gainLevel: number,
  anchorAudioTime: number
): OscillatorNode[] {
  const bgmGain = audioCtx.createGain();
  bgmGain.gain.value = Math.max(0.001, gainLevel);
  bgmGain.connect(targetNode);

  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [349.23, 440.0, 523.25, 659.25],
    [392.0, 493.88, 587.33, 659.25],
    [220.0, 329.63, 392.0, 523.25],
  ];

  const stepSec = 0.375;
  const firstStep = Math.max(0, Math.floor(fromSec / stepSec));
  const totalSteps = Math.ceil(totalDurationSec / stepSec);
  const startedOscs: OscillatorNode[] = [];

  for (let i = firstStep; i < totalSteps; i += 1) {
    const timelineSec = i * stepSec;
    if (timelineSec < fromSec - 0.01) continue;
    const noteTime = anchorAudioTime + (timelineSec - fromSec);
    const chord = chords[Math.floor(i / 8) % chords.length];
    const freq = chord[i % chord.length];

    const osc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    osc.type = i % 4 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, noteTime);

    noteGain.gain.setValueAtTime(0.0001, noteTime);
    noteGain.gain.exponentialRampToValueAtTime(0.42, noteTime + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, noteTime + stepSec * 1.4);

    osc.connect(noteGain);
    noteGain.connect(bgmGain);
    osc.start(noteTime);
    osc.stop(noteTime + stepSec * 1.5);
    startedOscs.push(osc);
  }

  return startedOscs;
}

/**
 * Schedules all 5 sweet female voice clips at exact 1.0x natural speed using
 * the dynamic timeline's trimmed start/duration windows (zero speed-up, zero truncation).
 */
function scheduleVoiceClips(
  audioCtx: AudioContext,
  targetNode: AudioNode,
  decodedBuffers: (AudioBuffer | null)[],
  timeline: PromoDynamicTimeline,
  fromSec: number,
  voiceGainLevel: number,
  anchorAudioTime: number
): AudioBufferSourceNode[] {
  const voiceMasterGain = audioCtx.createGain();
  voiceMasterGain.gain.value = Math.max(0.01, voiceGainLevel);
  voiceMasterGain.connect(targetNode);

  const startedSources: AudioBufferSourceNode[] = [];

  timeline.scenes.forEach((slot, idx) => {
    const buffer = decodedBuffers[idx];
    if (!buffer) return;

    const trimOffset = Math.max(0, Math.min(buffer.duration - 0.05, slot.audioTrimStartSec));
    const fullPlayDur =
      slot.hasRealVoice && slot.audioTrimDurationSec > 0.1
        ? Math.min(buffer.duration - trimOffset, slot.audioTrimDurationSec)
        : Math.max(0.1, buffer.duration - trimOffset);

    const clipStartOnTimeline = slot.voiceStartSec;
    const clipEndOnTimeline = clipStartOnTimeline + fullPlayDur;

    if (fromSec >= clipEndOnTimeline - 0.02) return;

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1.0;

    // Gentle 15ms micro-fade envelope on clip boundaries prevents any click/pop
    const clipGain = audioCtx.createGain();
    src.connect(clipGain);
    clipGain.connect(voiceMasterGain);

    if (fromSec <= clipStartOnTimeline) {
      const when = anchorAudioTime + (clipStartOnTimeline - fromSec);
      const fadeInEnd = when + Math.min(0.015, fullPlayDur * 0.2);
      const fadeOutStart = Math.max(fadeInEnd, when + fullPlayDur - 0.02);
      clipGain.gain.setValueAtTime(0.001, when);
      clipGain.gain.linearRampToValueAtTime(1.0, fadeInEnd);
      clipGain.gain.setValueAtTime(1.0, fadeOutStart);
      clipGain.gain.linearRampToValueAtTime(0.001, when + fullPlayDur);
      src.start(when, trimOffset, fullPlayDur);
    } else {
      const elapsedIntoClip = fromSec - clipStartOnTimeline;
      const startOffset = trimOffset + elapsedIntoClip;
      const remainingDur = Math.max(0.04, fullPlayDur - elapsedIntoClip);
      if (startOffset < buffer.duration - 0.02) {
        const when = anchorAudioTime;
        const fadeInEnd = when + Math.min(0.015, remainingDur * 0.25);
        const fadeOutStart = Math.max(fadeInEnd, when + remainingDur - 0.02);
        clipGain.gain.setValueAtTime(0.001, when);
        clipGain.gain.linearRampToValueAtTime(1.0, fadeInEnd);
        clipGain.gain.setValueAtTime(1.0, fadeOutStart);
        clipGain.gain.linearRampToValueAtTime(0.001, when + remainingDur);
        src.start(when, startOffset, remainingDur);
      }
    }

    startedSources.push(src);
  });

  return startedSources;
}

export interface PreviewAudioStartOptions {
  fromSec: number;
  withVoice: boolean;
  withMusic: boolean;
  voiceVolume: number;
  musicVolume: number;
  voiceRawTracks: (ArrayBuffer | null)[];
  timeline: PromoDynamicTimeline;
}

/**
 * Master-clock synchronized live preview audio controller.
 * Decodes all tracks BEFORE starting playback and exposes `getCurrentTimeSec()` locked to AudioContext.currentTime.
 */
export class PromoPreviewAudioController {
  private audioCtx: AudioContext | null = null;
  private activeOscs: OscillatorNode[] = [];
  private activeSources: AudioBufferSourceNode[] = [];
  private generationToken = 0;

  private anchorAudioTime = 0;
  private startTimelineSec = 0;
  private fallbackStartPerfMs = 0;
  private hasAudioClock = false;
  private running = false;

  async start(opts: PreviewAudioStartOptions): Promise<boolean> {
    this.stop();
    const myToken = ++this.generationToken;

    this.startTimelineSec = Math.max(0, opts.fromSec);
    this.fallbackStartPerfMs = performance.now();
    this.hasAudioClock = false;

    const AudioCtx = getAudioContextCtor();
    if ((!opts.withVoice && !opts.withMusic) || !AudioCtx) {
      this.running = true;
      return true;
    }

    const ctx = new AudioCtx();
    this.audioCtx = ctx;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // Browser autoplay policy may require direct user click
    }

    const decodedVoices = opts.withVoice
      ? await decodeVoiceRawBuffers(ctx, opts.voiceRawTracks)
      : [null, null, null, null, null];

    // Abort if stopped or restarted while decoding
    if (myToken !== this.generationToken || this.audioCtx !== ctx) {
      try {
        await ctx.close();
      } catch {
        // Ignore
      }
      return false;
    }

    const hasAnyVoice = decodedVoices.some((b) => b !== null);
    if (!hasAnyVoice && !opts.withMusic) {
      try {
        await ctx.close();
      } catch {
        // Ignore
      }
      this.audioCtx = null;
      this.fallbackStartPerfMs = performance.now();
      this.running = true;
      return true;
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.connect(ctx.destination);

    // Anchor audio clock slightly ahead for glitch-free frame-0 lock
    const anchor = ctx.currentTime + 0.045;
    this.anchorAudioTime = anchor;
    this.hasAudioClock = true;
    this.running = true;

    if (opts.withMusic) {
      const duckedBase = hasAnyVoice ? 0.048 : 0.14;
      this.activeOscs = scheduleGentleBgm(
        ctx,
        compressor,
        opts.fromSec,
        opts.timeline.totalDurationSec + 0.3,
        duckedBase * Math.max(0.05, opts.musicVolume),
        anchor
      );
    }

    if (hasAnyVoice) {
      this.activeSources = scheduleVoiceClips(
        ctx,
        compressor,
        decodedVoices,
        opts.timeline,
        opts.fromSec,
        0.96 * Math.max(0.1, opts.voiceVolume),
        anchor
      );
    }

    return true;
  }

  /**
   * Returns exact current timeline position driven by the Web Audio hardware clock.
   */
  getCurrentTimeSec(): number {
    if (!this.running) return this.startTimelineSec;
    if (this.hasAudioClock && this.audioCtx) {
      return this.startTimelineSec + Math.max(0, this.audioCtx.currentTime - this.anchorAudioTime);
    }
    return this.startTimelineSec + Math.max(0, (performance.now() - this.fallbackStartPerfMs) / 1000);
  }

  stop(): void {
    this.generationToken += 1;
    this.running = false;
    this.hasAudioClock = false;

    this.activeOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // Ignore
      }
    });
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore
      }
    });
    this.activeOscs = [];
    this.activeSources = [];

    if (this.audioCtx) {
      const ctx = this.audioCtx;
      this.audioCtx = null;
      try {
        void ctx.close();
      } catch {
        // Ignore
      }
    }
  }
}

export function pickSupportedVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates: { mimeType: string; extension: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

export interface RecordPromoVideoOptions {
  lang: LangCode;
  siteUrl: string;
  scripts: FiveSceneScripts;
  withMusic: boolean;
  withVoice: boolean;
  voiceVolume: number;
  musicVolume: number;
  voiceRawTracks: (ArrayBuffer | null)[];
  showCcSubtitles: boolean;
  timeline?: PromoDynamicTimeline;
  onProgress: (progressRatio: number, currentSec: number, totalDurationSec: number) => void;
  signal?: AbortSignal;
}

export interface RecordPromoVideoResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
  durationSec: number;
  timeline: PromoDynamicTimeline;
}

/**
 * Records a full 1080x1920 @ 30fps vertical promotional tutorial video whose duration,
 * scene transitions, dynamic CC subtitles, and 1.0x sweet female voice tracks are locked
 * to the exact same Web Audio master clock.
 */
export async function recordPromoVideo30s(
  options: RecordPromoVideoOptions
): Promise<RecordPromoVideoResult> {
  const format = pickSupportedVideoMimeType();
  if (!format) {
    throw new Error('UNSUPPORTED_MEDIA_RECORDER');
  }

  const qrCanvas = await createPromoQrImage(options.siteUrl);

  const canvas = document.createElement('canvas');
  canvas.width = PROMO_VIDEO_WIDTH;
  canvas.height = PROMO_VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_CONTEXT_UNAVAILABLE');
  }

  // Decode voice tracks & build authoritative waveform-synced timeline before recording starts
  let recordAudioCtx: AudioContext | null = null;
  let audioStream: MediaStream | null = null;
  let audioAnchorTime = 0;
  let useAudioMasterClock = false;

  const AudioCtx = getAudioContextCtor();
  const wantsAnyAudio = options.withMusic || options.withVoice;
  let decodedVoices: (AudioBuffer | null)[] = [null, null, null, null, null];

  if (wantsAnyAudio && AudioCtx) {
    recordAudioCtx = new AudioCtx();
    try {
      if (recordAudioCtx.state === 'suspended') {
        await recordAudioCtx.resume();
      }
    } catch {
      // Ignore
    }

    if (options.withVoice) {
      decodedVoices = await decodeVoiceRawBuffers(recordAudioCtx, options.voiceRawTracks);
    }
  }

  const decodedAnalyses: (SceneSpeechAnalysis | null)[] = decodedVoices.map((buf, idx) => {
    if (!buf) return null;
    const raw = options.voiceRawTracks[idx];
    const cached = raw ? speechAnalysisCache.get(raw) : undefined;
    if (cached) return cached;
    const analyzed = analyzeAudioBufferSpeech(buf);
    if (raw) speechAnalysisCache.set(raw, analyzed);
    return analyzed;
  });

  const activeTimeline =
    options.withVoice && decodedAnalyses.some((a) => a !== null)
      ? buildPromoDynamicTimeline(options.scripts, decodedAnalyses)
      : options.timeline ?? buildPromoDynamicTimeline(options.scripts);

  const totalDurationSec = activeTimeline.totalDurationSec;

  const frameOpts: DrawPromoFrameOptions = {
    showCcSubtitles: options.showCcSubtitles,
    ccCues: activeTimeline.ccCues,
    timeline: activeTimeline,
  };

  drawPromoVideoFrame(ctx, 0, options.lang, options.siteUrl, qrCanvas, frameOpts);

  const videoStream = canvas.captureStream(PROMO_VIDEO_FPS);

  const hasAnyVoice = decodedVoices.some((b) => b !== null);
  if (recordAudioCtx && (hasAnyVoice || options.withMusic)) {
    const dest = recordAudioCtx.createMediaStreamDestination();
    const compressor = recordAudioCtx.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.connect(dest);

    audioAnchorTime = recordAudioCtx.currentTime + 0.08;
    useAudioMasterClock = true;

    if (options.withMusic) {
      const duckedBase = hasAnyVoice ? 0.048 : 0.14;
      scheduleGentleBgm(
        recordAudioCtx,
        compressor,
        0,
        totalDurationSec + 0.4,
        duckedBase * Math.max(0.05, options.musicVolume),
        audioAnchorTime
      );
    }

    if (hasAnyVoice) {
      scheduleVoiceClips(
        recordAudioCtx,
        compressor,
        decodedVoices,
        activeTimeline,
        0,
        0.98 * Math.max(0.1, options.voiceVolume),
        audioAnchorTime
      );
    }

    audioStream = dest.stream;
  } else if (recordAudioCtx) {
    try {
      await recordAudioCtx.close();
    } catch {
      // Ignore
    }
    recordAudioCtx = null;
  }

  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));
  if (audioStream) {
    audioStream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));
  }

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 5_500_000,
  };
  if (format.mimeType) {
    recorderOptions.mimeType = format.mimeType;
  }

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];

  return new Promise<RecordPromoVideoResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    let lastMonotonicSec = 0;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      combinedStream.getTracks().forEach((t) => t.stop());
      videoStream.getTracks().forEach((t) => t.stop());
      if (recordAudioCtx) {
        try {
          void recordAudioCtx.close();
        } catch {
          // Ignore
        }
        recordAudioCtx = null;
      }
    };

    const handleAbort = () => {
      if (finished) return;
      finished = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // Ignore
      }
      cleanup();
      reject(new Error('RECORDING_ABORTED'));
    };

    if (options.signal) {
      if (options.signal.aborted) {
        handleAbort();
        return;
      }
      options.signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('MEDIA_RECORDER_ERROR'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      const mime = format.mimeType || recorder.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: mime });
      resolve({
        blob,
        extension: mime.includes('mp4') ? 'mp4' : 'webm',
        mimeType: mime,
        durationSec: totalDurationSec,
        timeline: activeTimeline,
      });
    };

    recorder.start(250);
    const fallbackStartMs = performance.now();

    const tick = (nowMs: number) => {
      if (finished) return;

      const rawSec =
        useAudioMasterClock && recordAudioCtx
          ? Math.max(0, recordAudioCtx.currentTime - audioAnchorTime)
          : (nowMs - fallbackStartMs) / 1000;

      // Guard monotonicity so MediaRecorder frames never step backward
      lastMonotonicSec = Math.max(lastMonotonicSec, rawSec);
      const clampedSec = Math.min(totalDurationSec, lastMonotonicSec);

      drawPromoVideoFrame(ctx, clampedSec, options.lang, options.siteUrl, qrCanvas, frameOpts);
      options.onProgress(clampedSec / totalDurationSec, clampedSec, totalDurationSec);

      if (lastMonotonicSec >= totalDurationSec) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}

export const recordPromoVideo = recordPromoVideo30s;
