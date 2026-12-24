import { LangCode } from '../i18n/types';

export type PromoVoiceStyleId = 'bright-sweet' | 'gentle-warm' | 'cheerful-bestie';

export interface PromoVoiceStyleOption {
  id: PromoVoiceStyleId;
  label: string;
  description: string;
}

export const PROMO_VOICE_STYLE_OPTIONS: PromoVoiceStyleOption[] = [
  {
    id: 'bright-sweet',
    label: '活潑甜美輕快',
    description: '適合 Shorts／TikTok 開場抓耳，節奏明快有朝氣',
  },
  {
    id: 'gentle-warm',
    label: '溫柔親切知性',
    description: '適合日常教學與社群分享，口吻柔和清晰好聽',
  },
  {
    id: 'cheerful-bestie',
    label: '元氣鄰家推薦',
    description: '像閨蜜分享必存好物，親切自然記憶點高',
  },
];

export interface PromoSceneTimeSlot {
  index: number;
  startSec: number;
  endSec: number;
  shortTitle: string;
  label: string;
}

const SCENE_SHORT_TITLES: [string, string, string, string, string] = [
  '開場鉤子',
  '分帳 & 多國匯率',
  '台斤換算 & 電費/OT',
  '載具條碼 & 1955 大字卡',
  '桌面離線 & QR 掃碼',
];

const FALLBACK_SCENE_DURATIONS: [number, number, number, number, number] = [4.5, 5.8, 5.8, 6.2, 6.7];

