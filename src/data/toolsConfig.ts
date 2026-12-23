export type ToolCategory = 'finance' | 'life' | 'safety';
export type ToolColorTheme = 'finance' | 'utility' | 'watermark' | 'emergency';

export type ViewId =
  | 'home'
  | 'favorites'
  | 'bill-splitter'
  | 'ecommerce-compare'
  | 'bank-codes'
  | 'taiwan-converter'
  | 'salary-overtime'
  | 'rent-electricity'
  | 'currency-remit'
  | 'invoice-barcode'
  | 'holiday-calendar'
  | 'emergency-cards'
  | 'id-watermark'
  | 'direct-message';

export type ToolId = Exclude<ViewId, 'home' | 'favorites'>;

export interface ToolMeta {
  id: ToolId;
  category: ToolCategory;
  colorTheme: ToolColorTheme;
  emoji: string;
  bentoSpan: 'wide' | 'normal';
  shortKey: string;
  fullKey: string;
  descKey: string;
  searchKeywords: string;
  iconName:
    | 'receipt'
    | 'shopping-bag'
    | 'landmark'
    | 'arrow-left-right'
    | 'briefcase'
    | 'zap'
    | 'coins'
    | 'scan-barcode'
    | 'calendar-days'
    | 'shield-alert'
    | 'file-lock'
    | 'message-circle';
}

export const TOOL_COLOR_PALETTE: Record<
  ToolColorTheme,
  {
    badgeBg: string;
    badgeText: string;
    tagBg: string;
    tagText: string;
    activeNavBg: string;
    activeNavText: string;
    accentHex: string;
    labelKey: string;
  }
> = {
  finance: {
    badgeBg: 'bg-[#FFF0EE] dark:bg-[#3D2523]',
    badgeText: 'text-[#E05A4F] dark:text-[#FF9E96]',
    tagBg: 'bg-[#FFF8E1] dark:bg-[#3A301B]',
    tagText: 'text-[#9A6700] dark:text-[#FFD97D]',
    activeNavBg: 'bg-[#FF8A80] dark:bg-[#E06A60]',
    activeNavText: 'text-[#2D3142] dark:text-white',
    accentHex: '#FF8A80',
    labelKey: 'colorCatFinance',
  },
  utility: {
    badgeBg: 'bg-[#E9FAF8] dark:bg-[#1B3634]',
    badgeText: 'text-[#147D75] dark:text-[#5CD8CF]',
    tagBg: 'bg-[#EAF7FD] dark:bg-[#1C313D]',
    tagText: 'text-[#1877A8] dark:text-[#74CDF2]',
    activeNavBg: 'bg-[#4ECDC4] dark:bg-[#2CA9A0]',
    activeNavText: 'text-[#1E3534] dark:text-white',
    accentHex: '#4ECDC4',
    labelKey: 'colorCatUtility',
  },
  watermark: {
    badgeBg: 'bg-[#F3EEFD] dark:bg-[#2D2542]',
    badgeText: 'text-[#6D4BC9] dark:text-[#C5B2F5]',
    tagBg: 'bg-[#F3EEFD] dark:bg-[#2D2542]',
    tagText: 'text-[#5E40B8] dark:text-[#CCB9F7]',
    activeNavBg: 'bg-[#A084E8] dark:bg-[#8264D2]',
    activeNavText: 'text-white',
    accentHex: '#A084E8',
    labelKey: 'colorCatSafety',
  },
  emergency: {
    badgeBg: 'bg-[#FFECEE] dark:bg-[#3E2125]',
    badgeText: 'text-[#D63240] dark:text-[#FF858E]',
    tagBg: 'bg-[#FFECEE] dark:bg-[#3E2125]',
    tagText: 'text-[#C62834] dark:text-[#FFA0A6]',
    activeNavBg: 'bg-[#FF5964] dark:bg-[#E0434E]',
    activeNavText: 'text-white',
    accentHex: '#FF5964',
    labelKey: 'colorCatSafety',
  },
};

