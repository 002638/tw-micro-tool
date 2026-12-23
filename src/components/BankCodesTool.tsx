import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Landmark, Search, ShieldAlert } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';

type BankCategory = 'all' | 'commercial' | 'public' | 'digital';

interface TaiwanBankEntry {
  code: string;
  zhName: string;
  enName: string;
  category: Exclude<BankCategory, 'all'>;
}

const TAIWAN_BANK_DIRECTORY: TaiwanBankEntry[] = [
  { code: '700', zhName: '中華郵政（郵局）', enName: 'Chunghwa Post', category: 'public' },
  { code: '822', zhName: '中國信託商業銀行', enName: 'CTBC Bank', category: 'commercial' },
  { code: '013', zhName: '國泰世華商業銀行', enName: 'Cathay United Bank', category: 'commercial' },
  { code: '808', zhName: '玉山商業銀行', enName: 'E.SUN Bank', category: 'commercial' },
  { code: '812', zhName: '台新國際商業銀行', enName: 'Taishin Bank / Richart', category: 'commercial' },
  { code: '012', zhName: '台北富邦商業銀行', enName: 'Taipei Fubon Bank', category: 'commercial' },
  { code: '004', zhName: '臺灣銀行', enName: 'Bank of Taiwan', category: 'public' },
  { code: '005', zhName: '臺灣土地銀行', enName: 'Land Bank of Taiwan', category: 'public' },
  { code: '006', zhName: '合作金庫商業銀行', enName: 'Taiwan Cooperative Bank', category: 'public' },
  { code: '007', zhName: '第一商業銀行', enName: 'First Commercial Bank', category: 'public' },
  { code: '008', zhName: '華南商業銀行', enName: 'Hua Nan Bank', category: 'public' },
  { code: '009', zhName: '彰化商業銀行', enName: 'Chang Hwa Bank', category: 'public' },
  { code: '017', zhName: '兆豐國際商業銀行', enName: 'Mega International Bank', category: 'public' },
  { code: '050', zhName: '臺灣中小企業銀行', enName: 'Taiwan Business Bank', category: 'public' },
  { code: '807', zhName: '永豐商業銀行', enName: 'Bank SinoPac / DAWHO', category: 'commercial' },
  { code: '803', zhName: '聯邦商業銀行', enName: 'Union Bank of Taiwan', category: 'commercial' },
  { code: '805', zhName: '遠東國際商業銀行', enName: 'Far Eastern Bank / Bankee', category: 'commercial' },
  { code: '806', zhName: '元大商業銀行', enName: 'Yuanta Bank', category: 'commercial' },
  { code: '809', zhName: '凱基商業銀行', enName: 'KGI Bank', category: 'commercial' },
  { code: '810', zhName: '星展（台灣）商業銀行', enName: 'DBS Bank Taiwan', category: 'commercial' },
  { code: '816', zhName: '安泰商業銀行', enName: 'EnTie Commercial Bank', category: 'commercial' },
  { code: '103', zhName: '臺灣新光商業銀行', enName: 'Shin Kong Bank', category: 'commercial' },
  { code: '011', zhName: '上海商業儲蓄銀行', enName: 'Shanghai Commercial Bank', category: 'commercial' },
  { code: '016', zhName: '高雄銀行', enName: 'Bank of Kaohsiung', category: 'public' },
  { code: '021', zhName: '花旗（台灣）銀行', enName: 'Citibank Taiwan', category: 'commercial' },
  { code: '052', zhName: '渣打國際商業銀行', enName: 'Standard Chartered Taiwan', category: 'commercial' },
  { code: '081', zhName: '滙豐（台灣）商業銀行', enName: 'HSBC Taiwan', category: 'commercial' },
  { code: '102', zhName: '華泰商業銀行', enName: 'Hwatai Bank', category: 'commercial' },
  { code: '108', zhName: '陽信商業銀行', enName: 'Sunny Bank', category: 'commercial' },
  { code: '118', zhName: '板信商業銀行', enName: 'Bank of Panhsin', category: 'commercial' },
  { code: '147', zhName: '三信商業銀行', enName: 'Cota Commercial Bank', category: 'commercial' },
  { code: '053', zhName: '台中商業銀行', enName: 'Taichung Commercial Bank', category: 'commercial' },
  { code: '054', zhName: '京城商業銀行', enName: 'King’s Town Bank', category: 'commercial' },
  { code: '824', zhName: '連線商業銀行（LINE Bank）', enName: 'LINE Bank Taiwan', category: 'digital' },
  { code: '823', zhName: '將來商業銀行', enName: 'NEXT Bank', category: 'digital' },
  { code: '826', zhName: '樂天國際商業銀行', enName: 'Rakuten International Bank', category: 'digital' },
  { code: '391', zhName: '一卡通 MONEY (iPASS)', enName: 'iPASS MONEY', category: 'digital' },
  { code: '396', zhName: '街口支付 (JKOPAY)', enName: 'JKOPAY', category: 'digital' },
  { code: '397', zhName: '全支付 (PXPay Plus)', enName: 'PXPay Plus', category: 'digital' },
];

