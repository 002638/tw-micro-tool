export interface PlatformOfferInput {
  platformName: string;
  originalPrice: string;
  thresholdAmount: string;
  thresholdDiscount: string;
  percentDiscount: string;
  pointsRate: string;
  cardRate: string;
}

export interface PlatformOfferResult {
  platformName: string;
  originalPrice: number;
  thresholdAmount: number;
  thresholdDiscount: number;
  appliedThresholdDiscount: number;
  needsMoreForThreshold: boolean;
  missingAmountForThreshold: number;
  percentMultiplier: number;
  percentDisplayLabel: string;
  afterCouponPrice: number;
  pointsRate: number;
  pointsReward: number;
  cardRate: number;
  cardReward: number;
  totalRewards: number;
  effectivePrice: number;
  discountFoldText: string;
  effectiveSavings: number;
  isValid: boolean;
}

export interface PlatformComparisonSummary {
  winner: 'A' | 'B' | 'tie' | 'none';
  priceDiff: number;
}

export const TAIWAN_PLATFORMS = [
  '蝦皮購物',
  'momo 購物網',
  '酷澎 Coupang',
  'PChome 24h',
  'Yahoo 購物',
];

export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export function parseSafeNonNegative(raw: string | number | undefined | null): number {
  if (raw === undefined || raw === null) return 0;
  const parsed = Number(String(raw).trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100) / 100;
}

/**
 * Parses Taiwan-style discount fold input:
 * e.g. "92" -> 0.92, "85" -> 0.85, "9" -> 0.90, "8.5" -> 0.85, "" / "100" / "10" / "0" -> 1.0
 */
export function parseTaiwanDiscountFold(raw: string): {
  multiplier: number;
  label: string;
} {
  const num = parseSafeNonNegative(raw);
  if (num <= 0 || num === 10 || num >= 100) {
    return { multiplier: 1, label: '無折數折扣' };
  }

  let multiplier = 1;
  if (num < 10) {
    multiplier = num / 10;
  } else {
    multiplier = num / 100;
  }

  const clamped = Math.min(1, Math.max(0.01, Math.round(multiplier * 1000) / 1000));
  const foldValue = Math.round(clamped * 100) / 10;
  return {
    multiplier: clamped,
    label: `${foldValue} 折（× ${clamped}）`,
  };
}

export function formatMoney(val: number): string {
  const safe = Number.isFinite(val) && val >= 0 ? val : 0;
  return Math.round(safe).toLocaleString('zh-TW');
}

export function calculatePlatformOffer(input: PlatformOfferInput): PlatformOfferResult {
  const platformName = input.platformName.trim() || '購物平台';
  const originalPrice = parseSafeNonNegative(input.originalPrice);
  const thresholdAmount = parseSafeNonNegative(input.thresholdAmount);
  const thresholdDiscount = parseSafeNonNegative(input.thresholdDiscount);
  const pointsRate = Math.min(100, parseSafeNonNegative(input.pointsRate));
  const cardRate = Math.min(100, parseSafeNonNegative(input.cardRate));
  const { multiplier: percentMultiplier, label: percentDisplayLabel } =
    parseTaiwanDiscountFold(input.percentDiscount);

  if (originalPrice <= 0) {
    return {
      platformName,
      originalPrice: 0,
      thresholdAmount,
      thresholdDiscount,
      appliedThresholdDiscount: 0,
      needsMoreForThreshold: false,
      missingAmountForThreshold: 0,
      percentMultiplier,
      percentDisplayLabel,
      afterCouponPrice: 0,
      pointsRate,
      pointsReward: 0,
      cardRate,
      cardReward: 0,
      totalRewards: 0,
      effectivePrice: 0,
      discountFoldText: '—',
      effectiveSavings: 0,
      isValid: false,
    };
  }

  const hasThresholdRule = thresholdAmount > 0 && thresholdDiscount > 0;
  const needsMoreForThreshold = hasThresholdRule && originalPrice < thresholdAmount;
  const missingAmountForThreshold = needsMoreForThreshold
    ? Math.max(0, Math.round((thresholdAmount - originalPrice) * 10) / 10)
    : 0;

  const appliedThresholdDiscount =
    thresholdDiscount > 0 && (!hasThresholdRule || originalPrice >= thresholdAmount)
      ? thresholdDiscount
      : 0;

  const priceAfterPercent = originalPrice * percentMultiplier;
  const afterCouponPrice = Math.max(
    0,
    Math.round((priceAfterPercent - appliedThresholdDiscount) * 100) / 100
  );

  const pointsReward = Math.round(afterCouponPrice * (pointsRate / 100) * 100) / 100;
  const cardReward = Math.round(afterCouponPrice * (cardRate / 100) * 100) / 100;
  const totalRewards = Math.round((pointsReward + cardReward) * 100) / 100;

  const effectivePrice = Math.max(
    0,
    Math.round((afterCouponPrice - totalRewards) * 100) / 100
  );

  const ratio = originalPrice > 0 ? effectivePrice / originalPrice : 1;
  let discountFoldText = '原價（無折扣）';
  if (effectivePrice === 0) {
    discountFoldText = '0 元入手';
  } else if (ratio < 0.995) {
    const fold = Math.max(0.1, Math.round(ratio * 100) / 10);
    discountFoldText = `${fold} 折`;
  }

  const effectiveSavings = Math.max(0, Math.round(originalPrice - effectivePrice));

  return {
    platformName,
    originalPrice,
    thresholdAmount,
    thresholdDiscount,
    appliedThresholdDiscount,
    needsMoreForThreshold,
    missingAmountForThreshold,
    percentMultiplier,
    percentDisplayLabel,
    afterCouponPrice,
    pointsRate,
    pointsReward,
    cardRate,
    cardReward,
    totalRewards,
    effectivePrice,
    discountFoldText,
    effectiveSavings,
    isValid: true,
  };
}

export function comparePlatforms(
  resultA: PlatformOfferResult,
  resultB: PlatformOfferResult
): PlatformComparisonSummary {
  if (!resultA.isValid || !resultB.isValid) {
    return { winner: 'none', priceDiff: 0 };
  }

  const roundedA = Math.round(resultA.effectivePrice);
  const roundedB = Math.round(resultB.effectivePrice);
  const diff = Math.abs(roundedA - roundedB);

  if (diff === 0) {
    return { winner: 'tie', priceDiff: 0 };
  }

  return {
    winner: roundedA < roundedB ? 'A' : 'B',
    priceDiff: diff,
  };
}
