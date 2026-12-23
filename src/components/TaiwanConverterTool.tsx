import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Calendar, Home, Percent, Scale, Thermometer } from 'lucide-react';
import { CONVERTER_PROMO_ITEMS } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { CompactPromoStrip } from './CompactPromoStrip';

type ConverterTab = 'weight' | 'area' | 'year' | 'discount' | 'tempCup';

function cleanDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

function fmt(val: number, maxDecimals = 2): string {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(maxDecimals)).toLocaleString('en-US', {
    maximumFractionDigits: maxDecimals,
  });
}

const TAB_LABELS: Record<ConverterTab, LocalizedText> = {
  weight: {
    'zh-TW': '台斤・重量',
    en: 'Jin & Weight',
    vi: 'Cân Đài (Jin)',
    id: 'Jin & Berat',
    tl: 'Jin at Timbang',
    th: 'ไถจิน / น้ำหนัก',
  },
  area: {
    'zh-TW': '租屋坪數',
    en: 'Ping & Area',
    vi: 'Bình (Ping)',
    id: 'Ping & Luas',
    tl: 'Ping at Sukat',
    th: 'ผิง / พื้นที่',
  },
  year: {
    'zh-TW': '民國・西元年',
    en: 'ROC ↔ AD Year',
    vi: 'Năm Dân Quốc',
    id: 'Tahun ROC',
    tl: 'Taon ng ROC',
    th: 'ปีไต้หวัน ROC',
  },
  discount: {
    'zh-TW': '台灣幾折換算',
    en: 'TW Discounts',
    vi: 'Giảm giá ĐL',
    id: 'Diskon Taiwan',
    tl: 'TW Diskwento',
    th: 'ส่วนลดไต้หวัน',
  },
  tempCup: {
    'zh-TW': '溫度・量米杯',
    en: 'Temp & Cups',
    vi: 'Nhiệt độ & Cốc',
    id: 'Suhu & Takaran',
    tl: 'Temp at Tasa',
    th: 'อุณหภูมิ / ถ้วย',
  },
};

