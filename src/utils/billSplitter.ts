import { TAIWAN_PAYMENT_OPTIONS } from '../data/toolsConfig';

export type SplitMode = 'equal' | 'itemized';
export type RoundingMode = 'ceil' | 'exact';
export type SharedCostMethod = 'headcount' | 'proportion';

export interface ParticipantInput {
  id: string;
  name: string;
  amount: string;
}

export interface PaymentInfo {
  bankCode: string;
  customBankName: string;
  accountNumber: string;
  note: string;
  enableLinePayLink: boolean;
  linePayLinkAmount: string;
  enableTransferQrCode: boolean;
  includeQrCodeInMessage: boolean;
}

export interface EqualSplitResult {
  subtotal: number;
  fee: number;
  discount: number;
  rawTotal: number;
  netTotal: number;
  peopleCount: number;
  perPersonExact: number;
  perPersonFinal: number;
  collectedTotal: number;
  roundingSurplus: number;
  discountExceeded: boolean;
}

export interface ItemizedParticipantResult {
  id: string;
  name: string;
  mealAmount: number;
  sharedAdjustment: number;
  exactFinal: number;
  finalAmount: number;
}

export interface ItemizedSplitResult {
  mealSubtotal: number;
  fee: number;
  discount: number;
  netAdjustment: number;
  rawTotal: number;
  netTotal: number;
  participants: ItemizedParticipantResult[];
  collectedTotal: number;
  roundingSurplus: number;
  discountExceeded: boolean;
}

/**
 * Safely parses numeric input for currency/amounts.
 * Prevents NaN, Infinity, undefined, or negative numbers.
 */
export function parseSafeAmount(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 0;
  const cleaned = String(value).replace(/,/g, '').trim();
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  // Keep precision up to 2 decimal places max to avoid floating-point artifacts
  return Math.round(parsed * 100) / 100;
}

/**
 * Safely parses integer count of people (minimum 1 to guarantee zero division-by-zero).
 */
export function parseSafePeopleCount(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 1;
  const parsed = Math.floor(Number(String(value).trim()));
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 999);
}

/**
 * Formats a safe non-negative number as TWD currency string.
 */
export function formatTwd(amount: number, allowDecimals = false): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const rounded = allowDecimals
    ? Math.round(safe * 10) / 10
    : Math.round(safe);

  return rounded.toLocaleString('zh-TW', {
    minimumFractionDigits: 0,
    maximumFractionDigits: allowDecimals ? 1 : 0,
  });
}

function roundByMode(amount: number, roundingMode: RoundingMode): number {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (roundingMode === 'ceil') {
    return Math.ceil(safe);
  }
  // Exact mode rounds cleanly to 1 decimal place (or integer when .0)
  return Math.round(safe * 10) / 10;
}

export function calculateEqualSplit(
  subtotalInput: string,
  peopleInput: string,
  feeInput: string,
  discountInput: string,
  roundingMode: RoundingMode
): EqualSplitResult {
  const subtotal = parseSafeAmount(subtotalInput);
  const peopleCount = parseSafePeopleCount(peopleInput);
  const fee = parseSafeAmount(feeInput);
  const discount = parseSafeAmount(discountInput);

  const rawTotal = subtotal + fee - discount;
  const discountExceeded = rawTotal < 0;
  const netTotal = Math.max(0, Math.round(rawTotal * 100) / 100);

  const perPersonExact = peopleCount > 0 ? netTotal / peopleCount : 0;
  const perPersonFinal = roundByMode(perPersonExact, roundingMode);
  const collectedTotal = Math.round(perPersonFinal * peopleCount * 10) / 10;
  const roundingSurplus = Math.max(0, Math.round((collectedTotal - netTotal) * 10) / 10);

  return {
    subtotal,
    fee,
    discount,
    rawTotal,
    netTotal,
    peopleCount,
    perPersonExact: Math.round(perPersonExact * 10) / 10,
    perPersonFinal,
    collectedTotal,
    roundingSurplus,
    discountExceeded,
  };
}

