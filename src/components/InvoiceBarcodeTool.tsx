import React, { useEffect, useState } from 'react';
import {
  Copy,
  Heart,
  ImageDown,
  Maximize2,
  Plus,
  ScanBarcode,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useToast } from '../context/ToastContext';
import {
  encodeCode39,
  normalizeInvoiceCode,
  TaiwanInvoiceCodeType,
  validateTaiwanInvoiceCode,
} from '../utils/code39';
import { ShareCardSpec } from '../utils/shareCardCanvas';
import { ShareCardModal } from './ShareCardModal';

const INVOICE_STORAGE_KEY = 'tw_microtools_invoice_barcodes_v1';

interface SavedBarcodeCard {
  id: string;
  label: string;
  code: string;
  type: TaiwanInvoiceCodeType;
}

const TAIWAN_LOVE_CODES = [
  { code: '919', label: '創世基金會 (919)' },
  { code: '25885', label: '伊甸基金會 (25885)' },
  { code: '8585', label: '家扶基金會 (8585)' },
  { code: '580', label: '勵馨基金會 (580)' },
  { code: '885520', label: '惠光導盲犬 (885520)' },
];

function loadSavedBarcodes(): SavedBarcodeCard[] {
  try {
    const raw = window.localStorage.getItem(INVOICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBarcodeCard[];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.code && item?.id) : [];
  } catch {
    return [];
  }
}

const Code39Svg: React.FC<{ value: string; heightClass?: string }> = ({
  value,
  heightClass = 'h-24 sm:h-28',
}) => {
  const encoded = encodeCode39(value, 10);
  return (
    <svg
      role="img"
      aria-label={`Code 39 Barcode ${value}`}
      viewBox={`0 0 ${encoded.totalUnits} 64`}
      preserveAspectRatio="none"
      className={`w-full ${heightClass} block`}
    >
      <rect x="0" y="0" width={encoded.totalUnits} height="64" fill="#FFFFFF" />
      {encoded.bars.map((bar, idx) => (
        <rect key={idx} x={bar.x} y="0" width={bar.width} height="64" fill="#000000" />
      ))}
    </svg>
  );
};

