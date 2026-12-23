import { LocalizedText } from '../i18n/types';

export type HolidayYear = 2026 | 2027;

export interface TaiwanHolidayGroup {
  id: string;
  year: HolidayYear;
  /** Inclusive YYYY-MM-DD start */
  startDate: string;
  /** Inclusive YYYY-MM-DD end */
  endDate: string;
  days: number;
  isLongWeekend: boolean;
  name: LocalizedText;
  note: LocalizedText;
  /** Optional leave strategy e.g. 請 2 休 5 */
  leaveTip?: LocalizedText;
  /** Official red holiday dates (YYYY-MM-DD) within or matching this holiday */
  redDates: string[];
}

/**
 * Official Republic of China (Taiwan) DGPA Calendar Data:
 * - 115年 (2026): 120 total holidays, 0 make-up workdays, 9 long weekends
 * - 116年 (2027): 121 total holidays, 0 make-up workdays, 9 long weekends
 */
export const TAIWAN_HOLIDAYS: TaiwanHolidayGroup[] = [
  // ==================== 2026 (民國 115 年) ====================
  {
    id: '2026-new-year',
    year: 2026,
    startDate: '2026-01-01',
    endDate: '2026-01-01',
    days: 1,
    isLongWeekend: false,
    name: {
      'zh-TW': '元旦（開國紀念日）',
      en: "New Year's Day",
      vi: 'Tết Dương Lịch',
      id: 'Tahun Baru',
      tl: "New Year's Day",
      th: 'วันขึ้นปีใหม่',
    },
    note: {
      'zh-TW': '1/1（四）放假 1 天',
      en: 'Thu, Jan 1 (1 day off)',
      vi: 'Thứ 5, 1/1 (Nghỉ 1 ngày)',
      id: 'Kam, 1 Jan (Libur 1 hari)',
      tl: 'Huw, Ene 1 (1 araw)',
      th: 'พฤ. 1 ม.ค. (หยุด 1 วัน)',
    },
    leaveTip: {
      'zh-TW': '請 1/2（五）→ 請 1 休 4（1/1–1/4）',
      en: 'Take Jan 2 off → 4 days off (Jan 1–4)',
      vi: 'Nghỉ phép 2/1 → Nghỉ 4 ngày (1/1–4/1)',
      id: 'Cuti 2 Jan → Libur 4 hari (1–4 Jan)',
      tl: 'Leave sa Ene 2 → 4 na araw (Ene 1–4)',
      th: 'ลา 2 ม.ค. → หยุดยาว 4 วัน (1–4 ม.ค.)',
    },
    redDates: ['2026-01-01'],
  },
  {
    id: '2026-cny',
    year: 2026,
    startDate: '2026-02-14',
    endDate: '2026-02-22',
    days: 9,
    isLongWeekend: true,
    name: {
      'zh-TW': '農曆春節連假',
      en: 'Lunar New Year',
      vi: 'Tết Nguyên Đán',
      id: 'Tahun Baru Imlek',
      tl: 'Lunar New Year',
      th: 'วันตรุษจีน',
    },
    note: {
      'zh-TW': '2/14（六）～2/22（日）共 9 天（小年夜補假 2/20）',
      en: 'Feb 14 – Feb 22 · 9 consecutive days',
      vi: '14/2 – 22/2 · Nghỉ liên tiếp 9 ngày',
      id: '14 Feb – 22 Feb · Libur 9 hari berturut-turut',
      tl: 'Peb 14 – Peb 22 · 9 araw na bakasyon',
      th: '14 ก.พ. – 22 ก.พ. · หยุดยาว 9 วัน',
    },
    redDates: [
      '2026-02-14',
      '2026-02-15',
      '2026-02-16',
      '2026-02-17',
      '2026-02-18',
      '2026-02-19',
      '2026-02-20',
      '2026-02-21',
      '2026-02-22',
    ],
  },
  {
    id: '2026-228',
    year: 2026,
    startDate: '2026-02-27',
    endDate: '2026-03-01',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '和平紀念日（二二八連假）',
      en: '228 Peace Memorial Day',
      vi: 'Ngày Tưởng niệm Hòa bình 228',
      id: 'Hari Peringatan Perdamaian 228',
      tl: '228 Peace Memorial Day',
      th: 'วันรำลึกสันติภาพ 228',
    },
    note: {
      'zh-TW': '2/27（五）～3/1（日）共 3 天（2/27 補假）',
      en: 'Feb 27 – Mar 1 · 3 days (Feb 27 observed)',
      vi: '27/2 – 1/3 · 3 ngày (Nghỉ bù 27/2)',
      id: '27 Feb – 1 Mar · 3 hari (Cuti bersama 27 Feb)',
      tl: 'Peb 27 – Mar 1 · 3 araw',
      th: '27 ก.พ. – 1 มี.ค. · 3 วัน',
    },
    leaveTip: {
      'zh-TW': '接續春節請 2/23–2/26（4 天）→ 爽休 16 天！',
      en: 'Take Feb 23–26 (4 days) after LNY → 16 days total!',
      vi: 'Nghỉ phép 23–26/2 (4 ngày) → Nối liền Tết thành 16 ngày!',
      id: 'Cuti 23–26 Feb (4 hari) → Libur gabung Imlek 16 hari!',
      tl: 'Leave Peb 23–26 (4 araw) → 16 araw na bakasyon!',
      th: 'ลา 23–26 ก.พ. (4 วัน) → หยุดต่อเนื่อง 16 วัน!',
    },
    redDates: ['2026-02-27', '2026-02-28', '2026-03-01'],
  },
  {
    id: '2026-qingming',
    year: 2026,
    startDate: '2026-04-03',
    endDate: '2026-04-06',
    days: 4,
    isLongWeekend: true,
    name: {
      'zh-TW': '兒童節與清明節連假',
      en: "Children's & Tomb Sweeping Day",
      vi: 'Tết Thiếu nhi & Thanh Minh',
      id: 'Hari Anak & Qingming',
      tl: "Children's & Qingming Day",
      th: 'วันเด็กและวันเชงเม้ง',
    },
    note: {
      'zh-TW': '4/3（五）～4/6（一）共 4 天',
      en: 'Apr 3 – Apr 6 · 4 consecutive days',
      vi: '3/4 – 6/4 · Nghỉ liên tiếp 4 ngày',
      id: '3 Apr – 6 Apr · Libur 4 hari',
      tl: 'Abr 3 – Abr 6 · 4 araw',
      th: '3 เม.ย. – 6 เม.ย. · 4 วัน',
    },
    leaveTip: {
      'zh-TW': '請 4/7–4/10（4 天）→ 請 4 休 10（4/3–4/12）',
      en: 'Take Apr 7–10 (4 days) → 10 days off',
      vi: 'Nghỉ phép 7–10/4 (4 ngày) → Nghỉ 10 ngày',
      id: 'Cuti 7–10 Apr (4 hari) → Libur 10 hari',
      tl: 'Leave Abr 7–10 (4 araw) → 10 araw',
      th: 'ลา 7–10 เม.ย. (4 วัน) → หยุดยาว 10 วัน',
    },
    redDates: ['2026-04-03', '2026-04-04', '2026-04-05', '2026-04-06'],
  },
  {
    id: '2026-labor',
    year: 2026,
    startDate: '2026-05-01',
    endDate: '2026-05-03',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '勞動節連假',
      en: 'Labor Day',
      vi: 'Ngày Quốc tế Lao động',
      id: 'Hari Buruh',
      tl: 'Labor Day',
      th: 'วันแรงงานแห่งชาติ',
    },
    note: {
      'zh-TW': '5/1（五）～5/3（日）共 3 天',
      en: 'May 1 – May 3 · 3 days',
      vi: '1/5 – 3/5 · 3 ngày',
      id: '1 Mei – 3 Mei · 3 hari',
      tl: 'May 1 – May 3 · 3 araw',
      th: '1 พ.ค. – 3 พ.ค. · 3 วัน',
    },
    redDates: ['2026-05-01', '2026-05-02', '2026-05-03'],
  },
  {
    id: '2026-dragon-boat',
    year: 2026,
    startDate: '2026-06-19',
    endDate: '2026-06-21',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '端午節連假',
      en: 'Dragon Boat Festival',
      vi: 'Tết Đoan Ngọ',
      id: 'Festival Perahu Naga',
      tl: 'Dragon Boat Festival',
      th: 'เทศกาลไหว้บ๊ะจ่าง',
    },
    note: {
      'zh-TW': '6/19（五）～6/21（日）共 3 天',
      en: 'Jun 19 – Jun 21 · 3 days',
      vi: '19/6 – 21/6 · 3 ngày',
      id: '19 Jun – 21 Jun · 3 hari',
      tl: 'Hun 19 – Hun 21 · 3 araw',
      th: '19 มิ.ย. – 21 มิ.ย. · 3 วัน',
    },
    redDates: ['2026-06-19', '2026-06-20', '2026-06-21'],
  },
  {
    id: '2026-mid-autumn',
    year: 2026,
    startDate: '2026-09-25',
    endDate: '2026-09-28',
    days: 4,
    isLongWeekend: true,
    name: {
      'zh-TW': '中秋節與教師節連假',
      en: "Mid-Autumn & Teachers' Day",
      vi: 'Tết Trung Thu & Ngày Nhà giáo',
      id: 'Festival Musim Gugur & Hari Guru',
      tl: "Mid-Autumn & Teachers' Day",
      th: 'วันไหว้พระจันทร์และวันครู',
    },
    note: {
      'zh-TW': '9/25（五）～9/28（一）共 4 天',
      en: 'Sep 25 – Sep 28 · 4 consecutive days',
      vi: '25/9 – 28/9 · Nghỉ liên tiếp 4 ngày',
      id: '25 Sep – 28 Sep · Libur 4 hari',
      tl: 'Set 25 – Set 28 · 4 araw',
      th: '25 ก.ย. – 28 ก.ย. · 4 วัน',
    },
    redDates: ['2026-09-25', '2026-09-26', '2026-09-27', '2026-09-28'],
  },
  {
    id: '2026-national-day',
    year: 2026,
    startDate: '2026-10-09',
    endDate: '2026-10-11',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '國慶日連假',
      en: 'National Day (Double Ten)',
      vi: 'Ngày Quốc khánh Đài Loan (10/10)',
      id: 'Hari Nasional Taiwan (10/10)',
      tl: 'Taiwan National Day (10/10)',
      th: 'วันชาติไต้หวัน (10/10)',
    },
    note: {
      'zh-TW': '10/9（五）～10/11（日）共 3 天（10/9 補假）',
      en: 'Oct 9 – Oct 11 · 3 days (Oct 9 observed)',
      vi: '9/10 – 11/10 · 3 ngày',
      id: '9 Okt – 11 Okt · 3 hari',
      tl: 'Okt 9 – Okt 11 · 3 araw',
      th: '9 ต.ค. – 11 ต.ค. · 3 วัน',
    },
    redDates: ['2026-10-09', '2026-10-10', '2026-10-11'],
  },
  {
    id: '2026-retrocession',
    year: 2026,
    startDate: '2026-10-24',
    endDate: '2026-10-26',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '臺灣光復節連假',
      en: 'Taiwan Retrocession Day',
      vi: 'Ngày Quang phục Đài Loan',
      id: 'Hari Restorasi Taiwan',
      tl: 'Taiwan Retrocession Day',
      th: 'วันฟื้นฟูไต้หวัน',
    },
    note: {
      'zh-TW': '10/24（六）～10/26（一）共 3 天（10/26 補假）',
      en: 'Oct 24 – Oct 26 · 3 days (Oct 26 observed)',
      vi: '24/10 – 26/10 · 3 ngày',
      id: '24 Okt – 26 Okt · 3 hari',
      tl: 'Okt 24 – Okt 26 · 3 araw',
      th: '24 ต.ค. – 26 ต.ค. · 3 วัน',
    },
    redDates: ['2026-10-24', '2026-10-25', '2026-10-26'],
  },
  {
    id: '2026-constitution',
    year: 2026,
    startDate: '2026-12-25',
    endDate: '2026-12-27',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '行憲紀念日（聖誕連假）',
      en: 'Constitution Day / Christmas',
      vi: 'Ngày Hiến pháp / Giáng Sinh',
      id: 'Hari Konstitusi / Natal',
      tl: 'Constitution Day / Pasko',
      th: 'วันรัฐธรรมนูญ / คริสต์มาส',
    },
    note: {
      'zh-TW': '12/25（五）～12/27（日）共 3 天',
      en: 'Dec 25 – Dec 27 · 3 days',
      vi: '25/12 – 27/12 · 3 ngày',
      id: '25 Des – 27 Des · 3 hari',
      tl: 'Dis 25 – Dis 27 · 3 araw',
      th: '25 ธ.ค. – 27 ธ.ค. · 3 วัน',
    },
    leaveTip: {
      'zh-TW': '請 12/28–12/31（4 天）→ 跨 2027 元旦連休 10 天！',
      en: 'Take Dec 28–31 (4 days) → 10 days into 2027!',
      vi: 'Nghỉ phép 28–31/12 (4 ngày) → Nghỉ 10 ngày đón 2027!',
      id: 'Cuti 28–31 Des (4 hari) → Libur 10 hari Tahun Baru!',
      tl: 'Leave Dis 28–31 (4 araw) → 10 araw hanggang 2027!',
      th: 'ลา 28–31 ธ.ค. (4 วัน) → หยุดยาวข้ามปี 10 วัน!',
    },
    redDates: ['2026-12-25', '2026-12-26', '2026-12-27'],
  },

  // ==================== 2027 (民國 116 年) ====================
  {
    id: '2027-new-year',
    year: 2027,
    startDate: '2027-01-01',
    endDate: '2027-01-03',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '元旦連假',
      en: "New Year's Day",
      vi: 'Tết Dương Lịch',
      id: 'Tahun Baru',
      tl: "New Year's Day",
      th: 'วันขึ้นปีใหม่',
    },
    note: {
      'zh-TW': '1/1（五）～1/3（日）共 3 天',
      en: 'Jan 1 – Jan 3 · 3 days',
      vi: '1/1 – 3/1 · 3 ngày',
      id: '1 Jan – 3 Jan · 3 hari',
      tl: 'Ene 1 – Ene 3 · 3 araw',
      th: '1 ม.ค. – 3 ม.ค. · 3 วัน',
    },
    redDates: ['2027-01-01', '2027-01-02', '2027-01-03'],
  },
  {
    id: '2027-cny',
    year: 2027,
    startDate: '2027-02-04',
    endDate: '2027-02-10',
    days: 7,
    isLongWeekend: true,
    name: {
      'zh-TW': '農曆春節連假',
      en: 'Lunar New Year',
      vi: 'Tết Nguyên Đán',
      id: 'Tahun Baru Imlek',
      tl: 'Lunar New Year',
      th: 'วันตรุษจีน',
    },
    note: {
      'zh-TW': '2/4（四）～2/10（三）共 7 天（除夕 2/5）',
      en: 'Feb 4 – Feb 10 · 7 consecutive days',
      vi: '4/2 – 10/2 · Nghỉ liên tiếp 7 ngày',
      id: '4 Feb – 10 Feb · Libur 7 hari',
      tl: 'Peb 4 – Peb 10 · 7 araw',
      th: '4 ก.พ. – 10 ก.พ. · 7 วัน',
    },
    leaveTip: {
      'zh-TW': '請 2/11–2/12（2 天）→ 請 2 休 11（2/4–2/14）！',
      en: 'Take Feb 11–12 (2 days) → 11 days off (Feb 4–14)!',
      vi: 'Nghỉ phép 11–12/2 (2 ngày) → Nghỉ 11 ngày!',
      id: 'Cuti 11–12 Feb (2 hari) → Libur 11 hari!',
      tl: 'Leave Peb 11–12 (2 araw) → 11 araw na bakasyon!',
      th: 'ลา 11–12 ก.พ. (2 วัน) → หยุดยาว 11 วัน!',
    },
    redDates: [
      '2027-02-04',
      '2027-02-05',
      '2027-02-06',
      '2027-02-07',
      '2027-02-08',
      '2027-02-09',
      '2027-02-10',
    ],
  },
  {
    id: '2027-228',
    year: 2027,
    startDate: '2027-02-27',
    endDate: '2027-03-01',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '和平紀念日（二二八連假）',
      en: '228 Peace Memorial Day',
      vi: 'Ngày Tưởng niệm Hòa bình 228',
      id: 'Hari Peringatan 228',
      tl: '228 Peace Memorial Day',
      th: 'วันรำลึกสันติภาพ 228',
    },
    note: {
      'zh-TW': '2/27（六）～3/1（一）共 3 天（3/1 補假）',
      en: 'Feb 27 – Mar 1 · 3 days (Mar 1 observed)',
      vi: '27/2 – 1/3 · 3 ngày',
      id: '27 Feb – 1 Mar · 3 hari',
      tl: 'Peb 27 – Mar 1 · 3 araw',
      th: '27 ก.พ. – 1 มี.ค. · 3 วัน',
    },
    redDates: ['2027-02-27', '2027-02-28', '2027-03-01'],
  },
  {
    id: '2027-qingming',
    year: 2027,
    startDate: '2027-04-03',
    endDate: '2027-04-06',
    days: 4,
    isLongWeekend: true,
    name: {
      'zh-TW': '兒童節與清明節連假',
      en: "Children's & Tomb Sweeping Day",
      vi: 'Tết Thiếu nhi & Thanh Minh',
      id: 'Hari Anak & Qingming',
      tl: "Children's & Qingming Day",
      th: 'วันเด็กและวันเชงเม้ง',
    },
    note: {
      'zh-TW': '4/3（六）～4/6（二）共 4 天（4/6 補假）',
      en: 'Apr 3 – Apr 6 · 4 days (Apr 6 observed)',
      vi: '3/4 – 6/4 · 4 ngày',
      id: '3 Apr – 6 Apr · 4 hari',
      tl: 'Abr 3 – Abr 6 · 4 araw',
      th: '3 เม.ย. – 6 เม.ย. · 4 วัน',
    },
    leaveTip: {
      'zh-TW': '請 4/7–4/9（3 天）→ 請 3 休 9（4/3–4/11）',
      en: 'Take Apr 7–9 (3 days) → 9 days off',
      vi: 'Nghỉ phép 7–9/4 (3 ngày) → Nghỉ 9 ngày',
      id: 'Cuti 7–9 Apr (3 hari) → Libur 9 hari',
      tl: 'Leave Abr 7–9 (3 araw) → 9 araw',
      th: 'ลา 7–9 เม.ย. (3 วัน) → หยุดยาว 9 วัน',
    },
    redDates: ['2027-04-03', '2027-04-04', '2027-04-05', '2027-04-06'],
  },
  {
    id: '2027-labor',
    year: 2027,
    startDate: '2027-04-30',
    endDate: '2027-05-02',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '勞動節連假',
      en: 'Labor Day',
      vi: 'Ngày Quốc tế Lao động',
      id: 'Hari Buruh',
      tl: 'Labor Day',
      th: 'วันแรงงานแห่งชาติ',
    },
    note: {
      'zh-TW': '4/30（五）～5/2（日）共 3 天（4/30 補假）',
      en: 'Apr 30 – May 2 · 3 days (Apr 30 observed)',
      vi: '30/4 – 2/5 · 3 ngày',
      id: '30 Apr – 2 Mei · 3 hari',
      tl: 'Abr 30 – May 2 · 3 araw',
      th: '30 เม.ย. – 2 พ.ค. · 3 วัน',
    },
    redDates: ['2027-04-30', '2027-05-01', '2027-05-02'],
  },
  {
    id: '2027-dragon-boat',
    year: 2027,
    startDate: '2027-06-09',
    endDate: '2027-06-09',
    days: 1,
    isLongWeekend: false,
    name: {
      'zh-TW': '端午節',
      en: 'Dragon Boat Festival',
      vi: 'Tết Đoan Ngọ',
      id: 'Festival Perahu Naga',
      tl: 'Dragon Boat Festival',
      th: 'เทศกาลไหว้บ๊ะจ่าง',
    },
    note: {
      'zh-TW': '6/9（三）放假 1 天',
      en: 'Wed, Jun 9 · 1 day off',
      vi: 'Thứ 4, 9/6 · Nghỉ 1 ngày',
      id: 'Rab, 9 Jun · Libur 1 hari',
      tl: 'Miy, Hun 9 · 1 araw',
      th: 'พ. 9 มิ.ย. · หยุด 1 วัน',
    },
    leaveTip: {
      'zh-TW': '請 6/10–6/11（2 天）→ 請 2 休 5（6/9–6/13）',
      en: 'Take Jun 10–11 (2 days) → 5 days off',
      vi: 'Nghỉ phép 10–11/6 (2 ngày) → Nghỉ 5 ngày',
      id: 'Cuti 10–11 Jun (2 hari) → Libur 5 hari',
      tl: 'Leave Hun 10–11 (2 araw) → 5 araw',
      th: 'ลา 10–11 มิ.ย. (2 วัน) → หยุด 5 วัน',
    },
    redDates: ['2027-06-09'],
  },
  {
    id: '2027-mid-autumn',
    year: 2027,
    startDate: '2027-09-15',
    endDate: '2027-09-15',
    days: 1,
    isLongWeekend: false,
    name: {
      'zh-TW': '中秋節',
      en: 'Mid-Autumn Festival',
      vi: 'Tết Trung Thu',
      id: 'Festival Musim Gugur',
      tl: 'Mid-Autumn Festival',
      th: 'วันไหว้พระจันทร์',
    },
    note: {
      'zh-TW': '9/15（三）放假 1 天',
      en: 'Wed, Sep 15 · 1 day off',
      vi: 'Thứ 4, 15/9 · Nghỉ 1 ngày',
      id: 'Rab, 15 Sep · Libur 1 hari',
      tl: 'Miy, Set 15 · 1 araw',
      th: 'พ. 15 ก.ย. · หยุด 1 วัน',
    },
    leaveTip: {
      'zh-TW': '請 9/16–9/17（2 天）→ 請 2 休 5（9/15–9/19）',
      en: 'Take Sep 16–17 (2 days) → 5 days off',
      vi: 'Nghỉ phép 16–17/9 (2 ngày) → Nghỉ 5 ngày',
      id: 'Cuti 16–17 Sep (2 hari) → Libur 5 hari',
      tl: 'Leave Set 16–17 (2 araw) → 5 araw',
      th: 'ลา 16–17 ก.ย. (2 วัน) → หยุด 5 วัน',
    },
    redDates: ['2027-09-15'],
  },
  {
    id: '2027-teachers',
    year: 2027,
    startDate: '2027-09-28',
    endDate: '2027-09-28',
    days: 1,
    isLongWeekend: false,
    name: {
      'zh-TW': '教師節',
      en: "Teachers' Day",
      vi: 'Ngày Nhà giáo',
      id: 'Hari Guru',
      tl: "Teachers' Day",
      th: 'วันครูไต้หวัน',
    },
    note: {
      'zh-TW': '9/28（二）放假 1 天',
      en: 'Tue, Sep 28 · 1 day off',
      vi: 'Thứ 3, 28/9 · Nghỉ 1 ngày',
      id: 'Sel, 28 Sep · Libur 1 hari',
      tl: 'Mar, Set 28 · 1 araw',
      th: 'อ. 28 ก.ย. · หยุด 1 วัน',
    },
    leaveTip: {
      'zh-TW': '請 9/27（一）→ 請 1 休 4（9/25–9/28）',
      en: 'Take Sep 27 (1 day) → 4 days off',
      vi: 'Nghỉ phép 27/9 (1 ngày) → Nghỉ 4 ngày',
      id: 'Cuti 27 Sep (1 hari) → Libur 4 hari',
      tl: 'Leave Set 27 (1 araw) → 4 araw',
      th: 'ลา 27 ก.ย. (1 วัน) → หยุด 4 วัน',
    },
    redDates: ['2027-09-28'],
  },
  {
    id: '2027-national-day',
    year: 2027,
    startDate: '2027-10-09',
    endDate: '2027-10-11',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '國慶日連假',
      en: 'National Day (Double Ten)',
      vi: 'Ngày Quốc khánh Đài Loan (10/10)',
      id: 'Hari Nasional Taiwan (10/10)',
      tl: 'Taiwan National Day (10/10)',
      th: 'วันชาติไต้หวัน (10/10)',
    },
    note: {
      'zh-TW': '10/9（六）～10/11（一）共 3 天（10/11 補假）',
      en: 'Oct 9 – Oct 11 · 3 days (Oct 11 observed)',
      vi: '9/10 – 11/10 · 3 ngày',
      id: '9 Okt – 11 Okt · 3 hari',
      tl: 'Okt 9 – Okt 11 · 3 araw',
      th: '9 ต.ค. – 11 ต.ค. · 3 วัน',
    },
    redDates: ['2027-10-09', '2027-10-10', '2027-10-11'],
  },
  {
    id: '2027-retrocession',
    year: 2027,
    startDate: '2027-10-23',
    endDate: '2027-10-25',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '臺灣光復節連假',
      en: 'Taiwan Retrocession Day',
      vi: 'Ngày Quang phục Đài Loan',
      id: 'Hari Restorasi Taiwan',
      tl: 'Taiwan Retrocession Day',
      th: 'วันฟื้นฟูไต้หวัน',
    },
    note: {
      'zh-TW': '10/23（六）～10/25（一）共 3 天',
      en: 'Oct 23 – Oct 25 · 3 days',
      vi: '23/10 – 25/10 · 3 ngày',
      id: '23 Okt – 25 Okt · 3 hari',
      tl: 'Okt 23 – Okt 25 · 3 araw',
      th: '23 ต.ค. – 25 ต.ค. · 3 วัน',
    },
    redDates: ['2027-10-23', '2027-10-24', '2027-10-25'],
  },
  {
    id: '2027-constitution',
    year: 2027,
    startDate: '2027-12-24',
    endDate: '2027-12-26',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '行憲紀念日（聖誕連假）',
      en: 'Constitution Day / Christmas',
      vi: 'Ngày Hiến pháp / Giáng Sinh',
      id: 'Hari Konstitusi / Natal',
      tl: 'Constitution Day / Pasko',
      th: 'วันรัฐธรรมนูญ / คริสต์มาส',
    },
    note: {
      'zh-TW': '12/24（五）～12/26（日）共 3 天（12/24 補假）',
      en: 'Dec 24 – Dec 26 · 3 days (Dec 24 observed)',
      vi: '24/12 – 26/12 · 3 ngày',
      id: '24 Des – 26 Des · 3 hari',
      tl: 'Dis 24 – Dis 26 · 3 araw',
      th: '24 ธ.ค. – 26 ธ.ค. · 3 วัน',
    },
    redDates: ['2027-12-24', '2027-12-25', '2027-12-26'],
  },
  {
    id: '2027-newyear-eve',
    year: 2027,
    startDate: '2027-12-31',
    endDate: '2028-01-02',
    days: 3,
    isLongWeekend: true,
    name: {
      'zh-TW': '2028 跨年元旦連假',
      en: '2028 New Year Long Weekend',
      vi: 'Nghỉ lễ Tết Dương lịch 2028',
      id: 'Libur Tahun Baru 2028',
      tl: '2028 New Year Long Weekend',
      th: 'วันหยุดปีใหม่ 2028',
    },
    note: {
      'zh-TW': '12/31（五）～2028/1/2（日）共 3 天（12/31 補假）',
      en: 'Dec 31 – Jan 2, 2028 · 3 days',
      vi: '31/12 – 2/1/2028 · 3 ngày',
      id: '31 Des – 2 Jan 2028 · 3 hari',
      tl: 'Dis 31 – Ene 2, 2028 · 3 araw',
      th: '31 ธ.ค. – 2 ม.ค. 2028 · 3 วัน',
    },
    leaveTip: {
      'zh-TW': '請 12/27–12/30（4 天）→ 聖誕＋跨年連休 10 天！',
      en: 'Take Dec 27–30 (4 days) → 10 days off!',
      vi: 'Nghỉ phép 27–30/12 (4 ngày) → Nghỉ 10 ngày!',
      id: 'Cuti 27–30 Des (4 hari) → Libur 10 hari!',
      tl: 'Leave Dis 27–30 (4 araw) → 10 araw!',
      th: 'ลา 27–30 ธ.ค. (4 วัน) → หยุดยาว 10 วัน!',
    },
    redDates: ['2027-12-31'],
  },
];