export function calculateItemizedSplit(
  participantsInput: ParticipantInput[],
  feeInput: string,
  discountInput: string,
  sharedCostMethod: SharedCostMethod,
  roundingMode: RoundingMode
): ItemizedSplitResult {
  const safeList = participantsInput.length > 0
    ? participantsInput
    : [{ id: 'fallback', name: '成員 1', amount: '0' }];

  const fee = parseSafeAmount(feeInput);
  const discount = parseSafeAmount(discountInput);
  const netAdjustment = Math.round((fee - discount) * 100) / 100;

  const parsedMeals = safeList.map((p, index) => ({
    id: p.id,
    name: p.name.trim() || `成員 ${index + 1}`,
    mealAmount: parseSafeAmount(p.amount),
  }));

  const mealSubtotal = Math.round(
    parsedMeals.reduce((sum, item) => sum + item.mealAmount, 0) * 100
  ) / 100;

  const rawTotal = mealSubtotal + netAdjustment;
  const discountExceeded = rawTotal < 0;
  const netTotal = Math.max(0, Math.round(rawTotal * 100) / 100);
  const count = parsedMeals.length;

  const results: ItemizedParticipantResult[] = parsedMeals.map((person) => {
    let share = 0;
    if (sharedCostMethod === 'proportion' && mealSubtotal > 0) {
      share = (person.mealAmount / mealSubtotal) * netAdjustment;
    } else if (sharedCostMethod === 'headcount' && count > 0) {
      share = netAdjustment / count;
    } else if (sharedCostMethod === 'proportion' && mealSubtotal === 0 && count > 0) {
      // Safe fallback when all meal amounts are 0: avoid 0/0 NaN by distributing fee equally (or 0 if discount >= fee)
      share = netAdjustment > 0 ? netAdjustment / count : 0;
    }

    const exactFinal = Math.max(0, Math.round((person.mealAmount + share) * 100) / 100);
    const finalAmount = roundByMode(exactFinal, roundingMode);

    return {
      id: person.id,
      name: person.name,
      mealAmount: person.mealAmount,
      sharedAdjustment: Math.round(share * 10) / 10,
      exactFinal: Math.round(exactFinal * 10) / 10,
      finalAmount,
    };
  });

  const collectedTotal = Math.round(
    results.reduce((sum, item) => sum + item.finalAmount, 0) * 10
  ) / 10;
  const roundingSurplus = Math.max(0, Math.round((collectedTotal - netTotal) * 10) / 10);

  return {
    mealSubtotal,
    fee,
    discount,
    netAdjustment,
    rawTotal,
    netTotal,
    participants: results,
    collectedTotal,
    roundingSurplus,
    discountExceeded,
  };
}

export function resolveBankLabel(payment: PaymentInfo): string {
  if (payment.bankCode === 'OTHER') {
    return payment.customBankName.trim() || '其他收款方式';
  }
  const found = TAIWAN_PAYMENT_OPTIONS.find((b) => b.code === payment.bankCode);
  return found ? found.label : '尚未選擇收款銀行';
}

/**
 * Generates a LINE Pay transfer deep link (`line://pay/transfer?o=...`) for a positive TWD amount.
 * Returns empty string if amount <= 0.
 */
export function generateLinePayTransferLink(
  amountInput: string | number,
  accountNumber = ''
): string {
  const safeAmount = parseSafeAmount(amountInput);
  if (safeAmount <= 0) return '';

  const normalizedAmount =
    Math.round(safeAmount * 100) / 100 === Math.floor(safeAmount)
      ? String(Math.floor(safeAmount))
      : String(Math.round(safeAmount * 10) / 10);

  const cleanAccount = accountNumber.trim().replace(/\s+/g, '');
  const payload = cleanAccount
    ? `amount=${normalizedAmount}&to=${cleanAccount}`
    : `amount=${normalizedAmount}`;

  return `line://pay/transfer?o=${encodeURIComponent(payload)}`;
}

export interface LineMessageParams {
  orderTitle: string;
  mode: SplitMode;
  roundingMode: RoundingMode;
  sharedCostMethod: SharedCostMethod;
  equalResult: EqualSplitResult;
  itemizedResult: ItemizedSplitResult;
  payment: PaymentInfo;
}

