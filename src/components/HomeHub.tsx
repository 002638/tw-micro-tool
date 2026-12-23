import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Maximize2,
  PlusSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { CURRENCY_LIST, CurrencyCode } from '../data/currencyData';
import { HolidayYear, TAIWAN_HOLIDAYS } from '../data/holidaysData';
import {
  TAIWAN_PAYMENT_OPTIONS,
  TOOL_CATALOG,
  TOOL_COLOR_PALETTE,
  ToolId,
  ToolMeta,
} from '../data/toolsConfig';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { PWAInstallController } from './PWAInstallSection';
import { ToolIcon } from './ToolIcon';

export type SmartJumpAction =
  | { kind: 'bank'; code: string }
  | { kind: 'emergency-card'; cardId: string }
  | { kind: 'currency'; code: CurrencyCode }
  | { kind: 'holiday'; year: HolidayYear };

interface HomeHubProps {
  isActive: boolean;
  mode: 'all' | 'favorites';
  recentTools: ToolId[];
  favoriteTools: ToolId[];
  onToggleFavorite: (toolId: ToolId) => void;
  onSelectTool: (toolId: ToolId) => void;
  onSmartJump: (action: SmartJumpAction) => void;
  onGoAllTools: () => void;
  pwa: PWAInstallController;
}

/**
 * Gap-free 12-tool asymmetrical Bento layout:
 * - Desktop 3-col (lg): 3 wide (bill-splitter, taiwan-converter, emergency-cards) + 9 normal = 15 units (5 exact rows)
 * - Tablet 2-col (sm): 2 wide (bill-splitter, emergency-cards) + 10 normal = 14 units (7 exact rows)
 */
const BENTO_ORDERED_IDS: ToolId[] = [
  'bill-splitter', // lg:2, sm:2
  'currency-remit', // 1
  'ecommerce-compare', // 1
  'salary-overtime', // 1
  'rent-electricity', // 1
  'invoice-barcode', // 1
  'taiwan-converter', // lg:2, sm:1
  'bank-codes', // 1
  'holiday-calendar', // 1
  'direct-message', // 1
  'id-watermark', // 1
  'emergency-cards', // lg:2, sm:2
];

const QUICK_SEARCH_CARDS = [
  {
    id: 'no-pork',
    title: '我不吃豬肉，也不能加豬油（清真 Halal）',
    keywords: '不吃豬 豬肉 清真 halal pork babi heo หมู baboy',
  },
  {
    id: 'vegetarian',
    title: '我吃素，不吃肉和海鮮',
    keywords: '吃素 素食 vegetarian chay มังสวิรัติ',
  },
  {
    id: 'drink-sugarfree',
    title: '手搖飲：無糖、去冰',
    keywords: '無糖 去冰 手搖飲 飲料 sugar free ice tra sua minuman',
  },
  {
    id: 'store-pickup',
    title: '超商領取包裹（7-11／全家）',
    keywords: '7-11 全家 領包裹 取貨 parcel package bưu kiện paket',
  },
  {
    id: 'store-easycard',
    title: '悠遊卡加值',
    keywords: '悠遊卡 加值 easycard top up nap tien',
  },
  {
    id: 'clinic-cold',
    title: '發燒、咳嗽、流鼻水（看病買感冒藥）',
    keywords: '發燒 咳嗽 感冒 看病 醫院 fever cough flu sot demam ไข้',
  },
  {
    id: 'rent-repair',
    title: '房間冷氣／熱水器壞了報修',
    keywords: '冷氣 熱水器 報修 房東 ac repair broken may lanh rusak',
  },
  {
    id: 'rent-taxi',
    title: '請計程車司機載我到這個地址',
    keywords: '計程車 司機 地址 taxi driver address',
  },
];