/**
 * Taiwan Labor Standards Act Article 38 Annual Leave (特別休假)
 */
export function calculateTaiwanAnnualLeave(hireDateIso: string, refDate = new Date()): {
  yearsWorked: number;
  monthsWorked: number;
  statutoryDays: number;
  nextMilestoneDays: number | null;
} {
  if (!hireDateIso) {
    return { yearsWorked: 0, monthsWorked: 0, statutoryDays: 0, nextMilestoneDays: 3 };
  }
  const hire = new Date(`${hireDateIso}T00:00:00`);
  if (Number.isNaN(hire.getTime()) || hire > refDate) {
    return { yearsWorked: 0, monthsWorked: 0, statutoryDays: 0, nextMilestoneDays: 3 };
  }

  let years = refDate.getFullYear() - hire.getFullYear();
  let months = refDate.getMonth() - hire.getMonth();
  if (refDate.getDate() < hire.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalMonths = Math.max(0, years * 12 + months);

  let statutoryDays = 0;
  let nextMilestoneDays: number | null = 3;

  if (totalMonths < 6) {
    statutoryDays = 0;
    nextMilestoneDays = 3;
  } else if (years < 1) {
    statutoryDays = 3;
    nextMilestoneDays = 7;
  } else if (years < 2) {
    statutoryDays = 7;
    nextMilestoneDays = 10;
  } else if (years < 3) {
    statutoryDays = 10;
    nextMilestoneDays = 14;
  } else if (years < 5) {
    statutoryDays = 14;
    nextMilestoneDays = 15;
  } else if (years < 10) {
    statutoryDays = 15;
    nextMilestoneDays = 16;
  } else {
    // 10+ years: 15 + (years - 9), capped at 30 days
    statutoryDays = Math.min(30, 15 + (years - 9));
    nextMilestoneDays = statutoryDays < 30 ? statutoryDays + 1 : null;
  }

  return {
    yearsWorked: Math.max(0, years),
    monthsWorked: Math.max(0, months),
    statutoryDays,
    nextMilestoneDays,
  };
}