export function formatTimecodeShort(sec: number): string {
  const rounded = Math.max(0, Math.round(sec));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildSceneSlotLabel(index: number, startSec: number, endSec: number): string {
  const title = SCENE_SHORT_TITLES[index] ?? `第 ${index + 1} 段`;
  return `${formatTimecodeShort(startSec)}–${formatTimecodeShort(endSec)} · ${title}`;
}

export const PROMO_SCENE_SLOTS: PromoSceneTimeSlot[] = (() => {
  let cursor = 0;
  return FALLBACK_SCENE_DURATIONS.map((dur, index) => {
    const startSec = cursor;
    const endSec = Number((cursor + dur).toFixed(2));
    cursor = endSec;
    return {
      index,
      startSec,
      endSec,
      shortTitle: SCENE_SHORT_TITLES[index],
      label: buildSceneSlotLabel(index, startSec, endSec),
    };
  });
})();

export type FiveSceneScripts = [string, string, string, string, string];

/**
 * Previous v1 default scripts kept only for smooth localStorage migration:
 * untouched v1 defaults automatically upgrade to the tighter v2 pacing,
 * while any user-customized lines are strictly preserved.
 */
export const LEGACY_PROMO_VOICE_SCRIPTS_V1: Record<LangCode, FiveSceneScripts> = {
  'zh-TW': [
    '住在台灣一定要存！十二合一生活微工具箱，完全免費免下載！',
    '聚餐團購一鍵分帳，直接複製 LINE 收款訊息，還能即時換算多國匯率與匯款實領！',
    '菜市場台斤、租屋坪數、民國年秒換算，台電夏月電費和加班費也能一秒算清！',
    '結帳一秒亮出發票載具條碼，還內建 1955 急難熱線和全螢幕中文大字溝通卡！',
    '支援六國語言、加到桌面斷網也能用，現在就掃描 QR Code 免費收藏吧！',
  ],
  en: [
    'Living in Taiwan? Save this 12-in-1 free web toolkit, no download needed!',
    'Split group bills in one tap, and check live TWD exchange rates and remittance payouts.',
    'Convert Tai-jin, Ping, and ROC years fast, plus verify rent electricity and overtime pay!',
    'Flash your e-invoice barcode at checkout, or show full-screen 1955 and Halal Chinese cards.',
    'Works offline in six languages! Scan the QR code now and save it to your home screen!',
  ],
  vi: [
    'Sống tại Đài Loan nhất định phải lưu! 12 công cụ miễn phí, không cần tải app!',
    'Chia tiền ăn cực nhanh và tính ngay tỷ giá Đài tệ sang tiền Việt thực nhận khi gửi về nhà.',
    'Đổi cân Đài, năm Dân Quốc trong một giây, tính tiền điện trọ và tăng ca OT cực chuẩn!',
    'Quét mã hóa đơn siêu tiện, có sẵn hotline 1955 và thẻ chữ Trung cỡ lớn khi đi khám bệnh.',
    'Hỗ trợ 6 ngôn ngữ, dùng được cả khi không có mạng! Quét mã QR lưu miễn phí ngay nhé!',
  ],
  id: [
    'Tinggal di Taiwan? Wajib simpan 12 alat gratis ini, tanpa download aplikasi!',
    'Patungan makan sekali klik, dan hitung langsung kurs TWD ke Rupiah bersih kirim uang.',
    'Ubah Tai-jin dan tahun ROC seketika, plus cek tagihan listrik kos dan uang lembur OT!',
    'Tunjukkan barcode struk di kasir, plus hotline 1955 dan kartu Mandarin Tanpa Babi layar penuh.',
    'Bisa offline dalam enam bahasa! Scan kode QR sekarang dan simpan gratis di layar HP kamu!',
  ],
  tl: [
    'Nakatira sa Taiwan? I-save ang 12-in-1 libreng toolkit na ito, walang download!',
    'Hatiin agad ang bill sa kainan, at alamin ang net na matatanggap sa TWD to Peso remittance.',
    'I-convert ang Tai-jin at ROC year nang mabilis, at kwentahin ang kuryente at OT pay mo!',
    'Ipakita agad ang e-invoice barcode sa cashier, plus 1955 hotline at malaking Chinese cards.',
    'Gumagana kahit offline sa anim na wika! I-scan ang QR code ngayon at i-save nang libre!',
  ],
  th: [
    'อยู่ไต้หวันต้องเซฟเลย! 12 เครื่องมือฟรีในเว็บเดียว ไม่ต้องโหลดแอป!',
    'หารค่าอาหารง่ายในคลิกเดียว พร้อมเช็กเรทเงินบาทและยอดโอนกลับไทยได้ทันที',
    'แปลงไถจิน ผิง และปีหมินกั๋วในพริบตา คำนวณค่าไฟหอพักและค่าล่วงเวลา OT ได้แม่นยำ!',
    'โชว์บาร์โค้ดใบเสร็จที่ 7-11 พร้อมสายด่วน 1955 และการ์ดภาษาจีนตัวใหญ่เต็มจอสุดสะดวก',
    'รองรับ 6 ภาษา ใช้ออฟไลน์ก็ได้ สแกนคิวอาร์โค้ดตอนนี้เพื่อเก็บไว้ใช้ฟรีเลยนะคะ!',
  ],
};

/**
 * Refined 6-language sweet female narration scripts (v2):
 * Crisp Shorts/TikTok rhythm with clear natural punctuation pauses for 2-clause CC alignment.
 */
export const DEFAULT_PROMO_VOICE_SCRIPTS: Record<LangCode, FiveSceneScripts> = {
  'zh-TW': [
    '住台灣必存！十二合一生活微工具，免費免下載！',
    '聚餐一鍵分帳複製 LINE，還能即時算多國匯率！',
    '台斤、坪數、民國年秒換，電費和加班費一秒算清！',
    '結帳一秒亮出發票載具，還內建 1955 中文大字卡！',
    '支援六國語言、斷網也能用，快掃 QR Code 免費收藏！',
  ],
  en: [
    'Living in Taiwan? Save this free 12-in-1 web toolkit!',
    'Split bills in one tap, and check live TWD remittance rates!',
    'Convert Tai-jin, Ping, and ROC years, plus rent power and OT pay!',
    'Flash your invoice barcode fast, or show full-screen 1955 cards!',
    'Works offline in 6 languages! Scan the QR code to save it free!',
  ],
  vi: [
    'Sống ở Đài Loan nhớ lưu ngay! 12 công cụ miễn phí, không cần tải app!',
    'Chia tiền ăn một chạm, tính ngay tỷ giá Đài tệ gửi về Việt Nam!',
    'Đổi cân Đài và năm Dân Quốc siêu nhanh, tính tiền điện và OT cực chuẩn!',
    'Quét mã hóa đơn siêu tiện, có sẵn 1955 và thẻ chữ Trung cỡ lớn!',
    'Hỗ trợ 6 ngôn ngữ, dùng cả khi offline! Quét mã QR lưu ngay nhé!',
  ],
  id: [
    'Tinggal di Taiwan? Wajib simpan 12 alat gratis ini tanpa download!',
    'Patungan makan sekali klik, dan cek kurs bersih TWD ke Rupiah!',
    'Ubah Tai-jin dan tahun ROC cepat, plus cek listrik kos dan lembur OT!',
    'Tunjukkan barcode struk di kasir, plus 1955 dan kartu Tanpa Babi!',
    'Bisa offline dalam 6 bahasa! Scan kode QR sekarang dan simpan gratis!',
  ],
  tl: [
    'Nasa Taiwan ka? I-save ang libreng 12-in-1 toolkit, walang download!',
    'Hatiin agad ang bill sa kainan, at silipin ang TWD to Peso rate!',
    'I-convert ang Tai-jin at ROC year, plus kwentahin ang kuryente at OT!',
    'Ipakita agad ang invoice barcode, plus 1955 at malaking Chinese cards!',
    'Gumagana offline sa 6 na wika! I-scan ang QR code at i-save libre!',
  ],
  th: [
    'อยู่ไต้หวันต้องเซฟ! 12 เครื่องมือฟรีในเว็บเดียว ไม่ต้องโหลดแอป!',
    'หารค่าอาหารในคลิกเดียว พร้อมเช็กเรทโอนเงินกลับไทยได้ทันที!',
    'แปลงไถจิน ผิง และปีหมินกั๋วไวมาก คิดค่าไฟหอพักและ OT แม่นยำ!',
    'โชว์บาร์โค้ดใบเสร็จทันใจ พร้อมสายด่วน 1955 และการ์ดภาษาจีนตัวใหญ่!',
    'รองรับ 6 ภาษา ใช้ออฟไลน์ได้ สแกนคิวอาร์โค้ดเก็บไว้ใช้ฟรีเลยค่ะ!',
  ],
};

export interface SpeechPauseCandidate {
  /** Timestamp inside the decoded AudioBuffer (seconds) */
  timeSec: number;
  /** Duration of the low-energy valley (seconds) */
  durationSec: number;
  /** Quietness depth score (0..1, higher means cleaner breathing gap) */
  depth: number;
}

export interface SceneSpeechAnalysis {
  rawDurationSec: number;
  /** Active speech start inside AudioBuffer (trimmed leading silence + small breath guard) */
  trimStartSec: number;
  /** Active speech end inside AudioBuffer (trimmed trailing silence + natural tail guard) */
  trimEndSec: number;
  /** Effective spoken clip duration played at exact 1.0x speed */
  activeDurationSec: number;
  /** Detected natural pauses inside the utterance */
  pauses: SpeechPauseCandidate[];
}

export interface DynamicPromoSceneSlot {
  index: number;
  shortTitle: string;
  label: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  /** Timeline second when trimmed speech begins */
  voiceStartSec: number;
  /** Timeline second when trimmed speech ends */
  voiceEndSec: number;
  /** Offset inside the raw AudioBuffer where active speech starts */
  audioTrimStartSec: number;
  /** Length inside the raw AudioBuffer to play at 1.0x speed (never truncated) */
  audioTrimDurationSec: number;
  hasRealVoice: boolean;
}

export interface TimedCcCue {
  index: number;
  sceneIndex: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface PromoDynamicTimeline {
  scenes: DynamicPromoSceneSlot[];
  ccCues: TimedCcCue[];
  totalDurationSec: number;
}

/**
 * Splits a single scene's narration text cleanly into 1–2 balanced CC subtitle clauses
 * based on natural punctuation boundaries (works for CJK, Latin, Vietnamese, Indonesian, Tagalog, Thai).
 */
export function splitNarrationIntoTwoCues(rawText: string): string[] {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) return [];
  if (text.length <= 16) return [text];

  // Try splitting near the middle on natural punctuation marks first
  const punctuationPattern = /[，,、；;！!？?。\.·]/g;
  const splitCandidates: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = punctuationPattern.exec(text)) !== null) {
    const pos = match.index + 1;
    if (pos >= text.length * 0.24 && pos <= text.length * 0.78) {
      splitCandidates.push(pos);
    }
  }

  const mid = text.length / 2;
  if (splitCandidates.length > 0) {
    splitCandidates.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    const best = splitCandidates[0];
    const left = text.slice(0, best).trim();
    const right = text.slice(best).trim();
    if (left && right) return [left, right];
  }

  // Fallback for space-delimited languages (EN, VI, ID, TL, spaced TH)
  const spaceCandidates: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === ' ' && i >= text.length * 0.28 && i <= text.length * 0.74) {
      spaceCandidates.push(i);
    }
  }
  if (spaceCandidates.length > 0) {
    spaceCandidates.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    const best = spaceCandidates[0];
    const left = text.slice(0, best).trim();
    const right = text.slice(best).trim();
    if (left && right) return [left, right];
  }

  // Final fallback for unspaced Thai / CJK strings without punctuation
  const chars = Array.from(text);
  const half = Math.ceil(chars.length / 2);
  return [chars.slice(0, half).join('').trim(), chars.slice(half).join('').trim()].filter(Boolean);
}