interface SmartMatchItem {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  badge: string;
  copyCode?: string;
  action: SmartJumpAction;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  isActive,
  mode,
  recentTools,
  favoriteTools,
  onToggleFavorite,
  onSelectTool,
  onSmartJump,
  onGoAllTools,
  pwa,
}) => {
  const { t, pick, lang, setLang, languages } = useI18n();
  const { showToast } = useToast();
  const [query, setQuery] = useState<string>('');

  const orderedTools = useMemo(() => {
    const map = new Map(TOOL_CATALOG.map((item) => [item.id, item]));
    return BENTO_ORDERED_IDS.map((id) => map.get(id)).filter(
      (item): item is ToolMeta => Boolean(item)
    );
  }, []);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orderedTools;
    return orderedTools.filter((tool) => {
      const haystack = `${t(tool.shortKey)} ${t(tool.fullKey)} ${t(tool.descKey)} ${tool.searchKeywords}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [orderedTools, query, t]);

  // Global Cross-Tool Instant Search Index (Bank Codes, Emergency Cards, Currencies, Holidays)
  const smartMatches = useMemo<SmartMatchItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return [];
    const results: SmartMatchItem[] = [];

    // 1. Bank Codes
    for (const bank of TAIWAN_PAYMENT_OPTIONS) {
      if (!/^\d{3}$/.test(bank.code)) continue;
      if (`${bank.code} ${bank.label} ${bank.displayText}`.toLowerCase().includes(q)) {
        results.push({
          id: `bank-${bank.code}`,
          emoji: '🏦',
          title: `${bank.code} · ${bank.displayText}`,
          subtitle: bank.label,
          badge: t('smartSearchBankAction'),
          copyCode: bank.code,
          action: { kind: 'bank', code: bank.code },
        });
      }
      if (results.length >= 3) break;
    }

    // 2. Bilingual Emergency Show Cards
    for (const card of QUICK_SEARCH_CARDS) {
      if (`${card.title} ${card.keywords}`.toLowerCase().includes(q)) {
        results.push({
          id: `card-${card.id}`,
          emoji: '🆘',
          title: card.title,
          subtitle: t('tool_emergency_short'),
          badge: t('smartSearchCardAction'),
          action: { kind: 'emergency-card', cardId: card.id },
        });
      }
      if (results.length >= 5) break;
    }

    // 3. Currencies
    for (const cur of CURRENCY_LIST) {
      if (`${cur.code} ${pick(cur.name)} ${cur.keywords}`.toLowerCase().includes(q)) {
        results.push({
          id: `cur-${cur.code}`,
          emoji: cur.flag,
          title: `TWD ⇄ ${pick(cur.name)}`,
          subtitle: t('tool_currency_short'),
          badge: t('smartSearchCurrencyAction'),
          action: { kind: 'currency', code: cur.code },
        });
      }
      if (results.length >= 7) break;
    }

    // 4. Taiwan Holidays 2026-2027
    for (const hol of TAIWAN_HOLIDAYS) {
      const holHaystack = `${hol.year} ${pick(hol.name)} ${hol.name['zh-TW']} ${hol.name.en} ${pick(hol.note)}`.toLowerCase();
      if (holHaystack.includes(q)) {
        results.push({
          id: `hol-${hol.id}`,
          emoji: '📅',
          title: `${hol.year} ${pick(hol.name)}`,
          subtitle: pick(hol.note),
          badge: t('smartSearchHolidayAction'),
          action: { kind: 'holiday', year: hol.year },
        });
      }
      if (results.length >= 8) break;
    }

    return results.slice(0, 6);
  }, [query, pick, t]);

  const favoriteMetaList = useMemo(
    () =>
      favoriteTools
        .map((id) => TOOL_CATALOG.find((tool) => tool.id === id))
        .filter((item): item is ToolMeta => Boolean(item)),
    [favoriteTools]
  );

  const recentMetaList = useMemo(
    () =>
      recentTools
        .map((id) => TOOL_CATALOG.find((tool) => tool.id === id))
        .filter((item): item is ToolMeta => Boolean(item)),
    [recentTools]
  );

  const quickStripTools = useMemo(() => {
    const seen = new Set<ToolId>();
    const combined: { tool: ToolMeta; isFav: boolean }[] = [];
    for (const tool of favoriteMetaList) {
      if (!seen.has(tool.id)) {
        seen.add(tool.id);
        combined.push({ tool, isFav: true });
      }
    }
    for (const tool of recentMetaList) {
      if (!seen.has(tool.id)) {
        seen.add(tool.id);
        combined.push({ tool, isFav: false });
      }
    }
    return combined.slice(0, 4);
  }, [favoriteMetaList, recentMetaList]);

  const handleQuickCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`${code} · ${t('toastCopied')}`, 'mint');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`${code} · ${t('toastCopied')}`, 'mint');
    }
  };

  if (!isActive) return null;

  const renderBentoCard = (tool: ToolMeta, allowWide: boolean) => {
    const palette = TOOL_COLOR_PALETTE[tool.colorTheme];
    const isFav = favoriteTools.includes(tool.id);
    const isWideLg = allowWide && tool.bentoSpan === 'wide';
    const isWideSm = allowWide && (tool.id === 'bill-splitter' || tool.id === 'emergency-cards');

    return (
      <div
        key={tool.id}
        className={`bento-card group relative flex flex-col justify-between p-5 sm:p-6 ${
          isWideSm ? 'sm:col-span-2' : ''
        } ${isWideLg ? 'lg:col-span-2' : 'lg:col-span-1'}`}
      >
        {/* Top Row: Large Cute Rounded Icon + Category Tag + Star Pin */}
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTool(tool.id)}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <span
              className={`w-14 h-14 rounded-[18px] flex items-center justify-center relative shrink-0 border-2 border-white/80 dark:border-white/10 shadow-xs transition-transform duration-200 group-hover:scale-105 ${palette.badgeBg} ${palette.badgeText}`}
            >
              <span className="text-2xl leading-none" aria-hidden="true">
                {tool.emoji}
              </span>
            </span>

            <div className="flex flex-col items-start gap-1">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${palette.tagBg} ${palette.tagText}`}
              >
                {t(palette.labelKey)}
              </span>
              {tool.id === 'id-watermark' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#A084E8]/18 text-[#5E40B8] dark:text-[#CCB9F7]">
                  <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {t('localPrivacyBadge')}
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(tool.id);
            }}
            aria-pressed={isFav}
            aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
            title={isFav ? t('removeFavorite') : t('addFavorite')}
            className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
              isFav
                ? 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#F59E0B] dark:text-[#FFD97D] scale-105'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[#F59E0B]'
            }`}
          >
            <Star
              className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Clickable Body Area */}
        <button
          type="button"
          onClick={() => onSelectTool(tool.id)}
          className="mt-4 text-left flex-1 flex flex-col justify-between cursor-pointer"
        >
          <div>
            <h3
              className={`font-display font-bold text-[var(--text-primary)] leading-snug ${
                isWideLg ? 'text-lg sm:text-xl' : 'text-base sm:text-[17px]'
              }`}
            >
              {t(tool.shortKey)}
            </h3>
            <p className="mt-1.5 text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {t(tool.descKey)}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border-notebook)] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
              <ToolIcon name={tool.iconName} className={`w-3.5 h-3.5 ${palette.badgeText}`} />
              <span>{t('homeOpenTool')}</span>
            </span>
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:translate-x-1 ${palette.badgeBg} ${palette.badgeText}`}
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>
    );
  };

  // Dedicated "常用收藏" View
  if (mode === 'favorites') {
    return (
      <section aria-labelledby="favorites-hub-heading" className="space-y-6">
        <div className="bento-card-static p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-[#FFF8E1] dark:bg-[#3A301B] border-2 border-[#FFD166]/60 flex items-center justify-center text-[#F59E0B] dark:text-[#FFD97D] shrink-0">
                <Star className="w-6 h-6 fill-current" aria-hidden="true" />
              </span>
              <div>
                <h1
                  id="favorites-hub-heading"
                  className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]"
                >
                  {t('favoritesTitle')}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 tabular-nums">
                  {t('recentTools')} · {favoriteMetaList.length} / {TOOL_CATALOG.length}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoAllTools}
              className="tactile-btn-soft min-h-[44px] px-4 py-2 text-xs sm:text-sm font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer self-start sm:self-auto"
            >
              {t('navHome')} →
            </button>
          </div>
        </div>

        {favoriteMetaList.length === 0 ? (
          <div className="bento-card-static p-8 text-center">
            <div className="text-3xl mb-2" aria-hidden="true">⭐</div>
            <p className="text-sm font-bold text-[var(--text-secondary)]">
              {t('favoritesEmpty')}
            </p>
            <button
              type="button"
              onClick={onGoAllTools}
              className="tactile-btn mt-4 min-h-[46px] px-5 py-2.5 text-sm font-bold bg-[#FFD166] text-[#2D3142] cursor-pointer"
            >
              {t('navHome')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteMetaList.map((tool) => renderBentoCard(tool, false))}
          </div>
        )}

        {recentMetaList.length > 0 && (
          <div className="space-y-3 pt-2">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#4ECDC4]" aria-hidden="true" />
              {t('recentTools')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {recentMetaList.map((tool) => {
                const palette = TOOL_COLOR_PALETTE[tool.colorTheme];
                const isFav = favoriteTools.includes(tool.id);
                return (
                  <div
                    key={tool.id}
                    className="bento-card p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTool(tool.id)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0 ${palette.badgeBg}`}
                      >
                        {tool.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                          {t(tool.shortKey)}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {t(palette.labelKey)}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tool.id)}
                      aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                      className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center cursor-pointer shrink-0 ${
                        isFav
                          ? 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#F59E0B]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  }

  // Main "全部工具" Playful Pastel Bento Grid Home View (12 Tools + Global Smart Search)
  return (
    <section aria-labelledby="home-hub-heading" className="space-y-6">
      {/* Top Playful Notebook Welcome + Search + Quick Actions */}
      <div className="bento-card-static p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0EE] dark:bg-[#3D2523] text-[#D94E43] dark:text-[#FF9E96] text-xs font-extrabold">
              <span aria-hidden="true">✨</span>
              <span>{t('appTagline')}</span>
            </div>
            <h1
              id="home-hub-heading"
              className="mt-2.5 font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[var(--text-primary)] leading-tight text-balance"
            >
              {t('homeHeroTitle')}
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">
              {t('homeHeroDesc')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTool('emergency-cards')}
              className="tactile-btn min-h-[48px] px-5 py-2.5 bg-[#FF5964] hover:bg-[#EE4A55] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('homeEmergencyShortcut')}</span>
            </button>

            <button
              type="button"
              onClick={() => void pwa.handleAddShortcutClick()}
              disabled={pwa.isChecking}
              className="tactile-btn min-h-[48px] px-5 py-2.5 bg-[#4ECDC4] hover:bg-[#42BEB5] dark:bg-[#2CA9A0] text-[#173533] dark:text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-70"
            >
              {pwa.isChecking ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>{t('pwaChecking')}</span>
                </>
              ) : pwa.isLikelyInstalled ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('pwaTitle')}</span>
                </>
              ) : (
                <>
                  <PlusSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('pwaTitle')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Global Cross-Tool Search Input + 6-Language Quick Switch */}
        <div className="mt-5 pt-5 border-t-2 border-[var(--border-notebook)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="tactile-input w-full pl-11 pr-4 py-2 text-sm font-medium placeholder:text-[var(--text-secondary)]/75"
            />
          </div>

          <div
            role="group"
            aria-label={t('languageLabel')}
            className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full"
          >
            {languages.map((item) => {
              const selected = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  className={`min-h-[36px] px-3 py-1 text-xs font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Instant Cross-Tool Smart Search Matches */}
        {smartMatches.length > 0 && (
          <div className="mt-4 pt-4 border-t-2 border-dashed border-[var(--border-notebook)] space-y-2.5">
            <div className="text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('smartSearchTitle')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {smartMatches.map((match) => (
                <div
                  key={match.id}
                  className="rounded-2xl p-3 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] hover:border-[#4ECDC4] flex items-center justify-between gap-2.5 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSmartJump(match.action)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {match.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                        {match.title}
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                        {match.subtitle}
                      </div>
                    </div>
                  </button>

                  {match.copyCode ? (
                    <button
                      type="button"
                      onClick={() => void handleQuickCopy(match.copyCode!)}
                      className="tactile-btn min-h-[36px] px-3 py-1 bg-[#4ECDC4] text-[#133734] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>{match.copyCode}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSmartJump(match.action)}
                      className="tactile-btn-soft min-h-[36px] px-3 py-1 bg-[var(--bg-card)] text-[var(--text-primary)] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {match.action.kind === 'emergency-card' && (
                        <Maximize2 className="w-3 h-3 text-[#FF5964]" aria-hidden="true" />
                      )}
                      <span>{match.badge}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Top Pinned Favorites & Recently Used Quick Strip */}
      {!query.trim() && quickStripTools.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-sm font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Star className="w-4 h-4 text-[#F59E0B] fill-current" aria-hidden="true" />
              <span>
                {t('navFavorites')} · {t('recentTools')}
              </span>
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickStripTools.map(({ tool, isFav }) => {
              const palette = TOOL_COLOR_PALETTE[tool.colorTheme];
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className="bento-card min-h-[60px] p-3 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 ${palette.badgeBg}`}
                  >
                    {tool.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                      {t(tool.shortKey)}
                    </div>
                    <div className="text-[10px] font-bold text-[var(--text-secondary)] flex items-center gap-1">
                      {isFav ? (
                        <span className="text-[#D98200] dark:text-[#FFD97D]">★ {t('navFavorites')}</span>
                      ) : (
                        <span>{t('recentTools')}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Asymmetrical Playful Pastel Bento Grid (12 Tools) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {t('allToolsTitle')}
          </h2>
          <span className="text-xs font-mono font-bold tabular-nums px-2.5 py-1 rounded-full bg-[var(--bg-card)] border-2 border-[var(--border-notebook)] text-[var(--text-secondary)]">
            {filteredTools.length} / {TOOL_CATALOG.length}
          </span>
        </div>

        {filteredTools.length === 0 && smartMatches.length === 0 ? (
          <div className="bento-card-static p-8 text-center">
            <p className="text-sm font-bold text-[var(--text-secondary)]">
              {t('noSearchResults')}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="tactile-btn mt-4 min-h-[44px] px-5 py-2 text-xs font-extrabold bg-[#4ECDC4] text-[#173533] cursor-pointer"
            >
              {t('clear')}
            </button>
          </div>
        ) : filteredTools.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTools.map((tool) => renderBentoCard(tool, !query.trim()))}
          </div>
        ) : null}
      </div>
    </section>
  );
};
