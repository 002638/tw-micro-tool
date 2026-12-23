import React, { useMemo, useState } from 'react';
import { ImageDown, Snowflake, Sun, Zap } from 'lucide-react';
import { RENT_ELECTRICITY_PROMO_ITEMS } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { ShareCardSpec } from '../utils/shareCardCanvas';
import { CompactPromoStrip } from './CompactPromoStrip';
import { ShareCardModal } from './ShareCardModal';

interface TaipowerTier {
  label: string;
  monthlyCap: number;
  summerRate: number;
  nonSummerRate: number;
}

const TAIPOWER_TIERS: TaipowerTier[] = [
  { label: '第 1 級距', monthlyCap: 120, summerRate: 1.68, nonSummerRate: 1.68 },
  { label: '第 2 級距', monthlyCap: 330, summerRate: 2.45, nonSummerRate: 2.16 },
  { label: '第 3 級距', monthlyCap: 500, summerRate: 3.70, nonSummerRate: 3.03 },
  { label: '第 4 級距', monthlyCap: 700, summerRate: 5.04, nonSummerRate: 4.14 },
  { label: '第 5 級距', monthlyCap: 1000, summerRate: 6.24, nonSummerRate: 5.07 },
  { label: '第 6 級距', monthlyCap: Number.POSITIVE_INFINITY, summerRate: 8.46, nonSummerRate: 6.63 },
];

function cleanDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  return parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;
}

