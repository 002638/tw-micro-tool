import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  calculateTaiwanAnnualLeave,
  HolidayYear,
  TAIWAN_HOLIDAYS,
} from '../data/holidaysData';
import { useI18n } from '../i18n/I18nContext';

interface HolidayCalendarToolProps {
  isActive: boolean;
  initialYear?: HolidayYear | null;
}

const WEEKDAY_HEADERS = ['日', '一', '二', '三', '四', '五', '六'];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const HolidayCalendarTool: React.FC<HolidayCalendarToolProps> = ({
  isActive,
  initialYear,
}) => {
  const { t, pick } = useI18n();

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const defaultYear: HolidayYear = today.getFullYear() >= 2027 ? 2027 : 2026;
  const [selectedYear, setSelectedYear] = useState<HolidayYear>(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(() =>
    today.getFullYear() === defaultYear ? today.getMonth() : 0
  );
  const [hireDate, setHireDate] = useState<string>('2024-03-01');

  useEffect(() => {
    if (initialYear === 2026 || initialYear === 2027) {
      setSelectedYear(initialYear);
      setSelectedMonth(0);
    }
  }, [initialYear]);

  const holidaysForYear = useMemo(
    () => TAIWAN_HOLIDAYS.filter((h) => h.year === selectedYear),
    [selectedYear]
  );

  const redDateMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of TAIWAN_HOLIDAYS) {
      for (const d of h.redDates) {
        map.set(d, pick(h.name));
      }
    }
    return map;
  }, [pick]);

  // Next upcoming holiday countdown across 2026–2027
  const nextHolidayInfo = useMemo(() => {
    const todayMs = today.getTime();
    for (const h of TAIWAN_HOLIDAYS) {
      const start = new Date(`${h.startDate}T00:00:00`).getTime();
      const end = new Date(`${h.endDate}T23:59:59`).getTime();
      if (todayMs >= start && todayMs <= end) {
        return { holiday: h, daysUntil: 0, inProgress: true };
      }
      if (start > todayMs) {
        const diffDays = Math.ceil((start - todayMs) / (1000 * 60 * 60 * 24));
        return { holiday: h, daysUntil: diffDays, inProgress: false };
      }
    }
    const last = TAIWAN_HOLIDAYS[TAIWAN_HOLIDAYS.length - 1];
    return { holiday: last, daysUntil: 0, inProgress: false };
  }, [today]);

  // Build calendar cells for selectedYear & selectedMonth
  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(selectedYear, selectedMonth, 1).getDay();
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null; weekday: number }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, iso: null, weekday: i });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const weekday = (firstWeekday + d - 1) % 7;
      cells.push({ day: d, iso: toIsoDate(selectedYear, selectedMonth, d), weekday });
    }
    return cells;
  }, [selectedYear, selectedMonth]);

  const leaveStats = useMemo(() => calculateTaiwanAnnualLeave(hireDate, today), [hireDate, today]);

  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const handleStepMonth = (delta: number) => {
    let nextM = selectedMonth + delta;
    let nextY: HolidayYear = selectedYear;
    if (nextM < 0) {
      if (selectedYear === 2027) {
        nextY = 2026;
        nextM = 11;
      } else {
        nextM = 0;
      }
    } else if (nextM > 11) {
      if (selectedYear === 2026) {
        nextY = 2027;
        nextM = 0;
      } else {
        nextM = 11;
      }
    }
    setSelectedYear(nextY);
    setSelectedMonth(nextM);
  };

  if (!isActive) return null;

  const rocYear = selectedYear - 1911;

  return (
    <section id="holiday-calendar" aria-labelledby="holiday-heading" className="space-y-6">
      {/* Header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#147D75] dark:text-[#5CD8CF]">
          <span>2026 (115年) · 2027 (116年)</span>
          <span aria-hidden="true">·</span>
          <span>{t('holZeroMakeup')}</span>
        </div>
        <h1
          id="holiday-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] text-balance"
        >
          📅 {t('tool_holiday_full')}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl">
          {t('tool_holiday_desc')}
        </p>
      </div>

      {/* Live Countdown Banner + Year Switcher */}
      <div className="bento-card-static bg-[#E9FAF8] dark:bg-[#1B3634] border-[#BCEEE9] dark:border-[#2C5A56] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#4ECDC4] text-[#133734] flex items-center justify-center shrink-0 shadow-xs">
            <Sun className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#147D75] dark:text-[#80EAE2]">
              {nextHolidayInfo.inProgress ? t('holInProgress') : t('holNextCountdown')}
            </div>
            <div className="font-display text-xl sm:text-2xl font-black text-[var(--text-primary)] flex flex-wrap items-baseline gap-2 mt-0.5">
              <span>{pick(nextHolidayInfo.holiday.name)}</span>
              {!nextHolidayInfo.inProgress && (
                <span className="font-mono tabular-nums text-[#D94E43] dark:text-[#FF9E96]">
                  {nextHolidayInfo.daysUntil} {t('holCountdownDays')}
                </span>
              )}
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)] mt-0.5">
              {pick(nextHolidayInfo.holiday.note)}
            </div>
          </div>
        </div>

        {/* Year Switcher */}
        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[var(--bg-card)] border-2 border-[var(--border-notebook)] self-start md:self-auto shrink-0">
          {([2026, 2027] as HolidayYear[]).map((yr) => {
            const active = selectedYear === yr;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`min-h-[42px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold font-mono tabular-nums transition-all cursor-pointer ${
                  active
                    ? 'tactile-btn bg-[#4ECDC4] text-[#133734]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {yr} ({yr - 1911}年)
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Monthly Calendar + Full Year Holidays List */}
        <div className="lg:col-span-7 space-y-6">
          {/* Interactive Monthly Calendar */}
          <div className="bento-card-static p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {selectedYear} / {String(selectedMonth + 1).padStart(2, '0')} · 民國 {rocYear} 年
                </span>
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepMonth(-1)}
                  aria-label="Previous Month"
                  className="tactile-btn-soft min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepMonth(1)}
                  aria-label="Next Month"
                  className="tactile-btn-soft min-h-[40px] min-w-[40px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-extrabold mb-2">
              {WEEKDAY_HEADERS.map((wd, i) => (
                <div
                  key={wd}
                  className={`py-1 ${
                    i === 0 || i === 6
                      ? 'text-[#D94E43] dark:text-[#FF9E96]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Month Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return <div key={`empty-${idx}`} className="min-h-[46px]" />;
                }
                const holidayLabel = redDateMap.get(cell.iso);
                const isToday = cell.iso === todayIso;
                const isWeekend = cell.weekday === 0 || cell.weekday === 6;

                return (
                  <div
                    key={cell.iso}
                    title={holidayLabel ?? cell.iso}
                    className={`min-h-[48px] rounded-2xl p-1.5 flex flex-col items-center justify-center text-center border transition-colors ${
                      isToday
                        ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142] border-transparent font-black'
                        : holidayLabel
                        ? 'bg-[#FFECEE] dark:bg-[#3E2125] border-[#FFC7CD] dark:border-[#6A353B] text-[#C62834] dark:text-[#FFA0A6] font-extrabold'
                        : isWeekend
                        ? 'bg-[#FAF8F5] dark:bg-[#2F2926] border-transparent text-[#D94E43] dark:text-[#FF9E96] font-bold'
                        : 'bg-[var(--bg-canvas)] border-transparent text-[var(--text-primary)] font-semibold'
                    }`}
                  >
                    <span className="font-mono tabular-nums text-sm leading-none">{cell.day}</span>
                    {holidayLabel && (
                      <span className="mt-1 text-[9px] leading-none truncate w-full px-0.5">
                        {holidayLabel.slice(0, 3)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Long Weekends & Bridge-Leave List */}
          <div className="space-y-3">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)] px-1">
              {selectedYear} {t('holLongWeekends')}
            </h2>

            <div className="space-y-3">
              {holidaysForYear.map((h) => {
                const startMonthIdx = Number(h.startDate.split('-')[1]) - 1;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedMonth(startMonthIdx)}
                    className="bento-card w-full text-left p-4 sm:p-5 flex flex-col gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                          {pick(h.name)}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] mt-0.5">
                          {pick(h.note)}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full font-mono tabular-nums text-xs font-extrabold whitespace-nowrap shrink-0 ${
                          h.isLongWeekend
                            ? 'bg-[#FFF0EE] dark:bg-[#3D2523] text-[#D94E43] dark:text-[#FF9E96]'
                            : 'bg-[#EAF7FD] dark:bg-[#1C313D] text-[#1877A8] dark:text-[#74CDF2]'
                        }`}
                      >
                        {h.days} {t('holDaysUnit')}
                      </span>
                    </div>

                    {h.leaveTip && (
                      <div className="rounded-2xl px-3.5 py-2 bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D] text-xs font-bold flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t('holLeaveStrategyBadge')}：{pick(h.leaveTip)}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Taiwan Labor Law Article 38 Annual Leave Calculator */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
          <div className="bento-card-static overflow-hidden">
            <div className="bg-[#5BC0EB] dark:bg-[#1D739B] text-[#102E3F] dark:text-white px-5 py-4 flex items-center gap-2.5">
              <Briefcase className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-base sm:text-lg font-extrabold">
                {t('holAnnualLeaveTitle')}
              </h2>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <label
                  htmlFor="hire-date-input"
                  className="block text-sm font-extrabold text-[var(--text-primary)] mb-2"
                >
                  {t('holHireDateLabel')}
                </label>
                <input
                  id="hire-date-input"
                  type="date"
                  value={hireDate}
                  onChange={(e) => setHireDate(e.target.value)}
                  className="tactile-input w-full px-4 py-2.5 font-mono text-base font-bold"
                />
              </div>

              {/* Result Box */}
              <div className="rounded-[18px] p-5 bg-[#EAF7FD] dark:bg-[#1C313D] border-2 border-[#BCE4F8] dark:border-[#2C5368] text-center">
                <div className="text-xs font-bold text-[#1877A8] dark:text-[#9ADDF8]">
                  {t('holStatutoryDays')}
                </div>
                <div className="mt-1 font-mono tabular-nums text-4xl font-black text-[#147D75] dark:text-[#80EAE2]">
                  {leaveStats.statutoryDays}{' '}
                  <span className="text-lg font-display">{t('holDaysUnit')}</span>
                </div>
                <div className="mt-1.5 text-xs font-bold text-[var(--text-secondary)] font-mono tabular-nums">
                  {t('holWorkedDuration')}：{leaveStats.yearsWorked} {t('holYearsUnit')}{' '}
                  {leaveStats.monthsWorked} {t('holMonthsUnit')}
                </div>
              </div>

              {leaveStats.nextMilestoneDays !== null && (
                <div className="flex items-center justify-between text-xs sm:text-sm px-3 py-2.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="font-bold text-[var(--text-secondary)]">
                    {t('holNextMilestone')}
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-[#1877A8] dark:text-[#74CDF2]">
                    {leaveStats.nextMilestoneDays} {t('holDaysUnit')}
                  </span>
                </div>
              )}

              {/* Quick Labor Law Article 38 Reference */}
              <div className="pt-3 border-t-2 border-[var(--border-notebook)] space-y-1.5 text-xs text-[var(--text-secondary)]">
                {[
                  ['6m – 1y', '3'],
                  ['1y – 2y', '7'],
                  ['2y – 3y', '10'],
                  ['3y – 5y', '14'],
                  ['5y – 10y', '15'],
                  ['10y+', '16–30'],
                ].map(([tenure, days]) => (
                  <div key={tenure} className="flex items-center justify-between font-mono tabular-nums">
                    <span>{tenure}</span>
                    <span className="font-extrabold text-[var(--text-primary)]">
                      {days} {t('holDaysUnit')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
