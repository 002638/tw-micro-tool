import QRCode from 'qrcode';
import {
  normalizePromoSiteUrl,
  PROMO_VISUAL_COPY,
  stripProtocolForDisplay,
} from '../data/promoKitData';
import { LangCode } from '../i18n/types';
import { encodeCode39 } from './code39';

export const PROMO_VIDEO_WIDTH = 1080;
export const PROMO_VIDEO_HEIGHT = 1920;
export const PROMO_VIDEO_DURATION_SEC = 30;
export const PROMO_VIDEO_FPS = 30;

export interface PromoVideoSceneMeta {
  index: number;
  startSec: number;
  endSec: number;
  label: string;
}

export const PROMO_VIDEO_SCENES: PromoVideoSceneMeta[] = [
  { index: 0, startSec: 0, endSec: 4, label: '00:00–00:04 · 開場鉤子' },
  { index: 1, startSec: 4, endSec: 10, label: '00:04–00:10 · 分帳 & 多國匯率' },
  { index: 2, startSec: 10, endSec: 16, label: '00:10–00:16 · 台斤換算 & 電費/OT' },
  { index: 3, startSec: 16, endSec: 23, label: '00:16–00:23 · 載具條碼 & 1955 大字卡' },
  { index: 4, startSec: 23, endSec: 30, label: '00:23–00:30 · 桌面離線 & QR 掃碼' },
];

const DISPLAY_FONT = '"Zen Maru Gothic", "Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const BODY_FONT = '"Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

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
  enter: number
) {
  const W = PROMO_VIDEO_WIDTH;
  const offsetY = (1 - easeOutCubic(enter)) * 42;

  ctx.save();
  ctx.globalAlpha = clamp01(enter * 1.4);

  // Top progress pill tag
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

  // Bottom Subtitle Bar (clean high-contrast caption safe above TikTok/Reels controls)
  const capY = 1656;
  drawCard(ctx, 72, capY, W - 144, 144, 28, '#FFFFFF', '#EFE9E0', 3);
  ctx.font = `800 32px ${BODY_FONT}`;
  ctx.fillStyle = '#2D3142';
  const capLines = wrapText(ctx, caption, W - 210, 2);
  const startY = capLines.length === 1 ? capY + 72 : capY + 50;
  capLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * 44);
  });

  ctx.restore();
}

/**
 * Draws any timestamp `tSec` (0..30) of the 9:16 30-second promotional tutorial video onto `ctx`.
 */
