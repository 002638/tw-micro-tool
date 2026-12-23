import { useEffect } from 'react';
import {
  BarChart3,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import { TOOL_CATALOG, TOOL_COLOR_PALETTE, ToolId } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { DetailedTrafficStats, TrafficSummaryData } from '../services/trafficStats';
import { ToolIcon } from './ToolIcon';

interface TrafficStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: TrafficSummaryData | null;
  details: DetailedTrafficStats | null;
  isLoading: boolean;
  isOfflineFallback: boolean;
  onRefresh: () => void;
  onSelectTool: (toolId: ToolId) => void;
}

const TOOL_MAP = new Map(TOOL_CATALOG.map((item) => [item.id, item]));

function formatCount(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US');
}

export function TrafficStatsModal({
  isOpen,
  onClose,
  summary,
  details,
  isLoading,
  isOfflineFallback,
  onRefresh,
  onSelectTool,
}: TrafficStatsModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalVisits = details?.totalVisits ?? summary?.totalVisits ?? null;
  const todayVisits = details?.todayVisits ?? summary?.todayVisits ?? null;
  const last7DaysTotal = details?.last7DaysTotal ?? null;

  const dailySeries = details?.dailySeries ?? [];
  const maxDailyVisits = Math.max(1, ...dailySeries.map((d) => d.visits));
  const hasAnyDailyData = dailySeries.some((d) => d.visits > 0);

  const toolRankings = details?.toolRankings ?? [];
  const maxToolViews = Math.max(1, ...toolRankings.map((r) => r.views));
  const hasAnyToolData = toolRankings.some((r) => r.views > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#2D3142]/45 dark:bg-black/65 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="traffic-stats-modal-title"
    >
      <div
        className="bento-card-static w-full max-w-[680px] max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b-2 border-[var(--border-notebook)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="traffic-stats-modal-title"
                className="font-display text-lg font-extrabold text-[var(--text-primary)] truncate"
              >
                {t('trafficModalTitle')}
              </h2>
              <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                {t('trafficModalSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="tactile-btn-soft min-h-[40px] px-3 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#147D75] dark:text-[#5CD8CF] ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {isLoading ? t('trafficRefreshing') : t('trafficRefresh')}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="tactile-btn-soft min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 no-scrollbar">
          {/* Offline Cache Notice */}
          {isOfflineFallback && (
            <div
              role="status"
              className="rounded-2xl bg-[#FFF8E1] dark:bg-[#3A301B] border-2 border-[#FFD166]/60 px-3.5 py-2.5 text-xs font-bold text-[#9A6700] dark:text-[#FFD97D] flex items-center gap-2"
            >
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('trafficOfflineCached')}</span>
            </div>
          )}

          {/* Section 1: 3-Column Core KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {/* Total Visits */}
            <div className="rounded-2xl bg-[#FFF0EE] dark:bg-[#3D2523] border-2 border-[#FFD6D2] dark:border-[#5D3734] p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-bold text-[#B94137] dark:text-[#FFB4AD] truncate">
                {t('trafficKpiTotal')}
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-[#2D3142] dark:text-[#FAF5F0] leading-tight">
                {isLoading && totalVisits === null ? (
                  <span className="inline-block w-14 h-7 rounded-lg bg-black/8 dark:bg-white/10 animate-pulse" />
                ) : (
                  formatCount(totalVisits)
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#B94137]/80 dark:text-[#FFB4AD]/80">
                {t('trafficUnitVisits')}
              </div>
            </div>

            {/* Today Visits */}
            <div className="rounded-2xl bg-[#FFF8E1] dark:bg-[#3A301B] border-2 border-[#FFE39A] dark:border-[#5A4B29] p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-bold text-[#9A6700] dark:text-[#FFD97D] truncate">
                {t('trafficKpiToday')}
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-[#2D3142] dark:text-[#FAF5F0] leading-tight">
                {isLoading && todayVisits === null ? (
                  <span className="inline-block w-12 h-7 rounded-lg bg-black/8 dark:bg-white/10 animate-pulse" />
                ) : (
                  formatCount(todayVisits)
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#9A6700]/80 dark:text-[#FFD97D]/80 truncate">
                {t('trafficTaipeiTzNote')}
              </div>
            </div>

            {/* Last 7 Days */}
            <div className="rounded-2xl bg-[#E9FAF8] dark:bg-[#1B3634] border-2 border-[#B8EDE8] dark:border-[#2C5653] p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-bold text-[#147D75] dark:text-[#5CD8CF] truncate">
                {t('trafficKpi7Days')}
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-[#2D3142] dark:text-[#FAF5F0] leading-tight">
                {isLoading && last7DaysTotal === null ? (
                  <span className="inline-block w-14 h-7 rounded-lg bg-black/8 dark:bg-white/10 animate-pulse" />
                ) : (
                  formatCount(last7DaysTotal)
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#147D75]/80 dark:text-[#5CD8CF]/80">
                {t('trafficUnitVisits')}
              </div>
            </div>
          </div>

          {/* Section 2: 7-Day Daily Trend Chart */}
          <section aria-label={t('trafficTrendTitle')} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#FF8A80]" aria-hidden="true" />
                <span>{t('trafficTrendTitle')}</span>
              </h3>
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                {t('trafficTaipeiTzNote')}
              </span>
            </div>

            <div className="rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] p-4">
              {isLoading && dailySeries.length === 0 ? (
                <div className="h-36 grid grid-cols-7 items-end gap-2 sm:gap-3 pt-4">
                  {[38, 60, 45, 78, 52, 68, 90].map((h, i) => (
                    <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div
                        className="w-full max-w-[36px] rounded-t-xl bg-[var(--border-notebook)] animate-pulse"
                        style={{ height: `${h}%` }}
                      />
                      <div className="w-8 h-3 rounded bg-[var(--border-notebook)] animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : !hasAnyDailyData ? (
                <div className="h-28 flex items-center justify-center text-xs font-semibold text-[var(--text-secondary)] text-center px-4">
                  {t('trafficTrendEmpty')}
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end pt-2">
                  {dailySeries.map((day) => {
                    const ratio = day.visits > 0 ? Math.max(12, Math.round((day.visits / maxDailyVisits) * 100)) : 6;
                    return (
                      <div
                        key={day.dateKey}
                        title={`${day.dateKey}: ${formatCount(day.visits)}`}
                        className="flex flex-col items-center gap-1.5 min-w-0"
                      >
                        <span
                          className={`font-mono tabular-nums text-[11px] sm:text-xs font-extrabold leading-none ${
                            day.isToday
                              ? 'text-[#D94E43] dark:text-[#FF9E96]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {formatCount(day.visits)}
                        </span>

                        <div className="w-full h-28 flex items-end justify-center border-b-2 border-[var(--border-notebook)] pb-0.5">
                          <div
                            className={`w-full max-w-[34px] rounded-t-xl transition-all duration-300 ${
                              day.isToday
                                ? 'bg-[#FF8A80] dark:bg-[#FF9E96]'
                                : day.visits > 0
                                  ? 'bg-[#4ECDC4] dark:bg-[#5CD8CF]'
                                  : 'bg-[var(--border-notebook)]'
                            }`}
                            style={{ height: `${ratio}%` }}
                          />
                        </div>

                        <div className="flex flex-col items-center leading-tight">
                          <span
                            className={`font-mono tabular-nums text-[10px] sm:text-[11px] font-bold ${
                              day.isToday
                                ? 'text-[#D94E43] dark:text-[#FF9E96]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {day.shortLabel}
                          </span>
                          {day.isToday && (
                            <span className="text-[10px] font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                              {t('trafficTrendTodayBadge')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Section 3: 12-Tool Popularity Ranking */}
          <section aria-label={t('trafficRankingTitle')} className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D98200] dark:text-[#FFD97D]" aria-hidden="true" />
                <span>{t('trafficRankingTitle')}</span>
              </h3>
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {t('trafficRankingHint')}
              </span>
            </div>

            <div className="rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] divide-y divide-[var(--border-notebook)] overflow-hidden">
              {isLoading && toolRankings.length === 0 ? (
                <div className="p-4 space-y-3">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="h-9 rounded-xl bg-[var(--border-notebook)]/70 animate-pulse" />
                  ))}
                </div>
              ) : toolRankings.length === 0 ? (
                <div className="p-6 text-center text-xs font-semibold text-[var(--text-secondary)]">
                  {t('trafficRankingEmpty')}
                </div>
              ) : (
                toolRankings.map((item, idx) => {
                  const meta = TOOL_MAP.get(item.toolId);
                  if (!meta) return null;
                  const palette = TOOL_COLOR_PALETTE[meta.colorTheme];
                  const barWidth = hasAnyToolData
                    ? Math.max(item.views > 0 ? 6 : 0, Math.round((item.views / maxToolViews) * 100))
                    : 0;
                  const rankBadgeClass =
                    idx === 0
                      ? 'bg-[#FFD166] text-[#2D3142]'
                      : idx === 1
                        ? 'bg-[#FF8A80] text-[#2D3142]'
                        : idx === 2
                          ? 'bg-[#4ECDC4] text-[#173533]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]';

                  return (
                    <button
                      key={item.toolId}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectTool(item.toolId);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer group"
                    >
                      <span
                        className={`w-6 h-6 rounded-full font-mono tabular-nums text-[11px] font-extrabold flex items-center justify-center shrink-0 ${rankBadgeClass}`}
                      >
                        {idx + 1}
                      </span>

                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${palette.badgeBg} ${palette.badgeText}`}
                      >
                        <ToolIcon name={meta.iconName} className="w-4 h-4" />
                      </span>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] truncate">
                            {t(meta.shortKey)}
                          </span>
                          <span className="font-mono tabular-nums text-xs font-extrabold text-[var(--text-primary)] shrink-0">
                            {formatCount(item.views)}{' '}
                            <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                              {t('trafficRankingViewsUnit')}
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--border-notebook)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: palette.accentHex,
                            }}
                          />
                        </div>
                      </div>

                      <ChevronRight
                        className="w-4 h-4 text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Privacy & Dedup Note */}
          <div className="flex items-start gap-2 text-[11px] font-semibold text-[var(--text-secondary)] leading-relaxed pt-1">
            <ShieldCheck className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t('trafficPrivacyNote')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