const L: Record<string, LocalizedText> = {
  badge: {
    'zh-TW': '台電住宅累進電價 · 夏月 6–9 月／非夏月對照',
    en: 'Taipower Tiered Rates · Summer (Jun–Sep) vs Non-Summer',
    vi: 'Giá điện bậc thang Taipower · Mùa hè & Ngoài hè',
    id: 'Tarif Listrik Taipower · Musim Panas & Biasa',
    tl: 'Taipower Tiered Rates · Summer vs Non-Summer',
    th: 'ค่าไฟฟ้าขั้นบันได Taipower · หน้าร้อน/นอกฤดู',
  },
  modeKwh: {
    'zh-TW': '直接輸入用電度數',
    en: 'Enter kWh Used',
    vi: 'Nhập số kWh',
    id: 'Masukkan kWh',
    tl: 'Ilagay ang kWh',
    th: 'กรอกหน่วยไฟ (kWh)',
  },
  modeMeter: {
    'zh-TW': '輸入前後期電表度數',
    en: 'Meter Readings',
    vi: 'Chỉ số công-tơ',
    id: 'Angka Meteran',
    tl: 'Reading ng Metro',
    th: 'กรอกเลขมิเตอร์',
  },
  kwhLabel: {
    'zh-TW': '本期用電度數 (kWh / 度)',
    en: 'Electricity Used (kWh)',
    vi: 'Số điện tiêu thụ (kWh)',
    id: 'Pemakaian Listrik (kWh)',
    tl: 'Nagamit na Kuryente (kWh)',
    th: 'จำนวนหน่วยไฟที่ใช้ (kWh)',
  },
  prevMeter: {
    'zh-TW': '上期電表讀數 (Prev)',
    en: 'Previous Meter',
    vi: 'Chỉ số cũ',
    id: 'Meteran Lalu',
    tl: 'Nakaraang Metro',
    th: 'เลขมิเตอร์ครั้งก่อน',
  },
  currMeter: {
    'zh-TW': '本期電表讀數 (Current)',
    en: 'Current Meter',
    vi: 'Chỉ số mới',
    id: 'Meteran Kini',
    tl: 'Kasalukuyang Metro',
    th: 'เลขมิเตอร์ปัจจุบัน',
  },
  billingCycle: {
    'zh-TW': '計費週期 (Billing Period)',
    en: 'Billing Period',
    vi: 'Kỳ tính tiền',
    id: 'Periode Tagihan',
    tl: 'Billing Period',
    th: 'รอบบิลค่าไฟ',
  },
  oneMonth: {
    'zh-TW': '單月 (1 個月)',
    en: '1 Month',
    vi: '1 tháng',
    id: '1 Bulan',
    tl: '1 Buwan',
    th: '1 เดือน',
  },
  twoMonths: {
    'zh-TW': '台電雙月 (2 個月)',
    en: '2 Months (Taipower)',
    vi: '2 tháng (Taipower)',
    id: '2 Bulan (Taipower)',
    tl: '2 Buwan (Taipower)',
    th: '2 เดือน (Taipower)',
  },
  seasonLabel: {
    'zh-TW': '季節費率 (Season)',
    en: 'Season Rate',
    vi: 'Mùa tính giá',
    id: 'Tarif Musim',
    tl: 'Rate ng Panahon',
    th: 'อัตราตามฤดู',
  },
  summer: {
    'zh-TW': '夏月 (6–9月)',
    en: 'Summer (6–9)',
    vi: 'Mùa hè (6–9)',
    id: 'Panas (6–9)',
    tl: 'Summer (6–9)',
    th: 'หน้าร้อน (6–9)',
  },
  nonSummer: {
    'zh-TW': '非夏月',
    en: 'Non-Summer',
    vi: 'Ngoài hè',
    id: 'Non-Panas',
    tl: 'Non-Summer',
    th: 'นอกฤดูร้อน',
  },
  landlordRateLabel: {
    'zh-TW': '房東約定每度電費 (Landlord Rate NT$/kWh)',
    en: 'Landlord Rate (NT$ / kWh)',
    vi: 'Giá điện chủ nhà thu (NT$ / kWh)',
    id: 'Tarif Pemilik Kos (NT$ / kWh)',
    tl: 'Singil ng Landlord (NT$ / kWh)',
    th: 'ค่าไฟต่อหน่วยของเจ้าของหอ (NT$/หน่วย)',
  },
  landlordTitle: {
    'zh-TW': '房東計價',
    en: 'Landlord Bill',
    vi: 'Chủ nhà tính',
    id: 'Tagihan Kos',
    tl: 'Singil ng Landlord',
    th: 'ราคาเจ้าของหอ',
  },
  taipowerTitle: {
    'zh-TW': '台電原價累進試算',
    en: 'Taipower Official Est.',
    vi: 'Giá gốc Taipower',
    id: 'Estimasi Taipower',
    tl: 'Taipower Official Est.',
    th: 'ค่าไฟตามอัตราการไฟฟ้า',
  },
  avgRate: {
    'zh-TW': '平均',
    en: 'Avg',
    vi: 'TB',
    id: 'Rata2',
    tl: 'Avg',
    th: 'เฉลี่ย',
  },
  breakdownTitle: {
    'zh-TW': '台電級距計算明細',
    en: 'Taipower Tier Breakdown',
    vi: 'Chi tiết bậc thang Taipower',
    id: 'Rincian Tarif Taipower',
    tl: 'Detalye ng Taipower Tiers',
    th: 'รายละเอียดขั้นบันได Taipower',
  },
  colTier: {
    'zh-TW': '級距',
    en: 'Tier',
    vi: 'Bậc',
    id: 'Tingkat',
    tl: 'Antas',
    th: 'ขั้น',
  },
  colKwh: {
    'zh-TW': '度數',
    en: 'kWh',
    vi: 'kWh',
    id: 'kWh',
    tl: 'kWh',
    th: 'หน่วย',
  },
  colRate: {
    'zh-TW': '單價',
    en: 'Rate',
    vi: 'Đơn giá',
    id: 'Tarif',
    tl: 'Presyo',
    th: 'ราคา',
  },
  colSub: {
    'zh-TW': '小計',
    en: 'Subtotal',
    vi: 'Thành tiền',
    id: 'Subtotal',
    tl: 'Subtotal',
    th: 'รวมย่อย',
  },
  diffExtra: {
    'zh-TW': '房東多收差額',
    en: 'Extra vs Taipower',
    vi: 'Chênh lệch thêm',
    id: 'Selisih Lebih',
    tl: 'Dagdag vs Taipower',
    th: 'ส่วนต่างที่จ่ายเพิ่ม',
  },
};

