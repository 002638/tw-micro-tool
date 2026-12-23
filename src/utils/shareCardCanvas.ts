import { encodeCode39 } from './code39';

export type ShareCardTheme = 'peach' | 'mint' | 'lavender' | 'strawberry';

export interface ShareCardRow {
  label: string;
  value: string;
}

export interface ShareCardSpec {
  theme: ShareCardTheme;
  badgeText: string;
  title: string;
  subtitle?: string;
  heroLabel: string;
  heroValue: string;
  heroSub?: string;
  rows: ShareCardRow[];
  barcodeCode?: string;
  footerLeft?: string;
  footerRight?: string;
}

const THEME_COLORS: Record<
  ShareCardTheme,
  { headerBg: string; headerText: string; heroBg: string; heroBorder: string; accent: string }
> = {
  peach: {
    headerBg: '#FF8A80',
    headerText: '#FFFFFF',
    heroBg: '#FFF8E1',
    heroBorder: '#FFD166',
    accent: '#D94E43',
  },
  mint: {
    headerBg: '#4ECDC4',
    headerText: '#133734',
    heroBg: '#E9FAF8',
    heroBorder: '#5BC0EB',
    accent: '#147D75',
  },
  lavender: {
    headerBg: '#A084E8',
    headerText: '#FFFFFF',
    heroBg: '#F3EEFD',
    heroBorder: '#C7B4F5',
    accent: '#5E40B8',
  },
  strawberry: {
    headerBg: '#FF5964',
    headerText: '#FFFFFF',
    heroBg: '#FFECEE',
    heroBorder: '#FF9EA5',
    accent: '#C62834',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

/**
 * Renders a crisp 2x retina Playful Pastel Bento PNG result card locally via HTML5 Canvas.
 */
export function renderBentoShareCardDataUrl(spec: ShareCardSpec): string {
  const palette = THEME_COLORS[spec.theme];
  const logicalW = 720;
  const rowCount = Math.min(spec.rows.length, 8);
  const barcodeHeight = spec.barcodeCode ? 168 : 0;
  const logicalH = 390 + rowCount * 52 + barcodeHeight;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);

  // Outer Creamy Oat canvas background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Main Notebook Card Container
  const pad = 28;
  const cardW = logicalW - pad * 2;
  const cardH = logicalH - pad * 2;

  // Soft tactile drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(45, 49, 66, 0.08)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Notebook 2px border
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 26);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#EFE9E0';
  ctx.stroke();

  // Clip inner card
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 26);
  ctx.clip();

  // Pastel Header Banner
  const headerH = 112;
  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(pad, pad, cardW, headerH);

  // Badge pill inside header
  ctx.font = '700 16px "Nunito", "Noto Sans TC", sans-serif';
  const badgeW = Math.min(ctx.measureText(spec.badgeText).width + 28, cardW - 56);
  drawRoundedRect(ctx, pad + 28, pad + 20, badgeW, 30, 15);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fill();
  ctx.fillStyle = palette.headerText;
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.badgeText, pad + 42, pad + 36);

  // Header Title
  ctx.font = '800 28px "Zen Maru Gothic", "Noto Sans TC", sans-serif';
  ctx.fillStyle = palette.headerText;
  ctx.fillText(truncateText(ctx, spec.title, cardW - 56), pad + 28, pad + 78);

  // Hero Highlight Box
  let cursorY = pad + headerH + 26;
  const innerX = pad + 28;
  const innerW = cardW - 56;
  const heroH = spec.heroSub ? 124 : 102;

  drawRoundedRect(ctx, innerX, cursorY, innerW, heroH, 20);
  ctx.fillStyle = palette.heroBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.heroBorder;
  ctx.stroke();

  ctx.font = '700 17px "Nunito", "Noto Sans TC", sans-serif';
  ctx.fillStyle = '#575C70';
  ctx.textBaseline = 'top';
  ctx.fillText(spec.heroLabel, innerX + 22, cursorY + 18);

  ctx.font = '800 40px "JetBrains Mono", "Noto Sans TC", monospace';
  ctx.fillStyle = palette.accent;
  ctx.fillText(truncateText(ctx, spec.heroValue, innerW - 44), innerX + 22, cursorY + 46);

  if (spec.heroSub) {
    ctx.font = '600 15px "Nunito", "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(truncateText(ctx, spec.heroSub, innerW - 44), innerX + 22, cursorY + 95);
  }

  cursorY += heroH + 22;

  // Optional Code 39 Barcode Block (for Invoice Carrier Cards)
  if (spec.barcodeCode) {
    const boxH = 148;
    drawRoundedRect(ctx, innerX, cursorY, innerW, boxH, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#E5E7EB';
    ctx.stroke();

    const encoded = encodeCode39(spec.barcodeCode, 8);
    const barAreaW = innerW - 48;
    const unitW = barAreaW / encoded.totalUnits;
    const startX = innerX + 24;
    const barY = cursorY + 18;
    const barH = 82;

    ctx.fillStyle = '#000000';
    for (const bar of encoded.bars) {
      ctx.fillRect(startX + bar.x * unitW, barY, Math.max(1, bar.width * unitW), barH);
    }

    ctx.font = '800 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(spec.barcodeCode, innerX + innerW / 2, barY + barH + 12);
    ctx.textAlign = 'left';

    cursorY += boxH + 18;
  }

  // Breakdown Key-Value Rows
  const visibleRows = spec.rows.slice(0, 8);
  visibleRows.forEach((row, idx) => {
    const rowY = cursorY + idx * 50;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(innerX, rowY);
      ctx.lineTo(innerX + innerW, rowY);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#F0ECE6';
      ctx.stroke();
    }

    ctx.textBaseline = 'middle';
    ctx.font = '700 18px "Nunito", "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'left';
    ctx.fillText(truncateText(ctx, row.label, innerW * 0.52), innerX + 4, rowY + 26);

    ctx.font = '800 19px "JetBrains Mono", "Noto Sans TC", monospace';
    ctx.fillStyle = '#2D3142';
    ctx.textAlign = 'right';
    ctx.fillText(truncateText(ctx, row.value, innerW * 0.46), innerX + innerW - 4, rowY + 26);
    ctx.textAlign = 'left';
  });

  // Footer Stamp
  const footerY = pad + cardH - 42;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY - 12);
  ctx.lineTo(innerX + innerW, footerY - 12);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#F0ECE6';
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = '700 14px "Nunito", "Noto Sans TC", sans-serif';
  ctx.fillStyle = '#9CA3AF';
  ctx.textAlign = 'left';
  ctx.fillText(spec.footerLeft ?? '🍱 台灣日常生活微工具 · 100% 純本機運算', innerX, footerY + 12);

  const dateStamp =
    spec.footerRight ??
    new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });
  ctx.textAlign = 'right';
  ctx.fillText(dateStamp, innerX + innerW, footerY + 12);
  ctx.textAlign = 'left';

  ctx.restore();
  return canvas.toDataURL('image/png');
}