export function drawPromoVideoFrame(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  lang: LangCode,
  siteUrl: string,
  qrCanvas: HTMLCanvasElement | null
): void {
  const W = PROMO_VIDEO_WIDTH;
  const H = PROMO_VIDEO_HEIGHT;
  const copy = PROMO_VISUAL_COPY[lang];
  const displayUrl = stripProtocolForDisplay(siteUrl);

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

  // Top timeline progress bar (clean 5-segment TikTok-style story indicator)
  const segGap = 12;
  const barW = W - 96;
  const segW = (barW - segGap * 4) / 5;
  PROMO_VIDEO_SCENES.forEach((scene, i) => {
    const sx = 48 + i * (segW + segGap);
    roundRect(ctx, sx, 46, segW, 10, 5);
    ctx.fillStyle = 'rgba(45, 49, 66, 0.12)';
    ctx.fill();

    const fillRatio = clamp01((tSec - scene.startSec) / (scene.endSec - scene.startSec));
    if (fillRatio > 0) {
      roundRect(ctx, sx, 46, Math.max(10, segW * fillRatio), 10, 5);
      ctx.fillStyle = i === 3 ? '#FF5964' : i % 2 === 0 ? '#FF8A80' : '#4ECDC4';
      ctx.fill();
    }
  });

  // =========================================================================
  // SCENE 1 (0.0s - 4.0s): HOOK — Playful Pastel Bento Pop-in
  // =========================================================================
  if (tSec < 4) {
    const local = tSec;
    const pop = easeOutBack(clamp01(local / 0.7));
    const fade = easeOutCubic(clamp01((local - 0.15) / 0.6));

    // Big Hero Bento Badge
    ctx.save();
    ctx.translate(W / 2, 390);
    ctx.scale(pop, pop);
    drawCard(ctx, -118, -118, 236, 236, 56, '#FFF0EE', '#FFD6D2', 6);
    ctx.font = '126px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍱', 0, 8);
    ctx.restore();

    // Hook Headlines
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `800 44px ${BODY_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText(copy.videoHookTop, W / 2, 595);

    ctx.font = `800 72px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#2D3142';
    const hookLines = wrapText(ctx, copy.videoHookMain, W - 120, 2);
    hookLines.forEach((l, i) => ctx.fillText(l, W / 2, 692 + i * 88));

    ctx.font = `700 34px ${BODY_FONT}`;
    ctx.fillStyle = '#6B7280';
    const subLines = wrapText(ctx, copy.videoHookSub, W - 130, 2);
    subLines.forEach((l, i) => ctx.fillText(l, W / 2, 870 + i * 48));

    // Animated 6 Bento Tool Preview Cards grid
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
      const delay = 0.45 + idx * 0.14;
      const itemAnim = easeOutBack(clamp01((local - delay) / 0.55));
      const cx = 104 + col * 452;
      const cy = 1020 + row * 196;

      ctx.save();
      ctx.globalAlpha = clamp01((local - delay) / 0.25);
      ctx.translate(cx + 210, cy + 82);
      ctx.scale(0.85 + 0.15 * itemAnim, 0.85 + 0.15 * itemAnim);
      drawCard(ctx, -210, -82, 420, 164, 30, '#FFFFFF', '#F0ECE6', 3);
      roundRect(ctx, -182, -48, 96, 96, 26);
      ctx.fillStyle = item.bg;
      ctx.fill();
      ctx.font = '50px sans-serif';
      ctx.fillText(item.emoji, -134, 4);
      ctx.textAlign = 'left';
      ctx.font = `800 34px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(item.label, -62, 2);
      ctx.textAlign = 'center';
      ctx.restore();
    });

    // Bottom 4 value strip
    ctx.font = `800 28px ${BODY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText(copy.freeBadges.join('  ·  '), W / 2, 1712);
    ctx.restore();
    return;
  }

  // =========================================================================
  // SCENE 2 (4.0s - 10.0s): Bill Splitter + Multi-Currency Remittance
  // =========================================================================
  if (tSec < 10) {
    const local = tSec - 4;
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene2Tag,
      copy.videoScene2Title,
      copy.videoScene2Caption,
      '#FFF0EE',
      '#D94E43',
      clamp01(local / 0.6)
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    // Animated Bill Splitter Card (Top half of phone)
    const billEnter = easeOutCubic(clamp01(local / 0.7));
    const countRatio = easeOutCubic(clamp01((local - 0.5) / 1.4));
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

    // Copy CTA button bounce at 2.2s
    const btnPress = local > 2.1 && local < 2.45 ? 0.95 : 1;
    ctx.save();
    ctx.translate(phone.ix + phone.iw / 2, phone.iy + 448);
    ctx.scale(btnPress, btnPress);
    roundRect(ctx, -(phone.iw - 112) / 2, -40, phone.iw - 112, 80, 40);
    ctx.fillStyle = local >= 2.3 ? '#147D75' : '#4ECDC4';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `800 28px ${BODY_FONT}`;
    ctx.fillStyle = local >= 2.3 ? '#FFFFFF' : '#173533';
    ctx.fillText(local >= 2.3 ? '✓ 已複製 LINE 收款訊息！' : '一鍵複製 LINE 收款訊息 + 圖卡', 0, 2);
    ctx.restore();

    // Animated Multi-Currency Remittance Card (Bottom half slides in at 2.4s)
    const fxEnter = easeOutBack(clamp01((local - 2.3) / 0.75));
    const fxY = phone.iy + 610 + (1 - fxEnter) * 140;
    ctx.save();
    ctx.globalAlpha = clamp01((local - 2.2) / 0.4);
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
    return;
  }

  // =========================================================================
  // SCENE 3 (10.0s - 16.0s): Taiwan Converter + Electricity & Overtime
  // =========================================================================
  if (tSec < 16) {
    const local = tSec - 10;
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene3Tag,
      copy.videoScene3Title,
      copy.videoScene3Caption,
      '#E9FAF8',
      '#147D75',
      clamp01(local / 0.6)
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    // Card 1: Taiwan Life Converter
    const c1 = easeOutCubic(clamp01(local / 0.65));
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

    // Card 2: Rent Electricity
    const c2 = easeOutCubic(clamp01((local - 1.4) / 0.7));
    ctx.save();
    ctx.globalAlpha = clamp01((local - 1.3) / 0.4);
    const y2 = phone.iy + 492 + (1 - c2) * 50;
    drawCard(ctx, phone.ix + 32, y2, phone.iw - 64, 306, 32, '#FFFFFF', '#FFD6D2', 3);
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText('⚡ 租屋電費 vs 台電級距', phone.ix + 64, y2 + 54);

    // Animated comparison bars
    const barProgress = easeOutCubic(clamp01((local - 1.9) / 1.1));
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

    // Card 3: Overtime Pay
    const c3 = easeOutBack(clamp01((local - 2.9) / 0.7));
    ctx.save();
    ctx.globalAlpha = clamp01((local - 2.8) / 0.4);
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
    return;
  }

  // =========================================================================
  // SCENE 4 (16.0s - 23.0s): E-Invoice Barcode + 1955 Full-Screen Big Card
  // =========================================================================
  if (tSec < 23) {
    const local = tSec - 16;
    drawSceneHeaderAndSubtitle(
      ctx,
      copy.videoScene4Tag,
      copy.videoScene4Title,
      copy.videoScene4Caption,
      '#FFECEE',
      '#C62834',
      clamp01(local / 0.6)
    );

    const phone = drawPhoneShell(ctx, 136, 366, 808, 1230);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 44);
    ctx.clip();

    // Top half: Pure White High-Contrast Code 39 Barcode with Animated Scanner Laser
    const barEnter = easeOutCubic(clamp01(local / 0.65));
    drawCard(ctx, phone.ix + 32, phone.iy + 68 + (1 - barEnter) * 40, phone.iw - 64, 420, 32, '#FFFFFF', '#4ECDC4', 4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText('📱 雲端發票載具條碼卡', phone.ix + 64, phone.iy + 124);

    // Pure white scanner zone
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

    // Smooth scanner beam sweep across barcode
    const beamPos = (Math.sin(local * 2.8) + 1) / 2;
    const beamY = phone.iy + 206 + beamPos * 124;
    ctx.fillStyle = 'rgba(255, 89, 100, 0.72)';
    ctx.fillRect(phone.ix + 78, beamY, phone.iw - 156, 5);

    ctx.textAlign = 'center';
    ctx.font = `800 36px ${MONO_FONT}`;
    ctx.fillStyle = '#111827';
    ctx.fillText(code, phone.ix + phone.iw / 2, phone.iy + 388);

    // Bottom half: 1955 Hotlines + Full-Screen High-Contrast Bilingual Big Card
    const cardEnter = easeOutBack(clamp01((local - 1.8) / 0.75));
    const cardY = phone.iy + 518 + (1 - cardEnter) * 100;
    ctx.save();
    ctx.globalAlpha = clamp01((local - 1.7) / 0.4);
    drawCard(ctx, phone.ix + 32, cardY, phone.iw - 64, 616, 36, '#2D3142', '#FF5964', 5);

    // Hotline pills row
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

    // Switch between 2 real cards halfway through scene 4!
    const showSecondCard = local > 4.2;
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
    return;
  }

  // =========================================================================
  // SCENE 5 (23.0s - 30.0s): PWA Offline + Real Scannable QR Code + CTA
  // =========================================================================
  const local = tSec - 23;
  const pop = easeOutBack(clamp01(local / 0.75));
  const qrPop = easeOutBack(clamp01((local - 0.35) / 0.75));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top Bento Icon + Headline
  ctx.save();
  ctx.translate(W / 2, 230);
  ctx.scale(pop, pop);
  drawCard(ctx, -78, -78, 156, 156, 38, '#E9FAF8', '#4ECDC4', 5);
  ctx.font = '82px sans-serif';
  ctx.fillText('🍱', 0, 6);
  ctx.restore();

  ctx.font = `800 60px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#2D3142';
  const endTitleLines = wrapText(ctx, copy.videoScene5Title, W - 120, 2);
  endTitleLines.forEach((l, i) => ctx.fillText(l, W / 2, 396 + i * 74));

  ctx.font = `700 32px ${BODY_FONT}`;
  ctx.fillStyle = '#6B7280';
  ctx.fillText(copy.videoScene5Sub, W / 2, 554);

  // Real Scannable QR Code Center Card
  ctx.save();
  ctx.translate(W / 2, 956);
  ctx.scale(qrPop, qrPop);
  drawCard(ctx, -290, -290, 580, 580, 48, '#FFFFFF', '#4ECDC4', 6);
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, -220, -220, 440, 440);
  }
  ctx.restore();

  // Prominent URL Pill
  drawCard(ctx, 96, 1320, W - 192, 108, 54, '#FFFFFF', '#FF8A80', 4);
  ctx.font = `800 34px ${MONO_FONT}`;
  ctx.fillStyle = '#D94E43';
  ctx.fillText(displayUrl, W / 2, 1375);

  // CTA Button Banner
  const ctaBounce = 1 + Math.sin(local * 4.2) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 1536);
  ctx.scale(ctaBounce, ctaBounce);
  roundRect(ctx, -400, -56, 800, 112, 56);
  ctx.fillStyle = '#FF8A80';
  ctx.fill();
  ctx.font = `800 38px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(copy.videoScene5Cta, 0, 2);
  ctx.restore();

  // 6 Languages footer strip
  ctx.font = `700 28px ${BODY_FONT}`;
  ctx.fillStyle = '#147D75';
  ctx.fillText('繁體中文 · English · Tiếng Việt · Bahasa ID · Tagalog · ภาษาไทย', W / 2, 1696);
}