const CL: Record<string, LocalizedText> = {
  weightTitle: {
    'zh-TW': '台斤／台兩 ↔ 公斤／公克（即時雙向換算）',
    en: 'Taiwanese Jin & Liang ↔ kg & g (Instant)',
    vi: 'Cân Đài (Jin) / Lạng ↔ kg / g',
    id: 'Jin & Liang Taiwan ↔ kg & g',
    tl: 'Taiwan Jin & Liang ↔ kg & g',
    th: 'ไถจิน / เหลี่ยง ↔ กก. / กรัม',
  },
  marketCard: {
    'zh-TW': '菜市場／水果攤單價秒算',
    en: 'Traditional Market Unit Price Check',
    vi: 'Tính giá chợ truyền thống theo kg',
    id: 'Hitung Harga Pasar Tradisional per kg',
    tl: 'Kalkulador ng Presyo sa Palengke',
    th: 'คำนวณราคาตลาดสดต่อกิโลกรัม',
  },
  areaTitle: {
    'zh-TW': '台灣租屋坪數 (Ping) ↔ 平方公尺 (m²) ↔ 平方英尺 (sq ft)',
    en: 'Taiwan Rental Ping ↔ Square Meters (m²) ↔ Sq Ft',
    vi: 'Đổi diện tích thuê nhà: Ping ↔ m² ↔ sq ft',
    id: 'Luas Kamar Kos Taiwan: Ping ↔ m² ↔ sq ft',
    tl: 'Sukat ng Renta sa Taiwan: Ping ↔ m² ↔ sq ft',
    th: 'แปลงพื้นที่หอพักไต้หวัน: ผิง ↔ ตร.ม. ↔ ตร.ฟุต',
  },
  yearTitle: {
    'zh-TW': '台灣民國年 (ROC) ↔ 西元年 (AD)',
    en: 'Taiwan ROC Calendar Year ↔ AD Year',
    vi: 'Năm Dân Quốc Đài Loan (ROC) ↔ Dương lịch (AD)',
    id: 'Tahun ROC Taiwan ↔ Tahun Masehi (AD)',
    tl: 'Taiwan ROC Year ↔ AD Year',
    th: 'ปีไต้หวัน (ROC) ↔ ปี ค.ศ. (AD)',
  },
  discountTitle: {
    'zh-TW': '台灣「幾折」秒懂換算（85 折 ＝ 15% OFF！）',
    en: 'Taiwan "Zhe" Discount ↔ % OFF (85折 = 15% OFF!)',
    vi: 'Đổi giảm giá kiểu Đài Loan (85折 = Giảm 15%!)',
    id: 'Diskon Gaya Taiwan (85折 = Diskon 15%!)',
    tl: 'Taiwan Discount Guide (85折 = 15% OFF!)',
    th: 'แปลงส่วนลดไต้หวัน (85折 = ลด 15%!)',
  },
  finalPrice: {
    'zh-TW': '折扣後實付金額 (Final Price)',
    en: 'Final Price to Pay',
    vi: 'Số tiền thực trả',
    id: 'Harga Akhir Dibayar',
    tl: 'Final na Babayaran',
    th: 'ราคาสุทธิที่ต้องจ่าย',
  },
  savedAmount: {
    'zh-TW': '現省金額 (Saved)',
    en: 'You Save',
    vi: 'Tiết kiệm',
    id: 'Hemat',
    tl: 'Tipid',
    th: 'ประหยัดได้',
  },
  tempTitle: {
    'zh-TW': '攝氏 °C ↔ 華氏 °F',
    en: 'Celsius °C ↔ Fahrenheit °F',
    vi: 'Độ C (°C) ↔ Độ F (°F)',
    id: 'Celsius °C ↔ Fahrenheit °F',
    tl: 'Celsius °C ↔ Fahrenheit °F',
    th: 'เซลเซียส °C ↔ ฟาเรนไฮต์ °F',
  },
  cupTitle: {
    'zh-TW': '大同電鍋量米杯 & 常用湯匙換算',
    en: 'Taiwan Rice Cup (180ml) & Kitchen Spoons',
    vi: 'Cốc đong gạo Đài Loan (180ml) & Muỗng nấu ăn',
    id: 'Gelas Takar Nasi Taiwan (180ml) & Sendok',
    tl: 'Taiwan Rice Cup (180ml) at Kutsara',
    th: 'ถ้วยตวงข้าวไต้หวัน (180ml) และช้อนตวง',
  },
};

const CURRENT_AD_YEAR = new Date().getFullYear();
const CURRENT_ROC_YEAR = CURRENT_AD_YEAR - 1911;

