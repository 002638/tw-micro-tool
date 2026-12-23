export type LangCode = 'zh-TW' | 'en' | 'vi' | 'id' | 'tl' | 'th';

export interface LanguageOption {
  code: LangCode;
  nativeLabel: string;
  shortLabel: string;
  htmlLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'zh-TW', nativeLabel: '繁體中文', shortLabel: '中文', htmlLang: 'zh-Hant-TW' },
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', htmlLang: 'en' },
  { code: 'vi', nativeLabel: 'Tiếng Việt', shortLabel: 'VI', htmlLang: 'vi' },
  { code: 'id', nativeLabel: 'Bahasa Indonesia', shortLabel: 'ID', htmlLang: 'id' },
  { code: 'tl', nativeLabel: 'Tagalog', shortLabel: 'TL', htmlLang: 'tl' },
  { code: 'th', nativeLabel: 'ภาษาไทย', shortLabel: 'TH', htmlLang: 'th' },
];

export type LocalizedText = Record<LangCode, string>;