export const TOOL_CATALOG: ToolMeta[] = [
  // 1. 算錢理財類（蜜桃珊瑚粉 #FF8A80 + 奶油杏黃 #FFD166）
  {
    id: 'bill-splitter',
    category: 'finance',
    colorTheme: 'finance',
    emoji: '🧾',
    bentoSpan: 'wide',
    shortKey: 'tool_billSplitter_short',
    fullKey: 'tool_billSplitter_full',
    descKey: 'tool_billSplitter_desc',
    searchKeywords: '分帳 聚餐 團購 LINE Pay QR 轉帳 split bill chia tien patungan hati หาร',
    iconName: 'receipt',
  },
  {
    id: 'ecommerce-compare',
    category: 'finance',
    colorTheme: 'finance',
    emoji: '🛍️',
    bentoSpan: 'normal',
    shortKey: 'tool_ecommerce_short',
    fullKey: 'tool_ecommerce_full',
    descKey: 'tool_ecommerce_desc',
    searchKeywords: '蝦皮 momo 酷澎 網購 比價 折價券 shopee coupang discount',
    iconName: 'shopping-bag',
  },
  {
    id: 'salary-overtime',
    category: 'life',
    colorTheme: 'finance',
    emoji: '💰',
    bentoSpan: 'normal',
    shortKey: 'tool_salary_short',
    fullKey: 'tool_salary_full',
    descKey: 'tool_salary_desc',
    searchKeywords: '薪資 加班費 勞基法 基本工資 1.34 1.67 salary overtime luong tang ca gaji lembur sahod ot',
    iconName: 'briefcase',
  },
  {
    id: 'rent-electricity',
    category: 'life',
    colorTheme: 'finance',
    emoji: '⚡',
    bentoSpan: 'normal',
    shortKey: 'tool_electricity_short',
    fullKey: 'tool_electricity_full',
    descKey: 'tool_electricity_desc',
    searchKeywords: '電費 租屋 台電 夏月 一度電 級距 electricity taipower rent tien dien listrik kuryente ค่าไฟ',
    iconName: 'zap',
  },
  {
    id: 'currency-remit',
    category: 'finance',
    colorTheme: 'finance',
    emoji: '💱',
    bentoSpan: 'normal',
    shortKey: 'tool_currency_short',
    fullKey: 'tool_currency_full',
    descKey: 'tool_currency_desc',
    searchKeywords: '匯率 匯款 台幣 越盾 印尼盾 菲披索 泰銖 日幣 美金 vnd idr php thb jpy usd krw remittance exchange rate ty gia kurs palitan อัตราแลกเปลี่ยน',
    iconName: 'coins',
  },
  // 2. 查詢與通訊類（薄荷蘇打綠 #4ECDC4 + 晴空馬卡龍藍 #5BC0EB）
  {
    id: 'taiwan-converter',
    category: 'life',
    colorTheme: 'utility',
    emoji: '⚖️',
    bentoSpan: 'wide',
    shortKey: 'tool_converter_short',
    fullKey: 'tool_converter_full',
    descKey: 'tool_converter_desc',
    searchKeywords: '台斤 坪 民國年 幾折 換算 公斤 公克 溫度 量米杯 jin ping roc year discount convert',
    iconName: 'arrow-left-right',
  },
  {
    id: 'invoice-barcode',
    category: 'life',
    colorTheme: 'utility',
    emoji: '🧾',
    bentoSpan: 'normal',
    shortKey: 'tool_invoice_short',
    fullKey: 'tool_invoice_full',
    descKey: 'tool_invoice_desc',
    searchKeywords: '發票 載具 條碼 雲端發票 愛心碼 7-11 掃碼 invoice carrier barcode receipt hoa don struk resibo ใบเสร็จ',
    iconName: 'scan-barcode',
  },
  {
    id: 'holiday-calendar',
    category: 'life',
    colorTheme: 'utility',
    emoji: '📅',
    bentoSpan: 'normal',
    shortKey: 'tool_holiday_short',
    fullKey: 'tool_holiday_full',
    descKey: 'tool_holiday_desc',
    searchKeywords: '國定假日 連假 行事曆 春節 清明 端午 中秋 國慶 特休 請假 2026 2027 holiday calendar leave ngay le hari libur วันหยุด',
    iconName: 'calendar-days',
  },
  {
    id: 'bank-codes',
    category: 'finance',
    colorTheme: 'utility',
    emoji: '🏦',
    bentoSpan: 'normal',
    shortKey: 'tool_bankCodes_short',
    fullKey: 'tool_bankCodes_full',
    descKey: 'tool_bankCodes_desc',
    searchKeywords: '銀行代碼 郵局 700 822 013 匯款 手續費 bank code remittance chuyen tien kirim uang',
    iconName: 'landmark',
  },
  {
    id: 'direct-message',
    category: 'safety',
    colorTheme: 'utility',
    emoji: '💬',
    bentoSpan: 'normal',
    shortKey: 'tool_directMessage_short',
    fullKey: 'tool_directMessage_full',
    descKey: 'tool_directMessage_desc',
    searchKeywords: '免加好友 WhatsApp LINE 886 傳訊 範本 direct message chat',
    iconName: 'message-circle',
  },
  // 3. 安全與緊急類（薰衣草紫 #A084E8 + 草莓紅 #FF5964）
  {
    id: 'emergency-cards',
    category: 'safety',
    colorTheme: 'emergency',
    emoji: '🆘',
    bentoSpan: 'wide',
    shortKey: 'tool_emergency_short',
    fullKey: 'tool_emergency_full',
    descKey: 'tool_emergency_desc',
    searchKeywords: '110 119 1955 1990 165 急難 求助 大字卡 清真 不吃豬 看病 超商 手搖飲 emergency halal sos',
    iconName: 'shield-alert',
  },
  {
    id: 'id-watermark',
    category: 'safety',
    colorTheme: 'watermark',
    emoji: '🛡️',
    bentoSpan: 'normal',
    shortKey: 'tool_watermark_short',
    fullKey: 'tool_watermark_full',
    descKey: 'tool_watermark_desc',
    searchKeywords: '浮水印 身分證 居留證 ARC 護照 存摺 隱私 watermark id passport',
    iconName: 'file-lock',
  },
];

