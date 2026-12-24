import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Globe,
  LayoutGrid,
  Moon,
  PlusSquare,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  Type,
  WifiOff,
} from 'lucide-react';
import { BankCodesTool } from './components/BankCodesTool';
import { BillSplitterTool } from './components/BillSplitterTool';
import { CurrencyRemitTool } from './components/CurrencyRemitTool';
import { DirectMessageTool } from './components/DirectMessageTool';
import { EcommerceCompareTool } from './components/EcommerceCompareTool';
import { EmergencyCardsTool } from './components/EmergencyCardsTool';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HolidayCalendarTool } from './components/HolidayCalendarTool';
import { HomeHub, SmartJumpAction } from './components/HomeHub';
import { InvoiceBarcodeTool } from './components/InvoiceBarcodeTool';
import { PromoKitStudio } from './components/PromoKitStudio';
import { PWAFeedbackOverlay } from './components/PWAInstallSection';
import { RentElectricityTool } from './components/RentElectricityTool';
import { SalaryOvertimeTool } from './components/SalaryOvertimeTool';
import { TaiwanConverterTool } from './components/TaiwanConverterTool';
import { ToolIcon } from './components/ToolIcon';
import { TrafficStatsModal } from './components/TrafficStatsModal';
import { WatermarkTool } from './components/WatermarkTool';
import { ToastProvider, useToast } from './context/ToastContext';
import { CurrencyCode } from './data/currencyData';
import { HolidayYear } from './data/holidaysData';
import {
  TOOL_CATALOG,
  TOOL_COLOR_PALETTE,
  ToolColorTheme,
  ToolId,
  ViewId,
} from './data/toolsConfig';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useTrafficStats } from './hooks/useTrafficStats';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { LangCode } from './i18n/types';

type ThemeMode = 'light' | 'dark';
type FontScaleMode = 'normal' | 'large';

const THEME_STORAGE_KEY = 'tw_microtools_theme_v1';
const FONT_SCALE_STORAGE_KEY = 'tw_microtools_fontscale_v1';
const RECENT_STORAGE_KEY = 'tw_microtools_recent_v1';
const FAVORITES_STORAGE_KEY = 'tw_microtools_favorites_v1';

const DEFAULT_FAVORITES: ToolId[] = [
  'bill-splitter',
  'invoice-barcode',
  'currency-remit',
  'emergency-cards',
];
const DEFAULT_RECENTS: ToolId[] = [
  'bill-splitter',
  'currency-remit',
  'invoice-barcode',
  'holiday-calendar',
];

const VALID_VIEW_IDS = new Set<string>(['home', 'favorites', ...TOOL_CATALOG.map((t) => t.id)]);

function isPromoModeFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const promo = params.get('promo');
    if (promo === '1' || promo === 'true') return true;
    if (window.location.hash.replace(/^#\/?/, '').trim().toLowerCase() === 'promo') {
      return true;
    }
  } catch {
    // Ignore URL errors
  }
  return false;
}

function getInitialViewFromUrl(): ViewId {
  if (typeof window === 'undefined') return 'home';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramTool = params.get('tool');
    if (paramTool && VALID_VIEW_IDS.has(paramTool)) {
      return paramTool as ViewId;
    }
    const hashTool = window.location.hash.replace(/^#\/?/, '').trim();
    if (hashTool && VALID_VIEW_IDS.has(hashTool)) {
      return hashTool as ViewId;
    }
  } catch {
    // Ignore URL errors
  }
  return 'home';
}

function getInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function getInitialFontScale(): FontScaleMode {
  try {
    const saved = window.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (saved === 'large' || saved === 'normal') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'normal';
}

function loadToolList(key: string, fallback: ToolId[], allowEmpty = false): ToolId[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as string[];
    const validIds = new Set<string>(TOOL_CATALOG.map((t) => t.id));
    const filtered = parsed.filter((id): id is ToolId => validIds.has(id));
    if (allowEmpty) return filtered;
    return filtered.length > 0 ? filtered.slice(0, 5) : fallback;
  } catch {
    return fallback;
  }
}