/**
 * Estimates spoken weight of a clause so CJK / Thai characters and Latin words balance naturally.
 */
function measureSpokenWeight(text: string): number {
  const cleaned = text.replace(/[\s，,、；;！!？?。\.·'"()（）]/g, '');
  if (!cleaned) return 1;
  let weight = 0;
  for (const ch of cleaned) {
    const code = ch.codePointAt(0) ?? 0;
    // CJK ideographs and Thai glyphs take more time per character than Latin letters
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x0e00 && code <= 0x0e7f)
    ) {
      weight += 2.2;
    } else if (code >= 0x30 && code <= 0x39) {
      weight += 1.8;
    } else {
      weight += 1.0;
    }
  }
  return Math.max(1, weight);
}

/**
 * Builds the unified audio-driven timeline shared across Canvas visuals,
 * 1.0x Web Audio voice scheduling, on-screen CC subtitles, and exported .srt files.
 *
 * - Never speeds up or truncates any voice clip.
 * - Snaps 2-clause subtitle transitions directly onto detected real speech pause valleys.
 */
export function buildPromoDynamicTimeline(
  scripts: FiveSceneScripts,
  analyses?: (SceneSpeechAnalysis | null)[]
): PromoDynamicTimeline {
  const scenes: DynamicPromoSceneSlot[] = [];
  const ccCues: TimedCcCue[] = [];
  let cursor = 0;
  let cueIndex = 1;

  for (let i = 0; i < 5; i += 1) {
    const analysis = analyses?.[i] ?? null;
    const leadIn = i === 0 ? 0.16 : 0.18;
    // Clean breathing pause between scenes; extra QR code scan hold on Scene 5
    const tailGap = i === 4 ? 0.72 : 0.34;

    let startSec: number;
    let endSec: number;
    let voiceStartSec: number;
    let voiceEndSec: number;
    let audioTrimStartSec = 0;
    let audioTrimDurationSec = 0;
    let hasRealVoice = false;

    if (analysis && analysis.activeDurationSec > 0.25) {
      hasRealVoice = true;
      audioTrimStartSec = analysis.trimStartSec;
      audioTrimDurationSec = analysis.activeDurationSec;
      startSec = cursor;
      voiceStartSec = startSec + leadIn;
      voiceEndSec = voiceStartSec + audioTrimDurationSec;
      const minSceneDur = i === 0 ? 2.8 : 3.2;
      const durationSec = Math.max(minSceneDur, leadIn + audioTrimDurationSec + tailGap);
      endSec = startSec + durationSec;
    } else {
      const fallbackDur = FALLBACK_SCENE_DURATIONS[i];
      startSec = cursor;
      endSec = startSec + fallbackDur;
      voiceStartSec = startSec + leadIn;
      voiceEndSec = Math.max(voiceStartSec + 0.6, endSec - tailGap);
    }

    const slot: DynamicPromoSceneSlot = {
      index: i,
      shortTitle: SCENE_SHORT_TITLES[i],
      label: buildSceneSlotLabel(i, startSec, endSec),
      startSec,
      endSec,
      durationSec: endSec - startSec,
      voiceStartSec,
      voiceEndSec,
      audioTrimStartSec,
      audioTrimDurationSec,
      hasRealVoice,
    };
    scenes.push(slot);
    cursor = endSec;

    // Build speech-aligned CC cues for this scene
    const parts = splitNarrationIntoTwoCues(scripts[i] || '');
    if (parts.length === 0) continue;

    const spokenDur = Math.max(0.5, voiceEndSec - voiceStartSec);
    // Keep subtitle visible slightly past final consonant for comfortable reading without spilling into next scene
    const cueFinalEnd = Math.min(endSec - 0.04, voiceEndSec + 0.12);

    if (parts.length === 1) {
      ccCues.push({
        index: cueIndex++,
        sceneIndex: i,
        startSec: voiceStartSec,
        endSec: cueFinalEnd,
        text: parts[0],
      });
      continue;
    }

    const w0 = measureSpokenWeight(parts[0]);
    const w1 = measureSpokenWeight(parts[1]);
    const expectedRatio = Math.max(0.3, Math.min(0.7, w0 / (w0 + w1)));
    let splitOffsetFromVoiceStart = spokenDur * expectedRatio;

    // Snap clause boundary onto the clearest detected speech pause valley near expectedRatio
    if (hasRealVoice && analysis && analysis.pauses.length > 0) {
      let bestScore = -Infinity;
      let bestRelOffset: number | null = null;

      for (const pause of analysis.pauses) {
        const offsetFromTrimStart = pause.timeSec - analysis.trimStartSec;
        const ratio = offsetFromTrimStart / Math.max(0.25, analysis.activeDurationSec);
        const distance = Math.abs(ratio - expectedRatio);
        if (distance > 0.2) continue;

        // Reward deep, clear breathing pauses closest to the clause punctuation ratio
        const durationBonus = Math.min(1.4, pause.durationSec / 0.14);
        const score = pause.depth * 1.15 + durationBonus * 0.75 - distance * 2.2;
        if (score > bestScore) {
          bestScore = score;
          bestRelOffset = offsetFromTrimStart;
        }
      }

      if (bestRelOffset !== null && bestRelOffset > 0.45 && bestRelOffset < spokenDur - 0.45) {
        splitOffsetFromVoiceStart = bestRelOffset;
      }
    }

    const splitTimelineSec = voiceStartSec + splitOffsetFromVoiceStart;
    ccCues.push({
      index: cueIndex++,
      sceneIndex: i,
      startSec: voiceStartSec,
      endSec: Math.max(voiceStartSec + 0.3, splitTimelineSec - 0.03),
      text: parts[0],
    });
    ccCues.push({
      index: cueIndex++,
      sceneIndex: i,
      startSec: splitTimelineSec,
      endSec: cueFinalEnd,
      text: parts[1],
    });
  }

  return {
    scenes,
    ccCues,
    totalDurationSec: Math.max(10, cursor),
  };
}

