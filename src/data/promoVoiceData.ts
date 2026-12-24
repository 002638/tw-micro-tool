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
  label: string;
}

export const PROMO_SCENE_SLOTS: PromoSceneTimeSlot[] = [
  { index: 0, startSec: 0, endSec: 4, label: '00:00–00:04 · 開場鉤子' },
  { index: 1, startSec: 4, endSec: 10, label: '00:04–00:10 · 分帳 & 多國匯率' },
  { index: 2, startSec: 10, endSec: 16, label: '00:10–00:16 · 台斤換算 & 電費/OT' },
  { index: 3, startSec: 16, endSec: 23, label: '00:16–00:23 · 載具條碼 & 1955 大字卡' },
  { index: 4, startSec: 23, endSec: 30, label: '00:23–00:30 · 桌面離線 & QR 掃碼' },
];

export type FiveSceneScripts = [string, string, string, string, string];

/**
 * Default 6-language sweet female narration scripts carefully paced to fit each scene:
 * Scene 1: 4s | Scene 2: 6s | Scene 3: 6s | Scene 4: 7s | Scene 5: 7s
 */
export const DEFAULT_PROMO_VOICE_SCRIPTS: Record<LangCode, FiveSceneScripts> = {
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

export interface TimedCcCue {
  index: number;
  sceneIndex: number;
  startSec: number;
  endSec: number;
  text: string;
}

/**
 * Splits a single scene's narration text cleanly into 2 balanced CC subtitle lines
 * based on natural punctuation boundaries (works for CJK, Latin, Vietnamese, Thai).
 */
function splitNarrationIntoTwoCues(rawText: string): string[] {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) return [];
  if (text.length <= 24) return [text];

  // Try splitting near the middle on natural punctuation marks first
  const punctuationPattern = /[，,、；;！!？?。\.·]/g;
  const splitCandidates: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = punctuationPattern.exec(text)) !== null) {
    const pos = match.index + 1;
    if (pos >= text.length * 0.28 && pos <= text.length * 0.74) {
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
    if (text[i] === ' ' && i >= text.length * 0.3 && i <= text.length * 0.72) {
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
 * Generates synchronized timed CC cues across the 30-second timeline from the 5 scene scripts.
 */
export function buildTimedCcCues(scripts: FiveSceneScripts): TimedCcCue[] {
  const cues: TimedCcCue[] = [];
  let cueIndex = 1;

  PROMO_SCENE_SLOTS.forEach((slot, sceneIdx) => {
    const text = scripts[sceneIdx] || '';
    const parts = splitNarrationIntoTwoCues(text);
    if (parts.length === 0) return;

    const leadIn = 0.15;
    const tailPad = 0.18;
    const usableStart = slot.startSec + leadIn;
    const usableEnd = Math.max(usableStart + 0.5, slot.endSec - tailPad);
    const usableDur = usableEnd - usableStart;

    if (parts.length === 1) {
      cues.push({
        index: cueIndex++,
        sceneIndex: sceneIdx,
        startSec: usableStart,
        endSec: usableEnd,
        text: parts[0],
      });
      return;
    }

    // Proportional duration split by character weight
    const totalLen = Math.max(1, parts[0].length + parts[1].length);
    const ratio0 = Math.max(0.35, Math.min(0.65, parts[0].length / totalLen));
    const midSec = usableStart + usableDur * ratio0;

    cues.push({
      index: cueIndex++,
      sceneIndex: sceneIdx,
      startSec: usableStart,
      endSec: midSec - 0.04,
      text: parts[0],
    });
    cues.push({
      index: cueIndex++,
      sceneIndex: sceneIdx,
      startSec: midSec,
      endSec: usableEnd,
      text: parts[1],
    });
  });

  return cues;
}

export function getActiveCcCue(cues: TimedCcCue[], tSec: number): TimedCcCue | null {
  for (const cue of cues) {
    if (tSec >= cue.startSec && tSec <= cue.endSec + 0.05) {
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
 * Generates standard SubRip (.srt) subtitle file content compatible with YouTube Studio, TikTok & Premiere.
 */
export function buildPromoSrtContent(scripts: FiveSceneScripts): string {
  const cues = buildTimedCcCues(scripts);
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
 * Resolves the bundled static promo audio URL respecting Vite base path (works on root and GitHub Pages subpaths).
 */
export function getBundledPromoAudioUrl(lang: LangCode, sceneIndex: number): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}promo-audio/${lang}/scene-${sceneIndex}.mp3`;
}
