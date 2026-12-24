import QRCode from 'qrcode';
import {
  normalizePromoSiteUrl,
  PROMO_VISUAL_COPY,
  stripProtocolForDisplay,
} from '../data/promoKitData';
import { LangCode } from '../i18n/types';
import { encodeCode39 } from './code39';

export type PromoGraphicId =
  | 'slide-1-overview'
  | 'slide-2-finance'
  | 'slide-3-emergency'
  | 'slide-4-daily'
  | 'poster-a6-qr';

export interface PromoGraphicSpec {
  id: PromoGraphicId;
  label: string;
  dimensionsLabel: string;
  width: number;
  height: number;
  filenamePrefix: string;
}

export const PROMO_GRAPHIC_SPECS: PromoGraphicSpec[] = [
  {
    id: 'slide-1-overview',
    label: '輪播圖 01｜12 大工具首頁實機便當盒',
    dimensionsLabel: '1080 × 1080 px (1:1)',
    width: 1080,
    height: 1080,
    filenamePrefix: 'tw-micro-tool-slide1-overview',
  },
  {
    id: 'slide-2-finance',
    label: '輪播圖 02｜聚餐分帳・多國匯率・租屋電費',
    dimensionsLabel: '1080 × 1080 px (1:1)',
    width: 1080,
    height: 1080,
    filenamePrefix: 'tw-micro-tool-slide2-finance',
  },
  {
    id: 'slide-3-emergency',
    label: '輪播圖 03｜1955 急難熱線與雙語大字溝通卡',
    dimensionsLabel: '1080 × 1080 px (1:1)',
    width: 1080,
    height: 1080,
    filenamePrefix: 'tw-micro-tool-slide3-emergency',
  },
  {
    id: 'slide-4-daily',
    label: '輪播圖 04｜發票載具條碼與台斤坪數民國年換算',
    dimensionsLabel: '1080 × 1080 px (1:1)',
    width: 1080,
    height: 1080,
    filenamePrefix: 'tw-micro-tool-slide4-daily',
  },
  {
    id: 'poster-a6-qr',
    label: '實體列印海報｜六國語言 A6 掃碼小立牌',
    dimensionsLabel: '1240 × 1748 px (A6 300DPI)',
    width: 1240,
    height: 1748,
    filenamePrefix: 'tw-micro-tool-a6-qr-poster',
  },
];

const DISPLAY_FONT = '"Zen Maru Gothic", "Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const BODY_FONT = '"Nunito", "Noto Sans TC", "Noto Sans Thai", sans-serif';
const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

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

function drawShadowCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  borderColor = '#EFE9E0',
  borderWidth = 3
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
  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';

  for (const ch of chars) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current.trim());
      current = ch === ' ' ? '' : ch;
      if (lines.length === maxLines - 1) {
        // Fill remaining line and break with ellipsis if needed
        continue;
      }
    } else {
      current = test;
    }
  }
  if (current.trim()) lines.push(current.trim());

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

function drawPhoneFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): { ix: number; iy: number; iw: number; ih: number } {
  // Outer soft charcoal shell
  ctx.save();
  ctx.shadowColor = 'rgba(45, 49, 66, 0.16)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  roundRect(ctx, x, y, w, h, 46);
  ctx.fillStyle = '#2D3142';
  ctx.fill();
  ctx.restore();

  // Inner creamy oat screen
  const bezel = 14;
  const ix = x + bezel;
  const iy = y + bezel;
  const iw = w - bezel * 2;
  const ih = h - bezel * 2;

  roundRect(ctx, ix, iy, iw, ih, 34);
  ctx.fillStyle = '#FAF8F5';
  ctx.fill();

  // Subtle top speaker notch
  roundRect(ctx, x + w / 2 - 48, iy + 10, 96, 14, 7);
  ctx.fillStyle = '#2D3142';
  ctx.fill();

  return { ix, iy, iw, ih };
}

function drawSlideHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  kicker: string,
  headline: string,
  sub: string,
  accentBg: string,
  accentText: string,
  displayUrl: string
) {
  // Background Creamy Oat
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative pastel corner circles (clean, flat, tasteful)
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = accentBg;
  ctx.beginPath();
  ctx.arc(W - 90, 90, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(90, H - 80, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top brand kicker text (clean typography, no badge sandwich)
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `800 24px ${BODY_FONT}`;
  ctx.fillStyle = accentText;
  ctx.fillText(kicker, 64, 54);

  // Headline
  ctx.font = `800 44px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#2D3142';
  const headLines = wrapLines(ctx, headline, W - 128, 2);
  headLines.forEach((line, i) => {
    ctx.fillText(line, 64, 96 + i * 54);
  });

  // Subheadline
  const subY = 96 + headLines.length * 54 + 8;
  ctx.font = `600 23px ${BODY_FONT}`;
  ctx.fillStyle = '#6B7280';
  const subLines = wrapLines(ctx, sub, W - 128, 2);
  subLines.forEach((line, i) => {
    ctx.fillText(line, 64, subY + i * 32);
  });

  // Bottom bar with clean URL
  ctx.beginPath();
  ctx.moveTo(64, H - 84);
  ctx.lineTo(W - 64, H - 84);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E8E2D8';
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = `800 21px ${BODY_FONT}`;
  ctx.fillStyle = '#2D3142';
  ctx.fillText('🍱 台灣日常生活微工具', 64, H - 46);

  ctx.textAlign = 'right';
  ctx.font = `700 20px ${MONO_FONT}`;
  ctx.fillStyle = accentText;
  ctx.fillText(displayUrl, W - 64, H - 46);
  ctx.textAlign = 'left';
}

async function generateQrCanvas(url: string, size: number): Promise<HTMLCanvasElement> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: size,
    margin: 2,
    color: {
      dark: '#2D3142',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
  return qrCanvas;
}

/**
 * Renders one of the 5 studio-grade promotional PNG graphics locally on HTML5 Canvas.
 */
export async function renderPromoGraphicDataUrl(
  id: PromoGraphicId,
  lang: LangCode,
  siteUrl: string
): Promise<string> {
  const spec = PROMO_GRAPHIC_SPECS.find((s) => s.id === id) ?? PROMO_GRAPHIC_SPECS[0];
  const copy = PROMO_VISUAL_COPY[lang];
  const normalizedUrl = normalizePromoSiteUrl(siteUrl);
  const displayUrl = stripProtocolForDisplay(normalizedUrl);

  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const W = spec.width;
  const H = spec.height;

  if (id === 'slide-1-overview') {
    drawSlideHeaderAndFooter(
      ctx,
      W,
      H,
      `01 · ${copy.brandTitle}`,
      copy.slide1Headline,
      copy.slide1Sub,
      '#FF8A80',
      '#D94E43',
      displayUrl
    );

    // Center phone mockup showing realistic 12-tool Bento Home Hub
    const phone = drawPhoneFrame(ctx, 130, 274, 820, 686);
    ctx.save();
    roundRect(ctx, phone.ix, phone.iy, phone.iw, phone.ih, 34);
    ctx.clip();

    // App Header inside phone
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(phone.ix, phone.iy, phone.iw, 94);
    ctx.fillStyle = '#2D3142';
    ctx.font = `800 26px ${DISPLAY_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`🍱 ${copy.brandTitle}`, phone.ix + 28, phone.iy + 58);

    // Search bar mockup
    drawShadowCard(ctx, phone.ix + 24, phone.iy + 112, phone.iw - 48, 56, 18, '#FFFFFF', '#F0ECE6', 2);
    ctx.font = `600 20px ${BODY_FONT}`;
    ctx.fillStyle = '#9CA3AF';
    ctx.fillText('🔍 分帳 · 台斤 · 匯率 · 1955 · 載具條碼...', phone.ix + 48, phone.iy + 141);

    // 3x4 Bento Tool Tiles (all 12 real tools!)
    const tiles = [
      { emoji: '🧾', name: '聚餐分帳', bg: '#FFF0EE', border: '#FFD6D2' },
      { emoji: '💱', name: '多國匯率', bg: '#FFF8E1', border: '#FFE39A' },
      { emoji: '⚡', name: '租屋電費', bg: '#FFF0EE', border: '#FFD6D2' },
      { emoji: '💰', name: '薪資加班費', bg: '#FFF8E1', border: '#FFE39A' },
      { emoji: '⚖️', name: '生活萬用換算', bg: '#E9FAF8', border: '#B8EDE8' },
      { emoji: '📱', name: '發票載具卡', bg: '#EAF7FD', border: '#BDE3F7' },
      { emoji: '📅', name: '連假特休曆', bg: '#E9FAF8', border: '#B8EDE8' },
      { emoji: '🏦', name: '銀行代碼查', bg: '#EAF7FD', border: '#BDE3F7' },
      { emoji: '🛍️', name: '網購真實折', bg: '#FFF0EE', border: '#FFD6D2' },
      { emoji: '💬', name: '免加友傳訊', bg: '#E9FAF8', border: '#B8EDE8' },
      { emoji: '🆘', name: '1955 大字卡', bg: '#FFECEE', border: '#FFC2C7' },
      { emoji: '🛡️', name: '證件浮水印', bg: '#F3EEFD', border: '#D7C9FA' },
    ];

    const cols = 3;
    const gap = 16;
    const gridX = phone.ix + 24;
    const gridY = phone.iy + 188;
    const tileW = (phone.iw - 48 - gap * (cols - 1)) / cols;
    const tileH = 104;

    tiles.forEach((tile, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const tx = gridX + col * (tileW + gap);
      const ty = gridY + row * (tileH + gap);
      drawShadowCard(ctx, tx, ty, tileW, tileH, 20, '#FFFFFF', '#F0ECE6', 2);

      // Pastel icon badge
      roundRect(ctx, tx + 16, ty + 20, 56, 56, 16);
      ctx.fillStyle = tile.bg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tile.border;
      ctx.stroke();

      ctx.font = '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.emoji, tx + 44, ty + 49);

      ctx.textAlign = 'left';
      ctx.font = `800 21px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(tile.name, tx + 86, ty + 48);
    });

    ctx.restore();
  } else if (id === 'slide-2-finance') {
    drawSlideHeaderAndFooter(
      ctx,
      W,
      H,
      `02 · ${copy.videoScene2Tag}`,
      copy.slide2Headline,
      copy.slide2Sub,
      '#FFD166',
      '#D94E43',
      displayUrl
    );

    // Left Card: Bill Splitter real screen
    drawShadowCard(ctx, 64, 290, 464, 650, 28, '#FFFFFF', '#F0ECE6', 3);
    roundRect(ctx, 90, 316, 412, 86, 20);
    ctx.fillStyle = '#FF8A80';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 26px ${DISPLAY_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('🧾 聚餐團購一鍵分帳', 114, 359);

    roundRect(ctx, 90, 424, 412, 134, 22);
    ctx.fillStyle = '#FFF8E1';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFD166';
    ctx.stroke();

    ctx.fillStyle = '#9A6700';
    ctx.font = `700 20px ${BODY_FONT}`;
    ctx.fillText('每人應付（4 人均分）', 114, 458);
    ctx.fillStyle = '#D94E43';
    ctx.font = `800 54px ${MONO_FONT}`;
    ctx.fillText('NT$ 465', 114, 514);

    const rows = [
      ['餐點總計', 'NT$ 1,720'],
      ['外送運費 + 服務費', '+NT$ 140'],
      ['收款方式', '822 中國信託'],
      ['一鍵輸出', 'LINE 收款訊息 + 圖卡'],
    ];
    rows.forEach(([l, v], idx) => {
      const ry = 594 + idx * 56;
      ctx.font = `700 20px ${BODY_FONT}`;
      ctx.fillStyle = '#6B7280';
      ctx.textAlign = 'left';
      ctx.fillText(l, 96, ry);
      ctx.font = `800 20px ${MONO_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.textAlign = 'right';
      ctx.fillText(v, 496, ry);
    });
    ctx.textAlign = 'left';

    roundRect(ctx, 90, 842, 412, 64, 32);
    ctx.fillStyle = '#4ECDC4';
    ctx.fill();
    ctx.fillStyle = '#173533';
    ctx.font = `800 22px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✨ 複製 LINE 收款訊息', 296, 875);
    ctx.textAlign = 'left';

    // Right Top Card: Multi-currency Remittance
    drawShadowCard(ctx, 552, 290, 464, 336, 28, '#FFFFFF', '#F0ECE6', 3);
    ctx.font = `800 25px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('💱 台幣多國匯率與匯款', 580, 334);
    roundRect(ctx, 580, 366, 408, 66, 18);
    ctx.fillStyle = '#FFF0EE';
    ctx.fill();
    ctx.font = `800 28px ${MONO_FONT}`;
    ctx.fillStyle = '#D94E43';
    ctx.fillText('NT$ 10,000', 602, 400);

    const fxRows = [
      ['🇻🇳 VND 越南盾', '7,920,000 ₫'],
      ['🇮🇩 IDR 印尼盾', '5,080,000 Rp'],
      ['🇵🇭 PHP 菲披索', '18,200 ₱'],
      ['🇹🇭 THB 泰銖', '10,650 ฿'],
    ];
    fxRows.forEach(([cur, val], idx) => {
      const fy = 464 + idx * 38;
      ctx.font = `700 19px ${BODY_FONT}`;
      ctx.fillStyle = '#4B5563';
      ctx.fillText(cur, 584, fy);
      ctx.font = `800 20px ${MONO_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.textAlign = 'right';
      ctx.fillText(val, 984, fy);
      ctx.textAlign = 'left';
    });

    // Right Bottom Card: Rent Electricity & OT
    drawShadowCard(ctx, 552, 650, 464, 290, 28, '#FFFFFF', '#F0ECE6', 3);
    ctx.font = `800 25px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('⚡ 租屋電費 & 加班費試算', 580, 694);

    roundRect(ctx, 580, 730, 408, 84, 18);
    ctx.fillStyle = '#E9FAF8';
    ctx.fill();
    ctx.font = `700 18px ${BODY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText('夏月 220 度：房東 $5.5 vs 台電級距', 600, 756);
    ctx.font = `800 26px ${MONO_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('$1,210  vs  $478', 600, 790);

    roundRect(ctx, 580, 830, 408, 80, 18);
    ctx.fillStyle = '#FFF8E1';
    ctx.fill();
    ctx.font = `700 18px ${BODY_FONT}`;
    ctx.fillStyle = '#9A6700';
    ctx.fillText('勞基法平日加班（前 2h 1.34x · 後 2h 1.67x）', 600, 856);
    ctx.font = `800 24px ${MONO_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText('+NT$ 875 / 日', 600, 888);
  } else if (id === 'slide-3-emergency') {
    drawSlideHeaderAndFooter(
      ctx,
      W,
      H,
      `03 · ${copy.videoScene4Tag}`,
      copy.slide3Headline,
      copy.slide3Sub,
      '#FF5964',
      '#C62834',
      displayUrl
    );

    // Top Hotline Quick Dial Row
    const hotlines = [
      { num: '110', label: '報警 Police', bg: '#FFECEE', color: '#C62834' },
      { num: '119', label: '救護消防 Fire/EMS', bg: '#FFECEE', color: '#C62834' },
      { num: '1955', label: '移工 24H 專線', bg: '#FFF8E1', color: '#9A6700' },
      { num: '1990', label: '外國人諮詢', bg: '#EAF7FD', color: '#1877A8' },
    ];
    hotlines.forEach((h, i) => {
      const hx = 64 + i * 242;
      drawShadowCard(ctx, hx, 286, 224, 146, 24, '#FFFFFF', '#F0ECE6', 3);
      roundRect(ctx, hx + 18, 304, 188, 66, 16);
      ctx.fillStyle = h.bg;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 40px ${MONO_FONT}`;
      ctx.fillStyle = h.color;
      ctx.fillText(h.num, hx + 112, 338);
      ctx.font = `800 19px ${BODY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(h.label, hx + 112, 400);
    });
    ctx.textAlign = 'left';

    // Full-Screen High-Contrast Bilingual Communication Card Preview
    drawShadowCard(ctx, 64, 462, 952, 476, 30, '#2D3142', '#FF5964', 5);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${BODY_FONT}`;
    ctx.fillStyle = '#FFD166';
    ctx.fillText('全螢幕雙語大字溝通卡 · Full-Screen Communication Card', W / 2, 514);

    ctx.font = `800 84px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('我不吃豬肉和豬油', W / 2, 622);

    ctx.font = `800 32px ${BODY_FONT}`;
    ctx.fillStyle = '#FF9E96';
    ctx.fillText('No Pork & No Lard (Halal) · Saya tidak makan babi', W / 2, 720);

    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillStyle = '#D1D5DB';
    ctx.fillText('Tôi không ăn thịt heo · ไม่ทานเนื้อหมูและน้ำมันหมู', W / 2, 774);

    // Bottom quick cards list inside card
    const tags = ['🏥 請幫我叫救護車', '🏪 我要用發票載具', '🧋 微糖少冰謝謝', '🛡️ 證件本機浮水印'];
    tags.forEach((tag, idx) => {
      const tx = 104 + idx * 224;
      roundRect(ctx, tx, 836, 208, 56, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.font = `700 19px ${BODY_FONT}`;
      ctx.fillStyle = '#FAF8F5';
      ctx.fillText(tag, tx + 104, 865);
    });
    ctx.textAlign = 'left';
  } else if (id === 'slide-4-daily') {
    drawSlideHeaderAndFooter(
      ctx,
      W,
      H,
      `04 · ${copy.videoScene3Tag}`,
      copy.slide4Headline,
      copy.slide4Sub,
      '#4ECDC4',
      '#147D75',
      displayUrl
    );

    // Top Card: Pure White High-Contrast Code 39 E-Invoice Barcode
    drawShadowCard(ctx, 64, 286, 952, 290, 28, '#FFFFFF', '#4ECDC4', 3);
    ctx.font = `800 24px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.textBaseline = 'middle';
    ctx.fillText('📱 雲端發票手機載具條碼卡（純白高對比 1 秒刷過）', 96, 330);

    // Pure white barcode paper
    roundRect(ctx, 110, 366, 860, 178, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#E5E7EB';
    ctx.stroke();

    const sampleBarcode = '/TW2026A';
    const encoded = encodeCode39(sampleBarcode, 10);
    const areaW = 740;
    const unitW = areaW / encoded.totalUnits;
    const startX = 170;
    ctx.fillStyle = '#000000';
    for (const bar of encoded.bars) {
      ctx.fillRect(startX + bar.x * unitW, 388, Math.max(1.5, bar.width * unitW), 96);
    }
    ctx.textAlign = 'center';
    ctx.font = `800 30px ${MONO_FONT}`;
    ctx.fillStyle = '#111827';
    ctx.fillText(sampleBarcode, W / 2, 514);
    ctx.textAlign = 'left';

    // Bottom 3-Column Taiwan Unit Converter Cards
    const convCards = [
      { title: '⚖️ 菜市場台斤換算', big: '1 台斤 = 600g', sub: '1 公斤 = 1.67 台斤', bg: '#E9FAF8', color: '#147D75' },
      { title: '🏠 租屋坪數換算', big: '1 坪 = 3.31 ㎡', sub: '10 坪 ≈ 355.8 ft²', bg: '#EAF7FD', color: '#1877A8' },
      { title: '📅 民國年與幾折', big: '民國 115 = 2026', sub: '85 折 = 15% OFF', bg: '#FFF8E1', color: '#9A6700' },
    ];

    convCards.forEach((c, idx) => {
      const cx = 64 + idx * 324;
      drawShadowCard(ctx, cx, 608, 304, 332, 26, '#FFFFFF', '#F0ECE6', 3);
      roundRect(ctx, cx + 22, 634, 260, 146, 20);
      ctx.fillStyle = c.bg;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.font = `800 22px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(c.title, cx + 152, 678);

      ctx.font = `800 28px ${MONO_FONT}`;
      ctx.fillStyle = c.color;
      ctx.fillText(c.big, cx + 152, 738);

      ctx.font = `700 21px ${BODY_FONT}`;
      ctx.fillStyle = '#4B5563';
      ctx.fillText(c.sub, cx + 152, 838);

      ctx.font = `700 18px ${BODY_FONT}`;
      ctx.fillStyle = '#9CA3AF';
      ctx.fillText('即時雙向換算 · 離線可用', cx + 152, 892);
    });
    ctx.textAlign = 'left';
  } else {
    // A6 Printable 6-Language QR Code Poster (1240 x 1748)
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, W, H);

    // Top Pastel Header Banner
    roundRect(ctx, 56, 56, W - 112, 336, 40);
    ctx.fillStyle = '#FF8A80';
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '68px sans-serif';
    ctx.fillText('🍱', W / 2, 134);

    ctx.font = `800 62px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(copy.posterTitle, W / 2, 228);

    ctx.font = `700 28px ${BODY_FONT}`;
    ctx.fillStyle = '#FFF5F4';
    ctx.fillText(copy.posterSubtitle, W / 2, 294);

    // 4 Free Value Strip
    const badgeW = 248;
    const badgeGap = 24;
    const stripStart = (W - (badgeW * 4 + badgeGap * 3)) / 2;
    copy.freeBadges.slice(0, 4).forEach((badge, i) => {
      const bx = stripStart + i * (badgeW + badgeGap);
      roundRect(ctx, bx, 424, badgeW, 66, 33);
      ctx.fillStyle = i % 2 === 0 ? '#FFF8E1' : '#E9FAF8';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = i % 2 === 0 ? '#FFD166' : '#4ECDC4';
      ctx.stroke();

      ctx.font = `800 24px ${BODY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(badge, bx + badgeW / 2, 458);
    });

    // Feature Highlights Card
    drawShadowCard(ctx, 56, 524, W - 112, 360, 34, '#FFFFFF', '#EFE9E0', 3);
    const bulletColors = ['#FF8A80', '#4ECDC4', '#FF5964', '#A084E8'];
    copy.posterBullets.forEach((line, i) => {
      const by = 594 + i * 76;
      roundRect(ctx, 102, by - 16, 32, 32, 10);
      ctx.fillStyle = bulletColors[i % bulletColors.length];
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `800 20px ${MONO_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(String(i + 1), 118, by + 1);

      ctx.textAlign = 'left';
      ctx.font = `800 29px ${BODY_FONT}`;
      ctx.fillStyle = '#2D3142';
      ctx.fillText(line, 156, by + 1);
    });

    // Giant Real Scannable QR Code Card
    drawShadowCard(ctx, 56, 920, W - 112, 700, 38, '#FFFFFF', '#4ECDC4', 4);
    ctx.textAlign = 'center';
    ctx.font = `800 36px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#147D75';
    ctx.fillText(copy.posterScanCta, W / 2, 988);

    const qrCanvas = await generateQrCanvas(normalizedUrl, 450);
    const qrX = Math.round((W - 450) / 2);
    const qrY = 1036;
    drawShadowCard(ctx, qrX - 18, qrY - 18, 486, 486, 28, '#FFFFFF', '#F0ECE6', 3);
    ctx.drawImage(qrCanvas, qrX, qrY, 450, 450);

    ctx.font = `800 32px ${MONO_FONT}`;
    ctx.fillStyle = '#2D3142';
    ctx.fillText(displayUrl, W / 2, 1566);

    // Footer
    ctx.font = `700 22px ${BODY_FONT}`;
    ctx.fillStyle = '#6B7280';
    ctx.fillText('100% 純本機離線運算 · 免登入 · 零廣告 · 歡迎自由張貼與轉傳分享', W / 2, 1682);
    ctx.textAlign = 'left';
  }

  return canvas.toDataURL('image/png');
}