export const TOOL_CATEGORIES: { id: ToolCategory; titleKey: string }[] = [
  { id: 'finance', titleKey: 'catFinance' },
  { id: 'life', titleKey: 'catLife' },
  { id: 'safety', titleKey: 'catSafety' },
];

export interface BankOption {
  code: string;
  label: string;
  displayText: string;
}

export const TAIWAN_PAYMENT_OPTIONS: BankOption[] = [
  { code: '822', label: '822 中國信託商業銀行 (CTBC)', displayText: '822 中國信託' },
  { code: '013', label: '013 國泰世華銀行 (Cathay)', displayText: '013 國泰世華' },
  { code: '808', label: '808 玉山商業銀行 (E.SUN)', displayText: '808 玉山銀行' },
  { code: '812', label: '812 台新國際商業銀行 (Taishin)', displayText: '812 台新銀行' },
  { code: '004', label: '004 台灣銀行 (Bank of Taiwan)', displayText: '004 台灣銀行' },
  { code: '012', label: '012 台北富邦銀行 (Fubon)', displayText: '012 台北富邦' },
  { code: '700', label: '700 中華郵政 (Chunghwa Post)', displayText: '700 中華郵政' },
  { code: '007', label: '007 第一銀行 (First Bank)', displayText: '007 第一銀行' },
  { code: '008', label: '008 華南銀行 (Hua Nan)', displayText: '008 華南銀行' },
  { code: '009', label: '009 彰化銀行 (Chang Hwa)', displayText: '009 彰化銀行' },
  { code: '017', label: '017 兆豐國際商業銀行 (Mega)', displayText: '017 兆豐銀行' },
  { code: '807', label: '807 永豐商業銀行 (SinoPac)', displayText: '807 永豐銀行' },
  { code: '810', label: '810 星展銀行 (DBS Taiwan)', displayText: '810 星展銀行' },
  { code: '823', label: '823 將來銀行 (NEXT Bank)', displayText: '823 將來銀行' },
  { code: '824', label: '824 連線銀行 (LINE Bank)', displayText: '824 LINE Bank' },
  { code: 'LINEPAY', label: 'LINE Pay / iPASS MONEY', displayText: 'LINE Pay / iPASS MONEY' },
  { code: 'JKOPAY', label: '街口支付 (JKOPAY)', displayText: '街口支付' },
  { code: 'TWPAY', label: '台灣 Pay (Taiwan Pay)', displayText: '台灣 Pay' },
  { code: 'CASH', label: '現金面交 (Cash)', displayText: '現金面交' },
  { code: 'OTHER', label: '其他自訂方式 (Other)', displayText: '其他方式' },
];