const BL: Record<string, LocalizedText> = {
  catAll: {
    'zh-TW': '全部銀行',
    en: 'All Banks',
    vi: 'Tất cả',
    id: 'Semua Bank',
    tl: 'Lahat',
    th: 'ทั้งหมด',
  },
  catCommercial: {
    'zh-TW': '民營商業',
    en: 'Commercial',
    vi: 'Thương mại',
    id: 'Swasta',
    tl: 'Komersyal',
    th: 'เอกชน',
  },
  catPublic: {
    'zh-TW': '公股與郵局',
    en: 'Public & Post',
    vi: 'Nhà nước & Bưu điện',
    id: 'BUMN & Pos',
    tl: 'Publiko & Post',
    th: 'รัฐ / ไปรษณีย์',
  },
  catDigital: {
    'zh-TW': '純網銀／電支',
    en: 'Digital / E-Pay',
    vi: 'Ngân hàng số',
    id: 'Bank Digital',
    tl: 'Digital / E-Pay',
    th: 'ดิจิทัล / อีวอลเล็ต',
  },
  notFound: {
    'zh-TW': '找不到相符的銀行代碼',
    en: 'No matching bank code found',
    vi: 'Không tìm thấy mã ngân hàng',
    id: 'Kode bank tidak ditemukan',
    tl: 'Walang nahanap na bank code',
    th: 'ไม่พบรหัสธนาคารที่ตรงกัน',
  },
  feeTitle: {
    'zh-TW': '台灣跨行轉帳手續費級距（ATM / 網銀）',
    en: 'Taiwan Interbank Transfer Fees (ATM / Online)',
    vi: 'Phí chuyển khoản liên ngân hàng Đài Loan',
    id: 'Biaya Transfer Antar Bank Taiwan',
    tl: 'Taiwan Interbank Transfer Fees',
    th: 'ค่าธรรมเนียมโอนข้ามธนาคารในไต้หวัน',
  },
  remitTitle: {
    'zh-TW': '外籍人士／移工合法跨境匯款比較 (Legal Remittance)',
    en: 'Legal Overseas Remittance Comparison (FSC Approved)',
    vi: 'So sánh chuyển tiền về nước hợp pháp tại Đài Loan',
    id: 'Perbandingan Kirim Uang Resmi ke Luar Negeri',
    tl: 'Legal na Remittance mula Taiwan',
    th: 'เปรียบเทียบการโอนเงินกลับประเทศอย่างถูกกฎหมาย',
  },
};