export const RentElectricityTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const { t, pick } = useI18n();
  const [inputMode, setInputMode] = useState<'kwh' | 'meter'>('kwh');
  const [directKwh, setDirectKwh] = useState<string>('320');
  const [prevMeter, setPrevMeter] = useState<string>('1240');
  const [currMeter, setCurrMeter] = useState<string>('1560');
  const [months, setMonths] = useState<1 | 2>(1);
  const [season, setSeason] = useState<'summer' | 'nonSummer'>('summer');
  const [landlordRate, setLandlordRate] = useState<string>('5.5');
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);

  const usedKwh = useMemo(() => {
    if (inputMode === 'kwh') {
      const n = Number.parseFloat(directKwh);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    const prev = Number.parseFloat(prevMeter);
    const curr = Number.parseFloat(currMeter);
    if (!Number.isFinite(prev) || !Number.isFinite(curr) || curr < prev) return 0;
    return curr - prev;
  }, [inputMode, directKwh, prevMeter, currMeter]);

  const result = useMemo(() => {
    const rate = Number.parseFloat(landlordRate);
    const validLandlordRate = Number.isFinite(rate) && rate > 0 ? rate : 0;
    const landlordTotal = usedKwh * validLandlordRate;

    let remaining = usedKwh;
    let prevCap = 0;
    const breakdown: {
      tierLabel: string;
      rangeText: string;
      kwh: number;
      unitRate: number;
      subtotal: number;
    }[] = [];

    let taipowerTotal = 0;

    for (const tier of TAIPOWER_TIERS) {
      const scaledCap =
        tier.monthlyCap === Number.POSITIVE_INFINITY
          ? Number.POSITIVE_INFINITY
          : tier.monthlyCap * months;
      const tierSpan = scaledCap - prevCap;
      const kwhInTier = Math.max(0, Math.min(remaining, tierSpan));
      const unitRate = season === 'summer' ? tier.summerRate : tier.nonSummerRate;
      const subtotal = kwhInTier * unitRate;
      taipowerTotal += subtotal;

      if (kwhInTier > 0) {
        const rangeText =
          scaledCap === Number.POSITIVE_INFINITY
            ? `${prevCap + 1}+ 度`
            : `${prevCap === 0 ? 1 : prevCap + 1}–${scaledCap} 度`;
        breakdown.push({
          tierLabel: tier.label,
          rangeText,
          kwh: kwhInTier,
          unitRate,
          subtotal,
        });
      }

      remaining -= kwhInTier;
      prevCap = scaledCap;
      if (remaining <= 0) break;
    }

    const taipowerAvg = usedKwh > 0 ? taipowerTotal / usedKwh : 0;
    const diff = landlordTotal - taipowerTotal;

    return {
      landlordTotal,
      taipowerTotal,
      taipowerAvg,
      diff,
      breakdown,
    };
  }, [usedKwh, landlordRate, months, season]);

  const handleOpenShareCard = () => {
    setShareSpec({
      theme: 'peach',
      badgeText: t('tool_electricity_short'),
      title: t('tool_electricity_full'),
      heroLabel: `${pick(L.landlordTitle)} (${landlordRate || 0} × ${usedKwh} kWh)`,
      heroValue: `NT$ ${Math.round(result.landlordTotal).toLocaleString()}`,
      heroSub: `${pick(L.taipowerTitle)} NT$ ${Math.round(result.taipowerTotal).toLocaleString()} (${pick(L.avgRate)} ${result.taipowerAvg.toFixed(2)} / kWh)`,
      rows: [
        { label: t('elec_meterUsed'), value: `${usedKwh} kWh` },
        { label: pick(L.seasonLabel), value: season === 'summer' ? pick(L.summer) : pick(L.nonSummer) },
        { label: pick(L.landlordTitle), value: `NT$ ${Math.round(result.landlordTotal).toLocaleString()}` },
        { label: pick(L.taipowerTitle), value: `NT$ ${Math.round(result.taipowerTotal).toLocaleString()}` },
        {
          label: pick(L.diffExtra),
          value: `${result.diff >= 0 ? '+' : '-'}NT$ ${Math.round(Math.abs(result.diff)).toLocaleString()}`,
        },
      ],
    });
  };

  if (!isActive) return null;

  return (
    <section id="rent-electricity" aria-labelledby="elec-heading" className="space-y-6">
      <div>
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0EE] dark:bg-[#3D2523] text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
          <span aria-hidden="true">⚡</span>
          <span>{pick(L.badge)}</span>
        </div>
        <h1
          id="elec-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_electricity_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_electricity_desc')}
        </p>
      </div>

      {/* 2-Column Side-by-Side Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-6 bento-card-static p-5 sm:p-6 space-y-5">
          {/* Input Mode */}
          <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
            <button
              type="button"
              onClick={() => setInputMode('kwh')}
              className={`min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-extrabold rounded-full transition-all cursor-pointer ${
                inputMode === 'kwh'
                  ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {pick(L.modeKwh)}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('meter')}
              className={`min-h-[42px] px-3 py-1.5 text-xs sm:text-sm font-extrabold rounded-full transition-all cursor-pointer ${
                inputMode === 'meter'
                  ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {pick(L.modeMeter)}
            </button>
          </div>

          {inputMode === 'kwh' ? (
            <div>
              <label htmlFor="elec-kwh" className="block text-sm font-bold mb-1.5">
                {pick(L.kwhLabel)}
              </label>
              <input
                id="elec-kwh"
                type="text"
                inputMode="decimal"
                value={directKwh}
                onChange={(e) => setDirectKwh(cleanDecimal(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-4 py-2 text-xl font-mono tabular-nums font-extrabold"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="elec-prev" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  {pick(L.prevMeter)}
                </label>
                <input
                  id="elec-prev"
                  type="text"
                  inputMode="decimal"
                  value={prevMeter}
                  onChange={(e) => setPrevMeter(cleanDecimal(e.target.value))}
                  className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
                />
              </div>
              <div>
                <label htmlFor="elec-curr" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                  {pick(L.currMeter)}
                </label>
                <input
                  id="elec-curr"
                  type="text"
                  inputMode="decimal"
                  value={currMeter}
                  onChange={(e) => setCurrMeter(cleanDecimal(e.target.value))}
                  className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
                />
              </div>
            </div>
          )}

          {/* Billing Cycle & Season */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t-2 border-[var(--border-notebook)]">
            <div>
              <span className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(L.billingCycle)}
              </span>
              <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
                <button
                  type="button"
                  onClick={() => setMonths(1)}
                  className={`min-h-[40px] text-xs font-extrabold rounded-full cursor-pointer transition-all ${
                    months === 1
                      ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {pick(L.oneMonth)}
                </button>
                <button
                  type="button"
                  onClick={() => setMonths(2)}
                  className={`min-h-[40px] text-xs font-extrabold rounded-full cursor-pointer transition-all ${
                    months === 2
                      ? 'bg-[#FFD166] text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {pick(L.twoMonths)}
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(L.seasonLabel)}
              </span>
              <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
                <button
                  type="button"
                  onClick={() => setSeason('summer')}
                  className={`min-h-[40px] text-xs font-extrabold rounded-full inline-flex items-center justify-center gap-1 cursor-pointer transition-all ${
                    season === 'summer'
                      ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  {pick(L.summer)}
                </button>
                <button
                  type="button"
                  onClick={() => setSeason('nonSummer')}
                  className={`min-h-[40px] text-xs font-extrabold rounded-full inline-flex items-center justify-center gap-1 cursor-pointer transition-all ${
                    season === 'nonSummer'
                      ? 'bg-[#5BC0EB] text-[#173242] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
                  {pick(L.nonSummer)}
                </button>
              </div>
            </div>
          </div>

          {/* Landlord Fixed Rate */}
          <div className="pt-4 border-t-2 border-[var(--border-notebook)] space-y-2.5">
            <label htmlFor="elec-landlord" className="block text-sm font-bold">
              {pick(L.landlordRateLabel)}
            </label>
            <input
              id="elec-landlord"
              type="text"
              inputMode="decimal"
              value={landlordRate}
              onChange={(e) => setLandlordRate(cleanDecimal(e.target.value))}
              className="tactile-input tactile-input-peach w-full px-4 py-2 text-base font-mono tabular-nums font-extrabold"
            />
            <div className="flex flex-wrap gap-2">
              {['4.5', '5', '5.5', '6', '6.5'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setLandlordRate(r)}
                  className={`min-h-[38px] px-3.5 text-xs font-mono font-bold rounded-full border-2 cursor-pointer transition-all ${
                    landlordRate === r
                      ? 'bg-[#FFD166] text-[#2D3142] border-[#FFD166]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-notebook)]'
                  }`}
                >
                  {r} 元/度
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Comparison Output */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bento-card-static p-5 bg-gradient-to-br from-[#FF8A80] to-[#FF9B71] dark:from-[#C7524A] dark:to-[#B8633E] border-[#FF8A80] text-[#2D3142] dark:text-white">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pick(L.landlordTitle)} ({landlordRate || 0} × {usedKwh} kWh)</span>
              </div>
              <div className="mt-3 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-3.5 flex items-baseline gap-1.5 text-[#2D3142] dark:text-[#FAF5F0]">
                <span className="text-xs font-mono font-bold text-[var(--text-secondary)]">NT$</span>
                <span className="text-3xl sm:text-4xl font-mono font-extrabold tabular-nums">
                  {Math.round(result.landlordTotal).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="bento-card-static p-5 bg-[#FFF8E1] dark:bg-[#362D1D] border-[#FFD166]">
              <div className="text-xs font-extrabold text-[#9A6700] dark:text-[#FFD97D]">
                {pick(L.taipowerTitle)} ({pick(L.avgRate)} {result.taipowerAvg.toFixed(2)} / kWh)
              </div>
              <div className="mt-3 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-3.5 flex items-baseline gap-1.5 text-[#2D3142] dark:text-[#FAF5F0]">
                <span className="text-xs font-mono font-bold text-[var(--text-secondary)]">NT$</span>
                <span className="text-3xl sm:text-4xl font-mono font-extrabold tabular-nums">
                  {Math.round(result.taipowerTotal).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`bento-card-static p-4 text-sm font-bold ${
              result.diff > 0
                ? 'bg-[#FFF0EE] dark:bg-[#3D2523] border-[#FF8A80] text-[#B83B32] dark:text-[#FFB4AD]'
                : 'bg-[#E9FAF8] dark:bg-[#1B3634] border-[#4ECDC4] text-[#147D75] dark:text-[#80EAE2]'
            }`}
          >
            {result.diff > 0
              ? `與獨立台電電表相比，本期多付約 NT$ ${Math.round(result.diff).toLocaleString()}（提醒：依租屋電費新制，房東每度收費不得超過台電當期每度平均電價）。`
              : `房東計價低於或等於台電獨立累進試算（約省 NT$ ${Math.round(Math.abs(result.diff)).toLocaleString()}）。`}
          </div>

          <button
            type="button"
            onClick={handleOpenShareCard}
            className="tactile-btn w-full min-h-[48px] px-4 py-2.5 bg-[#FFD166] hover:bg-[#F5C553] text-[#2D3142] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImageDown className="w-4 h-4" aria-hidden="true" />
            <span>{t('shareCardBtn')}</span>
          </button>

          {/* Tier Breakdown Table */}
          <div className="bento-card-static p-5">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)] mb-3">
              {pick(L.breakdownTitle)} ({usedKwh} kWh)
            </h2>
            {result.breakdown.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">請輸入大於 0 的用電度數。</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-[var(--border-notebook)] text-left text-[var(--text-secondary)]">
                      <th className="pb-2 font-bold">{pick(L.colTier)}</th>
                      <th className="pb-2 font-bold text-right">{pick(L.colKwh)}</th>
                      <th className="pb-2 font-bold text-right">{pick(L.colRate)}</th>
                      <th className="pb-2 font-bold text-right">{pick(L.colSub)}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[var(--border-notebook)] font-mono tabular-nums">
                    {result.breakdown.map((row) => (
                      <tr key={row.tierLabel}>
                        <td className="py-2.5 font-sans font-bold text-[var(--text-primary)]">
                          {row.tierLabel}{' '}
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            ({row.rangeText})
                          </span>
                        </td>
                        <td className="py-2.5 text-right">{row.kwh.toFixed(0)}</td>
                        <td className="py-2.5 text-right">${row.unitRate.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                          NT$ {Math.round(row.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <CompactPromoStrip
        sectionId="electricity-promo"
        heading="租屋族省電監測好物推薦"
        subHint="計電插座與變頻循環扇"
        items={RENT_ELECTRICITY_PROMO_ITEMS}
      />

      <ShareCardModal
        spec={shareSpec}
        fileName="taiwan-rent-electricity"
        onClose={() => setShareSpec(null)}
      />
    </section>
  );
};