export interface AffiliateCardItem {
  id: string;
  category: string;
  title: string;
  description: string;
  ctaText: string;
  href: string;
}

export const FEATURED_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'promo-card-a',
    category: '訂餐必備',
    title: '2026 外送與餐飲高回饋信用卡推薦',
    description:
      '幫同事訂飲料、聚餐刷卡先墊錢，選對神卡最高享 5%～10% 現金回饋，每次揪團都在幫自己加薪！',
    ctaText: '查看最新高回饋神卡清單 →',
    href: '#affiliate-dining-card',
  },
  {
    id: 'promo-card-b',
    category: '分帳神隊友',
    title: '每月 30 次跨行轉帳免手續費數位帳戶',
    description:
      '收款、轉帳給朋友不想被扣 15 元手續費？開立高利活存數位帳戶，活存利率最高 3% 起，轉帳全免手續費。',
    ctaText: '立即免費開戶領新戶禮 →',
    href: '#affiliate-digital-bank',
  },
];

export const DM_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'dm-promo-a',
    category: '隱私防護',
    title: '常連公共 Wi-Fi 或傳送敏感聯絡資訊？上網加密必備',
    description:
      '使用無日誌加密 VPN 保護手機連線與個人隱私，避免在咖啡廳、餐廳連網路時遭駭客竊取資料。',
    ctaText: '領取限時 7 折資安防護方案 →',
    href: '#affiliate-vpn-security',
  },
  {
    id: 'dm-promo-b',
    category: '網拍出貨神器',
    title: '蝦皮/賣貨便賣家熱銷：自黏破壞袋、防撞氣泡紙批發價',
    description: '面交或寄件必備超值包材組合，銅板價輕鬆提升買家評價。',
    ctaText: '前往蝦皮查看熱銷包材優惠 →',
    href: '#affiliate-packing-supplies',
  },
];

export const CONVERTER_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'conv-promo-a',
    category: '居家與下廚必備',
    title: '0.1g 高精準度防水電子秤（支援台斤／公克一鍵切換）',
    description:
      '菜市場買水果核對重量、在家料理抓比例都超準，輕薄防水好收納。',
    ctaText: '看蝦皮熱銷破萬款電子秤 →',
    href: '#affiliate-kitchen-scale',
  },
  {
    id: 'conv-promo-b',
    category: '租屋省電好物',
    title: '租屋族神器：一級能效變頻除濕機與節能循環扇優惠',
    description:
      '台灣濕熱租屋處必備！選對一級能效省電家電，夏天開冷氣搭配循環扇電費直接省一半。',
    ctaText: '比較省電家電最新優惠 →',
    href: '#affiliate-energy-saver',
  },
];