export const BankCodesTool: React.FC<{ isActive: boolean; initialQuery?: string }> = ({
  isActive,
  initialQuery,
}) => {
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [query, setQuery] = useState<string>(initialQuery || '');
  const [category, setCategory] = useState<BankCategory>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setCategory('all');
    }
  }, [initialQuery]);

  const filteredBanks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TAIWAN_BANK_DIRECTORY.filter((bank) => {
      if (category !== 'all' && bank.category !== category) return false;
      if (!q) return true;
      return (
        bank.code.includes(q) ||
        bank.zhName.toLowerCase().includes(q) ||
        bank.enName.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const handleCopyCode = async (code: string, zhName: string) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      try {
        const input = document.createElement('input');
        input.value = code;
        input.style.position = 'fixed';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        ok = document.execCommand('copy');
        document.body.removeChild(input);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedCode(code);
      showToast(`${code} ${zhName} · ${t('toastCopied')}`, 'mint');
      window.setTimeout(() => {
        setCopiedCode((curr) => (curr === code ? null : curr));
      }, 1800);
    }
  };

  if (!isActive) return null;

  return (
    <section id="bank-codes" aria-labelledby="bank-codes-heading" className="space-y-6">
      <div>
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#E9FAF8] dark:bg-[#1B3634] text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF]">
          <span aria-hidden="true">🏦</span>
          <span>離線秒查 3 碼代碼</span>
          <span aria-hidden="true">·</span>
          <span>合法外籍匯款指南</span>
        </div>
        <h1
          id="bank-codes-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_bankCodes_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_bankCodes_desc')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Bank Code Search Directory */}
        <div className="lg:col-span-7 bento-card-static p-5 sm:p-6 space-y-4">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('bank_searchPlaceholder')}
              aria-label={t('bank_searchPlaceholder')}
              className="tactile-input w-full pl-11 pr-4 py-2 text-sm font-semibold"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
            {(
              [
                { id: 'all', label: pick(BL.catAll) },
                { id: 'commercial', label: pick(BL.catCommercial) },
                { id: 'public', label: pick(BL.catPublic) },
                { id: 'digital', label: pick(BL.catDigital) },
              ] as { id: BankCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-extrabold rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  category === tab.id
                    ? 'bg-[#4ECDC4] text-[#173533] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredBanks.length === 0 ? (
            <div className="py-10 text-center text-sm font-bold text-[var(--text-secondary)]">
              {pick(BL.notFound)}
            </div>
          ) : (
            <ul className="divide-y-2 divide-[var(--border-notebook)] max-h-[540px] overflow-y-auto pr-1">
              {filteredBanks.map((bank) => {
                const isCopied = copiedCode === bank.code;
                return (
                  <li
                    key={bank.code}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-14 text-center py-1.5 rounded-2xl bg-[#EAF7FD] dark:bg-[#1C313D] border-2 border-[#5BC0EB]/40 font-mono font-extrabold text-sm tabular-nums text-[#1877A8] dark:text-[#74CDF2] shrink-0">
                        {bank.code}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                          {bank.zhName}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          {bank.enName}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyCode(bank.code, bank.zhName)}
                      className={`tactile-btn min-h-[40px] px-4 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        isCopied
                          ? 'bg-[#4ECDC4] text-[#173533]'
                          : 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#80EAE2]'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('bank_copyCode')}</span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Taiwan Domestic Transfer Fee + Legal Migrant Remittance Guide */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bento-card-static overflow-hidden">
            <div className="bg-gradient-to-br from-[#4ECDC4] to-[#5BC0EB] dark:from-[#268D86] dark:to-[#247BA0] text-[#173533] dark:text-white p-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-black/20 text-xs font-extrabold">
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pick(BL.feeTitle)}</span>
              </div>
              <div className="mt-3.5 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 divide-y-2 divide-[var(--border-notebook)] text-xs sm:text-sm text-[var(--text-primary)]">
                <div className="py-2 first:pt-0 flex justify-between items-center">
                  <span className="font-semibold">NT$ 500 以下（每日首筆）</span>
                  <span className="font-mono tabular-nums font-extrabold px-2.5 py-0.5 rounded-full bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF]">
                    NT$ 0 免費
                  </span>
                </div>
                <div className="py-2 flex justify-between items-center">
                  <span className="font-semibold">NT$ 501 – NT$ 1,000</span>
                  <span className="font-mono tabular-nums font-extrabold">NT$ 10</span>
                </div>
                <div className="py-2 last:pb-0 flex justify-between items-center">
                  <span className="font-semibold">NT$ 1,001 以上</span>
                  <span className="font-mono tabular-nums font-extrabold">NT$ 15</span>
                </div>
              </div>
            </div>
            <div className="p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              💡 省錢小技巧：使用數位帳戶（如 LINE Bank 824、將來銀行 823、台新 Richart 等）每月通常享 5～30 次以上免費跨行轉帳。
            </div>
          </div>

          <div className="bento-card-static p-5 space-y-3.5">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {pick(BL.remitTitle)}
            </h2>
            <div className="space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                <div className="font-bold text-[var(--text-primary)]">
                  1. 金管會核准合法小額匯兌 App（印尼／越南／菲律賓／泰國）
                </div>
                <p className="mt-1">
                  可於 7-11、全家等超商條碼繳費，單筆手續費約{' '}
                  <strong className="font-mono tabular-nums text-[#147D75] dark:text-[#5CD8CF]">NT$ 100–200</strong>，通常數分鐘至當日到帳，門檻低且受台灣法規保障。
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                <div className="font-bold text-[var(--text-primary)]">
                  2. 傳統銀行臨櫃／網銀外幣電匯 (SWIFT Wire)
                </div>
                <p className="mt-1">
                  適合大筆金額，手續費約{' '}
                  <strong className="font-mono tabular-nums text-[#1877A8] dark:text-[#74CDF2]">NT$ 400–800</strong>（另可能有中轉行費用），約需 1–3 個工作天。
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFECEE] dark:bg-[#3E2125] border-2 border-[#FF5964]/45 flex items-start gap-2 text-xs font-semibold text-[#C62834] dark:text-[#FFA0A6]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                防詐騙提醒：切勿透過來路不明的地下匯兌或社群陌生人換匯，也絕不把台灣銀行帳戶、提款卡與密碼交給他人，以免成為人頭帳戶觸法！
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