/**
 * Generates a gentle, copyright-free pastel kalimba-style arpeggio audio stream via Web Audio API.
 */
function createGentleBgmStream(durationSec: number): {
  stream: MediaStream;
  stop: () => void;
} | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const audioCtx = new AudioCtx();
    const dest = audioCtx.createMediaStreamDestination();
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.14;
    masterGain.connect(dest);

    // Warm Cmaj7 -> Fmaj7 -> G6 -> Am7 upbeat pastel chord progression
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [349.23, 440.0, 523.25, 659.25],
      [392.0, 493.88, 587.33, 659.25],
      [220.0, 329.63, 392.0, 523.25],
    ];

    const stepSec = 0.375; // 160 eighth-note bpm gentle lofi bounce
    const totalSteps = Math.ceil(durationSec / stepSec);
    const startTime = audioCtx.currentTime + 0.05;

    for (let i = 0; i < totalSteps; i += 1) {
      const chord = chords[Math.floor(i / 8) % chords.length];
      const freq = chord[i % chord.length];
      const noteTime = startTime + i * stepSec;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = i % 4 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.45, noteTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + stepSec * 1.4);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(noteTime);
      osc.stop(noteTime + stepSec * 1.5);
    }

    return {
      stream: dest.stream,
      stop: () => {
        try {
          void audioCtx.close();
        } catch {
          // Ignore close errors
        }
      },
    };
  } catch {
    return null;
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
  withMusic: boolean;
  onProgress: (progressRatio: number, currentSec: number) => void;
  signal?: AbortSignal;
}