export const ECOMMERCE_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'ecom-promo-shopee',
    category: '蝦皮購物',
    title: '蝦皮購物・今日免運券與商城 85 折券現領現用',
    description: '先領券再下單，滿額直接折抵再疊加蝦幣回饋。',
    ctaText: '前往蝦皮領券結帳 →',
    href: '#affiliate-shopee-voucher',
  },
  {
    id: 'ecom-promo-momo',
    category: 'momo 購物網',
    title: 'momo 購物網・家電美妝折價券與 mo 幣回饋專區',
    description: '每日簽到與品牌日折價券，快速到貨最划算。',
    ctaText: '前往 momo 領取折價券 →',
    href: '#affiliate-momo-voucher',
  },
  {
    id: 'ecom-promo-card',
    category: '網購高回饋信用卡',
    title: '網購族必備！指定電商最高 6% 現金回饋信用卡總整理',
    description: '綁定指定行動支付或網購平台結帳，輕鬆放大每筆消費回饋。',
    ctaText: '查看網購神卡攻略 →',
    href: '#affiliate-ecommerce-card',
  },
];

export const WATERMARK_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'watermark-promo-a',
    category: '數位安全',
    title: '預防網路釣魚與個資外洩：全球首選加密 VPN 服務',
    description:
      '在外面申辦業務、連公共網路傳送檔案時自動阻擋惡意網站與追蹤器，給手機與電腦雙重防護。',
    ctaText: '立即啟用個資防護優惠 →',
    href: '#affiliate-privacy-vpn',
  },
  {
    id: 'watermark-promo-b',
    category: '實體防盜',
    title: '出國旅遊、日常通勤必備：RFID 屏蔽防盜刷卡夾',
    description:
      '防止有心人士靠近感應盜刷信用卡與晶片證件，輕薄好收納。',
    ctaText: '查看熱銷防盜卡夾款式 →',
    href: '#affiliate-rfid-wallet',
  },
];

export const RENT_ELECTRICITY_PROMO_ITEMS: AffiliateCardItem[] = [
  {
    id: 'elec-promo-a',
    category: '省電監測',
    title: 'Wi-Fi 智慧計電插座：即時監看冷氣與冰箱每天耗幾度電',
    description:
      '插上插座就能在手機看到真實耗電度數與金額，找出租屋處最吃電的隱藏電器。',
    ctaText: '查看智慧計電插座優惠 →',
    href: '#affiliate-smart-plug',
  },
  {
    id: 'elec-promo-b',
    category: '夏日省電',
    title: '省電必搭：DC 變頻靜音循環扇（開冷氣調高 2°C 照樣涼）',
    description:
      '冷氣設 27°C 搭配 DC 循環扇，體感涼爽又省下約 12% 冷氣電費。',
    ctaText: '看網友激推省電循環扇 →',
    href: '#affiliate-dc-fan',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const BILL_SPLITTER_FAQS: FaqItem[] = [
  {
    question: '聚餐分帳遇到小數點或除不盡怎麼辦？該選無條件進位還是精確計算？',
    answer:
      '如果大家習慣用現金找零或希望轉帳數字整齊好對帳，建議選擇「無條件進位至整數」，多出來的 1～3 元零頭通常可作為主揪的跑腿補貼或下次團購公積金；若大家全程用網銀或行動支付轉帳且希望分毫不差，則可切換為「精確計算」。',
  },
  {
    question: '用跨行轉帳或 LINE Pay / iPASS MONEY 收款，會被扣 15 元手續費嗎？',
    answer:
      '一般銀行跨行轉帳超過 NT$ 500 通常會收取 NT$ 15 手續費（NT$ 500 以下依各銀行每日享有免手續費次數不同）。想省下手續費，建議優先貼出與大家相同的銀行帳號、提供免跨轉次數較多的數位帳戶（如 LINE Bank、將來銀行、台新 Richart 等），或直接用 iPASS MONEY 與街口支付好友轉帳，即可即時入帳又免手續費。',
  },
  {
    question: '叫外送有運費、平台服務費又有滿額折扣，按人數均分還是按金額比例分攤比較公平？',
    answer:
      '當大家點的餐點價格差不多（例如每人點一杯 50～75 元的手搖飲），選「按人數均分」最直覺好理解；但若是部門聚餐或熱炒外送，有人點了 350 元主餐、有人只點 60 元點心，建議改用「按金額比例分攤」，讓運費與優惠券折扣依照實際消費佔比計算，公平又不易傷和氣。',
  },
];
