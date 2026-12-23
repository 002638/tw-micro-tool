import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  ImageDown,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  CURRENCY_LIST,
  CurrencyCode,
  fetchPublicTwdRates,
  getDefaultRatesMap,
  loadStoredRates,
  saveStoredRates,
  StoredRatesState,
} from '../data/currencyData';
import { useI18n } from '../i18n/I18nContext';
import { useToast } from '../context/ToastContext';
import { ShareCardSpec } from '../utils/shareCardCanvas';
import { ShareCardModal } from './ShareCardModal';

interface CurrencyRemitToolProps {
  isActive: boolean;
  initialCurrency?: CurrencyCode | null;
}

type CalcMode = 'convert' | 'remit';

export const CurrencyRemitTool: React.FC<CurrencyRemitToolProps> = ({
  isActive,
  initialCurrency,
}) => {
  const { t, pick } = useI18n();
  const { showToast } = useToast();

  const [mode, setMode] = useState<CalcMode>('convert');
  const [targetCode, setTargetCode] = useState<CurrencyCode>('VND');
  const [ratesState, setRatesState] = useState<StoredRatesState>(() => loadStoredRates());
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Bidirectional converter inputs
  const [twdInput, setTwdInput] = useState<string>('1000');
  const [foreignInput, setForeignInput] = useState<string>(() => {
    const init = loadStoredRates().rates.VND;
    return String(Math.round(1000 * init));
  });

  // Remittance inputs
  const [remitTwd, setRemitTwd] = useState<string>('20000');
  const [remitFee, setRemitFee] = useState<string>('150');

  // Share Card Modal
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);

  const selectedCurrency = useMemo(
    () => CURRENCY_LIST.find((c) => c.code === targetCode) ?? CURRENCY_LIST[0],
    [targetCode]
  );

  const activeRate = ratesState.rates[targetCode] ?? selectedCurrency.defaultRatePerTwd;

  // Apply external jump currency from Smart Search
  useEffect(() => {
    if (initialCurrency && CURRENCY_LIST.some((c) => c.code === initialCurrency)) {
      setTargetCode(initialCurrency);
      const nextRate = ratesState.rates[initialCurrency] ?? 1;
      const meta = CURRENCY_LIST.find((c) => c.code === initialCurrency);
      const twdNum = parseFloat(twdInput) || 0;
      const converted = twdNum * nextRate;
      setForeignInput(
        converted > 0 ? converted.toFixed(meta?.decimals ?? 2).replace(/\.00$/, '') : '0'
      );
    }
  }, [initialCurrency]);

  const formatForeign = (val: number, decimals = selectedCurrency.decimals) => {
    if (!Number.isFinite(val)) return '0';
    return val.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    });
  };

  const handleSelectCurrency = (code: CurrencyCode) => {
    setTargetCode(code);
    const nextRate = ratesState.rates[code] ?? 1;
    const meta = CURRENCY_LIST.find((c) => c.code === code);
    const twdNum = parseFloat(twdInput) || 0;
    const converted = twdNum * nextRate;
    setForeignInput(
      converted > 0 ? converted.toFixed(meta?.decimals ?? 2).replace(/\.00$/, '') : '0'
    );
  };

  const handleTwdChange = (val: string) => {
    setTwdInput(val);
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num < 0) {
      setForeignInput('');
      return;
    }
    const out = num * activeRate;
    setForeignInput(out.toFixed(selectedCurrency.decimals).replace(/\.00$/, ''));
  };

  const handleForeignChange = (val: string) => {
    setForeignInput(val);
    const num = parseFloat(val);
    if (!Number.isFinite(num) || num < 0 || activeRate <= 0) {
      setTwdInput('');
      return;
    }
    const out = num / activeRate;
    setTwdInput(out.toFixed(2).replace(/\.00$/, ''));
  };

  const handleCustomRateChange = (val: string) => {
    const parsed = parseFloat(val);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const nextState: StoredRatesState = {
      rates: { ...ratesState.rates, [targetCode]: parsed },
      updatedAt: new Date().toISOString(),
      source: 'custom',
    };
    setRatesState(nextState);
    saveStoredRates(nextState);
    const twdNum = parseFloat(twdInput) || 0;
    setForeignInput((twdNum * parsed).toFixed(selectedCurrency.decimals).replace(/\.00$/, ''));
  };

  const handleResetRates = () => {
    const nextState: StoredRatesState = {
      rates: getDefaultRatesMap(),
      updatedAt: null,
      source: 'offline-default',
    };
    setRatesState(nextState);
    saveStoredRates(nextState);
    const defaultRate = nextState.rates[targetCode];
    const twdNum = parseFloat(twdInput) || 0;
    setForeignInput(
      (twdNum * defaultRate).toFixed(selectedCurrency.decimals).replace(/\.00$/, '')
    );
  };

  const handleRefreshLiveRates = async () => {
    setIsRefreshing(true);
    const fetched = await fetchPublicTwdRates();
    setIsRefreshing(false);
    if (fetched) {
      const nextState: StoredRatesState = {
        rates: fetched,
        updatedAt: new Date().toISOString(),
        source: 'public-live',
      };
      setRatesState(nextState);
      saveStoredRates(nextState);
      const nextRate = fetched[targetCode];
      const twdNum = parseFloat(twdInput) || 0;
      setForeignInput(
        (twdNum * nextRate).toFixed(selectedCurrency.decimals).replace(/\.00$/, '')
      );
      showToast(t('curRateUpdatedOk'), 'mint');
    } else {
      showToast(t('curRateOfflineFallback'), 'peach');
    }
  };

  // Calculations
  const twdNum = Math.max(0, parseFloat(twdInput) || 0);
  const convertedForeign = twdNum * activeRate;

  const remitSendNum = Math.max(0, parseFloat(remitTwd) || 0);
  const remitFeeNum = Math.max(0, parseFloat(remitFee) || 0);
  const netSendTwd = Math.max(0, remitSendNum - remitFeeNum);
  const netReceivedForeign = netSendTwd * activeRate;
  const effectiveRate = remitSendNum > 0 ? netReceivedForeign / remitSendNum : 0;

  const rateSourceText =
    ratesState.source === 'public-live'
      ? t('curSourceLive')
      : ratesState.source === 'custom'
      ? t('curSourceCustom')
      : t('curSourceOffline');

  const handleCopySummary = async () => {
    const summary =
      mode === 'convert'
        ? `NT$ ${twdNum.toLocaleString()} = ${selectedCurrency.symbol}${formatForeign(convertedForeign)} ${selectedCurrency.code} (1 TWD ≈ ${activeRate} ${selectedCurrency.code})`
        : `${t('curModeRemit')}: NT$ ${remitSendNum.toLocaleString()} - Fee NT$ ${remitFeeNum.toLocaleString()} → ${selectedCurrency.symbol}${formatForeign(netReceivedForeign)} ${selectedCurrency.code}`;
    try {
      await navigator.clipboard.writeText(summary);
      showToast(t('toastCopied'), 'mint');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = summary;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(t('toastCopied'), 'mint');
    }
  };

  const handleOpenShareCard = () => {
    if (mode === 'convert') {
      setShareSpec({
        theme: 'peach',
        badgeText: `${selectedCurrency.flag} ${t('tool_currency_short')}`,
        title: `TWD ⇄ ${selectedCurrency.code}`,
        heroLabel: `NT$ ${twdNum.toLocaleString()} ≈`,
        heroValue: `${selectedCurrency.symbol} ${formatForeign(convertedForeign)}`,
        heroSub: `1 TWD ≈ ${activeRate} ${selectedCurrency.code} (${rateSourceText})`,
        rows: [
          { label: t('curTwdAmount'), value: `NT$ ${twdNum.toLocaleString()}` },
          {
            label: pick(selectedCurrency.name),
            value: `${selectedCurrency.symbol} ${formatForeign(convertedForeign)}`,
          },
          { label: '1,000 TWD', value: `${selectedCurrency.symbol} ${formatForeign(1000 * activeRate)}` },
          { label: '10,000 TWD', value: `${selectedCurrency.symbol} ${formatForeign(10000 * activeRate)}` },
        ],
      });
    } else {
      setShareSpec({
        theme: 'peach',
        badgeText: `${selectedCurrency.flag} ${t('curModeRemit')}`,
        title: `TWD → ${selectedCurrency.code}`,
        heroLabel: t('curRemitNetResult'),
        heroValue: `${selectedCurrency.symbol} ${formatForeign(netReceivedForeign)}`,
        heroSub: `${t('curRemitEffectiveRate')}: 1 TWD ≈ ${effectiveRate.toFixed(
          selectedCurrency.decimals > 0 ? 3 : 1
        )} ${selectedCurrency.code}`,
        rows: [
          { label: t('curRemitSendTwd'), value: `NT$ ${remitSendNum.toLocaleString()}` },
          { label: t('curRemitFeeTwd'), value: `- NT$ ${remitFeeNum.toLocaleString()}` },
          { label: t('curRateLabel').split('（')[0], value: `1 : ${activeRate}` },
          { label: t('curRemitTotalCost'), value: `NT$ ${remitSendNum.toLocaleString()}` },
        ],
      });
    }
  };

  if (!isActive) return null;

  return (
    <section id="currency-remit" aria-labelledby="currency-heading" className="space-y-6">
      {/* Header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#D94E43] dark:text-[#FF9E96]">
          <span>TWD ⇄ VND · IDR · PHP · THB · JPY · USD</span>
          <span aria-hidden="true">·</span>
          <span>{rateSourceText}</span>
        </div>
        <h1
          id="currency-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] text-balance"
        >
          💱 {t('tool_currency_full')}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl">
          {t('tool_currency_desc')}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[var(--bg-subtle)] border-2 border-[var(--border-notebook)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'convert'}
            onClick={() => setMode('convert')}
            className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              mode === 'convert'
                ? 'tactile-btn bg-[#FF8A80] text-[#2D3142]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>{t('curModeConvert')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'remit'}
            onClick={() => setMode('remit')}
            className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              mode === 'remit'
                ? 'tactile-btn bg-[#FF8A80] text-[#2D3142]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t('curModeRemit')}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void handleRefreshLiveRates()}
            className="tactile-btn-soft min-h-[42px] px-4 py-2 text-xs font-extrabold bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[#FF8A80] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#D94E43] dark:text-[#FF9E96] ${
                isRefreshing ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? t('curRateRefreshing') : t('curRateRefresh')}</span>
          </button>
          <button
            type="button"
            onClick={handleResetRates}
            className="tactile-btn-soft min-h-[42px] px-3.5 py-2 text-xs font-bold bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('curRateReset')}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Currency Picker & Inputs */}
        <div className="lg:col-span-7 space-y-5">
          {/* Currency Selector Grid */}
          <div className="bento-card-static p-5">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)] mb-3">
              {t('curTargetCurrency')}
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-3 gap-2.5">
              {CURRENCY_LIST.map((cur) => {
                const active = cur.code === targetCode;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => handleSelectCurrency(cur.code)}
                    className={`min-h-[52px] px-3 py-2 rounded-2xl text-left flex items-center gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FFF0EE] dark:bg-[#3D2523] border-2 border-[#FF8A80] text-[#D94E43] dark:text-[#FFB4AD] shadow-xs'
                        : 'bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-[var(--text-primary)] hover:border-[#FFD166]'
                    }`}
                  >
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {cur.flag}
                    </span>
                    <div className="min-w-0">
                      <div className="font-mono text-xs sm:text-sm font-extrabold leading-tight">
                        {cur.code}
                      </div>
                      <div className="text-[10px] font-semibold text-[var(--text-secondary)] truncate">
                        {cur.symbol}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inputs Card */}
          <div className="bento-card-static p-5 sm:p-6 space-y-5">
            {mode === 'convert' ? (
              <>
                <div>
                  <label
                    htmlFor="cur-twd-input"
                    className="block text-sm font-extrabold text-[var(--text-primary)] mb-2"
                  >
                    🇹🇼 {t('curTwdAmount')}
                  </label>
                  <input
                    id="cur-twd-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={twdInput}
                    onChange={(e) => handleTwdChange(e.target.value)}
                    className="tactile-input tactile-input-peach w-full px-4 py-3 font-mono tabular-nums text-xl font-extrabold"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[500, 1000, 5000, 10000, 30000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleTwdChange(String(preset))}
                        className="tactile-btn-soft min-h-[36px] px-3 py-1 text-xs font-mono font-bold tabular-nums bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[#FF8A80] cursor-pointer"
                      >
                        NT${preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cur-foreign-input"
                    className="block text-sm font-extrabold text-[var(--text-primary)] mb-2"
                  >
                    {selectedCurrency.flag} {pick(selectedCurrency.name)}
                  </label>
                  <input
                    id="cur-foreign-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={foreignInput}
                    onChange={(e) => handleForeignChange(e.target.value)}
                    className="tactile-input tactile-input-peach w-full px-4 py-3 font-mono tabular-nums text-xl font-extrabold"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="remit-twd-input"
                    className="block text-sm font-extrabold text-[var(--text-primary)] mb-2"
                  >
                    🇹🇼 {t('curRemitSendTwd')}
                  </label>
                  <input
                    id="remit-twd-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={remitTwd}
                    onChange={(e) => setRemitTwd(e.target.value)}
                    className="tactile-input tactile-input-peach w-full px-4 py-3 font-mono tabular-nums text-xl font-extrabold"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {[10000, 20000, 30000, 50000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRemitTwd(String(preset))}
                        className="tactile-btn-soft min-h-[36px] px-3 py-1 text-xs font-mono font-bold tabular-nums bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[#FF8A80] cursor-pointer"
                      >
                        NT${preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="remit-fee-input"
                    className="block text-sm font-extrabold text-[var(--text-primary)] mb-2"
                  >
                    {t('curRemitFeeTwd')}
                  </label>
                  <input
                    id="remit-fee-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={remitFee}
                    onChange={(e) => setRemitFee(e.target.value)}
                    className="tactile-input tactile-input-peach w-full px-4 py-3 font-mono tabular-nums text-lg font-extrabold"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRemitFee('150')}
                      className="tactile-btn-soft min-h-[38px] px-3 py-1 text-xs font-bold bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D] cursor-pointer"
                    >
                      {t('curRemitFeeSmall')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemitFee('600')}
                      className="tactile-btn-soft min-h-[38px] px-3 py-1 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
                    >
                      {t('curRemitFeeBank')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemitFee('0')}
                      className="tactile-btn-soft min-h-[38px] px-3 py-1 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
                    >
                      {t('curRemitFeeZero')}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Editable Custom Rate Bar */}
            <div className="pt-4 border-t-2 border-[var(--border-notebook)]">
              <label
                htmlFor="cur-rate-edit"
                className="block text-xs font-bold text-[var(--text-secondary)] mb-2"
              >
                {t('curRateLabel')}
              </label>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-sm font-extrabold text-[var(--text-primary)] whitespace-nowrap">
                  1 TWD =
                </span>
                <input
                  id="cur-rate-edit"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={activeRate}
                  onChange={(e) => handleCustomRateChange(e.target.value)}
                  className="tactile-input tactile-input-peach flex-1 px-3.5 py-2 font-mono tabular-nums text-base font-extrabold"
                />
                <span className="font-mono text-sm font-extrabold text-[#D94E43] dark:text-[#FF9E96] whitespace-nowrap">
                  {selectedCurrency.code}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sticky Highlight Result Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
          <div className="bento-card-static overflow-hidden">
            <div className="bg-[#FF8A80] dark:bg-[#C95850] text-white px-5 py-4">
              <div className="text-xs font-bold opacity-90">
                {selectedCurrency.flag} {pick(selectedCurrency.name)}
              </div>
              <div className="font-display text-lg font-extrabold mt-0.5">
                {mode === 'convert' ? t('curModeConvert') : t('curRemitNetResult')}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* High-Contrast Highlight Result Block */}
              <div className="rounded-[18px] p-5 bg-[#FFF8E1] dark:bg-[#3A301B] border-2 border-[#FFD166] text-center">
                <div className="text-xs font-bold text-[#9A6700] dark:text-[#FFD97D]">
                  {mode === 'convert'
                    ? `NT$ ${twdNum.toLocaleString()} ≈`
                    : `NT$ ${remitSendNum.toLocaleString()} − NT$ ${remitFeeNum.toLocaleString()}`}
                </div>
                <div className="mt-1.5 font-mono tabular-nums text-3xl sm:text-4xl font-black text-[#D94E43] dark:text-[#FFB4AD] break-all">
                  {selectedCurrency.symbol}{' '}
                  {formatForeign(mode === 'convert' ? convertedForeign : netReceivedForeign)}
                </div>
                <div className="mt-1 text-xs font-mono font-bold text-[var(--text-secondary)]">
                  {selectedCurrency.code}
                </div>
              </div>

              {/* Quick Reference Table */}
              {mode === 'convert' ? (
                <div className="space-y-2 text-sm">
                  {[100, 500, 1000, 5000, 10000].map((amt) => (
                    <div
                      key={amt}
                      className="flex items-center justify-between py-1.5 border-b border-[var(--border-notebook)] last:border-b-0"
                    >
                      <span className="font-mono tabular-nums font-bold text-[var(--text-secondary)]">
                        NT$ {amt.toLocaleString()}
                      </span>
                      <span className="font-mono tabular-nums font-extrabold text-[var(--text-primary)]">
                        {selectedCurrency.symbol} {formatForeign(amt * activeRate)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border-notebook)]">
                    <span className="text-[var(--text-secondary)] font-semibold">
                      {t('curRemitTotalCost')}
                    </span>
                    <span className="font-mono tabular-nums font-extrabold text-[var(--text-primary)]">
                      NT$ {remitSendNum.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[var(--border-notebook)]">
                    <span className="text-[var(--text-secondary)] font-semibold">
                      {t('curRemitFeeTwd')}
                    </span>
                    <span className="font-mono tabular-nums font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                      - NT$ {remitFeeNum.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-[var(--text-secondary)] font-semibold">
                      {t('curRemitEffectiveRate')}
                    </span>
                    <span className="font-mono tabular-nums font-extrabold text-[var(--text-primary)]">
                      1 : {effectiveRate.toFixed(selectedCurrency.decimals > 0 ? 3 : 1)}
                    </span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="tactile-btn min-h-[48px] px-4 py-2.5 bg-[#4ECDC4] hover:bg-[#41BEB5] text-[#133734] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>{t('copy')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenShareCard}
                  className="tactile-btn min-h-[48px] px-4 py-2.5 bg-[#FFD166] hover:bg-[#F5C553] text-[#2D3142] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImageDown className="w-4 h-4" aria-hidden="true" />
                  <span>{t('shareCardBtn')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Anti-Scam Safety Tip */}
          <div className="bento-card-static bg-[#FFF0EE] dark:bg-[#3D2523] border-[#FFD6D2] dark:border-[#5D3734] p-4 flex items-start gap-3 text-xs leading-relaxed text-[#7F2E27] dark:text-[#FFD6D2]">
            <ShieldCheck className="w-5 h-5 shrink-0 text-[#D94E43] dark:text-[#FF9E96] mt-0.5" aria-hidden="true" />
            <span>{t('curRemitTip')}</span>
          </div>
        </div>
      </div>

      <ShareCardModal
        spec={shareSpec}
        fileName={`tw-currency-${selectedCurrency.code.toLowerCase()}`}
        onClose={() => setShareSpec(null)}
      />
    </section>
  );
};