/**
 * Convenience helper returning timed CC cues (using real waveform analyses whenever provided).
 */
export function buildTimedCcCues(
  scripts: FiveSceneScripts,
  analyses?: (SceneSpeechAnalysis | null)[]
): TimedCcCue[] {
  return buildPromoDynamicTimeline(scripts, analyses).ccCues;
}

export function getActiveCcCue(cues: TimedCcCue[], tSec: number): TimedCcCue | null {
  for (const cue of cues) {
    if (tSec >= cue.startSec && tSec <= cue.endSec + 0.03) {
      return cue;
    }
  }
  return null;
}

function formatSrtTimestamp(sec: number): string {
  const clamped = Math.max(0, sec);
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const mmm = String(Math.min(999, ms)).padStart(3, '0');
  return `${hh}:${mm}:${ss},${mmm}`;
}

/**
 * Generates standard SubRip (.srt) subtitle file content from already-synchronized CC cues.
 */
export function buildPromoSrtFromCues(cues: TimedCcCue[]): string {
  return (
    cues
      .map(
        (cue, i) =>
          `${i + 1}\r\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\r\n${cue.text}\r\n`
      )
      .join('\r\n') + '\r\n'
  );
}

/**
 * Generates standard SubRip (.srt) subtitle file content compatible with YouTube Studio, TikTok & Premiere.
 */
export function buildPromoSrtContent(
  scripts: FiveSceneScripts,
  analyses?: (SceneSpeechAnalysis | null)[]
): string {
  return buildPromoSrtFromCues(buildTimedCcCues(scripts, analyses));
}

/**
 * Resolves the bundled static promo audio URL respecting Vite base path (works on root and GitHub Pages subpaths).
 */
export function getBundledPromoAudioUrl(lang: LangCode, sceneIndex: number): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}promo-audio/${lang}/scene-${sceneIndex}.mp3`;
}
