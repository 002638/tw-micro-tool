import React, { useMemo, useState } from 'react';
import { Briefcase, Check, Copy, ImageDown, RotateCcw } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { ShareCardSpec } from '../utils/shareCardCanvas';
import { ShareCardModal } from './ShareCardModal';

type PayType = 'monthly' | 'hourly';

function cleanNum(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  return parts.length <= 1 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;
}

function toNum(v: string): number {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function fmtMoney(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

const LABELS: Record<string, LocalizedText> = {
  monthlyMode: {
    'zh-TW': '月薪制',
    en: 'Monthly Salary',
    vi: 'Lương tháng',
    id: 'Gaji Bulanan',
    tl: 'Buwanang Sahod',
    th: 'เงินเดือนประจำ',
  },
  hourlyMode: {
    'zh-TW': '時薪制',
    en: 'Hourly Wage',
    vi: 'Lương theo giờ',
    id: 'Gaji Per Jam',
    tl: 'Sahod kada Oras',
    th: 'ค่าจ้างรายชั่วโมง',
  },
  baseSalary: {
    'zh-TW': '每月本薪（NT$）',
    en: 'Monthly Base Salary (NT$)',
    vi: 'Lương cơ bản hàng tháng (NT$)',
    id: 'Gaji Pokok Bulanan (NT$)',
    tl: 'Buwanang Basic Pay (NT$)',
    th: 'เงินเดือนพื้นฐาน (NT$)',
  },
  hourlyWage: {
    'zh-TW': '每小時工資（NT$）',
    en: 'Hourly Wage (NT$)',
    vi: 'Lương mỗi giờ (NT$)',
    id: 'Upah Per Jam (NT$)',
    tl: 'Sahod Bawat Oras (NT$)',
    th: 'ค่าจ้างต่อชั่วโมง (NT$)',
  },
  regularHours: {
    'zh-TW': '本月正常工時（小時）',
    en: 'Regular Hours Worked',
    vi: 'Số giờ làm thường',
    id: 'Jam Kerja Normal',
    tl: 'Regular na Oras ng Trabaho',
    th: 'ชั่วโมงทำงานปกติ',
  },
  weekdayOt1: {
    'zh-TW': '平日加班前 2 小時合計（×1.34）',
    en: 'Weekday OT First 2 hrs/day (×1.34)',
    vi: 'Tăng ca ngày thường 2 giờ đầu (×1.34)',
    id: 'Lembur Hari Kerja 2 Jam Pertama (×1.34)',
    tl: 'Weekday OT Unang 2 Oras (×1.34)',
    th: 'OT วันธรรมดา 2 ชม.แรก (×1.34)',
  },
  weekdayOt2: {
    'zh-TW': '平日加班第 3-4 小時合計（×1.67）',
    en: 'Weekday OT 3rd–4th hrs/day (×1.67)',
    vi: 'Tăng ca ngày thường giờ 3-4 (×1.67)',
    id: 'Lembur Hari Kerja Jam ke-3–4 (×1.67)',
    tl: 'Weekday OT Ika-3–4 Oras (×1.67)',
    th: 'OT วันธรรมดา ชม.ที่ 3-4 (×1.67)',
  },
  restOt1: {
    'zh-TW': '休息日加班前 2 小時（×1.34）',
    en: 'Rest Day OT First 2 hrs (×1.34)',
    vi: 'Tăng ca ngày nghỉ 2 giờ đầu (×1.34)',
    id: 'Lembur Hari Libur 2 Jam Pertama (×1.34)',
    tl: 'Rest Day OT Unang 2 Oras (×1.34)',
    th: 'OT วันหยุดพักผ่อน 2 ชม.แรก (×1.34)',
  },
  restOt2: {
    'zh-TW': '休息日加班第 3-8 小時（×1.67）',
    en: 'Rest Day OT 3rd–8th hrs (×1.67)',
    vi: 'Tăng ca ngày nghỉ giờ 3-8 (×1.67)',
    id: 'Lembur Hari Libur Jam ke-3–8 (×1.67)',
    tl: 'Rest Day OT Ika-3–8 Oras (×1.67)',
    th: 'OT วันหยุดพักผ่อน ชม.ที่ 3-8 (×1.67)',
  },
  restOt3: {
    'zh-TW': '休息日加班第 9-12 小時（×2.67）',
    en: 'Rest Day OT 9th–12th hrs (×2.67)',
    vi: 'Tăng ca ngày nghỉ giờ 9-12 (×2.67)',
    id: 'Lembur Hari Libur Jam ke-9–12 (×2.67)',
    tl: 'Rest Day OT Ika-9–12 Oras (×2.67)',
    th: 'OT วันหยุดพักผ่อน ชม.ที่ 9-12 (×2.67)',
  },
  holidayDays: {
    'zh-TW': '國定假日出勤天數（每日加發 1 日薪）',
    en: 'National Holiday Days Worked (+1 day pay each)',
    vi: 'Số ngày làm lễ quốc gia (+1 ngày lương)',
    id: 'Hari Libur Nasional Masuk (+1 hari gaji)',
    tl: 'Bilang ng National Holiday (+1 araw sahod)',
    th: 'ทำงานวันหยุดนักขัตฤกษ์ (วัน)',
  },
  includeInsurance: {
    'zh-TW': '扣除勞健保自付額概估（約 3.85%）',
    en: 'Estimate Labor & Health Insurance (~3.85%)',
    vi: 'Ước tính trừ bảo hiểm lao động & y tế (~3.85%)',
    id: 'Estimasi Potongan Asuransi Kerja & Kesehatan (~3.85%)',
    tl: 'Tantyahin ang Bawas ng Labor at Health Insurance (~3.85%)',
    th: 'หักประมาณการประกันสังคมและสุขภาพ (~3.85%)',
  },
  extraDeduction: {
    'zh-TW': '其他固定扣項（如膳宿費／仲介服務費，選填）',
    en: 'Other Deductions (Dorm / Meal / Service Fee, optional)',
    vi: 'Khấu trừ khác (Ăn ở / Phí dịch vụ, tùy chọn)',
    id: 'Potongan Lain (Asrama / Makan / Agensi, opsional)',
    tl: 'Ibang Bawas (Dorm / Pagkain / Service Fee, opsyonal)',
    th: 'รายการหักอื่นๆ (ค่าหอพัก / อาหาร / ค่าบริการ)',
  },
  netPay: {
    'zh-TW': '預估實領總額 (Net Pay)',
    en: 'Estimated Net Take-Home Pay',
    vi: 'Ước tính lương thực nhận',
    id: 'Estimasi Gaji Bersih Diterima',
    tl: 'Tantyang Net Take-Home Pay',
    th: 'ประมาณการเงินเดือนสุทธิ',
  },
  badgeText: {
    'zh-TW': '勞基法 4/3 · 5/3 · 8/3 倍率 · 核對薪資單必備',
    en: 'Taiwan Labor Law 4/3 · 5/3 · 8/3 OT Rates',
    vi: 'Luật Lao động Đài Loan 4/3 · 5/3 · 8/3',
    id: 'UU Ketenagakerjaan Taiwan 4/3 · 5/3 · 8/3',
    tl: 'Taiwan Labor Law 4/3 · 5/3 · 8/3 OT Rates',
    th: 'อัตราล่วงเวลากฎหมายแรงงานไต้หวัน 4/3 · 5/3 · 8/3',
  },
  hourlyChip: {
    'zh-TW': '時薪',
    en: 'Hourly',
    vi: 'Theo giờ',
    id: 'Per jam',
    tl: 'Kada oras',
    th: 'รายชั่วโมง',
  },
  totalOtChip: {
    'zh-TW': '總加班費',
    en: 'Total OT',
    vi: 'Tổng tăng ca',
    id: 'Total lembur',
    tl: 'Kabuuang OT',
    th: 'OT รวม',
  },
  regularPayRow: {
    'zh-TW': '本薪 / 正常工時薪資',
    en: 'Base / Regular Pay',
    vi: 'Lương cơ bản / Giờ thường',
    id: 'Gaji Pokok / Jam Normal',
    tl: 'Basic / Regular Pay',
    th: 'เงินเดือนฐาน / เวลาปกติ',
  },
  weekdayOtRow: {
    'zh-TW': '平日加班費 (1.34x + 1.67x)',
    en: 'Weekday OT (1.34x + 1.67x)',
    vi: 'Tăng ca ngày thường (1.34x + 1.67x)',
    id: 'Lembur Hari Kerja (1.34x + 1.67x)',
    tl: 'Weekday OT (1.34x + 1.67x)',
    th: 'OT วันธรรมดา (1.34x + 1.67x)',
  },
  restOtRow: {
    'zh-TW': '休息日加班費',
    en: 'Rest Day OT',
    vi: 'Tăng ca ngày nghỉ',
    id: 'Lembur Hari Libur',
    tl: 'Rest Day OT',
    th: 'OT วันหยุดพักผ่อน',
  },
  holidayOtRow: {
    'zh-TW': '國定假日加給',
    en: 'National Holiday Pay',
    vi: 'Phụ cấp ngày lễ',
    id: 'Tunjangan Hari Libur Nasional',
    tl: 'National Holiday Pay',
    th: 'ค่าทำงานวันหยุดนักขัตฤกษ์',
  },
  grossTotalRow: {
    'zh-TW': '應發薪資總計 (Gross)',
    en: 'Gross Pay Total',
    vi: 'Tổng lương trước khấu trừ',
    id: 'Total Gaji Kotor (Gross)',
    tl: 'Kabuuang Gross Pay',
    th: 'รวมรายได้ก่อนหัก (Gross)',
  },
  insuranceRow: {
    'zh-TW': '勞健保自付概估',
    en: 'Est. Labor + Health Ins.',
    vi: 'Ước tính BHXH + BHYT',
    id: 'Est. Asuransi Kerja & Kes.',
    tl: 'Tantyang Labor + Health Ins.',
    th: 'ประมาณการประกันสังคม+สุขภาพ',
  },
  extraDedRow: {
    'zh-TW': '其他扣項（膳宿／服務費等）',
    en: 'Other Deductions',
    vi: 'Khấu trừ khác',
    id: 'Potongan Lainnya',
    tl: 'Ibang Bawas',
    th: 'รายการหักอื่นๆ',
  },
  noteText: {
    'zh-TW':
      '註：月薪制依勞基法以「月薪 ÷ 240」計算平日每小時工資額，加班費率採法定 4/3、5/3、8/3 精確倍率。實際投保級距依勞保局公告為準，若有薪資爭議可撥打 1955 免費諮詢。',
    en: 'Note: Monthly salary hourly rate is Salary ÷ 240 under Taiwan Labor Standards Act (4/3, 5/3, 8/3 OT rates). Call 1955 free 24/7 hotline for labor questions.',
    vi: 'Lưu ý: Lương giờ = Lương tháng ÷ 240 theo Luật Lao động Đài Loan (tăng ca 4/3, 5/3, 8/3). Gọi miễn phí 1955 khi cần tư vấn lao động.',
    id: 'Catatan: Upah per jam = Gaji bulanan ÷ 240 sesuai UU Taiwan (lembur 4/3, 5/3, 8/3). Hubungi hotline gratis 1955 jika ada pertanyaan gaji.',
    tl: 'Paalala: Hourly rate = Buwanang sahod ÷ 240 sa Taiwan Labor Law (4/3, 5/3, 8/3 OT). Tumawag nang libre sa 1955 para sa tulong.',
    th: 'หมายเหตุ: ค่าจ้างรายชั่วโมง = เงินเดือน ÷ 240 ตามกฎหมายแรงงานไต้หวัน (OT 4/3, 5/3, 8/3) หากมีข้อสงสัยโทรฟรี 1955 ได้ตลอด 24 ชม.',
  },
};

export const SalaryOvertimeTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [payType, setPayType] = useState<PayType>('monthly');
  const [monthlySalary, setMonthlySalary] = useState<string>('29500');
  const [hourlyWage, setHourlyWage] = useState<string>('196');
  const [regularHours, setRegularHours] = useState<string>('160');

  const [weekdayOt1, setWeekdayOt1] = useState<string>('10');
  const [weekdayOt2, setWeekdayOt2] = useState<string>('4');
  const [restOt1, setRestOt1] = useState<string>('2');
  const [restOt2, setRestOt2] = useState<string>('6');
  const [restOt3, setRestOt3] = useState<string>('0');
  const [holidayDays, setHolidayDays] = useState<string>('0');

  const [includeInsurance, setIncludeInsurance] = useState<boolean>(true);
  const [otherDeduction, setOtherDeduction] = useState<string>('0');
  const [copied, setCopied] = useState<boolean>(false);
  const [shareSpec, setShareSpec] = useState<ShareCardSpec | null>(null);

  const calc = useMemo(() => {
    const baseMonthly = toNum(monthlySalary);
    const baseHourly = payType === 'monthly' ? baseMonthly / 240 : toNum(hourlyWage);
    const regularPay =
      payType === 'monthly' ? baseMonthly : baseHourly * toNum(regularHours);

    const w1Pay = baseHourly * (4 / 3) * toNum(weekdayOt1);
    const w2Pay = baseHourly * (5 / 3) * toNum(weekdayOt2);
    const r1Pay = baseHourly * (4 / 3) * toNum(restOt1);
    const r2Pay = baseHourly * (5 / 3) * toNum(restOt2);
    const r3Pay = baseHourly * (8 / 3) * toNum(restOt3);
    const holidayPay = baseHourly * 8 * toNum(holidayDays);

    const totalOvertime = w1Pay + w2Pay + r1Pay + r2Pay + r3Pay + holidayPay;
    const grossTotal = regularPay + totalOvertime;

    const insuranceBase = payType === 'monthly' ? baseMonthly : regularPay;
    const estLaborIns = includeInsurance ? Math.round(insuranceBase * 0.023) : 0;
    const estHealthIns = includeInsurance ? Math.round(insuranceBase * 0.0155) : 0;
    const extraDed = toNum(otherDeduction);
    const totalDeductions = estLaborIns + estHealthIns + extraDed;
    const netTotal = Math.max(0, grossTotal - totalDeductions);

    return {
      baseHourly,
      regularPay,
      w1Pay,
      w2Pay,
      r1Pay,
      r2Pay,
      r3Pay,
      holidayPay,
      totalOvertime,
      grossTotal,
      estLaborIns,
      estHealthIns,
      extraDed,
      totalDeductions,
      netTotal,
    };
  }, [
    payType,
    monthlySalary,
    hourlyWage,
    regularHours,
    weekdayOt1,
    weekdayOt2,
    restOt1,
    restOt2,
    restOt3,
    holidayDays,
    includeInsurance,
    otherDeduction,
  ]);

  const handleReset = () => {
    setMonthlySalary('29500');
    setHourlyWage('196');
    setRegularHours('160');
    setWeekdayOt1('0');
    setWeekdayOt2('0');
    setRestOt1('0');
    setRestOt2('0');
    setRestOt3('0');
    setHolidayDays('0');
    setOtherDeduction('0');
  };

  const handleCopySummary = async () => {
    const lines = [
      `Taiwan Salary & Overtime Summary`,
      `Base Pay: NT$ ${fmtMoney(calc.regularPay)} (Hourly: NT$ ${calc.baseHourly.toFixed(1)})`,
      `Total Overtime: NT$ ${fmtMoney(calc.totalOvertime)}`,
      `Gross Total: NT$ ${fmtMoney(calc.grossTotal)}`,
      `Deductions: -NT$ ${fmtMoney(calc.totalDeductions)}`,
      `Est. Net Pay: NT$ ${fmtMoney(calc.netTotal)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleOpenShareCard = () => {
    setShareSpec({
      theme: 'peach',
      badgeText: t('tool_salary_short'),
      title: t('tool_salary_full'),
      heroLabel: pick(LABELS.netPay),
      heroValue: `NT$ ${fmtMoney(calc.netTotal)}`,
      heroSub: `${pick(LABELS.hourlyChip)} NT$ ${calc.baseHourly.toFixed(1)} · ${pick(LABELS.totalOtChip)} +NT$ ${fmtMoney(calc.totalOvertime)}`,
      rows: [
        { label: pick(LABELS.regularPayRow), value: `NT$ ${fmtMoney(calc.regularPay)}` },
        { label: pick(LABELS.weekdayOtRow), value: `+NT$ ${fmtMoney(calc.w1Pay + calc.w2Pay)}` },
        { label: pick(LABELS.restOtRow), value: `+NT$ ${fmtMoney(calc.r1Pay + calc.r2Pay + calc.r3Pay)}` },
        { label: pick(LABELS.grossTotalRow), value: `NT$ ${fmtMoney(calc.grossTotal)}` },
        ...(calc.totalDeductions > 0
          ? [{ label: pick(LABELS.insuranceRow), value: `-NT$ ${fmtMoney(calc.totalDeductions)}` }]
          : []),
      ],
    });
  };

  if (!isActive) return null;

  return (
    <section id="salary-overtime" aria-labelledby="salary-heading" className="space-y-6">
      <div>
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0EE] dark:bg-[#3D2523] text-xs font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
          <span aria-hidden="true">💰</span>
          <span>{pick(LABELS.badgeText)}</span>
        </div>
        <h1
          id="salary-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_salary_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_salary_desc')}
        </p>
      </div>

      {/* Side-by-side 2-Column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-7 bento-card-static p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[var(--border-notebook)]">
            <div className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full">
              <button
                type="button"
                onClick={() => setPayType('monthly')}
                className={`min-h-[42px] px-4 py-1.5 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                  payType === 'monthly'
                    ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {pick(LABELS.monthlyMode)}
              </button>
              <button
                type="button"
                onClick={() => setPayType('hourly')}
                className={`min-h-[42px] px-4 py-1.5 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap cursor-pointer ${
                  payType === 'hourly'
                    ? 'bg-[#FF8A80] text-[#2D3142] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {pick(LABELS.hourlyMode)}
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="tactile-btn-soft inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-bold text-[var(--text-secondary)] bg-[var(--bg-canvas)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('reset')}</span>
            </button>
          </div>

          {payType === 'monthly' ? (
            <div className="space-y-2.5">
              <label htmlFor="sal-monthly" className="block text-sm font-bold text-[var(--text-primary)]">
                {pick(LABELS.baseSalary)}
              </label>
              <input
                id="sal-monthly"
                type="text"
                inputMode="decimal"
                value={monthlySalary}
                onChange={(e) => setMonthlySalary(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
              />
              <div className="flex flex-wrap gap-2">
                {['28590', '29500', '35000', '42000'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMonthlySalary(val)}
                    className={`min-h-[38px] px-3 text-xs font-mono font-bold rounded-full border-2 cursor-pointer transition-all ${
                      monthlySalary === val
                        ? 'bg-[#FFD166] text-[#2D3142] border-[#FFD166]'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-notebook)]'
                    }`}
                  >
                    NT$ {Number(val).toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sal-hourly" className="block text-sm font-bold mb-1.5">
                  {pick(LABELS.hourlyWage)}
                </label>
                <input
                  id="sal-hourly"
                  type="text"
                  inputMode="decimal"
                  value={hourlyWage}
                  onChange={(e) => setHourlyWage(cleanNum(e.target.value))}
                  className="tactile-input tactile-input-peach w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
              <div>
                <label htmlFor="sal-reg-hrs" className="block text-sm font-bold mb-1.5">
                  {pick(LABELS.regularHours)}
                </label>
                <input
                  id="sal-reg-hrs"
                  type="text"
                  inputMode="decimal"
                  value={regularHours}
                  onChange={(e) => setRegularHours(cleanNum(e.target.value))}
                  className="tactile-input tactile-input-peach w-full px-4 py-2 text-lg font-mono tabular-nums font-extrabold"
                />
              </div>
            </div>
          )}

          {/* Overtime Hours Grid */}
          <div className="pt-4 border-t-2 border-[var(--border-notebook)] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ot-w1" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.weekdayOt1)}
              </label>
              <input
                id="ot-w1"
                type="text"
                inputMode="decimal"
                value={weekdayOt1}
                onChange={(e) => setWeekdayOt1(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>

            <div>
              <label htmlFor="ot-w2" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.weekdayOt2)}
              </label>
              <input
                id="ot-w2"
                type="text"
                inputMode="decimal"
                value={weekdayOt2}
                onChange={(e) => setWeekdayOt2(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>

            <div>
              <label htmlFor="ot-r1" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.restOt1)}
              </label>
              <input
                id="ot-r1"
                type="text"
                inputMode="decimal"
                value={restOt1}
                onChange={(e) => setRestOt1(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>

            <div>
              <label htmlFor="ot-r2" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.restOt2)}
              </label>
              <input
                id="ot-r2"
                type="text"
                inputMode="decimal"
                value={restOt2}
                onChange={(e) => setRestOt2(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>

            <div>
              <label htmlFor="ot-r3" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.restOt3)}
              </label>
              <input
                id="ot-r3"
                type="text"
                inputMode="decimal"
                value={restOt3}
                onChange={(e) => setRestOt3(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>

            <div>
              <label htmlFor="ot-hol" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.holidayDays)}
              </label>
              <input
                id="ot-hol"
                type="text"
                inputMode="decimal"
                value={holidayDays}
                onChange={(e) => setHolidayDays(cleanNum(e.target.value))}
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>
          </div>

          {/* Deductions */}
          <div className="pt-4 border-t-2 border-[var(--border-notebook)] space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-bold cursor-pointer min-h-[42px]">
              <input
                type="checkbox"
                checked={includeInsurance}
                onChange={(e) => setIncludeInsurance(e.target.checked)}
                className="w-4 h-4 accent-[#FF8A80] rounded"
              />
              <span>{pick(LABELS.includeInsurance)}</span>
            </label>

            <div>
              <label htmlFor="ot-ded" className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                {pick(LABELS.extraDeduction)}
              </label>
              <input
                id="ot-ded"
                type="text"
                inputMode="decimal"
                value={otherDeduction}
                onChange={(e) => setOtherDeduction(cleanNum(e.target.value))}
                placeholder="0"
                className="tactile-input tactile-input-peach w-full px-3.5 py-2 text-base font-mono tabular-nums font-bold"
              />
            </div>
          </div>
        </div>

        {/* Right Result Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 bento-card-static overflow-hidden">
          <div className="bg-gradient-to-br from-[#FF8A80] to-[#FF9B71] dark:from-[#C7524A] dark:to-[#B8633E] text-[#2D3142] dark:text-white p-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{pick(LABELS.netPay)}</span>
            </div>
            <div className="mt-3.5 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 text-[#2D3142] dark:text-[#FAF5F0]">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-mono font-bold text-[var(--text-secondary)]">NT$</span>
                <span className="text-4xl sm:text-5xl font-mono font-extrabold tabular-nums">
                  {fmtMoney(calc.netTotal)}
                </span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-mono font-extrabold tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-[#FFD166] text-[#2D3142]">
                {pick(LABELS.hourlyChip)} NT$ {calc.baseHourly.toFixed(1)}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-black/25 text-[#2D3142] dark:text-white">
                {pick(LABELS.totalOtChip)} +NT$ {fmtMoney(calc.totalOvertime)}
              </span>
            </div>
          </div>

          <div className="p-5 space-y-4 text-sm">
            <div className="divide-y-2 divide-[var(--border-notebook)]">
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">{pick(LABELS.regularPayRow)}</span>
                <span className="font-mono tabular-nums font-bold shrink-0">NT$ {fmtMoney(calc.regularPay)}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">{pick(LABELS.weekdayOtRow)}</span>
                <span className="font-mono tabular-nums font-extrabold text-[#147D75] dark:text-[#5CD8CF] shrink-0">
                  +NT$ {fmtMoney(calc.w1Pay + calc.w2Pay)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">{pick(LABELS.restOtRow)}</span>
                <span className="font-mono tabular-nums font-extrabold text-[#147D75] dark:text-[#5CD8CF] shrink-0">
                  +NT$ {fmtMoney(calc.r1Pay + calc.r2Pay + calc.r3Pay)}
                </span>
              </div>
              {calc.holidayPay > 0 && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">{pick(LABELS.holidayOtRow)}</span>
                  <span className="font-mono tabular-nums font-extrabold text-[#147D75] dark:text-[#5CD8CF] shrink-0">
                    +NT$ {fmtMoney(calc.holidayPay)}
                  </span>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-2 font-extrabold">
                <span>{pick(LABELS.grossTotalRow)}</span>
                <span className="font-mono tabular-nums shrink-0">NT$ {fmtMoney(calc.grossTotal)}</span>
              </div>
              {includeInsurance && (
                <div className="py-2.5 flex justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    {pick(LABELS.insuranceRow)} (${fmtMoney(calc.estLaborIns)} + ${fmtMoney(calc.estHealthIns)})
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#D63240] dark:text-[#FF858E] shrink-0">
                    -NT$ {fmtMoney(calc.estLaborIns + calc.estHealthIns)}
                  </span>
                </div>
              )}
              {calc.extraDed > 0 && (
                <div className="py-2.5 flex justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>{pick(LABELS.extraDedRow)}</span>
                  <span className="font-mono tabular-nums font-bold text-[#D63240] dark:text-[#FF858E] shrink-0">
                    -NT$ {fmtMoney(calc.extraDed)}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopySummary}
                className={`tactile-btn w-full min-h-[48px] px-4 py-2.5 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
                  copied
                    ? 'bg-[#4ECDC4] text-[#173533]'
                    : 'bg-[#FF8A80] hover:bg-[#F87B70] text-[#2D3142]'
                }`}
              >
                {copied ? (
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

              <button
                type="button"
                onClick={handleOpenShareCard}
                className="tactile-btn w-full min-h-[48px] px-4 py-2.5 font-extrabold text-sm inline-flex items-center justify-center gap-2 bg-[#FFD166] hover:bg-[#F5C553] text-[#2D3142] cursor-pointer"
              >
                <ImageDown className="w-4 h-4" aria-hidden="true" />
                <span>{t('shareCardBtn')}</span>
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {pick(LABELS.noteText)}
            </p>
          </div>
        </div>
      </div>

      <ShareCardModal
        spec={shareSpec}
        fileName="taiwan-salary-overtime"
        onClose={() => setShareSpec(null)}
      />
    </section>
  );
};