export function generateLineMessage(params: LineMessageParams): string {
  const {
    orderTitle,
    mode,
    roundingMode,
    sharedCostMethod,
    equalResult,
    itemizedResult,
    payment,
  } = params;

  const title = orderTitle.trim() || '聚餐 / 團購分帳明細';
  const allowDecimals = roundingMode === 'exact';
  const lines: string[] = [];

  lines.push(`📣 【${title}】收款通知來囉！`);
  lines.push('━━━━━━━━━━━━━━');

  if (mode === 'equal') {
    lines.push(`🧾 餐點小計：NT$ ${formatTwd(equalResult.subtotal, true)}`);
    if (equalResult.fee > 0) {
      lines.push(`🛵 運費 / 服務費：+NT$ ${formatTwd(equalResult.fee, true)}`);
    }
    if (equalResult.discount > 0) {
      lines.push(`🎟️ 折價優惠：-NT$ ${formatTwd(equalResult.discount, true)}`);
    }
    lines.push(`💰 訂單總額：NT$ ${formatTwd(equalResult.netTotal, true)}（共 ${equalResult.peopleCount} 人均分）`);
    lines.push('');
    lines.push(
      `👉 每人應付：NT$ ${formatTwd(equalResult.perPersonFinal, allowDecimals)}${
        roundingMode === 'ceil' ? '（已無條件進位整數）' : ''
      }`
    );
  } else {
    lines.push(`🧾 餐點小計：NT$ ${formatTwd(itemizedResult.mealSubtotal, true)}`);
    if (itemizedResult.fee > 0) {
      lines.push(`🛵 運費 / 服務費：+NT$ ${formatTwd(itemizedResult.fee, true)}`);
    }
    if (itemizedResult.discount > 0) {
      lines.push(`🎟️ 折價優惠：-NT$ ${formatTwd(itemizedResult.discount, true)}`);
    }
    if (itemizedResult.fee > 0 || itemizedResult.discount > 0) {
      lines.push(
        `⚖️ 費用分攤：${sharedCostMethod === 'proportion' ? '按餐點金額比例' : '按人數平均分攤'}`
      );
    }
    lines.push(`💰 訂單總額：NT$ ${formatTwd(itemizedResult.netTotal, true)}`);
    lines.push('');
    lines.push('📋 個人應付明細：');
    itemizedResult.participants.forEach((p) => {
      lines.push(`• ${p.name}：NT$ ${formatTwd(p.finalAmount, allowDecimals)}`);
    });
  }

  lines.push('');
  lines.push('🏦 收款資訊：');
  const bankName = resolveBankLabel(payment);
  lines.push(`銀行 / 方式：${bankName}`);
  if (payment.bankCode !== 'CASH') {
    const account = payment.accountNumber.trim();
    lines.push(`帳號 / 代碼：${account || '（請洽主揪確認）'}`);
  }

  if (payment.enableLinePayLink || (payment.enableTransferQrCode && payment.includeQrCodeInMessage)) {
    const linkAmount = parseSafeAmount(payment.linePayLinkAmount);
    const linePayLink = generateLinePayTransferLink(
      payment.linePayLinkAmount,
      payment.bankCode !== 'CASH' ? payment.accountNumber : ''
    );
    if (linePayLink && linkAmount > 0) {
      if (payment.enableTransferQrCode && payment.includeQrCodeInMessage) {
        lines.push(
          `📷 LINE Pay 轉帳 QR Code / 快速連結（NT$ ${formatTwd(linkAmount, true)}）：`
        );
        lines.push('👉 請直接掃描收款 QR Code 圖片，或點擊下方連結轉帳：');
        lines.push(linePayLink);
      } else if (payment.enableLinePayLink) {
        lines.push(
          `💚 LINE Pay 快速轉帳連結（NT$ ${formatTwd(linkAmount, true)}）：`
        );
        lines.push(linePayLink);
      }
    }
  }

  const note = payment.note.trim();
  if (note) {
    lines.push('');
    lines.push(`📝 備註：${note}`);
  }

  lines.push('━━━━━━━━━━━━━━');
  lines.push('轉帳完成後歡迎在群組回覆 +1 喔，感謝大家 🙏');

  return lines.join('\n');
}

export const BILL_HISTORY_STORAGE_KEY = 'tw_microtools_bill_history_v1';
export const MAX_BILL_HISTORY_COUNT = 5;

export interface BillHistoryRecord {
  id: string;
  createdAt: string;
  displayTime: string;
  title: string;
  mode: SplitMode;
  orderTitle: string;
  equalSubtotal: string;
  peopleCount: string;
  participants: ParticipantInput[];
  sharedCostMethod: SharedCostMethod;
  feeAmount: string;
  discountAmount: string;
  roundingMode: RoundingMode;
  netTotal: number;
  summaryText: string;
  lineMessageSnapshot: string;
}

