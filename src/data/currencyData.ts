import { LocalizedText } from '../i18n/types';

export type CurrencyCode =
  | 'VND'
  | 'IDR'
  | 'PHP'
  | 'THB'
  | 'JPY'
  | 'USD'
  | 'KRW'
  | 'HKD'
  | 'MYR';

export interface CurrencyMeta {
  code: CurrencyCode;
  flag: string;
  symbol: string;
  /** Default offline reference rate: 1 TWD = X Foreign Currency */
  defaultRatePerTwd: number;
  decimals: number;
  name: LocalizedText;
  keywords: string;
}

export const CURRENCY_LIST: CurrencyMeta[] = [
  {
    code: 'VND',
    flag: '🇻🇳',
    symbol: '₫',
    defaultRatePerTwd: 790,
    decimals: 0,
    name: {
      'zh-TW': '越南盾 (VND)',
      en: 'Vietnamese Dong (VND)',
      vi: 'Đồng Việt Nam (VND)',
      id: 'Dong Vietnam (VND)',
      tl: 'Vietnamese Dong (VND)',
      th: 'ดองเวียดนาม (VND)',
    },
    keywords: 'vnd 越南盾 越盾 vietnam dong tien viet',
  },
  {
    code: 'IDR',
    flag: '🇮🇩',
    symbol: 'Rp',
    defaultRatePerTwd: 505,
    decimals: 0,
    name: {
      'zh-TW': '印尼盾 (IDR)',
      en: 'Indonesian Rupiah (IDR)',
      vi: 'Rupiah Indonesia (IDR)',
      id: 'Rupiah Indonesia (IDR)',
      tl: 'Indonesian Rupiah (IDR)',
      th: 'รูเปียห์อินโดนีเซีย (IDR)',
    },
    keywords: 'idr 印尼盾 印尼幣 rupiah indonesia',
  },
  {
    code: 'PHP',
    flag: '🇵🇭',
    symbol: '₱',
    defaultRatePerTwd: 1.78,
    decimals: 2,
    name: {
      'zh-TW': '菲律賓披索 (PHP)',
      en: 'Philippine Peso (PHP)',
      vi: 'Peso Philippines (PHP)',
      id: 'Peso Filipina (PHP)',
      tl: 'Philippine Peso (PHP)',
      th: 'เปโซฟิลิปปินส์ (PHP)',
    },
    keywords: 'php 菲律賓 披索 peso pilipinas',
  },
  {
    code: 'THB',
    flag: '🇹🇭',
    symbol: '฿',
    defaultRatePerTwd: 1.07,
    decimals: 2,
    name: {
      'zh-TW': '泰銖 (THB)',
      en: 'Thai Baht (THB)',
      vi: 'Baht Thái Lan (THB)',
      id: 'Baht Thailand (THB)',
      tl: 'Thai Baht (THB)',
      th: 'บาทไทย (THB)',
    },
    keywords: 'thb 泰銖 泰國 baht thai บาท',
  },
  {
    code: 'JPY',
    flag: '🇯🇵',
    symbol: '¥',
    defaultRatePerTwd: 4.72,
    decimals: 0,
    name: {
      'zh-TW': '日圓 (JPY)',
      en: 'Japanese Yen (JPY)',
      vi: 'Yên Nhật (JPY)',
      id: 'Yen Jepang (JPY)',
      tl: 'Japanese Yen (JPY)',
      th: 'เยนญี่ปุ่น (JPY)',
    },
    keywords: 'jpy 日幣 日圓 日本 yen japan',
  },
  {
    code: 'USD',
    flag: '🇺🇸',
    symbol: 'US$',
    defaultRatePerTwd: 0.031,
    decimals: 2,
    name: {
      'zh-TW': '美金 (USD)',
      en: 'US Dollar (USD)',
      vi: 'Đô la Mỹ (USD)',
      id: 'Dolar AS (USD)',
      tl: 'US Dollar (USD)',
      th: 'ดอลลาร์สหรัฐ (USD)',
    },
    keywords: 'usd 美金 美元 dollar usa',
  },
  {
    code: 'KRW',
    flag: '🇰🇷',
    symbol: '₩',
    defaultRatePerTwd: 43.5,
    decimals: 0,
    name: {
      'zh-TW': '韓元 (KRW)',
      en: 'Korean Won (KRW)',
      vi: 'Won Hàn Quốc (KRW)',
      id: 'Won Korea (KRW)',
      tl: 'Korean Won (KRW)',
      th: 'วอนเกาหลี (KRW)',
    },
    keywords: 'krw 韓幣 韓元 韓國 won korea',
  },
  {
    code: 'HKD',
    flag: '🇭🇰',
    symbol: 'HK$',
    defaultRatePerTwd: 0.242,
    decimals: 2,
    name: {
      'zh-TW': '港幣 (HKD)',
      en: 'Hong Kong Dollar (HKD)',
      vi: 'Đô la Hồng Kông (HKD)',
      id: 'Dolar Hong Kong (HKD)',
      tl: 'Hong Kong Dollar (HKD)',
      th: 'ดอลลาร์ฮ่องกง (HKD)',
    },
    keywords: 'hkd 港幣 香港 hong kong',
  },
  {
    code: 'MYR',
    flag: '🇲🇾',
    symbol: 'RM',
    defaultRatePerTwd: 0.138,
    decimals: 2,
    name: {
      'zh-TW': '馬來西亞令吉 (MYR)',
      en: 'Malaysian Ringgit (MYR)',
      vi: 'Ringgit Malaysia (MYR)',
      id: 'Ringgit Malaysia (MYR)',
      tl: 'Malaysian Ringgit (MYR)',
      th: 'ริงกิตมาเลเซีย (MYR)',
    },
    keywords: 'myr 馬幣 令吉 malaysia ringgit',
  },
];

export const CURRENCY_STORAGE_KEY = 'tw_microtools_currency_rates_v1';

export interface StoredRatesState {
  rates: Record<CurrencyCode, number>;
  updatedAt: string | null;
  source: 'offline-default' | 'public-live' | 'custom';
}

export function getDefaultRatesMap(): Record<CurrencyCode, number> {
  const map = {} as Record<CurrencyCode, number>;
  for (const item of CURRENCY_LIST) {
    map[item.code] = item.defaultRatePerTwd;
  }
  return map;
}

export function loadStoredRates(): StoredRatesState {
  const fallback: StoredRatesState = {
    rates: getDefaultRatesMap(),
    updatedAt: null,
    source: 'offline-default',
  };
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredRatesState>;
    const merged = getDefaultRatesMap();
    if (parsed.rates) {
      for (const item of CURRENCY_LIST) {
        const val = parsed.rates[item.code];
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          merged[item.code] = val;
        }
      }
    }
    return {
      rates: merged,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      source:
        parsed.source === 'public-live' || parsed.source === 'custom'
          ? parsed.source
          : 'offline-default',
    };
  } catch {
    return fallback;
  }
}

export function saveStoredRates(state: StoredRatesState): void {
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches zero-key public TWD reference rates with strict timeout.
 * Falls back gracefully without throwing UI-breaking errors if offline.
 */
export async function fetchPublicTwdRates(): Promise<Record<CurrencyCode, number> | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/TWD', {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      result?: string;
      rates?: Record<string, number>;
    };
    if (data.result !== 'success' || !data.rates) return null;

    const updated = getDefaultRatesMap();
    for (const item of CURRENCY_LIST) {
      const rate = data.rates[item.code];
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
        updated[item.code] = Number(rate.toFixed(rate < 1 ? 4 : rate < 20 ? 3 : 2));
      }
    }
    return updated;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
