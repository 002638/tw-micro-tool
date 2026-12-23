import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Download,
  HelpCircle,
  History,
  ImageDown,
  Link2,
  Minus,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import {
  BILL_SPLITTER_FAQS,
  FEATURED_PROMO_ITEMS,
  TAIWAN_PAYMENT_OPTIONS,
} from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { ShareCardSpec } from '../utils/shareCardCanvas';
import { CompactPromoStrip } from './CompactPromoStrip';
import { ShareCardModal } from './ShareCardModal';
import {
  BillHistoryRecord,
  buildBillHistoryRecord,
  calculateEqualSplit,
  calculateItemizedSplit,
  formatTwd,
  generateLineMessage,
  generateLinePayTransferLink,
  loadBillHistory,
  MAX_BILL_HISTORY_COUNT,
  ParticipantInput,
  parseSafeAmount,
  parseSafePeopleCount,
  PaymentInfo,
  RoundingMode,
  saveBillHistoryList,
  SharedCostMethod,
  SplitMode,
  upsertBillHistory,
} from '../utils/billSplitter';

const PAYMENT_STORAGE_KEY = 'tw_microtools_payment_info_v1';

const DEFAULT_PAYMENT_INFO: PaymentInfo = {
  bankCode: '822',
  customBankName: '',
  accountNumber: '',
  note: '請在今天下班前轉帳喔！',
  enableLinePayLink: false,
  linePayLinkAmount: '',
  enableTransferQrCode: false,
  includeQrCodeInMessage: true,
};

const INITIAL_PARTICIPANTS: ParticipantInput[] = [
  { id: 'p-1', name: '王小明', amount: '165' },
  { id: 'p-2', name: '陳小美', amount: '120' },
];