export function formatHistoryTimestamp(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${month}/${day} ${hours}:${minutes}`;
}

export function loadBillHistory(): BillHistoryRecord[] {
  try {
    const raw = window.localStorage.getItem(BILL_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is BillHistoryRecord => {
        return (
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          (item.mode === 'equal' || item.mode === 'itemized') &&
          typeof item.netTotal === 'number' &&
          Number.isFinite(item.netTotal)
        );
      })
      .slice(0, MAX_BILL_HISTORY_COUNT)
      .map((item) => ({
        id: item.id,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        displayTime: typeof item.displayTime === 'string' ? item.displayTime : '--/-- --:--',
        title: typeof item.title === 'string' && item.title.trim() ? item.title : '聚餐分帳紀錄',
        mode: item.mode,
        orderTitle: typeof item.orderTitle === 'string' ? item.orderTitle : '',
        equalSubtotal: typeof item.equalSubtotal === 'string' ? item.equalSubtotal : '0',
        peopleCount: typeof item.peopleCount === 'string' ? item.peopleCount : '1',
        participants: Array.isArray(item.participants)
          ? item.participants.map((p, idx) => ({
              id: typeof p?.id === 'string' ? p.id : `hist-p-${idx}`,
              name: typeof p?.name === 'string' ? p.name : `成員 ${idx + 1}`,
              amount: typeof p?.amount === 'string' ? p.amount : '0',
            }))
          : [{ id: 'hist-p-0', name: '成員 1', amount: '0' }],
        sharedCostMethod:
          item.sharedCostMethod === 'headcount' || item.sharedCostMethod === 'proportion'
            ? item.sharedCostMethod
            : 'proportion',
        feeAmount: typeof item.feeAmount === 'string' ? item.feeAmount : '0',
        discountAmount: typeof item.discountAmount === 'string' ? item.discountAmount : '0',
        roundingMode:
          item.roundingMode === 'ceil' || item.roundingMode === 'exact'
            ? item.roundingMode
            : 'ceil',
        netTotal: Math.max(0, item.netTotal),
        summaryText: typeof item.summaryText === 'string' ? item.summaryText : '',
        lineMessageSnapshot:
          typeof item.lineMessageSnapshot === 'string' ? item.lineMessageSnapshot : '',
      }));
  } catch {
    return [];
  }
}

export function saveBillHistoryList(records: BillHistoryRecord[]): void {
  try {
    window.localStorage.setItem(
      BILL_HISTORY_STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_BILL_HISTORY_COUNT))
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface BuildHistoryParams {
  mode: SplitMode;
  orderTitle: string;
  equalSubtotal: string;
  peopleCount: string;
  participants: ParticipantInput[];
  sharedCostMethod: SharedCostMethod;
  feeAmount: string;
  discountAmount: string;
  roundingMode: RoundingMode;
  equalResult: EqualSplitResult;
  itemizedResult: ItemizedSplitResult;
  lineMessage: string;
}

export function buildBillHistoryRecord(params: BuildHistoryParams): BillHistoryRecord {
  const now = new Date();
  const {
    mode,
    orderTitle,
    equalSubtotal,
    peopleCount,
    participants,
    sharedCostMethod,
    feeAmount,
    discountAmount,
    roundingMode,
    equalResult,
    itemizedResult,
    lineMessage,
  } = params;

  const allowDecimals = roundingMode === 'exact';
  const defaultTitle = mode === 'equal' ? '平均分攤聚餐' : '指定品項團購';
  const title = orderTitle.trim() || defaultTitle;

  const netTotal = mode === 'equal' ? equalResult.netTotal : itemizedResult.netTotal;
  const summaryText =
    mode === 'equal'
      ? `每人 NT$ ${formatTwd(equalResult.perPersonFinal, allowDecimals)} · 共 ${equalResult.peopleCount} 人`
      : `實收 NT$ ${formatTwd(itemizedResult.collectedTotal, allowDecimals)} · 共 ${itemizedResult.participants.length} 位成員`;

  return {
    id: `hist-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now.toISOString(),
    displayTime: formatHistoryTimestamp(now),
    title,
    mode,
    orderTitle,
    equalSubtotal,
    peopleCount,
    participants: participants.map((p) => ({ ...p })),
    sharedCostMethod,
    feeAmount,
    discountAmount,
    roundingMode,
    netTotal,
    summaryText,
    lineMessageSnapshot: lineMessage,
  };
}

export function upsertBillHistory(
  currentList: BillHistoryRecord[],
  newRecord: BillHistoryRecord
): BillHistoryRecord[] {
  const filtered = currentList.filter(
    (item) =>
      !(
        item.mode === newRecord.mode &&
        item.title === newRecord.title &&
        item.netTotal === newRecord.netTotal &&
        item.summaryText === newRecord.summaryText &&
        item.lineMessageSnapshot === newRecord.lineMessageSnapshot
      )
  );
  return [newRecord, ...filtered].slice(0, MAX_BILL_HISTORY_COUNT);
}

