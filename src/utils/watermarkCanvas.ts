export type WatermarkColorKey = 'black' | 'white' | 'red';

export interface WatermarkOptions {
  text: string;
  color: WatermarkColorKey;
  opacity: number; // 10 to 90 (%)
  fontSizeScale: number; // 16 to 60 (relative scale)
  angleDeg: number; // -60 to 60
  density: number; // 1 (sparse) to 5 (dense)
}

export interface WatermarkPreset {
  id: string;
  label: string;
  text: string;
}

export const TAIWAN_WATERMARK_PRESETS: WatermarkPreset[] = [
  {
    id: 'wm-rent',
    label: '租屋簽約 / Rental',
    text: '僅供租屋簽約使用 For Rental Only',
  },
  {
    id: 'wm-arc',
    label: '居留證 ARC / 申辦',
    text: '僅供居留證/業務申辦 For ARC Application Only',
  },
  {
    id: 'wm-bank',
    label: '銀行開戶 / Bank',
    text: '僅供銀行開戶審核 For Bank Account Only',
  },
  {
    id: 'wm-telecom',
    label: '電信門號 / SIM',
    text: '僅供電信門號申辦 For SIM Registration Only',
  },
  {
    id: 'wm-hr',
    label: '公司報到 / HR',
    text: '僅供公司報到建檔 For Employment HR Only',
  },
];

export const WATERMARK_COLOR_MAP: Record<
  WatermarkColorKey,
  { label: string; rgb: string; swatchClass: string }
> = {
  black: {
    label: '深黑',
    rgb: '17, 24, 39',
    swatchClass: 'bg-[#111827]',
  },
  white: {
    label: '純白',
    rgb: '255, 255, 255',
    swatchClass: 'bg-white border border-[#CFDAD7]',
  },
  red: {
    label: '警示紅',
    rgb: '220, 38, 38',
    swatchClass: 'bg-[#DC2626]',
  },
};

export function getTodayTaiwanDateLabel(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}/${m}/${d}`;
}

/**
 * Computes safe high-resolution canvas dimensions (capped at maxEdge to prevent mobile Safari OOM).
 */
export function computeSafeCanvasDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxEdge = 2200
): { width: number; height: number } {
  const w = Math.max(1, Math.round(naturalWidth));
  const h = Math.max(1, Math.round(naturalHeight));
  const longest = Math.max(w, h);
  if (longest <= maxEdge) {
    return { width: w, height: h };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/**
 * Draws the source image and tiled diagonal watermark onto an HTML5 Canvas.
 */
export function renderWatermarkedCanvas(
  canvas: HTMLCanvasElement,
  sourceImage: HTMLImageElement,
  options: WatermarkOptions
): void {
  const { width, height } = computeSafeCanvasDimensions(
    sourceImage.naturalWidth || sourceImage.width,
    sourceImage.naturalHeight || sourceImage.height
  );

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(sourceImage, 0, 0, width, height);

  const text = options.text.trim();
  if (!text) return;

  const baseSize = Math.min(width, height);
  // Map fontSizeScale (16..60) proportionally to canvas dimensions
  const fontPx = Math.max(14, Math.round((baseSize * options.fontSizeScale) / 620));

  const clampedOpacity = Math.min(0.95, Math.max(0.05, options.opacity / 100));
  const colorRgb = WATERMARK_COLOR_MAP[options.color].rgb;

  ctx.save();
  ctx.font = `600 ${fontPx}px "Noto Sans TC", "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = `rgba(${colorRgb}, ${clampedOpacity})`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(text);
  const textWidth = Math.max(fontPx * 2, metrics.width);

  // Density 1 (sparse) to 5 (very dense)
  const clampedDensity = Math.min(5, Math.max(1, Math.round(options.density)));
  const gapMultiplierX = [1.85, 1.5, 1.25, 1.08, 0.92][clampedDensity - 1];
  const gapMultiplierY = [5.2, 4.0, 3.0, 2.25, 1.65][clampedDensity - 1];

  const stepX = Math.max(fontPx * 3, textWidth * gapMultiplierX + fontPx * 1.4);
  const stepY = Math.max(fontPx * 1.8, fontPx * gapMultiplierY);

  const diagonal = Math.hypot(width, height);
  const angleRad = (options.angleDeg * Math.PI) / 180;

  ctx.translate(width / 2, height / 2);
  ctx.rotate(angleRad);

  const halfBound = diagonal * 0.75;
  let rowIndex = 0;

  for (let y = -halfBound; y <= halfBound; y += stepY) {
    const rowOffset = rowIndex % 2 === 1 ? stepX * 0.5 : 0;
    for (let x = -halfBound - stepX; x <= halfBound + stepX; x += stepX) {
      ctx.fillText(text, x + rowOffset, y);
    }
    rowIndex += 1;
  }

  ctx.restore();
}

/**
 * Generates a synthetic sample ID card image purely on local canvas so users can test controls before uploading.
 */
export function createSampleIdDataUrl(): string {
  const offscreen = document.createElement('canvas');
  offscreen.width = 1200;
  offscreen.height = 760;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return '';

  // Clean light warm-mint synthetic card background
  const grad = ctx.createLinearGradient(0, 0, 1200, 760);
  grad.addColorStop(0, '#F5F7F6');
  grad.addColorStop(1, '#E6EEEC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 760);

  // Outer card frame
  ctx.strokeStyle = '#BFD0CD';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 1152, 712);

  // Header band
  ctx.fillStyle = '#0F4C5C';
  ctx.fillRect(24, 24, 1152, 104);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 40px "Noto Sans TC", sans-serif';
  ctx.fillText('示範證件樣張（僅供預覽浮水印效果）', 64, 90);

  // Photo box placeholder
  ctx.fillStyle = '#D5E1DF';
  ctx.fillRect(830, 180, 270, 340);
  ctx.strokeStyle = '#9DB5B1';
  ctx.lineWidth = 2;
  ctx.strokeRect(830, 180, 270, 340);

  ctx.fillStyle = '#51686D';
  ctx.font = '600 28px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('證件照片區', 965, 355);

  // Sample fields
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1E3A40';
  ctx.font = '600 30px "Noto Sans TC", sans-serif';
  ctx.fillText('姓名：王小明（範例）', 72, 240);
  ctx.fillText('證號：A123456789（範例）', 72, 320);
  ctx.fillText('出生日期：民國 80 年 01 月 01 日', 72, 400);
  ctx.fillText('發證地點：臺北市（純本地端合成樣張）', 72, 480);

  ctx.fillStyle = '#5B7479';
  ctx.font = '400 24px "Noto Sans TC", sans-serif';
  ctx.fillText('提示：請點擊下方「選擇相簿圖片」或「手機直接拍照」替換為您的實際證件', 72, 640);

  return offscreen.toDataURL('image/png');
}
