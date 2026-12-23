/**
 * Pure frontend standard Code 39 barcode encoder for Taiwan MOF E-Invoice
 * Mobile Carrier (/XXXXXXX) and Charity Love Codes (3–7 digits).
 * Zero external dependencies, 100% offline.
 */

const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

export interface BarcodeBar {
  x: number;
  width: number;
}

export interface EncodedCode39 {
  bars: BarcodeBar[];
  totalUnits: number;
}

export type TaiwanInvoiceCodeType = 'carrier' | 'loveCode';

export function normalizeInvoiceCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Validates Taiwan Ministry of Finance mobile carrier (/ + 7 chars of 0-9 A-Z . - +)
 * or Charity Love Code (3–7 digits).
 */
export function validateTaiwanInvoiceCode(
  raw: string
): { valid: true; normalized: string; type: TaiwanInvoiceCodeType } | { valid: false } {
  const normalized = normalizeInvoiceCode(raw);
  if (/^\/[0-9A-Z.+\-]{7}$/.test(normalized)) {
    return { valid: true, normalized, type: 'carrier' };
  }
  if (/^[0-9]{3,7}$/.test(normalized)) {
    return { valid: true, normalized, type: 'loveCode' };
  }
  return { valid: false };
}

/**
 * Encodes a string into Code 39 bar geometry (narrow=1, wide=3, inter-char gap=1).
 * Automatically wraps payload with '*' start/stop sentinels and includes quiet zones.
 */
export function encodeCode39(value: string, quietZoneUnits = 10): EncodedCode39 {
  const clean = value.toUpperCase();
  const payload = `*${clean}*`;
  const bars: BarcodeBar[] = [];
  let cursor = quietZoneUnits;

  for (let i = 0; i < payload.length; i++) {
    const ch = payload[i];
    const pattern = CODE39_MAP[ch];
    if (!pattern) continue;

    for (let j = 0; j < pattern.length; j++) {
      const w = pattern[j] === 'w' ? 3 : 1;
      const isBar = j % 2 === 0;
      if (isBar) {
        bars.push({ x: cursor, width: w });
      }
      cursor += w;
    }

    // Inter-character narrow space
    if (i < payload.length - 1) {
      cursor += 1;
    }
  }

  return {
    bars,
    totalUnits: cursor + quietZoneUnits,
  };
}
