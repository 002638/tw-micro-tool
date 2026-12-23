import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { ECOMMERCE_PROMO_ITEMS } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { CompactPromoStrip } from './CompactPromoStrip';
import {
  calculatePlatformOffer,
  comparePlatforms,
  formatMoney,
  PlatformOfferInput,
  PlatformOfferResult,
  sanitizeDecimalInput,
  TAIWAN_PLATFORMS,
} from '../utils/ecommerceCompare';

const INITIAL_OFFER_A: PlatformOfferInput = {
  platformName: '蝦皮購物',
  originalPrice: '1200',
  thresholdAmount: '1000',
  thresholdDiscount: '100',
  percentDiscount: '92',
  pointsRate: '10',
  cardRate: '3',
};

const INITIAL_OFFER_B: PlatformOfferInput = {
  platformName: 'momo 購物網',
  originalPrice: '1150',
  thresholdAmount: '1200',
  thresholdDiscount: '120',
  percentDiscount: '',
  pointsRate: '5',
  cardRate: '4',
};

const EMPTY_OFFER = (name: string): PlatformOfferInput => ({
  platformName: name,
  originalPrice: '',
  thresholdAmount: '',
  thresholdDiscount: '',
  percentDiscount: '',
  pointsRate: '',
  cardRate: '',
});

interface OfferColumnProps {
  sideLabel: 'A' | 'B';
  offer: PlatformOfferInput;
  result: PlatformOfferResult;
  isWinner: boolean;
  onChange: (field: keyof PlatformOfferInput, value: string) => void;
  onCopyFromOther: () => void;
  otherLabel: string;
}

const EL: Record<string, LocalizedText> = {
  effectivePrice: {
    'zh-TW': '實際等效到手價',
    en: 'Effective Net Price',
    vi: 'Giá thực tế sau ưu đãi',
    id: 'Harga Efektif Akhir',
    tl: 'Aktwal na Presyo',
    th: 'ราคาสุทธิหลังหักส่วนลด',
  },
  foldLabel: {
    'zh-TW': '相當於打幾折',
    en: 'Real Discount',
    vi: 'Mức giảm thực',
    id: 'Diskon Nyata',
    tl: 'Tunay na Diskwento',
    th: 'ส่วนลดที่แท้จริง',
  },
  platformName: {
    'zh-TW': '賣場／平台名稱',
    en: 'Store / Platform',
    vi: 'Sàn / Cửa hàng',
    id: 'Platform / Toko',
    tl: 'Tindahan / Platform',
    th: 'ชื่อร้าน / แพลตฟอร์ม',
  },
  originalPrice: {
    'zh-TW': '商品原價（NT$）',
    en: 'Original Price (NT$)',
    vi: 'Giá gốc (NT$)',
    id: 'Harga Asli (NT$)',
    tl: 'Orihinal na Presyo (NT$)',
    th: 'ราคาเต็ม (NT$)',
  },
  pointsRate: {
    'zh-TW': '點數 / 蝦幣回饋 (%)',
    en: 'Points / Coins Back (%)',
    vi: 'Hoàn xu / điểm (%)',
    id: 'Cashback Koin / Poin (%)',
    tl: 'Points / Coins Back (%)',
    th: 'แต้ม / เหรียญคืน (%)',
  },
  cardRate: {
    'zh-TW': '信用卡回饋 (%)',
    en: 'Credit Card Cashback (%)',
    vi: 'Hoàn tiền thẻ tín dụng (%)',
    id: 'Cashback Kartu Kredit (%)',
    tl: 'Card Cashback (%)',
    th: 'เงินคืนบัตรเครดิต (%)',
  },
  sampleBtn: {
    'zh-TW': '帶入範例',
    en: 'Sample',
    vi: 'Ví dụ',
    id: 'Contoh',
    tl: 'Halimbawa',
    th: 'ตัวอย่าง',
  },
  saveAmount: {
    'zh-TW': '省下',
    en: 'Save',
    vi: 'Tiết kiệm',
    id: 'Hemat',
    tl: 'Makatipid',
    th: 'ประหยัด',
  },
};

