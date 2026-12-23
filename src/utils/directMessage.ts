export type MessengerPlatform = 'whatsapp' | 'line';

export interface ParsedTaiwanPhone {
  rawInput: string;
  digitsOnly: string;
  normalizedLocal: string;
  international: string;
  formattedDisplay: string;
  isValid: boolean;
  errorReason: string | null;
}

export interface MessageTemplate {
  id: string;
  label: string;
  text: string;
}

export const TAIWAN_MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl-auction',
    label: '網拍面交 / 取貨',
    text: '你好，我是剛才網拍下單的買家，想跟您確認商品寄出或面交時間，謝謝！',
  },
  {
    id: 'tpl-delivery',
    label: '外送放警衛室',
    text: '你好，餐點請幫忙放在一樓警衛室／大廳即可，辛苦了謝謝！(Please leave at the lobby, thank you!)',
  },
  {
    id: 'tpl-rent-repair',
    label: '房東報修 / Rent Repair',
    text: '房東您好，房間設備需要維修，方便跟您約時間處理嗎？謝謝！(Hi landlord, something in my room needs repair. When is convenient?)',
  },
  {
    id: 'tpl-rent-view',
    label: '詢問租屋 / View Room',
    text: '您好，在網站上看到您的出租房間，請問目前還有空房可以預約看房嗎？謝謝！(Hi, is this room still available to view?)',
  },
  {
    id: 'tpl-booking',
    label: '店家預約詢問',
    text: '您好，請問今天方便預約嗎？想詢問目前還有空的時段，謝謝！',
  },
];

/**
 * Converts full-width digits to half-width digits and strips non-digits.
 */
export function normalizeTaiwanPhone(input: string): ParsedTaiwanPhone {
  const halfWidth = input.replace(/[０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
  const digitsOnly = halfWidth.replace(/\D/g, '');

  if (!digitsOnly) {
    return {
      rawInput: input,
      digitsOnly: '',
      normalizedLocal: '',
      international: '',
      formattedDisplay: '',
      isValid: false,
      errorReason: null,
    };
  }

  let international = '';
  let normalizedLocal = '';

  if (digitsOnly.startsWith('09')) {
    if (digitsOnly.length === 10) {
      normalizedLocal = digitsOnly;
      international = `886${digitsOnly.slice(1)}`;
    }
  } else if (digitsOnly.startsWith('88609')) {
    // Handle common mistake: +886 0912345678
    if (digitsOnly.length === 13) {
      normalizedLocal = `0${digitsOnly.slice(4)}`;
      international = `886${digitsOnly.slice(4)}`;
    }
  } else if (digitsOnly.startsWith('8869')) {
    if (digitsOnly.length === 12) {
      normalizedLocal = `0${digitsOnly.slice(3)}`;
      international = digitsOnly;
    }
  } else if (digitsOnly.startsWith('9')) {
    if (digitsOnly.length === 9) {
      normalizedLocal = `0${digitsOnly}`;
      international = `886${digitsOnly}`;
    }
  }

  if (!international) {
    let errorReason = '請輸入有效的台灣手機號碼（例如 0912-345-678 或 +886 912345678）';
    if (digitsOnly.startsWith('09') && digitsOnly.length < 10) {
      errorReason = `目前輸入 ${digitsOnly.length} 碼，台灣手機號碼需為 09 開頭共 10 碼`;
    } else if (digitsOnly.startsWith('09') && digitsOnly.length > 10) {
      errorReason = `目前輸入 ${digitsOnly.length} 碼，超過台灣手機號碼標準 10 碼`;
    } else if (digitsOnly.startsWith('886') && digitsOnly.length !== 12 && digitsOnly.length !== 13) {
      errorReason = '國碼 886 格式應為 8869 開頭共 12 碼（例如 886912345678）';
    }

    return {
      rawInput: input,
      digitsOnly,
      normalizedLocal: '',
      international: '',
      formattedDisplay: '',
      isValid: false,
      errorReason,
    };
  }

  const formattedDisplay = `${normalizedLocal.slice(0, 4)}-${normalizedLocal.slice(4, 7)}-${normalizedLocal.slice(7, 10)}`;

  return {
    rawInput: input,
    digitsOnly,
    normalizedLocal,
    international,
    formattedDisplay,
    isValid: true,
    errorReason: null,
  };
}

export interface ParsedLineId {
  cleanedId: string;
  isOfficialAccount: boolean;
  isValid: boolean;
  url: string;
  errorReason: string | null;
}

/**
 * Validates and builds a LINE direct profile/chat link from a LINE ID.
 */
export function buildLineIdLink(rawId: string): ParsedLineId {
  const trimmed = rawId.trim().replace(/\s+/g, '');

  if (!trimmed) {
    return {
      cleanedId: '',
      isOfficialAccount: false,
      isValid: false,
      url: '',
      errorReason: null,
    };
  }

  const isOfficialAccount = trimmed.startsWith('@');
  const idBody = isOfficialAccount ? trimmed.slice(1) : trimmed;

  // LINE IDs allow lowercase letters, numbers, dots, underscores, and hyphens (2 to 30 chars)
  const validPattern = /^[a-zA-Z0-9._-]{2,40}$/;
  if (!idBody || !validPattern.test(idBody)) {
    return {
      cleanedId: trimmed,
      isOfficialAccount,
      isValid: false,
      url: '',
      errorReason: 'LINE ID 僅能包含英數字、點 (.)、底線 (_) 或減號 (-)，且長度需至少 2 碼',
    };
  }

  const url = isOfficialAccount
    ? `https://line.me/R/ti/p/${encodeURIComponent(trimmed)}`
    : `https://line.me/ti/p/~${encodeURIComponent(idBody)}`;

  return {
    cleanedId: trimmed,
    isOfficialAccount,
    isValid: true,
    url,
    errorReason: null,
  };
}

/**
 * Builds a safe WhatsApp wa.me link with optional prefilled message.
 */
export function buildWhatsAppLink(internationalPhone: string, message: string): string {
  if (!internationalPhone) return '';
  const trimmedMsg = message.trim();
  const base = `https://wa.me/${internationalPhone}`;
  if (!trimmedMsg) return base;
  return `${base}?text=${encodeURIComponent(trimmedMsg)}`;
}