const SIDEBAR_GROUPS: { id: string; titleKey: string; themes: ToolColorTheme[] }[] = [
  { id: 'finance-group', titleKey: 'colorCatFinance', themes: ['finance'] },
  { id: 'utility-group', titleKey: 'colorCatUtility', themes: ['utility'] },
  { id: 'safety-group', titleKey: 'colorCatSafety', themes: ['watermark', 'emergency'] },
];

function AppShell() {
  const { t, lang, setLang, languages } = useI18n();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();
  const traffic = useTrafficStats();

  const [activeView, setActiveView] = useState<ViewId>(getInitialViewFromUrl);
  const [isPromoMode, setIsPromoMode] = useState<boolean>(isPromoModeFromUrl);
  const [recentTools, setRecentTools] = useState<ToolId[]>(() =>
    loadToolList(RECENT_STORAGE_KEY, DEFAULT_RECENTS)
  );
  const [favoriteTools, setFavoriteTools] = useState<ToolId[]>(() =>
    loadToolList(FAVORITES_STORAGE_KEY, DEFAULT_FAVORITES, true)
  );
  const [sharedCopied, setSharedCopied] = useState<boolean>(false);
  const [isTrafficModalOpen, setIsTrafficModalOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [fontScale, setFontScale] = useState<FontScaleMode>(getInitialFontScale);

  // Cross-tool deep-jump states (populated by Global Smart Search)
  const [jumpBankQuery, setJumpBankQuery] = useState<string>('');
  const [jumpEmergencyCardId, setJumpEmergencyCardId] = useState<string | null>(null);
  const [jumpCurrencyCode, setJumpCurrencyCode] = useState<CurrencyCode | null>(null);
  const [jumpHolidayYear, setJumpHolidayYear] = useState<HolidayYear | null>(null);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // Ignore storage errors
    }
  }, [fontScale]);

  // Listen for browser Back/Forward navigation on ?tool= and ?promo=1 URLs
  useEffect(() => {
    const handlePopState = () => {
      setIsPromoMode(isPromoModeFromUrl());
      setActiveView(getInitialViewFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Record anonymous tool popularity view at most once per tab session
  useEffect(() => {
    if (!isPromoMode && activeView !== 'home' && activeView !== 'favorites') {
      traffic.recordToolView(activeView);
    }
  }, [activeView, isPromoMode, traffic.recordToolView]);

  // Keep document.title, canonical URL, and og:url in sync across views & languages
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (isPromoMode) {
      document.title = `推廣素材工作室｜${t('appName')}`;
      return;
    }
    const basePageUrl = `${window.location.origin}${window.location.pathname}`;
    const currentUrl =
      activeView === 'home' ? basePageUrl : `${basePageUrl}?tool=${encodeURIComponent(activeView)}`;

    const matchedTool =
      activeView !== 'home' && activeView !== 'favorites'
        ? TOOL_CATALOG.find((item) => item.id === activeView)
        : null;

    if (matchedTool) {
      document.title = `${t(matchedTool.shortKey)}｜${t('appName')}`;
    } else if (activeView === 'favorites') {
      document.title = `${t('navFavorites')}｜${t('appName')}`;
    } else {
      document.title = `${t('appName')}｜${t('appTagline')}`;
    }

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = currentUrl;
  }, [activeView, isPromoMode, lang, t]);

  const handleExitPromoMode = () => {
    setIsPromoMode(false);
    setActiveView('home');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('promo');
      url.searchParams.delete('tool');
      url.hash = '';
      window.history.pushState({ view: 'home' }, '', url.toString());
    } catch {
      // Ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrafficModal = () => {
    setIsTrafficModalOpen(true);
    void traffic.loadDetailedStats(false);
  };

  const handleRefreshTrafficModal = async () => {
    const ok = await traffic.loadDetailedStats(true);
    showToast(ok ? t('trafficRefreshedToast') : t('trafficOfflineToast'), ok ? 'mint' : 'peach');
  };

  const formatStatCount = (val: number | undefined): string =>
    typeof val === 'number' && Number.isFinite(val) ? val.toLocaleString('en-US') : '—';

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleFontScale = () => {
    setFontScale((prev) => {
      const next: FontScaleMode = prev === 'large' ? 'normal' : 'large';
      showToast(next === 'large' ? t('toastLargeTextOn') : t('toastLargeTextOff'), 'mint');
      return next;
    });
  };

  const handleToggleFavorite = (toolId: ToolId) => {
    setFavoriteTools((prev) => {
      const exists = prev.includes(toolId);
      const next = exists ? prev.filter((id) => id !== toolId) : [toolId, ...prev];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      showToast(exists ? t('toastUnfavorited') : t('toastFavorited'), exists ? 'mint' : 'peach');
      return next;
    });
  };

  const syncUrlWithView = (view: ViewId) => {
    try {
      const url = new URL(window.location.href);
      if (view === 'home') {
        url.searchParams.delete('tool');
      } else {
        url.searchParams.set('tool', view);
      }
      window.history.pushState({ view }, '', url.toString());
    } catch {
      // Ignore history errors in restricted iframes
    }
  };

  const handleSelectView = (view: ViewId) => {
    setActiveView(view);
    syncUrlWithView(view);
    if (view !== 'home' && view !== 'favorites') {
      setRecentTools((prev) => {
        const next = [view, ...prev.filter((id) => id !== view)].slice(0, 5);
        try {
          window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSmartJump = (action: SmartJumpAction) => {
    if (action.kind === 'bank') {
      setJumpBankQuery(action.code);
      handleSelectView('bank-codes');
      return;
    }
    if (action.kind === 'emergency-card') {
      setJumpEmergencyCardId(action.cardId);
      handleSelectView('emergency-cards');
      return;
    }
    if (action.kind === 'currency') {
      setJumpCurrencyCode(action.code);
      handleSelectView('currency-remit');
      return;
    }
    if (action.kind === 'holiday') {
      setJumpHolidayYear(action.year);
      handleSelectView('holiday-calendar');
    }
  };

  const handleShareUrl = async () => {
    let urlToCopy = window.location.href;
    try {
      const urlObj = new URL(window.location.href);
      if (activeView === 'home') {
        urlObj.searchParams.delete('tool');
      } else {
        urlObj.searchParams.set('tool', activeView);
      }
      urlToCopy = urlObj.toString();
    } catch {
      urlToCopy = window.location.href;
    }

    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(urlToCopy);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const input = document.createElement('input');
        input.value = urlToCopy;
        input.style.position = 'fixed';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        copied = document.execCommand('copy');
        document.body.removeChild(input);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setSharedCopied(true);
      showToast(
        activeView === 'home' ? t('toastCopied') : t('shareDirectLinkCopied'),
        'mint'
      );
      window.setTimeout(() => setSharedCopied(false), 2200);
    }
  };

  const currentToolMeta =
    activeView === 'home' || activeView === 'favorites'
      ? null
      : TOOL_CATALOG.find((item) => item.id === activeView) ?? null;

  const isCurrentFavorite = currentToolMeta ? favoriteTools.includes(currentToolMeta.id) : false;

  if (isPromoMode) {
    return <PromoKitStudio onExit={handleExitPromoMode} />;
  }

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      {/* Desktop Left Cute Icon Sidebar (>= 768px) */}
      <aside
        aria-label={t('allToolsTitle')}
        className="hidden md:flex md:flex-col md:w-64 lg:w-[272px] md:fixed md:inset-y-0 md:left-0 bg-[var(--bg-card)] border-r-2 border-[var(--border-notebook)] z-30"
      >
        {/* Sidebar Brand */}
        <div className="h-16 px-4 flex items-center border-b-2 border-[var(--border-notebook)] shrink-0">
          <button
            type="button"
            onClick={() => handleSelectView('home')}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group"
          >
            <span className="w-10 h-10 rounded-2xl bg-[#FFF0EE] dark:bg-[#3D2523] border-2 border-[#FFD6D2] dark:border-[#5D3734] flex items-center justify-center text-lg shadow-xs group-hover:scale-105 transition-transform shrink-0">
              🍱
            </span>
            <div className="min-w-0">
              <div className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] truncate">
                {t('appName')}
              </div>
              <div className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                {t('appShortName')} · Offline
              </div>
            </div>
          </button>
        </div>

        {/* Sidebar Navigation List */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 no-scrollbar">
          {/* Top Overview Links */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => handleSelectView('home')}
              className={`sidebar-nav-item w-full min-h-[44px] px-3 py-2 rounded-2xl text-sm font-bold flex items-center gap-3 transition-all cursor-pointer ${
                activeView === 'home'
                  ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142] shadow-sm'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span
                className={`sidebar-icon-badge w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  activeView === 'home'
                    ? 'bg-white/15 dark:bg-[#2D3142]/12'
                    : 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="truncate">{t('navHome')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectView('favorites')}
              className={`sidebar-nav-item w-full min-h-[44px] px-3 py-2 rounded-2xl text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                activeView === 'favorites'
                  ? 'bg-[#FFD166] dark:bg-[#D9A73B] text-[#2D3142] shadow-sm'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`sidebar-icon-badge w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    activeView === 'favorites'
                      ? 'bg-white/40 text-[#2D3142]'
                      : 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#D98200] dark:text-[#FFD97D]'
                  }`}
                >
                  <Star className="w-4 h-4 fill-current" aria-hidden="true" />
                </span>
                <span className="truncate">{t('navFavorites')}</span>
              </span>
              <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded-full bg-black/8 dark:bg-white/10">
                {favoriteTools.length}
              </span>
            </button>
          </div>

          {/* 3 Pastel Functional Groups (12 Tools) */}
          {SIDEBAR_GROUPS.map((group) => {
            const toolsInGroup = TOOL_CATALOG.filter((tool) =>
              group.themes.includes(tool.colorTheme)
            );
            return (
              <div key={group.id} className="space-y-1.5">
                <div className="px-3 text-[11px] font-bold tracking-wide text-[var(--text-secondary)]">
                  {t(group.titleKey)}
                </div>
                {toolsInGroup.map((tool) => {
                  const selected = activeView === tool.id;
                  const palette = TOOL_COLOR_PALETTE[tool.colorTheme];
                  const isFav = favoriteTools.includes(tool.id);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => handleSelectView(tool.id)}
                      className={`sidebar-nav-item w-full min-h-[44px] px-2.5 py-2 rounded-2xl text-[13.5px] font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        selected
                          ? `${palette.activeNavBg} ${palette.activeNavText} shadow-sm`
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`sidebar-icon-badge w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-white/25 text-current'
                              : `${palette.badgeBg} ${palette.badgeText}`
                          }`}
                        >
                          <ToolIcon name={tool.iconName} className="w-4 h-4" />
                        </span>
                        <span className="truncate">{t(tool.shortKey)}</span>
                      </span>
                      {isFav && (
                        <Star
                          className={`w-3.5 h-3.5 shrink-0 fill-current ${
                            selected ? 'opacity-90' : 'text-[#F5B000] dark:text-[#FFD97D]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Bottom Utility Controls */}
        <div className="p-3 border-t-2 border-[var(--border-notebook)] space-y-2.5 shrink-0">
          {/* Site Traffic Summary Trigger */}
          <button
            type="button"
            onClick={handleOpenTrafficModal}
            aria-label={t('trafficOpenStatsAria')}
            className="w-full px-3 py-2 rounded-2xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border-2 border-[var(--border-notebook)] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer group"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] flex items-center justify-center shrink-0">
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[11px] font-bold text-[var(--text-secondary)] truncate">
                  {t('trafficTotalShort')}{' '}
                  <strong className="font-mono tabular-nums text-[12px] font-extrabold text-[var(--text-primary)]">
                    {traffic.isLoadingSummary && !traffic.summary ? '…' : formatStatCount(traffic.summary?.totalVisits)}
                  </strong>
                </span>
                <span className="block text-[10.5px] font-semibold text-[var(--text-secondary)] truncate">
                  {t('trafficTodayShort')}{' '}
                  <span className="font-mono tabular-nums font-bold text-[#D94E43] dark:text-[#FF9E96]">
                    {traffic.isLoadingSummary && !traffic.summary ? '…' : formatStatCount(traffic.summary?.todayVisits)}
                  </span>
                </span>
              </span>
            </span>
            <ChevronRight
              className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => void pwa.handleAddShortcutClick()}
            disabled={pwa.isChecking}
            className="tactile-btn w-full min-h-[42px] px-3 py-2 text-xs font-bold bg-[#4ECDC4] hover:bg-[#43BEB5] dark:bg-[#2CA9A0] dark:hover:bg-[#34BCB2] text-[#173533] dark:text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
          >
            {pwa.isChecking ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span className="truncate">{t('pwaChecking')}</span>
              </>
            ) : pwa.isLikelyInstalled ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t('pwaShortBtn')} · {t('pwaAlreadyExistsBadge')}
                </span>
              </>
            ) : (
              <>
                <PlusSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('pwaShortBtn')}</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Globe
                className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                aria-label={t('languageLabel')}
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                className="w-full min-h-[40px] pl-7 pr-2 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full text-[var(--text-primary)] cursor-pointer focus:outline-none focus:border-[#4ECDC4]"
              >
                {languages.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Senior Large-Text Toggle */}
            <button
              type="button"
              onClick={toggleFontScale}
              aria-pressed={fontScale === 'large'}
              aria-label={t('fontScaleToggleLabel')}
              title={t('fontScaleToggleLabel')}
              className={`tactile-btn-soft min-h-[40px] px-2.5 flex items-center justify-center gap-1 text-xs font-extrabold cursor-pointer shrink-0 ${
                fontScale === 'large'
                  ? 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] border-[#4ECDC4]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Type className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{fontScale === 'large' ? 'A+' : 'Aa'}</span>
            </button>

            {/* Light / Dark Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
              title={theme === 'dark' ? t('themeLight') : t('themeDark')}
              className="tactile-btn-soft min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFD97D]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#A084E8]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64 lg:pl-[272px]">
        {/* Top Header Bar: Warm Creamy Oat / Warm Cocoa */}
        <header className="sticky top-0 z-30 h-14 md:h-16 bg-[var(--bg-card)]/92 backdrop-blur-md border-b-2 border-[var(--border-notebook)]">
          <div className="h-full max-w-[1080px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-2.5">
            {/* Mobile Brand / Desktop Breadcrumb */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleSelectView('home')}
                className="md:hidden flex items-center gap-2 min-w-0 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-xl bg-[#FFF0EE] dark:bg-[#3D2523] border-2 border-[#FFD6D2] dark:border-[#5D3734] flex items-center justify-center text-sm shrink-0">
                  🍱
                </span>
                <span className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] truncate">
                  {currentToolMeta ? t(currentToolMeta.shortKey) : t('appShortName')}
                </span>
              </button>

              <div className="hidden md:flex items-center gap-2 text-sm min-w-0">
                <button
                  type="button"
                  onClick={() => handleSelectView('home')}
                  className="font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('navHome')}
                </button>
                {activeView === 'favorites' && (
                  <>
                    <span aria-hidden="true" className="text-[var(--border-strong)]">/</span>
                    <span className="font-display font-bold text-[var(--text-primary)] truncate">
                      {t('navFavorites')}
                    </span>
                  </>
                )}
                {currentToolMeta && (
                  <>
                    <span aria-hidden="true" className="text-[var(--border-strong)]">/</span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${TOOL_COLOR_PALETTE[currentToolMeta.colorTheme].badgeBg} ${TOOL_COLOR_PALETTE[currentToolMeta.colorTheme].badgeText}`}
                    >
                      <span aria-hidden="true">{currentToolMeta.emoji}</span>
                      <span className="truncate">{t(currentToolMeta.shortKey)}</span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Right Contextual Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Quick Favorite Toggle when inside a Tool */}
              {currentToolMeta && (
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(currentToolMeta.id)}
                  aria-pressed={isCurrentFavorite}
                  aria-label={isCurrentFavorite ? t('removeFavorite') : t('addFavorite')}
                  title={isCurrentFavorite ? t('removeFavorite') : t('addFavorite')}
                  className={`tactile-btn-soft min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    isCurrentFavorite
                      ? 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D] border-[#FFD166]/70'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${isCurrentFavorite ? 'fill-[#FFB703] text-[#FFB703]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {isCurrentFavorite ? t('navFavorites') : t('addFavorite')}
                  </span>
                </button>
              )}

              {/* Mobile Large-Text Toggle */}
              <button
                type="button"
                onClick={toggleFontScale}
                aria-pressed={fontScale === 'large'}
                aria-label={t('fontScaleToggleLabel')}
                className={`md:hidden tactile-btn-soft min-h-[38px] px-2.5 flex items-center justify-center text-xs font-extrabold cursor-pointer ${
                  fontScale === 'large'
                    ? 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] border-[#4ECDC4]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                }`}
              >
                {fontScale === 'large' ? 'A+' : 'Aa'}
              </button>

              {/* Mobile Language Select */}
              <div className="relative md:hidden">
                <select
                  aria-label={t('languageLabel')}
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LangCode)}
                  className="min-h-[38px] px-2 py-1 text-xs font-bold rounded-full bg-[var(--bg-canvas)] text-[var(--text-primary)] border-2 border-[var(--border-notebook)] cursor-pointer"
                >
                  {languages.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobile Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
                className="md:hidden tactile-btn-soft min-h-[38px] min-w-[38px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#FFD97D]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-[#A084E8]" aria-hidden="true" />
                )}
              </button>

              {/* Share Direct Tool URL CTA (Desktop & Mobile inside a tool) */}
              <button
                type="button"
                onClick={() => void handleShareUrl()}
                aria-label={t('shareTool')}
                className="inline-flex tactile-btn-soft items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {sharedCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                    <span className="hidden sm:inline">{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-[#1877A8] dark:text-[#74CDF2]" aria-hidden="true" />
                    <span className="hidden sm:inline">{t('shareTool')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Non-Intrusive Offline Status Strip */}
        {!isOnline && (
          <div
            role="status"
            className="bg-[#FFF8E1] dark:bg-[#3A301B] border-b-2 border-[#FFD166]/60 px-4 py-2 text-xs font-bold text-[#9A6700] dark:text-[#FFD97D] flex items-center justify-center gap-2"
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('offlineBanner')}</span>
          </div>
        )}

        {/* Main Workspace Canvas (max-width: 1080px centered) */}
        <main className="flex-1 w-full max-w-[1080px] mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-6 md:pb-10">
          <HomeHub
            isActive={activeView === 'home' || activeView === 'favorites'}
            mode={activeView === 'favorites' ? 'favorites' : 'all'}
            recentTools={recentTools}
            favoriteTools={favoriteTools}
            onToggleFavorite={handleToggleFavorite}
            onSelectTool={(toolId) => handleSelectView(toolId)}
            onSmartJump={handleSmartJump}
            onGoAllTools={() => handleSelectView('home')}
            pwa={pwa}
          />
          <BillSplitterTool isActive={activeView === 'bill-splitter'} />
          <EcommerceCompareTool isActive={activeView === 'ecommerce-compare'} />
          <BankCodesTool
            isActive={activeView === 'bank-codes'}
            initialQuery={jumpBankQuery}
          />
          <TaiwanConverterTool isActive={activeView === 'taiwan-converter'} />
          <SalaryOvertimeTool isActive={activeView === 'salary-overtime'} />
          <RentElectricityTool isActive={activeView === 'rent-electricity'} />
          <CurrencyRemitTool
            isActive={activeView === 'currency-remit'}
            initialCurrency={jumpCurrencyCode}
          />
          <InvoiceBarcodeTool isActive={activeView === 'invoice-barcode'} />
          <HolidayCalendarTool
            isActive={activeView === 'holiday-calendar'}
            initialYear={jumpHolidayYear}
          />
          <EmergencyCardsTool
            isActive={activeView === 'emergency-cards'}
            initialCardId={jumpEmergencyCardId}
            onConsumedInitialCard={() => setJumpEmergencyCardId(null)}
          />
          <WatermarkTool isActive={activeView === 'id-watermark'} />
          <DirectMessageTool isActive={activeView === 'direct-message'} />
        </main>

        {/* Quiet Footer with Live Traffic Stats Trigger (Desktop & Mobile) */}
        <footer className="border-t-2 border-[var(--border-notebook)] bg-[var(--bg-card)] pb-24 md:pb-0">
          <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-[var(--text-secondary)]">
            <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3 text-center sm:text-left">
              <span>© {new Date().getFullYear()} {t('appName')}</span>
              <span className="hidden lg:inline text-[var(--border-strong)]" aria-hidden="true">·</span>
              <span className="hidden lg:inline">{t('footerNote')}</span>
            </div>

            <button
              type="button"
              onClick={handleOpenTrafficModal}
              aria-label={t('trafficOpenStatsAria')}
              className="tactile-btn-soft min-h-[38px] px-3.5 py-1.5 bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer group"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#147D75] dark:text-[#5CD8CF] shrink-0" aria-hidden="true" />
              <span className="text-[11.5px] font-bold text-[var(--text-secondary)]">
                {t('trafficTotalShort')}{' '}
                <strong className="font-mono tabular-nums text-[var(--text-primary)] font-extrabold">
                  {traffic.isLoadingSummary && !traffic.summary ? '…' : formatStatCount(traffic.summary?.totalVisits)}
                </strong>
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
              <span className="text-[11.5px] font-bold text-[var(--text-secondary)]">
                {t('trafficTodayShort')}{' '}
                <strong className="font-mono tabular-nums text-[#D94E43] dark:text-[#FF9E96] font-extrabold">
                  {traffic.isLoadingSummary && !traffic.summary ? '…' : formatStatCount(traffic.summary?.todayVisits)}
                </strong>
              </span>
              <ChevronRight
                className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform shrink-0"
                aria-hidden="true"
              />
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Floating Pill Bottom Nav (< 768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[380px]"
        style={{ bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          className="grid grid-cols-3 items-center gap-1.5 p-1.5 rounded-full bg-[var(--bg-pill-bar)] backdrop-blur-md border-2 border-[var(--border-notebook)]"
          style={{ boxShadow: 'var(--shadow-floating-nav)' }}
        >
          <button
            type="button"
            onClick={() => handleSelectView('home')}
            className={`min-h-[48px] px-2 py-1.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              activeView === 'home'
                ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('navHome')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectView('favorites')}
            className={`min-h-[48px] px-2 py-1.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              activeView === 'favorites'
                ? 'bg-[#FFD166] dark:bg-[#D9A73B] text-[#2D3142] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Star
              className={`w-4 h-4 shrink-0 ${activeView === 'favorites' ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span className="truncate">{t('navFavorites')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectView('emergency-cards')}
            className={`min-h-[48px] px-2 py-1.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              activeView === 'emergency-cards'
                ? 'bg-[#FF5964] text-white shadow-sm'
                : 'text-[#D63240] dark:text-[#FF858E] hover:bg-[#FFECEE] dark:hover:bg-[#3E2125]'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('navEmergencyPill')}</span>
          </button>
        </div>
      </nav>

      {/* Public Site Traffic Analytics Modal */}
      <TrafficStatsModal
        isOpen={isTrafficModalOpen}
        onClose={() => setIsTrafficModalOpen(false)}
        summary={traffic.summary}
        details={traffic.details}
        isLoading={traffic.isLoadingDetails}
        isOfflineFallback={traffic.isOfflineFallback}
        onRefresh={() => void handleRefreshTrafficModal()}
        onSelectTool={(toolId) => handleSelectView(toolId)}
      />

      {/* PWA Feedback Toast & Install Guide Modal */}
      <PWAFeedbackOverlay pwa={pwa} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