export const InvoiceBarcodeTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [cards, setCards] = useState<SavedBarcodeCard[]>(() => loadSavedBarcodes());
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const init = loadSavedBarcodes();
    return init[0]?.id ?? null;
  });
  const [labelInput, setLabelInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fullscreenCard, setFullscreenCard] = useState<SavedBarcodeCard | null>(null);
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);

  const persistCards = (next: SavedBarcodeCard[]) => {
    setCards(next);
    try {
      window.localStorage.setItem(INVOICE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!fullscreenCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenCard(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenCard]);

  const activeCard = cards.find((c) => c.id === selectedId) ?? cards[0] ?? null;

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const check = validateTaiwanInvoiceCode(codeInput);
    if (!check.valid) {
      setErrorMsg(t('invInvalidCode'));
      return;
    }

    const exists = cards.find((c) => c.code === check.normalized);
    if (exists) {
      setSelectedId(exists.id);
      setCodeInput('');
      setLabelInput('');
      showToast(t('invSavedToast'), 'mint');
      return;
    }

    const newCard: SavedBarcodeCard = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: check.normalized,
      type: check.type,
      label:
        labelInput.trim() ||
        (check.type === 'carrier' ? t('invTypeCarrier') : t('invTypeLove')),
    };

    const next = [newCard, ...cards];
    persistCards(next);
    setSelectedId(newCard.id);
    setCodeInput('');
    setLabelInput('');
    showToast(t('invSavedToast'), 'mint');
  };

  const handleQuickAddLoveCode = (code: string, label: string) => {
    const existing = cards.find((c) => c.code === code);
    if (existing) {
      setSelectedId(existing.id);
      return;
    }
    const newCard: SavedBarcodeCard = {
      id: `love-${code}-${Date.now()}`,
      code,
      label,
      type: 'loveCode',
    };
    const next = [...cards, newCard];
    persistCards(next);
    setSelectedId(newCard.id);
    showToast(t('invSavedToast'), 'mint');
  };

  const handleSetPrimary = (id: string) => {
    const target = cards.find((c) => c.id === id);
    if (!target) return;
    const next = [target, ...cards.filter((c) => c.id !== id)];
    persistCards(next);
    setSelectedId(id);
    showToast(t('invDefaultBadge'), 'mint');
  };

  const handleDeleteCard = (id: string) => {
    const next = cards.filter((c) => c.id !== id);
    persistCards(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
    showToast(t('invDeletedToast'), 'peach');
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(t('toastCopied'), 'mint');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(t('toastCopied'), 'mint');
    }
  };

  const handleOpenBarcodeShareCard = (card: SavedBarcodeCard) => {
    setShareSpec({
      theme: 'mint',
      badgeText: card.type === 'carrier' ? `🧾 ${t('invTypeCarrier')}` : `❤️ ${t('invTypeLove')}`,
      title: card.label,
      heroLabel: t('tool_invoice_short'),
      heroValue: card.code,
      barcodeCode: card.code,
      rows: [
        { label: 'Code Standard', value: 'Code 39 (MOF Taiwan)' },
        { label: t('localPrivacyBadge'), value: '100% Local' },
      ],
    });
  };

  if (!isActive) return null;

  return (
    <section id="invoice-barcode" aria-labelledby="invoice-heading" className="space-y-6">
      {/* Header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#147D75] dark:text-[#5CD8CF]">
          <span>Code 39 · /XXXXXXX</span>
          <span aria-hidden="true">·</span>
          <span>{t('localPrivacyBadge')}</span>
        </div>
        <h1
          id="invoice-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] text-balance"
        >
          🧾 {t('tool_invoice_full')}
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl">
          {t('tool_invoice_desc')}
        </p>
      </div>

      {/* Main 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Scannable Barcode Display (Priority on Mobile!) */}
        <div className="lg:col-span-7 space-y-5">
          {activeCard ? (
            <div className="bento-card-static overflow-hidden">
              <div className="bg-[#4ECDC4] dark:bg-[#238881] text-[#133734] dark:text-white px-5 py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold opacity-85">
                    {activeCard.type === 'carrier' ? t('invTypeCarrier') : t('invTypeLove')}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold truncate">
                    {activeCard.label}
                  </h2>
                </div>
                {cards[0]?.id === activeCard.id && (
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-white/30 whitespace-nowrap shrink-0">
                    ★ {t('invDefaultBadge')}
                  </span>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {/* Pure White Scanner-Ready Code 39 Area */}
                <button
                  type="button"
                  onClick={() => setFullscreenCard(activeCard)}
                  className="barcode-paper w-full rounded-[20px] p-5 sm:p-6 text-center cursor-pointer transition-transform active:scale-[0.99]"
                >
                  <Code39Svg value={activeCard.code} heightClass="h-24 sm:h-28" />
                  <div className="mt-3 font-mono text-2xl sm:text-3xl font-black tracking-[0.14em] text-[#111827] tabular-nums">
                    {activeCard.code}
                  </div>
                </button>

                <p className="text-xs text-center text-[var(--text-secondary)] font-medium">
                  {t('invScannerHint')}
                </p>

                {/* Primary Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFullscreenCard(activeCard)}
                    className="tactile-btn sm:col-span-2 min-h-[50px] px-5 py-2.5 bg-[#4ECDC4] hover:bg-[#41BEB5] text-[#133734] font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t('invFullscreenBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(activeCard.code)}
                    className="tactile-btn-soft min-h-[50px] px-4 py-2.5 bg-[var(--bg-canvas)] text-[var(--text-primary)] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-[#1877A8] dark:text-[#74CDF2]" aria-hidden="true" />
                    <span>{t('copy')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenBarcodeShareCard(activeCard)}
                  className="tactile-btn-soft w-full min-h-[46px] px-4 py-2 bg-[#EAF7FD] dark:bg-[#1C313D] border-[#C5E8F9] dark:border-[#2C4E60] text-[#1877A8] dark:text-[#74CDF2] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImageDown className="w-4 h-4" aria-hidden="true" />
                  <span>{t('invDownloadBtn')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bento-card-static p-7 sm:p-9 text-center space-y-3">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] flex items-center justify-center">
                <ScanBarcode className="w-8 h-8" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                {t('invEmptyTitle')}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                {t('invEmptyDesc')}
              </p>
            </div>
          )}

          {/* Saved Cards Vault List */}
          {cards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cards.map((card, index) => {
                const isSelected = activeCard?.id === card.id;
                return (
                  <div
                    key={card.id}
                    className={`bento-card p-4 flex items-center justify-between gap-2 ${
                      isSelected ? 'border-[#4ECDC4] dark:border-[#5CD8CF]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(card.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-sm font-extrabold text-[var(--text-primary)] truncate">
                          {card.label}
                        </span>
                        {index === 0 && (
                          <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-current shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <div className="font-mono text-xs font-bold text-[#147D75] dark:text-[#5CD8CF] tabular-nums mt-0.5">
                        {card.code}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {index !== 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(card.id)}
                          title={t('invSetDefault')}
                          aria-label={t('invSetDefault')}
                          className="min-h-[38px] min-w-[38px] rounded-full bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[#F59E0B] flex items-center justify-center cursor-pointer"
                        >
                          <Star className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteCard(card.id)}
                        title={t('clear')}
                        aria-label={t('clear')}
                        className="min-h-[38px] min-w-[38px] rounded-full bg-[#FFECEE] dark:bg-[#3E2125] text-[#C62834] dark:text-[#FFA0A6] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Add Carrier Form & Quick Taiwan Charity Love Codes */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleSaveCard} className="bento-card-static p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {t('invAddTitle')}
            </h2>

            <div>
              <label
                htmlFor="inv-code-input"
                className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] mb-1.5"
              >
                {t('invCodeField')}
              </label>
              <input
                id="inv-code-input"
                type="text"
                maxLength={8}
                value={codeInput}
                onChange={(e) => {
                  setErrorMsg(null);
                  setCodeInput(normalizeInvoiceCode(e.target.value));
                }}
                placeholder={t('invCodePlaceholder')}
                className="tactile-input w-full px-4 py-2.5 font-mono text-lg font-extrabold tracking-wider uppercase"
              />
            </div>

            <div>
              <label
                htmlFor="inv-label-input"
                className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] mb-1.5"
              >
                {t('invLabelField')}
              </label>
              <input
                id="inv-label-input"
                type="text"
                maxLength={24}
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder={t('invLabelPlaceholder')}
                className="tactile-input w-full px-4 py-2.5 text-sm font-medium"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-bold text-[#C62834] dark:text-[#FFA0A6] bg-[#FFECEE] dark:bg-[#3E2125] px-3.5 py-2.5 rounded-2xl leading-relaxed">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="tactile-btn w-full min-h-[48px] px-5 py-2.5 bg-[#4ECDC4] hover:bg-[#41BEB5] text-[#133734] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('invSaveBtn')}</span>
            </button>
          </form>

          {/* Quick Taiwan Charity Love Codes */}
          <div className="bento-card-static p-5 space-y-3">
            <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#FF5964] fill-current" aria-hidden="true" />
              <span>{t('invQuickLoveTitle')}</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {TAIWAN_LOVE_CODES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleQuickAddLoveCode(item.code, item.label)}
                  className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[#4ECDC4] cursor-pointer"
                >
                  + {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Pure-White High-Contrast Scanner Modal */}
      {fullscreenCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fullscreenCard.label}
          className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#111827] flex flex-col justify-between p-6 sm:p-10"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-extrabold text-[#147D75]">
                {fullscreenCard.type === 'carrier' ? t('invTypeCarrier') : t('invTypeLove')}
              </div>
              <div className="font-display text-xl sm:text-2xl font-black text-[#111827]">
                {fullscreenCard.label}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFullscreenCard(null)}
              aria-label={t('close')}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827] flex items-center justify-center cursor-pointer"
            >
              <X className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>

          <div className="my-auto w-full max-w-2xl mx-auto text-center space-y-5">
            <div className="p-4 sm:p-8 rounded-3xl bg-white border-2 border-[#E5E7EB]">
              <Code39Svg value={fullscreenCard.code} heightClass="h-36 sm:h-48" />
            </div>
            <div className="font-mono text-3xl sm:text-5xl font-black tracking-[0.18em] text-[#111827] tabular-nums">
              {fullscreenCard.code}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#6B7280]">
              {t('invScannerHint')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pb-safe">
            <button
              type="button"
              onClick={() => void handleCopyCode(fullscreenCard.code)}
              className="tactile-btn w-full sm:w-auto min-h-[52px] px-7 py-3 bg-[#4ECDC4] text-[#133734] font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Copy className="w-5 h-5" aria-hidden="true" />
              <span>{t('copy')}</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreenCard(null)}
              className="tactile-btn w-full sm:w-auto min-h-[52px] px-7 py-3 bg-[#2D3142] text-white font-extrabold text-base cursor-pointer"
            >
              {t('close')}
            </button>
          </div>
        </div>
      )}

      <ShareCardModal
        spec={shareSpec}
        fileName={`tw-invoice-${activeCard?.code.replace('/', '') ?? 'barcode'}`}
        onClose={() => setShareSpec(null)}
      />
    </section>
  );
};