export const TaiwanConverterTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const { t, pick } = useI18n();
  const [subTab, setSubTab] = useState<ConverterTab>('weight');

  const [grams, setGrams] = useState<number>(600);
  const [weightActiveField, setWeightActiveField] = useState<'jin' | 'liang' | 'kg' | 'g'>('jin');
  const [weightInput, setWeightInput] = useState<string>('1');
  const [pricePerJin, setPricePerJin] = useState<string>('80');

  const [pingValue, setPingValue] = useState<number>(8);
  const [areaActiveField, setAreaActiveField] = useState<'ping' | 'sqm' | 'sqft'>('ping');
  const [areaInput, setAreaInput] = useState<string>('8');

  const [rocYearInput, setRocYearInput] = useState<string>(String(CURRENT_ROC_YEAR));
  const [adYearInput, setAdYearInput] = useState<string>(String(CURRENT_AD_YEAR));

  const [origPrice, setOrigPrice] = useState<string>('1000');
  const [twFold, setTwFold] = useState<string>('85');

  const [celsiusInput, setCelsiusInput] = useState<string>('28');
  const [fahrenheitInput, setFahrenheitInput] = useState<string>('82.4');
  const [cupCount, setCupCount] = useState<string>('1');

  const handleWeightChange = (field: 'jin' | 'liang' | 'kg' | 'g', raw: string) => {
    const cleaned = cleanDecimal(raw).replace('-', '');
    setWeightActiveField(field);
    setWeightInput(cleaned);
    const num = Number.parseFloat(cleaned);
    if (!Number.isFinite(num) || num < 0) {
      setGrams(0);
      return;
    }
    if (field === 'jin') setGrams(num * 600);
    else if (field === 'liang') setGrams(num * 37.5);
    else if (field === 'kg') setGrams(num * 1000);
    else setGrams(num);
  };

  const weightDisplay = {
    jin: weightActiveField === 'jin' ? weightInput : fmt(grams / 600, 3),
    liang: weightActiveField === 'liang' ? weightInput : fmt(grams / 37.5, 2),
    kg: weightActiveField === 'kg' ? weightInput : fmt(grams / 1000, 3),
    g: weightActiveField === 'g' ? weightInput : fmt(grams, 1),
  };

  const marketPriceCalc = useMemo(() => {
    const p = Number.parseFloat(pricePerJin);
    if (!Number.isFinite(p) || p <= 0) return { perKg: 0, per100g: 0 };
    return { perKg: p / 0.6, per100g: p / 6 };
  }, [pricePerJin]);

  const handleAreaChange = (field: 'ping' | 'sqm' | 'sqft', raw: string) => {
    const cleaned = cleanDecimal(raw).replace('-', '');
    setAreaActiveField(field);
    setAreaInput(cleaned);
    const num = Number.parseFloat(cleaned);
    if (!Number.isFinite(num) || num < 0) {
      setPingValue(0);
      return;
    }
    if (field === 'ping') setPingValue(num);
    else if (field === 'sqm') setPingValue(num / 3.305785);
    else setPingValue(num / 35.58317);
  };

  const areaDisplay = {
    ping: areaActiveField === 'ping' ? areaInput : fmt(pingValue, 2),
    sqm: areaActiveField === 'sqm' ? areaInput : fmt(pingValue * 3.305785, 2),
    sqft: areaActiveField === 'sqft' ? areaInput : fmt(pingValue * 35.58317, 1),
  };

  const handleRocChange = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '').slice(0, 3);
    setRocYearInput(digits);
    const n = Number.parseInt(digits, 10);
    setAdYearInput(Number.isFinite(n) ? String(n + 1911) : '');
  };

  const handleAdChange = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '').slice(0, 4);
    setAdYearInput(digits);
    const n = Number.parseInt(digits, 10);
    setRocYearInput(Number.isFinite(n) && n >= 1912 ? String(n - 1911) : '');
  };

  const parsedAdYear = Number.parseInt(adYearInput, 10);
  const ageEstimate =
    Number.isFinite(parsedAdYear) && parsedAdYear >= 1912 && parsedAdYear <= CURRENT_AD_YEAR
      ? CURRENT_AD_YEAR - parsedAdYear
      : null;

  const discountResult = useMemo(() => {
    const price = Number.parseFloat(origPrice);
    const foldNum = Number.parseFloat(twFold);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(foldNum) || foldNum <= 0) {
      return null;
    }
    let payRatio = foldNum;
    if (foldNum >= 10 && foldNum <= 100) {
      payRatio = foldNum / 100;
    } else if (foldNum > 1 && foldNum < 10) {
      payRatio = foldNum / 10;
    }
    if (payRatio > 1) payRatio = 1;
    const offPercent = Math.round((1 - payRatio) * 1000) / 10;
    const finalPrice = price * payRatio;
    const saved = price - finalPrice;
    const foldLabel =
      payRatio * 10 === Math.floor(payRatio * 10)
        ? `${Math.round(payRatio * 10)} 折`
        : `${Math.round(payRatio * 100)} 折`;
    return { payRatio, offPercent, finalPrice, saved, foldLabel };
  }, [origPrice, twFold]);

  const handleCelsiusChange = (raw: string) => {
    const cleaned = cleanDecimal(raw);
    setCelsiusInput(cleaned);
    const c = Number.parseFloat(cleaned);
    setFahrenheitInput(Number.isFinite(c) ? fmt((c * 9) / 5 + 32, 1) : '');
  };

  const handleFahrenheitChange = (raw: string) => {
    const cleaned = cleanDecimal(raw);
    setFahrenheitInput(cleaned);
    const f = Number.parseFloat(cleaned);
    setCelsiusInput(Number.isFinite(f) ? fmt(((f - 32) * 5) / 9, 1) : '');
  };

  const cupsNum = Number.parseFloat(cupCount) || 0;

  if (!isActive) return null;

  return (
    <section id="taiwan-converter" aria-labelledby="converter-heading" className="space-y-6">
      <div>
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#E9FAF8] dark:bg-[#1B3634] text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF]">
          <span aria-hidden="true">⚖️</span>
          <span>台斤 600g</span>
          <span aria-hidden="true">·</span>
          <span>1 坪 = 3.3 m²</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">民國 {CURRENT_ROC_YEAR} = {CURRENT_AD_YEAR}</span>
        </div>
        <h1
          id="converter-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_converter_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_converter_desc')}
        </p>
      </div>

      {/* Sub-mode Pill Tabs */}
      <div
        role="tablist"
        aria-label="Converter Mode"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 bg-[var(--bg-card)] rounded-full border-2 border-[var(--border-notebook)]"
        style={{ boxShadow: 'var(--shadow-tactile)' }}
      >
        {(
          [
            { id: 'weight', icon: Scale },
            { id: 'area', icon: Home },
            { id: 'year', icon: Calendar },
            { id: 'discount', icon: Percent },
            { id: 'tempCup', icon: Thermometer },
          ] as const
        ).map(({ id, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-[#4ECDC4] text-[#173533] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{pick(TAB_LABELS[id])}</span>
            </button>
          );
        })}
      </div>

      {/* Mode 1: Taiwanese Jin & Market Weight */}
      {subTab === 'weight' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bento-card-static p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[var(--border-notebook)]">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {pick(CL.weightTitle)}
              </h2>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#EAF7FD] dark:bg-[#1C313D] text-[#1877A8] dark:text-[#74CDF2]">
                1 台斤 = 600g = 16 兩
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="w-jin" className="block text-sm font-bold mb-1.5">
                  台斤 (Taiwanese Jin / Cân Đài)
                </label>
                <input
                  id="w-jin"
                  type="text"
                  inputMode="decimal"
                  value={weightDisplay.jin}
                  onChange={(e) => handleWeightChange('jin', e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="w-liang" className="block text-sm font-bold mb-1.5">
                  台兩 (Liang / 37.5g)
                </label>
                <input
                  id="w-liang"
                  type="text"
                  inputMode="decimal"
                  value={weightDisplay.liang}
                  onChange={(e) => handleWeightChange('liang', e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="w-kg" className="block text-sm font-bold mb-1.5">
                  公斤 (kg)
                </label>
                <input
                  id="w-kg"
                  type="text"
                  inputMode="decimal"
                  value={weightDisplay.kg}
                  onChange={(e) => handleWeightChange('kg', e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="w-g" className="block text-sm font-bold mb-1.5">
                  公克 (g)
                </label>
                <input
                  id="w-g"
                  type="text"
                  inputMode="decimal"
                  value={weightDisplay.g}
                  onChange={(e) => handleWeightChange('g', e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                { label: '半台斤 (300g)', field: 'jin' as const, val: '0.5' },
                { label: '1 台斤 (600g)', field: 'jin' as const, val: '1' },
                { label: '1 公斤 (1.67 斤)', field: 'kg' as const, val: '1' },
                { label: '4 兩 (150g)', field: 'liang' as const, val: '4' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleWeightChange(preset.field, preset.val)}
                  className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[#E9FAF8] dark:hover:bg-[#1B3634] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bento-card-static overflow-hidden">
            <div className="bg-gradient-to-br from-[#4ECDC4] to-[#5BC0EB] dark:from-[#268D86] dark:to-[#247BA0] text-[#173533] dark:text-white p-5">
              <div className="inline-block px-2.5 py-1 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
                {pick(CL.marketCard)}
              </div>
              <div className="mt-3 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 text-[#2D3142] dark:text-[#FAF5F0]">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-mono font-bold text-[var(--text-secondary)]">每公斤 ≈ NT$</span>
                  <span className="text-3xl sm:text-4xl font-mono font-extrabold tabular-nums">
                    {fmt(marketPriceCalc.perKg, 1)}
                  </span>
                </div>
                <div className="mt-1 text-xs font-mono font-bold tabular-nums text-[#147D75] dark:text-[#5CD8CF]">
                  每 100g ≈ NT$ {fmt(marketPriceCalc.per100g, 1)}
                </div>
              </div>
            </div>
            <div className="p-5 space-y-3">
              <label htmlFor="price-jin" className="block text-sm font-bold">
                攤販標價「每台斤」多少元？(NT$ / Jin)
              </label>
              <input
                id="price-jin"
                type="text"
                inputMode="decimal"
                value={pricePerJin}
                onChange={(e) => setPricePerJin(cleanDecimal(e.target.value).replace('-', ''))}
                className="tactile-input w-full px-4 py-2 text-base font-mono tabular-nums font-extrabold"
              />
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                台灣傳統市場與水果攤通常標示「一台斤（600g）」價格，比超市「一公斤（1000g）」少 40%，用此工具即可快速比價不買貴！
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Rental Ping Area */}
      {subTab === 'area' && (
        <div className="bento-card-static p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[var(--border-notebook)]">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {pick(CL.areaTitle)}
            </h2>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#EAF7FD] dark:bg-[#1C313D] text-[#1877A8] dark:text-[#74CDF2]">
              1 坪 ≈ 3.306 m² ≈ 35.58 sq ft
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="a-ping" className="block text-sm font-bold mb-1.5">
                坪 (Ping)
              </label>
              <input
                id="a-ping"
                type="text"
                inputMode="decimal"
                value={areaDisplay.ping}
                onChange={(e) => handleAreaChange('ping', e.target.value)}
                className="tactile-input w-full px-4 py-2 text-xl font-mono tabular-nums font-extrabold"
              />
            </div>
            <div>
              <label htmlFor="a-sqm" className="block text-sm font-bold mb-1.5">
                平方公尺 (m²)
              </label>
              <input
                id="a-sqm"
                type="text"
                inputMode="decimal"
                value={areaDisplay.sqm}
                onChange={(e) => handleAreaChange('sqm', e.target.value)}
                className="tactile-input w-full px-4 py-2 text-xl font-mono tabular-nums font-extrabold"
              />
            </div>
            <div>
              <label htmlFor="a-sqft" className="block text-sm font-bold mb-1.5">
                平方英尺 (sq ft)
              </label>
              <input
                id="a-sqft"
                type="text"
                inputMode="decimal"
                value={areaDisplay.sqft}
                onChange={(e) => handleAreaChange('sqft', e.target.value)}
                className="tactile-input w-full px-4 py-2 text-xl font-mono tabular-nums font-extrabold"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: '5 坪（單人小套房）', val: '5' },
              { label: '8 坪（標準套房）', val: '8' },
              { label: '12 坪（一房一廳）', val: '12' },
              { label: '25 坪（兩至三房）', val: '25' },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                onClick={() => handleAreaChange('ping', p.val)}
                className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[#E9FAF8] dark:hover:bg-[#1B3634] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode 3: ROC Year <-> AD Year */}
      {subTab === 'year' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bento-card-static p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[var(--border-notebook)]">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {pick(CL.yearTitle)}
              </h2>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#EAF7FD] dark:bg-[#1C313D] text-[#1877A8] dark:text-[#74CDF2]">
                AD = ROC + 1911
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label htmlFor="y-roc" className="block text-sm font-bold mb-1.5">
                  民國年 (ROC Year)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--text-secondary)]">
                    民國
                  </span>
                  <input
                    id="y-roc"
                    type="text"
                    inputMode="numeric"
                    value={rocYearInput}
                    onChange={(e) => handleRocChange(e.target.value)}
                    className="tactile-input w-full pl-12 pr-3.5 py-2 text-xl font-mono tabular-nums font-extrabold"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="y-ad" className="block text-sm font-bold mb-1.5">
                  西元年 (AD Year)
                </label>
                <input
                  id="y-ad"
                  type="text"
                  inputMode="numeric"
                  value={adYearInput}
                  onChange={(e) => handleAdChange(e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-xl font-mono tabular-nums font-extrabold"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: `今年 (${CURRENT_ROC_YEAR} / ${CURRENT_AD_YEAR})`, roc: String(CURRENT_ROC_YEAR) },
                { label: '民國 75 年 (1986)', roc: '75' },
                { label: '民國 80 年 (1991)', roc: '80' },
                { label: '民國 85 年 (1996)', roc: '85' },
                { label: '民國 90 年 (2001)', roc: '90' },
              ].map((p) => (
                <button
                  key={p.roc}
                  type="button"
                  onClick={() => handleRocChange(p.roc)}
                  className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[#E9FAF8] dark:hover:bg-[#1B3634] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bento-card-static p-6 bg-gradient-to-br from-[#4ECDC4] to-[#5BC0EB] dark:from-[#268D86] dark:to-[#247BA0] text-[#173533] dark:text-white space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
              證件・食品效期・年齡速查
            </div>
            <div className="bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 text-2xl sm:text-3xl font-mono font-extrabold tabular-nums text-[#2D3142] dark:text-[#FAF5F0]">
              民國 {rocYearInput || '—'} 年 ＝ {adYearInput || '—'}
            </div>
            {ageEstimate !== null && (
              <p className="text-sm font-bold">
                🎂 若為出生年，今年滿 <strong className="font-mono tabular-nums">{ageEstimate}</strong> 歲（Age ≈ {ageEstimate}）
              </p>
            )}
            <p className="text-xs opacity-90 leading-relaxed pt-2 border-t border-black/10 dark:border-white/15">
              台灣銀行表單、醫院掛號、租屋契約與食品包裝常標示民國年（例如 115.08.20 = 2026/08/20）。
            </p>
          </div>
        </div>
      )}

      {/* Mode 4: Taiwan Discount ("幾折" <-> % OFF) */}
      {subTab === 'discount' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bento-card-static p-5 sm:p-6 space-y-5">
            <div className="pb-3 border-b-2 border-[var(--border-notebook)]">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {pick(CL.discountTitle)}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="d-price" className="block text-sm font-bold mb-1.5">
                  商品原價 (Original Price NT$)
                </label>
                <input
                  id="d-price"
                  type="text"
                  inputMode="decimal"
                  value={origPrice}
                  onChange={(e) => setOrigPrice(cleanDecimal(e.target.value).replace('-', ''))}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="d-fold" className="block text-sm font-bold mb-1.5">
                  台灣標示幾折（例：85 折填 85，7 折填 7）
                </label>
                <input
                  id="d-fold"
                  type="text"
                  inputMode="decimal"
                  value={twFold}
                  onChange={(e) => setTwFold(cleanDecimal(e.target.value).replace('-', ''))}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '9 折 (10% OFF)', fold: '9' },
                { label: '85 折 (15% OFF)', fold: '85' },
                { label: '8 折 (20% OFF)', fold: '8' },
                { label: '75 折 (25% OFF)', fold: '75' },
                { label: '7 折 (30% OFF)', fold: '7' },
                { label: '第二件 6 折 (均 8 折)', fold: '8' },
                { label: '第二件半價 (均 75 折)', fold: '75' },
                { label: '買一送一 (50% OFF)', fold: '5' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setTwFold(item.fold)}
                  className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[#E9FAF8] dark:hover:bg-[#1B3634] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bento-card-static p-6 bg-gradient-to-br from-[#4ECDC4] to-[#5BC0EB] dark:from-[#268D86] dark:to-[#247BA0] text-[#173533] dark:text-white space-y-4">
            <div className="inline-block px-3 py-1 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
              {pick(CL.finalPrice)}
            </div>
            {discountResult ? (
              <>
                <div className="bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 flex items-baseline gap-2 text-[#2D3142] dark:text-[#FAF5F0]">
                  <span className="text-sm font-mono font-bold text-[var(--text-secondary)]">NT$</span>
                  <span className="text-4xl font-mono font-extrabold tabular-nums">
                    {fmt(discountResult.finalPrice, 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-white/75 dark:bg-black/20 rounded-2xl p-3">
                    <div className="text-xs font-bold opacity-80">% OFF</div>
                    <div className="font-mono font-extrabold text-lg tabular-nums">
                      {discountResult.offPercent}% OFF
                    </div>
                  </div>
                  <div className="bg-white/75 dark:bg-black/20 rounded-2xl p-3">
                    <div className="text-xs font-bold opacity-80">{pick(CL.savedAmount)}</div>
                    <div className="font-mono font-extrabold text-lg tabular-nums">
                      NT$ {fmt(discountResult.saved, 0)}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm font-bold">請輸入原價與折數</div>
            )}
          </div>
        </div>
      )}

      {/* Mode 5: Temp & Everyday Taiwan Rice Cup */}
      {subTab === 'tempCup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bento-card-static p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
              {pick(CL.tempTitle)}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="t-c" className="block text-sm font-bold mb-1.5">°C</label>
                <input
                  id="t-c"
                  type="text"
                  inputMode="decimal"
                  value={celsiusInput}
                  onChange={(e) => handleCelsiusChange(e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="t-f" className="block text-sm font-bold mb-1.5">°F</label>
                <input
                  id="t-f"
                  type="text"
                  inputMode="decimal"
                  value={fahrenheitInput}
                  onChange={(e) => handleFahrenheitChange(e.target.value)}
                  className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { label: '冷氣省電 27°C', c: '27' },
                { label: '台北夏日 35°C', c: '35' },
                { label: '寒流 12°C', c: '12' },
                { label: '發燒 38°C', c: '38' },
              ].map((tPreset) => (
                <button
                  key={tPreset.label}
                  type="button"
                  onClick={() => handleCelsiusChange(tPreset.c)}
                  className="tactile-btn-soft min-h-[38px] px-3.5 py-1.5 font-bold bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[#E9FAF8] dark:hover:bg-[#1B3634] cursor-pointer"
                >
                  {tPreset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bento-card-static p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {pick(CL.cupTitle)}
            </h2>
            <div>
              <label htmlFor="cup-count" className="block text-sm font-bold mb-1.5">
                輸入份量數量 (Quantity)
              </label>
              <input
                id="cup-count"
                type="text"
                inputMode="decimal"
                value={cupCount}
                onChange={(e) => setCupCount(cleanDecimal(e.target.value).replace('-', ''))}
                className="tactile-input w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-2xl bg-[#E9FAF8] dark:bg-[#1B3634] border-2 border-[#4ECDC4]/40">
                <div className="text-xs font-bold text-[var(--text-secondary)]">台灣量米杯 (180ml)</div>
                <div className="mt-1 font-mono tabular-nums font-extrabold text-lg text-[#147D75] dark:text-[#5CD8CF]">
                  {fmt(cupsNum * 180, 0)} ml
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EAF7FD] dark:bg-[#1C313D] border-2 border-[#5BC0EB]/40">
                <div className="text-xs font-bold text-[var(--text-secondary)]">標準量杯 (240ml)</div>
                <div className="mt-1 font-mono tabular-nums font-extrabold text-lg text-[#1877A8] dark:text-[#74CDF2]">
                  {fmt(cupsNum * 240, 0)} ml
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                <div className="text-xs font-bold text-[var(--text-secondary)]">大匙 Tbsp (15ml)</div>
                <div className="mt-1 font-mono tabular-nums font-extrabold text-lg text-[var(--text-primary)]">
                  {fmt(cupsNum * 15, 1)} ml
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                <div className="text-xs font-bold text-[var(--text-secondary)]">小匙 tsp (5ml)</div>
                <div className="mt-1 font-mono tabular-nums font-extrabold text-lg text-[var(--text-primary)]">
                  {fmt(cupsNum * 5, 1)} ml
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <CompactPromoStrip
        sectionId="converter-promo"
        heading="下廚計量、租屋省電好物精選"
        subHint="台斤電子秤與一級能效家電"
        items={CONVERTER_PROMO_ITEMS}
      />
    </section>
  );
};