export interface RecordPromoVideoResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
}

/**
 * Records a full 1080x1920 @ 30fps, 30-second promotional tutorial video locally in the browser.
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

  // Draw initial frame before starting captureStream
  drawPromoVideoFrame(ctx, 0, options.lang, options.siteUrl, qrCanvas);

  const videoStream = canvas.captureStream(PROMO_VIDEO_FPS);
  const bgm = options.withMusic ? createGentleBgmStream(PROMO_VIDEO_DURATION_SEC + 0.5) : null;

  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((track) => combinedStream.addTrack(track));
  if (bgm) {
    bgm.stream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));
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

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      combinedStream.getTracks().forEach((t) => t.stop());
      videoStream.getTracks().forEach((t) => t.stop());
      bgm?.stop();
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
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const tick = (nowMs: number) => {
      if (finished) return;
      const elapsedSec = (nowMs - startMs) / 1000;
      const clampedSec = Math.min(PROMO_VIDEO_DURATION_SEC, elapsedSec);

      drawPromoVideoFrame(ctx, clampedSec, options.lang, options.siteUrl, qrCanvas);
      options.onProgress(clampedSec / PROMO_VIDEO_DURATION_SEC, clampedSec);

      if (elapsedSec >= PROMO_VIDEO_DURATION_SEC) {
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