function loadSavedPaymentInfo(): PaymentInfo {
  try {
    const raw = window.localStorage.getItem(PAYMENT_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYMENT_INFO;
    const parsed = JSON.parse(raw) as Partial<PaymentInfo>;
    return {
      bankCode: typeof parsed.bankCode === 'string' ? parsed.bankCode : DEFAULT_PAYMENT_INFO.bankCode,
      customBankName: typeof parsed.customBankName === 'string' ? parsed.customBankName : '',
      accountNumber: typeof parsed.accountNumber === 'string' ? parsed.accountNumber : '',
      note: typeof parsed.note === 'string' ? parsed.note : DEFAULT_PAYMENT_INFO.note,
      enableLinePayLink: typeof parsed.enableLinePayLink === 'boolean' ? parsed.enableLinePayLink : false,
      linePayLinkAmount: typeof parsed.linePayLinkAmount === 'string' ? sanitizeNumericInput(parsed.linePayLinkAmount) : '',
      enableTransferQrCode: typeof parsed.enableTransferQrCode === 'boolean' ? parsed.enableTransferQrCode : false,
      includeQrCodeInMessage: typeof parsed.includeQrCodeInMessage === 'boolean' ? parsed.includeQrCodeInMessage : true,
    };
  } catch {
    return DEFAULT_PAYMENT_INFO;
  }
}

function sanitizeNumericInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export const BillSplitterTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const [mode, setMode] = useState<SplitMode>('equal');
  const [orderTitle, setOrderTitle] = useState<string>('');

  const [equalSubtotal, setEqualSubtotal] = useState<string>('1000');
  const [peopleCount, setPeopleCount] = useState<string>('4');

  const [participants, setParticipants] = useState<ParticipantInput[]>(INITIAL_PARTICIPANTS);
  const [sharedCostMethod, setSharedCostMethod] = useState<SharedCostMethod>('proportion');

  const [feeAmount, setFeeAmount] = useState<string>('0');
  const [discountAmount, setDiscountAmount] = useState<string>('0');
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('ceil');

  const [payment, setPayment] = useState<PaymentInfo>(() => loadSavedPaymentInfo());
  const [hasSavedNotice, setHasSavedNotice] = useState<boolean>(false);

  const [historyList, setHistoryList] = useState<BillHistoryRecord[]>(() => loadBillHistory());
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const [historyActionNotice, setHistoryActionNotice] = useState<string | null>(null);
  const historyNoticeTimerRef = useRef<number | null>(null);
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);

  const { t } = useI18n();
  const { showToast } = useToast();
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedLinePayLink, setCopiedLinePayLink] = useState<boolean>(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [qrImageStatus, setQrImageStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(payment));
      setHasSavedNotice(true);
    } catch {
      setHasSavedNotice(false);
    }
  }, [payment]);

  useEffect(() => {
    return () => {
      if (historyNoticeTimerRef.current !== null) {
        window.clearTimeout(historyNoticeTimerRef.current);
      }
    };
  }, []);

  const equalResult = useMemo(
    () =>
      calculateEqualSplit(
        equalSubtotal,
        peopleCount,
        feeAmount,
        discountAmount,
        roundingMode
      ),
    [equalSubtotal, peopleCount, feeAmount, discountAmount, roundingMode]
  );

  const itemizedResult = useMemo(
    () =>
      calculateItemizedSplit(
        participants,
        feeAmount,
        discountAmount,
        sharedCostMethod,
        roundingMode
      ),
    [participants, feeAmount, discountAmount, sharedCostMethod, roundingMode]
  );

  const lineMessage = useMemo(
    () =>
      generateLineMessage({
        orderTitle,
        mode,
        roundingMode,
        sharedCostMethod,
        equalResult,
        itemizedResult,
        payment,
      }),
    [orderTitle, mode, roundingMode, sharedCostMethod, equalResult, itemizedResult, payment]
  );

  const linePayTransferLink = useMemo(() => {
    if (!payment.enableLinePayLink && !payment.enableTransferQrCode) return '';
    return generateLinePayTransferLink(
      payment.linePayLinkAmount,
      payment.bankCode !== 'CASH' ? payment.accountNumber : ''
    );
  }, [
    payment.enableLinePayLink,
    payment.enableTransferQrCode,
    payment.linePayLinkAmount,
    payment.bankCode,
    payment.accountNumber,
  ]);

  useEffect(() => {
    let cancelled = false;
    if (!payment.enableTransferQrCode || !linePayTransferLink) {
      setQrCodeDataUrl('');
      return;
    }

    QRCode.toDataURL(linePayTransferLink, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#2D3142',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrCodeDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrCodeDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [payment.enableTransferQrCode, linePayTransferLink]);

  const handlePeopleStep = (delta: number) => {
    const current = parseSafePeopleCount(peopleCount);
    const next = Math.max(1, Math.min(999, current + delta));
    setPeopleCount(String(next));
  };

  const handleApplyServiceCharge = () => {
    const base =
      mode === 'equal'
        ? parseSafeAmount(equalSubtotal)
        : itemizedResult.mealSubtotal;
    if (base <= 0) return;
    const tenPercent = Math.round(base * 0.1);
    setFeeAmount(String(tenPercent));
  };

  const handleAddParticipant = () => {
    const nextIndex = participants.length + 1;
    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `成員 ${nextIndex}`,
        amount: '',
      },
    ]);
  };

  const handleUpdateParticipant = (
    id: string,
    field: 'name' | 'amount',
    value: string
  ) => {
    setParticipants((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          [field]: field === 'amount' ? sanitizeNumericInput(value) : value,
        };
      })
    );
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleResetAmounts = () => {
    setOrderTitle('');
    setFeeAmount('0');
    setDiscountAmount('0');
    if (mode === 'equal') {
      setEqualSubtotal('');
      setPeopleCount('2');
    } else {
      setParticipants([
        { id: `p-${Date.now()}-1`, name: '成員 1', amount: '' },
        { id: `p-${Date.now()}-2`, name: '成員 2', amount: '' },
      ]);
    }
  };

  const handleClearPaymentStorage = () => {
    setPayment(DEFAULT_PAYMENT_INFO);
    try {
      window.localStorage.removeItem(PAYMENT_STORAGE_KEY);
    } catch {
      // Ignore storage restriction
    }
  };

  const showHistoryNotice = (message: string) => {
    setHistoryActionNotice(message);
    if (historyNoticeTimerRef.current !== null) {
      window.clearTimeout(historyNoticeTimerRef.current);
    }
    historyNoticeTimerRef.current = window.setTimeout(() => {
      setHistoryActionNotice(null);
      historyNoticeTimerRef.current = null;
    }, 3400);
  };

  const commitHistoryRecord = (silentIfZero: boolean) => {
    const hasValidAmount =
      mode === 'equal'
        ? parseSafeAmount(equalSubtotal) > 0 || equalResult.netTotal > 0
        : itemizedResult.mealSubtotal > 0 || itemizedResult.netTotal > 0;

    if (!hasValidAmount) {
      if (!silentIfZero) {
        showHistoryNotice('請先輸入餐點金額，再儲存分帳紀錄。');
      }
      return;
    }

    const newRecord = buildBillHistoryRecord({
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
    });

    setHistoryList((prev) => {
      const next = upsertBillHistory(prev, newRecord);
      saveBillHistoryList(next);
      return next;
    });

    if (!silentIfZero) {
      showHistoryNotice(
        `已儲存「${newRecord.title}」至分帳歷史紀錄（最多保留最近 ${MAX_BILL_HISTORY_COUNT} 筆）。`
      );
      showToast('已儲存分帳紀錄！✨', 'peach');
    }
  };

  const handleLoadHistoryRecord = (record: BillHistoryRecord) => {
    setMode(record.mode);
    setOrderTitle(record.orderTitle);
    setEqualSubtotal(record.equalSubtotal);
    setPeopleCount(record.peopleCount);
    setParticipants(
      record.participants.length > 0
        ? record.participants.map((p, idx) => ({
            id: `p-${Date.now()}-${idx}`,
            name: p.name,
            amount: p.amount,
          }))
        : [{ id: `p-${Date.now()}-0`, name: '成員 1', amount: '0' }]
    );
    setSharedCostMethod(record.sharedCostMethod);
    setFeeAmount(record.feeAmount);
    setDiscountAmount(record.discountAmount);
    setRoundingMode(record.roundingMode);
    showHistoryNotice(`已載入「${record.title}」到上方計算表單，可直接修改。`);

    const headingEl = document.getElementById('tool-1-heading');
    if (headingEl) {
      headingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDeleteHistoryRecord = (id: string) => {
    setHistoryList((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveBillHistoryList(next);
      return next;
    });
    if (expandedHistoryId === id) {
      setExpandedHistoryId(null);
    }
  };

  const handleClearHistory = () => {
    setHistoryList([]);
    setExpandedHistoryId(null);
    saveBillHistoryList([]);
    showHistoryNotice('已清空所有分帳歷史紀錄。');
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    return success;
  };

  const handleCopyMessage = async () => {
    const success = await copyTextToClipboard(lineMessage);
    if (success) {
      setCopied(true);
      commitHistoryRecord(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleCopyHistorySnapshot = async (record: BillHistoryRecord) => {
    if (!record.lineMessageSnapshot) return;
    const success = await copyTextToClipboard(record.lineMessageSnapshot);
    if (success) {
      setCopiedHistoryId(record.id);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => {
        setCopiedHistoryId((curr) => (curr === record.id ? null : curr));
      }, 2200);
    }
  };

  const handleToggleLinePayLink = () => {
    setPayment((prev) => {
      const nextEnabled = !prev.enableLinePayLink;
      let nextAmount = prev.linePayLinkAmount;
      if (nextEnabled && !nextAmount.trim()) {
        const suggested =
          mode === 'equal'
            ? equalResult.perPersonFinal
            : itemizedResult.collectedTotal;
        if (suggested > 0) {
          nextAmount = String(suggested);
        }
      }
      return {
        ...prev,
        enableLinePayLink: nextEnabled,
        linePayLinkAmount: nextAmount,
      };
    });
  };

  const handleCopyLinePayLinkOnly = async () => {
    if (!linePayTransferLink) return;
    const success = await copyTextToClipboard(linePayTransferLink);
    if (success) {
      setCopiedLinePayLink(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopiedLinePayLink(false), 2200);
    }
  };

  const handleToggleTransferQrCode = () => {
    setQrImageStatus(null);
    setPayment((prev) => {
      const nextEnabled = !prev.enableTransferQrCode;
      let nextAmount = prev.linePayLinkAmount;
      if (nextEnabled && !nextAmount.trim()) {
        const suggested =
          mode === 'equal'
            ? equalResult.perPersonFinal
            : itemizedResult.collectedTotal;
        if (suggested > 0) {
          nextAmount = String(suggested);
        }
      }
      return {
        ...prev,
        enableTransferQrCode: nextEnabled,
        enableLinePayLink: nextEnabled ? true : prev.enableLinePayLink,
        linePayLinkAmount: nextAmount,
      };
    });
  };

  const handleDownloadQrImage = () => {
    if (!qrCodeDataUrl) return;
    const amt = parseSafeAmount(payment.linePayLinkAmount);
    const link = document.createElement('a');
    link.href = qrCodeDataUrl;
    link.download = `linepay-transfer-qr-${amt > 0 ? amt : 'pay'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setQrImageStatus('已下載 QR Code 圖片！');
    showToast('已下載 QR Code 圖片！✨', 'mint');
    window.setTimeout(() => setQrImageStatus(null), 2400);
  };

  const handleCopyQrImage = async () => {
    if (!qrCodeDataUrl) return;
    try {
      if (navigator.clipboard && 'ClipboardItem' in window) {
        const res = await fetch(qrCodeDataUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([
          new window.ClipboardItem({ [blob.type || 'image/png']: blob }),
        ]);
        setQrImageStatus('已複製 QR Code 圖片！可直接貼到 LINE 聊天室。');
        showToast(t('toastCopied'), 'mint');
        window.setTimeout(() => setQrImageStatus(null), 2600);
        return;
      }
    } catch {
      // Fallback notice below
    }
    setQrImageStatus('目前瀏覽器不支援直接複製圖片，請改點左側「下載 QR 圖片」後傳送到 LINE。');
    window.setTimeout(() => setQrImageStatus(null), 3400);
  };

  const activeTotal =
    mode === 'equal' ? equalResult.netTotal : itemizedResult.netTotal;
  const activeSurplus =
    mode === 'equal'
      ? equalResult.roundingSurplus
      : itemizedResult.roundingSurplus;
  const activeDiscountExceeded =
    mode === 'equal'
      ? equalResult.discountExceeded
      : itemizedResult.discountExceeded;

  const handleOpenShareCard = () => {
    const bankMeta = TAIWAN_PAYMENT_OPTIONS.find((opt) => opt.code === payment.bankCode);
    const bankLabel =
      payment.bankCode === 'CUSTOM'
        ? payment.customBankName || 'Bank'
        : bankMeta
        ? bankMeta.displayText
        : payment.bankCode;

    const baseRows: { label: string; value: string }[] =
      mode === 'equal'
        ? [
            { label: t('bill_totalLabel'), value: `NT$ ${formatTwd(activeTotal, true)}` },
            { label: t('bill_peopleLabel'), value: `${equalResult.peopleCount}` },
          ]
        : itemizedResult.participants.slice(0, 5).map((p) => ({
            label: p.name,
            value: `NT$ ${formatTwd(p.finalAmount, roundingMode === 'exact')}`,
          }));

    if (payment.accountNumber.trim()) {
      baseRows.push({
        label: bankLabel,
        value: payment.accountNumber.trim(),
      });
    }

    setShareSpec({
      theme: 'peach',
      badgeText: t('tool_billSplitter_short'),
      title: orderTitle.trim() || t('tool_billSplitter_full'),
      heroLabel: mode === 'equal' ? t('bill_modeEqual') : t('bill_modeItem'),
      heroValue:
        mode === 'equal'
          ? `NT$ ${formatTwd(equalResult.perPersonFinal, roundingMode === 'exact')}`
          : `NT$ ${formatTwd(itemizedResult.collectedTotal, roundingMode === 'exact')}`,
      heroSub: `${t('bill_totalLabel')}: NT$ ${formatTwd(activeTotal, true)}`,
      rows: baseRows,
    });
  };

  return (
    <section
      id="tool-1"
      aria-labelledby="tool-1-heading"
      className={isActive ? 'block' : 'hidden'}
    >
      {/* Section Header — Peach & Apricot Theme */}
      <div className="mb-6">
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0EE] dark:bg-[#3D2523] text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
          <span aria-hidden="true">🧾</span>
          <span>{t('tool_billSplitter_short')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('bill_step1')}</span>
        </div>
        <h1
          id="tool-1-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_billSplitter_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_billSplitter_desc')}
        </p>
      </div>

      {/* Main 2-Column Workbench (>= 768px / lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs & Payment Settings */}
        <div className="lg:col-span-7 space-y-6">
          {/* Calculator Card */}
          <div className="bento-card-static p-5 sm:p-6">
            {/* Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b-2 border-[var(--border-notebook)]">
              <div
                role="tablist"
                aria-label="分帳計算模式"
                className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'equal'}
                  onClick={() => setMode('equal')}
                  className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'equal'
                      ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('bill_modeEqual')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'itemized'}
                  onClick={() => setMode('itemized')}
                  className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'itemized'
                      ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t('bill_modeItem')}
                </button>
              </div>

              <button
                type="button"
                onClick={handleResetAmounts}
                className="tactile-btn-soft inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-canvas)] whitespace-nowrap shrink-0 self-end sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t('reset')}
              </button>
            </div>

            {/* Optional Title */}
            <div className="mt-5">
              <label
                htmlFor="order-title"
                className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
              >
                團購或聚餐名稱（選填）
              </label>
              <input
                id="order-title"
                type="text"
                maxLength={40}
                value={orderTitle}
                onChange={(e) => setOrderTitle(e.target.value)}
                placeholder="例如：50嵐下午茶、週五部門熱炒聚餐"
                className="tactile-input tactile-input-peach w-full px-4 py-2.5 text-base sm:text-sm placeholder:text-[var(--text-secondary)]/70"
              />
            </div>

            {/* Mode A Inputs */}
            {mode === 'equal' && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="equal-subtotal"
                    className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                  >
                    {t('bill_totalLabel')}
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                      NT$
                    </span>
                    <input
                      id="equal-subtotal"
                      type="text"
                      inputMode="decimal"
                      value={equalSubtotal}
                      onChange={(e) =>
                        setEqualSubtotal(sanitizeNumericInput(e.target.value))
                      }
                      placeholder="0"
                      className="tactile-input tactile-input-peach w-full pl-12 pr-4 py-2.5 text-base font-mono tabular-nums font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="equal-people"
                    className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                  >
                    {t('bill_peopleLabel')}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="減少一人"
                      onClick={() => handlePeopleStep(-1)}
                      className="tactile-btn-soft min-h-[48px] min-w-[48px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      id="equal-people"
                      type="text"
                      inputMode="numeric"
                      value={peopleCount}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '');
                        setPeopleCount(digits);
                      }}
                      onBlur={() => {
                        setPeopleCount(String(parseSafePeopleCount(peopleCount)));
                      }}
                      className="tactile-input tactile-input-peach w-full px-3 py-2.5 text-center text-base font-mono tabular-nums font-bold"
                    />
                    <button
                      type="button"
                      aria-label="增加一人"
                      onClick={() => handlePeopleStep(1)}
                      className="tactile-btn-soft min-h-[48px] min-w-[48px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Mode B Inputs */}
            {mode === 'itemized' && (
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    個人點餐明細（共 {participants.length} 人）
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums px-2.5 py-1 rounded-full bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D]">
                    餐點小計 NT$ {formatTwd(itemizedResult.mealSubtotal, true)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {participants.map((person, index) => (
                    <div key={person.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`第 ${index + 1} 位成員名稱`}
                        value={person.name}
                        maxLength={20}
                        onChange={(e) =>
                          handleUpdateParticipant(person.id, 'name', e.target.value)
                        }
                        placeholder={`成員 ${index + 1}`}
                        className="tactile-input tactile-input-peach w-2/5 sm:w-1/2 px-3.5 py-2 text-base sm:text-sm"
                      />
                      <div className="relative flex-1">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                          $
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label={`${person.name || `成員 ${index + 1}`} 餐點金額`}
                          value={person.amount}
                          onChange={(e) =>
                            handleUpdateParticipant(person.id, 'amount', e.target.value)
                          }
                          placeholder="0"
                          className="tactile-input tactile-input-peach w-full pl-8 pr-3 py-2 text-base sm:text-sm font-mono tabular-nums font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label={`移除 ${person.name || `成員 ${index + 1}`}`}
                        disabled={participants.length <= 1}
                        onClick={() => handleRemoveParticipant(person.id)}
                        className="tactile-btn-soft min-h-[48px] min-w-[48px] flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[#FF5964] disabled:opacity-40 disabled:pointer-events-none shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddParticipant}
                  className="tactile-btn mt-3.5 w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-extrabold text-[#2D3142] bg-[#FFD166] hover:bg-[#F5C656] cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  新增一位成員
                </button>
              </div>
            )}

            {/* Shared Fees & Discount */}
            <div className="mt-5 pt-5 border-t-2 border-[var(--border-notebook)] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="fee-amount"
                    className="text-sm font-bold text-[var(--text-primary)]"
                  >
                    運費 / 服務費（選填）
                  </label>
                  <button
                    type="button"
                    onClick={handleApplyServiceCharge}
                    className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96] hover:underline cursor-pointer"
                  >
                    + 帶入 10%
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                    +NT$
                  </span>
                  <input
                    id="fee-amount"
                    type="text"
                    inputMode="decimal"
                    value={feeAmount}
                    onChange={(e) =>
                      setFeeAmount(sanitizeNumericInput(e.target.value))
                    }
                    placeholder="0"
                    className="tactile-input tactile-input-peach w-full pl-14 pr-3.5 py-2.5 text-base sm:text-sm font-mono tabular-nums font-bold"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="discount-amount"
                  className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                >
                  優惠券 / 折扣金額（選填）
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                    -NT$
                  </span>
                  <input
                    id="discount-amount"
                    type="text"
                    inputMode="decimal"
                    value={discountAmount}
                    onChange={(e) =>
                      setDiscountAmount(sanitizeNumericInput(e.target.value))
                    }
                    placeholder="0"
                    className="tactile-input tactile-input-peach w-full pl-14 pr-3.5 py-2.5 text-base sm:text-sm font-mono tabular-nums font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Calculation Options */}
            <div className="mt-5 pt-5 border-t-2 border-[var(--border-notebook)] space-y-4">
              {mode === 'itemized' && (
                <div>
                  <span className="block text-sm font-bold text-[var(--text-primary)] mb-2">
                    運費與折扣分攤方式
                  </span>
                  <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
                    <button
                      type="button"
                      onClick={() => setSharedCostMethod('proportion')}
                      className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                        sharedCostMethod === 'proportion'
                          ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      按金額比例分攤
                    </button>
                    <button
                      type="button"
                      onClick={() => setSharedCostMethod('headcount')}
                      className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                        sharedCostMethod === 'headcount'
                          ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      按人數平均分攤
                    </button>
                  </div>
                </div>
              )}

              <div>
                <span className="block text-sm font-bold text-[var(--text-primary)] mb-2">
                  小數點進位方式
                </span>
                <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
                  <button
                    type="button"
                    onClick={() => setRoundingMode('ceil')}
                    className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                      roundingMode === 'ceil'
                        ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    無條件進位至整數
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoundingMode('exact')}
                    className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                      roundingMode === 'exact'
                        ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    精確計算（保留小數）
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Settings Card */}
          <div className="bento-card-static p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-[var(--border-notebook)]">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#FFF0EE] dark:bg-[#3D2523] text-[#E05A4F] dark:text-[#FF9E96] flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                </span>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  收款銀行與帳號設定
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]">
                {hasSavedNotice && <span>已自動記憶於此裝置</span>}
                <button
                  type="button"
                  onClick={handleClearPaymentStorage}
                  className="text-[#D94E43] dark:text-[#FF9E96] hover:underline font-bold cursor-pointer"
                >
                  清除記憶
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="bank-select"
                    className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                  >
                    收款銀行 / 行動支付
                  </label>
                  <select
                    id="bank-select"
                    value={payment.bankCode}
                    onChange={(e) =>
                      setPayment((prev) => ({ ...prev, bankCode: e.target.value }))
                    }
                    className="tactile-input tactile-input-peach w-full px-3.5 py-2.5 text-base sm:text-sm font-semibold"
                  >
                    {TAIWAN_PAYMENT_OPTIONS.map((bank) => (
                      <option key={bank.code} value={bank.code}>
                        {bank.label}
                      </option>
                    ))}
                  </select>
                </div>

                {payment.bankCode === 'OTHER' ? (
                  <div>
                    <label
                      htmlFor="custom-bank-name"
                      className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                    >
                      自訂收款方式名稱
                    </label>
                    <input
                      id="custom-bank-name"
                      type="text"
                      maxLength={30}
                      value={payment.customBankName}
                      onChange={(e) =>
                        setPayment((prev) => ({
                          ...prev,
                          customBankName: e.target.value,
                        }))
                      }
                      placeholder="例如：803 聯邦銀行、全支付"
                      className="tactile-input tactile-input-peach w-full px-3.5 py-2.5 text-base sm:text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="account-number"
                      className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                    >
                      {payment.bankCode === 'CASH'
                        ? '面交地點 / 說明（選填）'
                        : '收款帳號 / 手機或代碼'}
                    </label>
                    <input
                      id="account-number"
                      type="text"
                      maxLength={40}
                      disabled={payment.bankCode === 'CASH'}
                      value={
                        payment.bankCode === 'CASH'
                          ? '現金直接面交'
                          : payment.accountNumber
                      }
                      onChange={(e) =>
                        setPayment((prev) => ({
                          ...prev,
                          accountNumber: e.target.value,
                        }))
                      }
                      placeholder={
                        payment.bankCode === 'LINEPAY' || payment.bankCode === 'JKOPAY'
                          ? '例如：手機門號或一卡通電支帳號'
                          : '例如：0001234567890'
                      }
                      className="tactile-input tactile-input-peach w-full px-3.5 py-2.5 text-base sm:text-sm font-mono disabled:opacity-60"
                    />
                  </div>
                )}
              </div>

              {payment.bankCode === 'OTHER' && (
                <div>
                  <label
                    htmlFor="other-account-number"
                    className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                  >
                    收款帳號 / ID
                  </label>
                  <input
                    id="other-account-number"
                    type="text"
                    maxLength={40}
                    value={payment.accountNumber}
                    onChange={(e) =>
                      setPayment((prev) => ({
                        ...prev,
                        accountNumber: e.target.value,
                      }))
                    }
                    placeholder="輸入您的帳號或轉帳 ID"
                    className="tactile-input tactile-input-peach w-full px-3.5 py-2.5 text-base sm:text-sm font-mono"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="payment-note"
                  className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                >
                  給大家的催款 / 收款備註
                </label>
                <input
                  id="payment-note"
                  type="text"
                  maxLength={80}
                  value={payment.note}
                  onChange={(e) =>
                    setPayment((prev) => ({ ...prev, note: e.target.value }))
                  }
                  placeholder="例如：請在今天下班前轉帳喔！"
                  className="tactile-input tactile-input-peach w-full px-3.5 py-2.5 text-base sm:text-sm"
                />
              </div>

              {/* LINE Pay Transfer Link Generator Option */}
              <div className="pt-4 border-t-2 border-[var(--border-notebook)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Link2 className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96] shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        產生 LINE Pay 轉帳收款連結
                      </span>
                      <span className="block text-xs text-[var(--text-secondary)]">
                        自動生成 line://pay/transfer?o=... 並附於群組收款訊息中
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={payment.enableLinePayLink}
                    aria-label="切換產生 LINE Pay 轉帳收款連結"
                    onClick={handleToggleLinePayLink}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                      payment.enableLinePayLink
                        ? 'bg-[#FF8A80] border-[#FF8A80]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border-notebook)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        payment.enableLinePayLink ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {payment.enableLinePayLink && (
                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="linepay-link-amount"
                          className="text-sm font-bold text-[var(--text-primary)]"
                        >
                          指定連結收款金額（NT$）
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          {mode === 'equal' && equalResult.perPersonFinal > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPayment((prev) => ({
                                  ...prev,
                                  linePayLinkAmount: String(equalResult.perPersonFinal),
                                }))
                              }
                              className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96] hover:underline cursor-pointer"
                            >
                              帶入每人 ${formatTwd(equalResult.perPersonFinal, roundingMode === 'exact')}
                            </button>
                          )}
                          {activeTotal > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPayment((prev) => ({
                                  ...prev,
                                  linePayLinkAmount: String(activeTotal),
                                }))
                              }
                              className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96] hover:underline cursor-pointer"
                            >
                              帶入總額 ${formatTwd(activeTotal, true)}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                          NT$
                        </span>
                        <input
                          id="linepay-link-amount"
                          type="text"
                          inputMode="decimal"
                          value={payment.linePayLinkAmount}
                          onChange={(e) =>
                            setPayment((prev) => ({
                              ...prev,
                              linePayLinkAmount: sanitizeNumericInput(e.target.value),
                            }))
                          }
                          placeholder="例如：250"
                          className="tactile-input tactile-input-peach w-full pl-12 pr-3.5 py-2.5 text-base sm:text-sm font-mono tabular-nums font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-[var(--text-secondary)]">
                          生成的 LINE Pay 轉帳連結
                        </span>
                        {linePayTransferLink && (
                          <button
                            type="button"
                            onClick={handleCopyLinePayLinkOnly}
                            className="tactile-btn inline-flex items-center gap-1 min-h-[34px] px-3 py-1 text-xs font-extrabold bg-[#4ECDC4] text-[#173533] cursor-pointer"
                          >
                            {copiedLinePayLink ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                已複製連結
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                複製連結
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {linePayTransferLink ? (
                        <div className="text-xs font-mono break-all text-[#147D75] dark:text-[#5CD8CF] select-all">
                          {linePayTransferLink}
                        </div>
                      ) : (
                        <div className="text-xs text-[var(--text-secondary)]">
                          請輸入大於 0 的收款金額，即可產生連結並自動寫入右側 LINE 收款訊息。
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Transfer QR Code Generator Option */}
              <div className="pt-4 border-t-2 border-[var(--border-notebook)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96] shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        產生轉帳 QR Code
                      </span>
                      <span className="block text-xs text-[var(--text-secondary)]">
                        將上方 LINE Pay 轉帳連結轉為即時掃描圖片，聚餐現場直接掃碼付款
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={payment.enableTransferQrCode}
                    aria-label="切換產生轉帳 QR Code"
                    onClick={handleToggleTransferQrCode}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
                      payment.enableTransferQrCode
                        ? 'bg-[#FF8A80] border-[#FF8A80]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border-notebook)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        payment.enableTransferQrCode ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {payment.enableTransferQrCode && (
                  <div className="mt-4 space-y-3.5">
                    {!payment.enableLinePayLink && (
                      <div>
                        <label
                          htmlFor="qr-link-amount"
                          className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                        >
                          指定 QR Code 收款金額（NT$）
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[var(--text-secondary)]">
                            NT$
                          </span>
                          <input
                            id="qr-link-amount"
                            type="text"
                            inputMode="decimal"
                            value={payment.linePayLinkAmount}
                            onChange={(e) =>
                              setPayment((prev) => ({
                                ...prev,
                                linePayLinkAmount: sanitizeNumericInput(e.target.value),
                              }))
                            }
                            placeholder="例如：250"
                            className="tactile-input tactile-input-peach w-full pl-12 pr-3.5 py-2.5 text-base sm:text-sm font-mono tabular-nums font-bold"
                          />
                        </div>
                      </div>
                    )}

                    <div className="p-4 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                      {qrCodeDataUrl ? (
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="p-2.5 bg-white rounded-2xl border-2 border-[#F0ECE6] shadow-xs shrink-0">
                            <img
                              src={qrCodeDataUrl}
                              alt={`LINE Pay 收款 NT$ ${formatTwd(parseSafeAmount(payment.linePayLinkAmount), true)} 轉帳 QR Code`}
                              className="w-36 h-36 sm:w-40 sm:h-40 block"
                            />
                          </div>

                          <div className="flex-1 w-full text-center sm:text-left">
                            <div className="text-xs font-bold text-[var(--text-secondary)]">
                              現場掃碼收款金額
                            </div>
                            <div className="mt-0.5 text-2xl font-mono font-extrabold tabular-nums text-[#D94E43] dark:text-[#FF9E96]">
                              NT$ {formatTwd(parseSafeAmount(payment.linePayLinkAmount), true)}
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              請朋友打開手機相機或 LINE 掃碼器，即可直接讀取此轉帳連結。
                            </p>

                            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                              <button
                                type="button"
                                onClick={handleDownloadQrImage}
                                className="tactile-btn inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-1.5 text-xs font-extrabold text-[#2D3142] bg-[#FFD166] cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                下載 QR 圖片
                              </button>
                              <button
                                type="button"
                                onClick={handleCopyQrImage}
                                className="tactile-btn inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-1.5 text-xs font-extrabold text-[#173533] bg-[#4ECDC4] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                複製 QR 圖片
                              </button>
                            </div>

                            {qrImageStatus && (
                              <p
                                role="status"
                                aria-live="polite"
                                className="mt-2 text-xs font-bold text-[#147D75] dark:text-[#5CD8CF]"
                              >
                                {qrImageStatus}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--text-secondary)]">
                          請在上方輸入大於 0 的收款金額，系統將自動為您生成可掃描的轉帳 QR Code 圖片。
                        </p>
                      )}
                    </div>

                    <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={payment.includeQrCodeInMessage}
                        onChange={(e) =>
                          setPayment((prev) => ({
                            ...prev,
                            includeQrCodeInMessage: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 rounded accent-[#FF8A80]"
                      />
                      <span className="text-xs sm:text-sm text-[var(--text-primary)]">
                        <span className="font-bold block">
                          將此 QR Code 轉帳引導一併加入 LINE 訊息複製文案中
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          勾選後，右側「一鍵複製 LINE 收款訊息」將同步附上掃碼提示與完整轉帳連結
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bill Split History Card (Max 5 records in LocalStorage) */}
          <div className="bento-card-static p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[var(--border-notebook)]">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D] flex items-center justify-center shrink-0">
                    <History className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    分帳歷史紀錄
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  最近 {historyList.length} / {MAX_BILL_HISTORY_COUNT} 筆 · 自動儲存於此裝置瀏覽器
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => commitHistoryRecord(false)}
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs font-extrabold text-[#2D3142] bg-[#FFD166] whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  儲存目前這筆
                </button>
                {historyList.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="tactile-btn-soft inline-flex items-center justify-center min-h-[40px] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[#FF5964] bg-[var(--bg-canvas)] whitespace-nowrap cursor-pointer"
                  >
                    清空紀錄
                  </button>
                )}
              </div>
            </div>

            {historyActionNotice && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 px-4 py-2.5 rounded-2xl bg-[#FFF8E1] dark:bg-[#3A301B] border-2 border-[#FFD166]/60 text-xs sm:text-sm font-bold text-[#9A6700] dark:text-[#FFD97D]"
              >
                {historyActionNotice}
              </div>
            )}

            {historyList.length === 0 ? (
              <div className="mt-4 p-5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-dashed border-[var(--border-notebook)] text-center">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  目前尚無分帳歷史紀錄
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  點選「一鍵複製 LINE 收款訊息」時會自動記下一筆，或隨時點擊「儲存目前這筆」保留最近 {MAX_BILL_HISTORY_COUNT} 次聚餐明細。
                </p>
              </div>
            ) : (
              <ul className="mt-2 divide-y-2 divide-[var(--border-notebook)]">
                {historyList.map((record) => {
                  const isExpanded = expandedHistoryId === record.id;
                  const isRecordCopied = copiedHistoryId === record.id;
                  return (
                    <li key={record.id} className="py-4 first:pt-3 last:pb-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                            {record.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                            <span>{record.displayTime}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">
                              {record.mode === 'equal' ? '平均分攤' : '指定品項'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">{record.summaryText}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs text-[var(--text-secondary)]">
                            訂單總額
                          </div>
                          <div className="text-sm sm:text-base font-mono font-extrabold tabular-nums text-[#D94E43] dark:text-[#FF9E96]">
                            NT$ {formatTwd(record.netTotal, record.roundingMode === 'exact')}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryId((prev) =>
                              prev === record.id ? null : record.id
                            )
                          }
                          aria-expanded={isExpanded}
                          className="tactile-btn-soft inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-canvas)] cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              收合明細
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              查看明細
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLoadHistoryRecord(record)}
                          className="tactile-btn inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs font-extrabold text-[#2D3142] bg-[#FFF0EE] dark:bg-[#3D2523] dark:text-[#FF9E96] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          載入編輯
                        </button>

                        <button
                          type="button"
                          aria-label={`刪除「${record.title}」歷史紀錄`}
                          onClick={() => handleDeleteHistoryRecord(record.id)}
                          className="tactile-btn-soft inline-flex items-center justify-center min-h-[40px] min-w-[40px] ml-auto text-[var(--text-secondary)] hover:text-[#FF5964] bg-[var(--bg-canvas)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 p-4 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-bold text-[var(--text-secondary)]">
                              當時產生的 LINE 收款訊息
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyHistorySnapshot(record)}
                              className="tactile-btn inline-flex items-center gap-1 min-h-[36px] px-3 py-1 text-xs font-extrabold bg-[#4ECDC4] text-[#173533] cursor-pointer"
                            >
                              {isRecordCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  已複製
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  複製這筆訊息
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words font-sans select-all">
                            {record.lineMessageSnapshot}
                          </pre>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Live Calculation Result & LINE Message Generator */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
          <div className="bento-card-static overflow-hidden">
            {/* High-Contrast Peach Coral + Butter Apricot Result Block */}
            <div className="bg-gradient-to-br from-[#FF8A80] to-[#FF9B71] dark:from-[#C7524A] dark:to-[#B8633E] text-[#2D3142] dark:text-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="px-2.5 py-1 rounded-full bg-white/75 dark:bg-black/25 text-[#2D3142] dark:text-white">
                  {mode === 'equal'
                    ? `共 ${equalResult.peopleCount} 人平均分攤`
                    : `共 ${itemizedResult.participants.length} 位成員明細`}
                </span>
                <span className="font-mono tabular-nums px-2.5 py-1 rounded-full bg-[#FFD166] dark:bg-[#FFD166] text-[#2D3142]">
                  總額 NT$ {formatTwd(activeTotal, true)}
                </span>
              </div>

              {mode === 'equal' ? (
                <div className="mt-4 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 border-2 border-white/60 dark:border-white/10">
                  <div className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                    每人應付金額
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 text-[#2D3142] dark:text-[#FAF5F0]">
                    <span className="text-sm font-mono font-bold text-[var(--text-secondary)]">
                      NT$
                    </span>
                    <span className="text-4xl sm:text-5xl font-mono font-extrabold tabular-nums tracking-tight">
                      {formatTwd(
                        equalResult.perPersonFinal,
                        roundingMode === 'exact'
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 border-2 border-white/60 dark:border-white/10">
                  <div className="text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                    實收總金額（已計入運費折扣）
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 text-[#2D3142] dark:text-[#FAF5F0]">
                    <span className="text-sm font-mono font-bold text-[var(--text-secondary)]">
                      NT$
                    </span>
                    <span className="text-4xl sm:text-5xl font-mono font-extrabold tabular-nums tracking-tight">
                      {formatTwd(
                        itemizedResult.collectedTotal,
                        roundingMode === 'exact'
                      )}
                    </span>
                  </div>
                </div>
              )}

              {activeDiscountExceeded && (
                <p className="mt-3 text-xs font-bold bg-[#FFF8E1] text-[#9A6700] px-3 py-2 rounded-xl">
                  提醒：折扣金額大於餐點與運費總和，應付金額已自動歸零（NT$ 0）。
                </p>
              )}

              {!activeDiscountExceeded && roundingMode === 'ceil' && activeSurplus > 0 && (
                <p className="mt-3 text-xs font-bold text-[#2D3142] dark:text-[#FFF8E1]">
                  ✨ 進位後實收總額比原價多 NT$ {formatTwd(activeSurplus, true)}，可做為主揪零頭補貼。
                </p>
              )}
            </div>

            {/* Itemized Breakdown (Mode B only) */}
            {mode === 'itemized' && (
              <div className="p-4 sm:p-5 border-b-2 border-[var(--border-notebook)] bg-[var(--bg-canvas)]">
                <div className="text-xs font-extrabold text-[var(--text-secondary)] mb-2.5">
                  個人應付金額明細
                </div>
                <ul className="divide-y-2 divide-[var(--border-notebook)]">
                  {itemizedResult.participants.map((p) => (
                    <li
                      key={p.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--text-primary)] truncate">
                          {p.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                          餐點 ${formatTwd(p.mealAmount, true)}
                          {p.sharedAdjustment !== 0 && (
                            <>
                              {' '}
                              {p.sharedAdjustment > 0 ? '+' : '-'} 費用調整 $
                              {formatTwd(Math.abs(p.sharedAdjustment), true)}
                            </>
                          )}
                        </div>
                      </div>
                      <div className="font-mono tabular-nums font-extrabold text-[#D94E43] dark:text-[#FF9E96] whitespace-nowrap shrink-0">
                        NT$ {formatTwd(p.finalAmount, roundingMode === 'exact')}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* LINE Message Preview */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {t('bill_resultTitle')}
                </h2>
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  Live
                </span>
              </div>

              <pre className="w-full p-4 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-[13px] leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words font-sans select-all">
                {lineMessage}
              </pre>

              <button
                type="button"
                onClick={handleCopyMessage}
                className={`tactile-btn mt-4 w-full min-h-[50px] px-5 py-3 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer ${
                  copied
                    ? 'bg-[#4ECDC4] text-[#173533]'
                    : 'bg-[#FF8A80] hover:bg-[#F87B70] text-[#2D3142]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <span>{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" aria-hidden="true" />
                    <span>📋 {t('bill_copyText')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenShareCard}
                className="tactile-btn mt-2.5 w-full min-h-[48px] px-5 py-2.5 font-extrabold text-sm flex items-center justify-center gap-2 bg-[#FFD166] hover:bg-[#F5C553] text-[#2D3142] cursor-pointer"
              >
                <ImageDown className="w-4 h-4" aria-hidden="true" />
                <span>{t('shareCardBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => commitHistoryRecord(false)}
                className="tactile-btn-soft mt-2.5 w-full min-h-[46px] px-4 py-2.5 font-bold text-sm flex items-center justify-center gap-2 text-[var(--text-primary)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96]" aria-hidden="true" />
                <span>儲存這筆分帳到歷史紀錄</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <CompactPromoStrip
        sectionId="promo-section"
        heading="常常負責幫大家訂餐、墊錢嗎？聰明賺回刷卡與免跨轉回饋"
        subHint="主揪專屬省錢推薦"
        items={FEATURED_PROMO_ITEMS}
      />

      {/* Built-in SEO Article & FAQ Section */}
      <article
        id="faq-section"
        aria-labelledby="faq-heading"
        className="mt-8 bento-card-static p-5 sm:p-7"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b-2 border-[var(--border-notebook)]">
          <span className="w-9 h-9 rounded-xl bg-[#FFF0EE] dark:bg-[#3D2523] text-[#D94E43] dark:text-[#FF9E96] flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 id="faq-heading" className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            聚餐分帳、轉帳手續費與 LINE Pay 收款常見問題 FAQ
          </h2>
        </div>

        <div className="mt-4 divide-y-2 divide-[var(--border-notebook)]">
          {BILL_SPLITTER_FAQS.map((faq, idx) => (
            <section key={faq.question} className="py-5 first:pt-1 last:pb-1">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Q{idx + 1}. {faq.question}
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">
                {faq.answer}
              </p>
            </section>
          ))}
        </div>
      </article>
      <ShareCardModal
        spec={shareSpec}
        fileName="taiwan-bill-split"
        onClose={() => setShareSpec(null)}
      />
    </section>
  );
};