const OfferColumn: React.FC<OfferColumnProps> = ({
  sideLabel,
  offer,
  result,
  isWinner,
  onChange,
  onCopyFromOther,
  otherLabel,
}) => {
  const { t, pick } = useI18n();
  const idPrefix = `offer-${sideLabel.toLowerCase()}`;

  return (
    <div
      className={`bento-card-static overflow-hidden ${
        isWinner ? 'border-[#FF8A80] dark:border-[#FF9E96]' : ''
      }`}
    >
      {/* Top Result Summary Header */}
      <div
        className={`p-5 transition-colors ${
          isWinner
            ? 'bg-gradient-to-br from-[#FF8A80] to-[#FF9E75] dark:from-[#C7524A] dark:to-[#B8633E] text-[#2D3142] dark:text-white'
            : 'bg-[#FFF8E1] dark:bg-[#362D1D] text-[#2D3142] dark:text-[#FAF5F0]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-display text-sm font-bold truncate">
              {sideLabel}：{result.platformName}
            </span>
          </div>
          {isWinner && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD166] text-[#2D3142] text-xs font-extrabold whitespace-nowrap shrink-0">
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              {t('ecom_cheaper')}
            </span>
          )}
        </div>

        <div className="mt-3.5 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 flex flex-wrap items-end justify-between gap-4 text-[#2D3142] dark:text-[#FAF5F0]">
          <div>
            <div className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
              {pick(EL.effectivePrice)}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-xs font-mono font-bold text-[var(--text-secondary)]">
                NT$
              </span>
              <span className="text-3xl sm:text-4xl font-mono font-extrabold tabular-nums tracking-tight">
                {result.isValid ? formatMoney(result.effectivePrice) : '—'}
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs font-bold text-[var(--text-secondary)]">{pick(EL.foldLabel)}</div>
            <div className="mt-0.5 text-xl sm:text-2xl font-mono font-extrabold tabular-nums text-[#D94E43] dark:text-[#FFD97D]">
              {result.discountFoldText}
            </div>
          </div>
        </div>

        {result.isValid && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono font-bold tabular-nums opacity-95">
            <span>NT$ {formatMoney(result.afterCouponPrice)}</span>
            <span aria-hidden="true">·</span>
            <span>-NT$ {formatMoney(result.totalRewards)}</span>
          </div>
        )}
      </div>

      {/* Form Inputs */}
      <div className="p-5 sm:p-6 space-y-4">
        {/* Platform Name & Presets */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor={`${idPrefix}-platform`}
              className="text-sm font-bold text-[var(--text-primary)]"
            >
              {pick(EL.platformName)}
            </label>
            <button
              type="button"
              onClick={onCopyFromOther}
              className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96] hover:underline cursor-pointer"
            >
              ← {otherLabel}
            </button>
          </div>
          <input
            id={`${idPrefix}-platform`}
            type="text"
            maxLength={24}
            value={offer.platformName}
            onChange={(e) => onChange('platformName', e.target.value)}
            placeholder={pick(EL.platformName)}
            className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-sm font-bold"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {TAIWAN_PLATFORMS.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => onChange('platformName', name)}
                className={`min-h-[36px] px-3 text-xs font-bold rounded-full border-2 transition-all cursor-pointer ${
                  offer.platformName === name
                    ? 'bg-[#FF8A80] text-[#2D3142] border-[#FF8A80]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-notebook)] hover:text-[var(--text-primary)]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Original Price */}
        <div>
          <label
            htmlFor={`${idPrefix}-price`}
            className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
          >
            {pick(EL.originalPrice)}
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
              NT$
            </span>
            <input
              id={`${idPrefix}-price`}
              type="text"
              inputMode="decimal"
              value={offer.originalPrice}
              onChange={(e) =>
                onChange('originalPrice', sanitizeDecimalInput(e.target.value))
              }
              placeholder="0"
              className="tactile-input tactile-input-peach w-full pl-12 pr-3.5 py-2 text-base font-mono tabular-nums font-bold"
            />
          </div>
        </div>

        {/* Threshold Coupon */}
        <div className="pt-4 border-t-2 border-[var(--border-notebook)]">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-threshold`}
                className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
              >
                滿額折價門檻 (NT$)
              </label>
              <input
                id={`${idPrefix}-threshold`}
                type="text"
                inputMode="decimal"
                value={offer.thresholdAmount}
                onChange={(e) =>
                  onChange('thresholdAmount', sanitizeDecimalInput(e.target.value))
                }
                placeholder="例如：1000"
                className="tactile-input tactile-input-peach w-full px-3 py-2 text-sm font-mono tabular-nums font-bold placeholder:font-sans"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-threshold-discount`}
                className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
              >
                滿額現折金額 (NT$)
              </label>
              <input
                id={`${idPrefix}-threshold-discount`}
                type="text"
                inputMode="decimal"
                value={offer.thresholdDiscount}
                onChange={(e) =>
                  onChange(
                    'thresholdDiscount',
                    sanitizeDecimalInput(e.target.value)
                  )
                }
                placeholder="例如：100"
                className="tactile-input tactile-input-peach w-full px-3 py-2 text-sm font-mono tabular-nums font-bold placeholder:font-sans"
              />
            </div>
          </div>

          {result.needsMoreForThreshold && (
            <div className="mt-2.5 flex items-start gap-1.5 px-3 py-2 rounded-xl bg-[#FFF8E1] dark:bg-[#3A301B] text-xs font-bold text-[#9A6700] dark:text-[#FFD97D]">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                還差 <span className="font-mono tabular-nums">{formatMoney(result.missingAmountForThreshold)}</span> 元可湊單折抵 NT$ {formatMoney(result.thresholdDiscount)}
              </span>
            </div>
          )}
        </div>

        {/* Percentage Coupon */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor={`${idPrefix}-percent`}
              className="text-xs font-bold text-[var(--text-secondary)]"
            >
              賣場百分比折價券（例如 92 折填 92）
            </label>
            <span className="text-xs font-mono font-bold text-[#D94E43] dark:text-[#FF9E96]">
              {result.percentDisplayLabel}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              id={`${idPrefix}-percent`}
              type="text"
              inputMode="decimal"
              value={offer.percentDiscount}
              onChange={(e) =>
                onChange('percentDiscount', sanitizeDecimalInput(e.target.value))
              }
              placeholder="無折扣請留空"
              className="tactile-input tactile-input-peach flex-1 px-3 py-2 text-sm font-mono tabular-nums font-bold placeholder:font-sans"
            />
            <div className="flex items-center gap-1 shrink-0">
              {[
                { label: '無', val: '' },
                { label: '95折', val: '95' },
                { label: '92折', val: '92' },
                { label: '85折', val: '85' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange('percentDiscount', preset.val)}
                  className={`min-h-[40px] px-2.5 text-xs font-bold rounded-full border-2 transition-all cursor-pointer ${
                    offer.percentDiscount === preset.val
                      ? 'bg-[#FFD166] text-[#2D3142] border-[#FFD166]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-notebook)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Points & Credit Card Cashback */}
        <div className="grid grid-cols-2 gap-3 pt-4 border-t-2 border-[var(--border-notebook)]">
          <div>
            <label
              htmlFor={`${idPrefix}-points`}
              className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
            >
              {pick(EL.pointsRate)}
            </label>
            <div className="relative">
              <input
                id={`${idPrefix}-points`}
                type="text"
                inputMode="decimal"
                value={offer.pointsRate}
                onChange={(e) =>
                  onChange('pointsRate', sanitizeDecimalInput(e.target.value))
                }
                placeholder="0"
                className="tactile-input tactile-input-peach w-full pl-3 pr-8 py-2 text-sm font-mono tabular-nums font-bold"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                %
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-card`}
              className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
            >
              {pick(EL.cardRate)}
            </label>
            <div className="relative">
              <input
                id={`${idPrefix}-card`}
                type="text"
                inputMode="decimal"
                value={offer.cardRate}
                onChange={(e) =>
                  onChange('cardRate', sanitizeDecimalInput(e.target.value))
                }
                placeholder="0"
                className="tactile-input tactile-input-peach w-full pl-3 pr-8 py-2 text-sm font-mono tabular-nums font-bold"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                %
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EcommerceCompareTool: React.FC<{ isActive: boolean }> = ({
  isActive,
}) => {
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [offerA, setOfferA] = useState<PlatformOfferInput>(INITIAL_OFFER_A);
  const [offerB, setOfferB] = useState<PlatformOfferInput>(INITIAL_OFFER_B);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const resultA = useMemo(() => calculatePlatformOffer(offerA), [offerA]);
  const resultB = useMemo(() => calculatePlatformOffer(offerB), [offerB]);
  const comparison = useMemo(
    () => comparePlatforms(resultA, resultB),
    [resultA, resultB]
  );

  const dynamicPromoHint = useMemo(() => {
    const winnerResult =
      comparison.winner === 'A'
        ? resultA
        : comparison.winner === 'B'
        ? resultB
        : null;

    if (!winnerResult) {
      if (comparison.winner === 'tie') {
        return {
          highlightedId: 'ecom-promo-card',
          text: '兩邊等效到手價相同，建議領取平台券或搭配網購高回饋信用卡再省一筆！',
        };
      }
      return {
        highlightedId: null,
        text: '官方專屬優惠與信用卡回饋導購專區',
      };
    }

    const lowerName = winnerResult.platformName.toLowerCase();
    if (lowerName.includes('蝦皮') || lowerName.includes('shopee')) {
      return {
        highlightedId: 'ecom-promo-shopee',
        text: `目前試算「${winnerResult.platformName}」可省 NT$ ${formatMoney(comparison.priceDiff)}，建議先領蝦皮免運／商城券再結帳！`,
      };
    }
    if (lowerName.includes('momo')) {
      return {
        highlightedId: 'ecom-promo-momo',
        text: `目前試算「${winnerResult.platformName}」可省 NT$ ${formatMoney(comparison.priceDiff)}，建議先領 momo 折價券疊加回饋！`,
      };
    }
    return {
      highlightedId: 'ecom-promo-card',
      text: `目前試算「${winnerResult.platformName}」較划算（省 NT$ ${formatMoney(comparison.priceDiff)}），結帳搭配指定網購神卡賺更高回饋！`,
    };
  }, [comparison.winner, comparison.priceDiff, resultA, resultB]);

  const handleUpdateA = (field: keyof PlatformOfferInput, value: string) => {
    setOfferA((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpdateB = (field: keyof PlatformOfferInput, value: string) => {
    setOfferB((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearAll = () => {
    setOfferA(EMPTY_OFFER('蝦皮購物'));
    setOfferB(EMPTY_OFFER('momo 購物網'));
  };

  const handleResetSample = () => {
    setOfferA(INITIAL_OFFER_A);
    setOfferB(INITIAL_OFFER_B);
  };

  const handleCopyResult = async () => {
    const lines = [
      `🛒 網購比價結果：${resultA.platformName} vs ${resultB.platformName}`,
      `• ${resultA.platformName}：等效到手價 NT$ ${formatMoney(resultA.effectivePrice)}（${resultA.discountFoldText}）`,
      `• ${resultB.platformName}：等效到手價 NT$ ${formatMoney(resultB.effectivePrice)}（${resultB.discountFoldText}）`,
    ];
    if (comparison.winner === 'A') {
      lines.push(`🏆 推薦在「${resultA.platformName}」下單，省下 NT$ ${formatMoney(comparison.priceDiff)}！`);
    } else if (comparison.winner === 'B') {
      lines.push(`🏆 推薦在「${resultB.platformName}」下單，省下 NT$ ${formatMoney(comparison.priceDiff)}！`);
    } else if (comparison.winner === 'tie') {
      lines.push('⚖️ 兩邊實際等效到手價相同！');
    }

    const text = lines.join('\n');
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopiedSummary(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopiedSummary(false), 2200);
    }
  };

  return (
    <section
      id="tool-4"
      aria-labelledby="tool-4-heading"
      className={isActive ? 'block' : 'hidden'}
    >
      {/* Section Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0EE] dark:bg-[#3D2523] text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
            <span aria-hidden="true">🛍️</span>
            <span>{t('ecom_compareTitle')}</span>
          </div>
          <h1
            id="tool-4-heading"
            className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
          >
            {t('tool_ecommerce_full')}
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
            {t('tool_ecommerce_desc')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetSample}
            className="tactile-btn min-h-[42px] px-4 text-xs font-extrabold text-[#2D3142] bg-[#FFD166] whitespace-nowrap cursor-pointer"
          >
            {pick(EL.sampleBtn)}
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="tactile-btn-soft inline-flex items-center gap-1.5 min-h-[42px] px-3.5 text-xs font-bold text-[var(--text-secondary)] bg-[var(--bg-card)] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('clear')}
          </button>
        </div>
      </div>

      {/* Winner Comparison Banner */}
      <div
        className={`mb-6 bento-card-static p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
          comparison.winner === 'A' || comparison.winner === 'B'
            ? 'bg-[#FFF8E1] dark:bg-[#3A301B] border-[#FFD166]'
            : ''
        }`}
      >
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-[#FF8A80] text-[#2D3142] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            {comparison.winner === 'A' ? (
              <>
                <div className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  🏆 {resultA.platformName} ({t('ecom_cheaper')}) · {pick(EL.saveAmount)} NT${' '}
                  <span className="font-mono tabular-nums text-[#D94E43] dark:text-[#FF9E96]">
                    {formatMoney(comparison.priceDiff)}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                  {pick(EL.effectivePrice)} NT$ {formatMoney(resultA.effectivePrice)} ({resultA.discountFoldText})
                </div>
              </>
            ) : comparison.winner === 'B' ? (
              <>
                <div className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  🏆 {resultB.platformName} ({t('ecom_cheaper')}) · {pick(EL.saveAmount)} NT${' '}
                  <span className="font-mono tabular-nums text-[#D94E43] dark:text-[#FF9E96]">
                    {formatMoney(comparison.priceDiff)}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                  {pick(EL.effectivePrice)} NT$ {formatMoney(resultB.effectivePrice)} ({resultB.discountFoldText})
                </div>
              </>
            ) : comparison.winner === 'tie' ? (
              <div className="font-display text-base font-bold text-[var(--text-primary)]">
                ⚖️ NT$ {formatMoney(resultA.effectivePrice)} = NT$ {formatMoney(resultB.effectivePrice)}
              </div>
            ) : (
              <div className="text-sm font-bold text-[var(--text-secondary)]">
                {t('tool_ecommerce_desc')}
              </div>
            )}
          </div>
        </div>

        {(comparison.winner === 'A' || comparison.winner === 'B' || comparison.winner === 'tie') && (
          <button
            type="button"
            onClick={handleCopyResult}
            className="tactile-btn inline-flex items-center justify-center gap-1.5 min-h-[46px] px-5 py-2 text-xs sm:text-sm font-extrabold bg-[#4ECDC4] text-[#173533] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedSummary ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{t('copied')}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>{t('copy')}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* 2-Column Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <OfferColumn
          sideLabel="A"
          otherLabel="B"
          offer={offerA}
          result={resultA}
          isWinner={comparison.winner === 'A'}
          onChange={handleUpdateA}
          onCopyFromOther={() =>
            setOfferA((prev) => ({
              ...offerB,
              platformName: prev.platformName,
            }))
          }
        />

        <OfferColumn
          sideLabel="B"
          otherLabel="A"
          offer={offerB}
          result={resultB}
          isWinner={comparison.winner === 'B'}
          onChange={handleUpdateB}
          onCopyFromOther={() =>
            setOfferB((prev) => ({
              ...offerA,
              platformName: prev.platformName,
            }))
          }
        />
      </div>

      <CompactPromoStrip
        sectionId="ecom-promo-section"
        heading="算完最低價了嗎？點擊展開蝦皮／momo 領券與高回饋神卡"
        subHint={dynamicPromoHint.text}
        items={ECOMMERCE_PROMO_ITEMS}
        highlightedId={dynamicPromoHint.highlightedId}
      />
    </section>
  );
};
