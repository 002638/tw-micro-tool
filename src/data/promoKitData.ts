import { TOOL_CATALOG, ToolId } from './toolsConfig';
import { LangCode } from '../i18n/types';

export const DEFAULT_PROMO_SITE_URL = 'https://002638.github.io/tw-micro-tool/';

export function normalizePromoSiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_PROMO_SITE_URL;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProto.endsWith('/') ? withProto : `${withProto}/`;
}

export function buildToolPromoUrl(siteUrl: string, toolId?: ToolId): string {
  const base = normalizePromoSiteUrl(siteUrl);
  if (!toolId) return base;
  return `${base}?tool=${toolId}`;
}

export function stripProtocolForDisplay(siteUrl: string): string {
  return normalizePromoSiteUrl(siteUrl).replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export interface PromoPostTemplate {
  id: string;
  lang: LangCode;
  platform: string;
  audience: string;
  title: string;
  accent: 'peach' | 'mint' | 'lavender' | 'strawberry';
  recommendedTools: ToolId[];
  body: string;
}

export function buildPromoPosts(siteUrl: string): PromoPostTemplate[] {
  const base = normalizePromoSiteUrl(siteUrl);
  const u = (id: ToolId) => buildToolPromoUrl(base, id);

  return [
    {
      id: 'zh-threads',
      lang: 'zh-TW',
      platform: 'Threads',
      audience: '台灣在地人・上班族・租屋族',
      title: 'Threads 爆款輕分享版（高轉發・零廣告感）',
      accent: 'peach',
      recommendedTools: ['bill-splitter', 'invoice-barcode', 'rent-electricity', 'holiday-calendar'],
      body: `生活在台灣一定要存起來的免費神網站 🍱
把日常最常算、最常查的 12 個小工具全部打包在一起了！

完全免費｜免下載 App｜不用登入｜零廣告｜斷網也能用 ✨

我自己最常用的幾個：
🧾 聚餐團購一鍵分帳（直接產 LINE 收款訊息＋結果圖卡）
📱 雲端發票載具條碼卡（亮出純白高對比條碼 1 秒給店員掃）
⚡ 租屋一度電費 vs 台電夏月級距試算（房東有沒有多收一秒算清）
📅 2026–2027 台灣連假＋勞基法特休排假攻略
⚖️ 台斤／坪數／民國年／幾折換算＋銀行代碼快查

最棒的是還內建「繁中、英、越、印、菲、泰」6 國語言跟 1955 急難大字卡，身邊有外國朋友或移工同事也很適合分享給他們 💛

直接開網頁就能用（建議點「加到桌面」變捷徑）：
👉 ${base}

#台灣生活 #免費工具 #省錢攻略 #租屋族必備 #聚餐分帳 #發票載具 #2026連假`,
    },
    {
      id: 'zh-dcard-ptt',
      lang: 'zh-TW',
      platform: 'Dcard / PTT / FB 社團',
      audience: '省錢版・租屋版・職場工作版',
      title: 'Dcard／PTT 實用痛點懶人包（含單一工具直達網址）',
      accent: 'mint',
      recommendedTools: ['rent-electricity', 'salary-overtime', 'ecommerce-compare', 'bill-splitter'],
      body: `【分享】做了一個純本機免費「台灣日常生活微工具」12 合 1（免註冊、無廣告、離線可用）

平常租屋算電費、跟同事訂飲料分帳、蝦皮搶券算折數或對加班費，都要開一堆不同網站還會被滿版廣告蓋住，所以乾脆把台灣生活最高頻的 12 個工具整合成單一網頁，分享給大家免費使用：

1️⃣ 租屋電費 vs 台電級距試算（夏月／非夏月一秒比對）
👉 ${u('rent-electricity')}

2️⃣ 台灣勞基法薪資與加班費試算（平日 1.34x/1.67x、休息日、國定假日）
👉 ${u('salary-overtime')}

3️⃣ 聚餐團購一鍵分帳（支援按金額比例分攤運費折扣＋自動產生 LINE 收款訊息）
👉 ${u('bill-splitter')}

4️⃣ 網購真實折數比價（蝦皮／momo 疊券＋運費算真正單價）
👉 ${u('ecommerce-compare')}

5️⃣ 雲端發票載具條碼卡（純本機儲存 /XXXXXXX 條碼，斷網照樣掃）
👉 ${u('invoice-barcode')}

6️⃣ 2026–2027 台灣國定連假行事曆＆到職日特休計算
👉 ${u('holiday-calendar')}

其他還有：台斤坪數民國年換算、銀行代碼查詢、台幣與東南亞匯率試算、證件本機浮水印（純前端處理圖片絕不上傳）、1955 急難雙語大字卡。

📌 完整工具箱首頁（手機可加到桌面離線用，也支援長輩大字模式 A+）：
${base}

純粹做來方便大家日常使用，無需註冊也沒有蓋版廣告，歡迎收藏或留言許願想新增的功能！`,
    },
    {
      id: 'en-reddit',
      lang: 'en',
      platform: 'Reddit (r/taiwan) / Expat FB Groups',
      audience: 'Foreigners, Expats, Students & English Teachers in Taiwan',
      title: 'English Reddit / Expats Friendly Share Post',
      accent: 'mint',
      recommendedTools: ['taiwan-converter', 'emergency-cards', 'bank-codes', 'invoice-barcode'],
      body: `I built a free, offline-ready "Taiwan Daily Micro-Tools" web app for anyone living in Taiwan (No ads, no sign-up, 6 languages) 🍱

Living in Taiwan comes with quirky everyday math and quick lookups — Taiwanese jin (台斤) at fruit stands, ping (坪) for apartments, ROC years (民國 115 = 2026), 3-digit bank transfer codes, or showing your invoice carrier barcode at 7-Eleven.

I bundled 12 daily tools into one fast, privacy-first web app that works completely offline (you can add it to your phone Home Screen):

• ⚖️ Taiwan Unit Converter — Tai-jin ↔ g/kg, Ping ↔ m²/ft², ROC year ↔ Gregorian, Taiwanese discount ("85折" = 15% off)
  ${u('taiwan-converter')}
• 🆘 Emergency Hotlines (110/119/1955) & Full-Screen Bilingual Large-Text Cards — Show big Chinese cards for No Pork/Halal, Bubble Tea orders, Hospital & 7-Eleven
  ${u('emergency-cards')}
• 🏦 Taiwan Bank Codes Lookup — Instant search for 700 Post, 822 CTBC, 013 Cathay, etc. + transfer fee guide
  ${u('bank-codes')}
• 💱 TWD Multi-Currency & Remittance Calculator — TWD ↔ USD, JPY, VND, IDR, PHP, THB, KRW
  ${u('currency-remit')}
• ⚡ Rent Electricity (Taipower summer/non-summer tiers) & Labor Law Overtime Pay Calculator
• 🛡️ Local-Only ID / ARC Watermark Tool — Runs 100% in your browser; your ARC/passport photo is never uploaded

Supports 6 languages: English, 繁體中文, Tiếng Việt, Bahasa Indonesia, Tagalog, and ภาษาไทย.

Try it free here:
👉 ${base}

Hope this makes daily life in Taiwan a bit easier! Feedback or tool ideas are very welcome.`,
    },
    {
      id: 'vi-fb',
      lang: 'vi',
      platform: 'Facebook Nhóm Người Việt tại Đài Loan',
      audience: '勞工、留學生、在台越南朋友',
      title: 'Tiếng Việt — 越南社群高共鳴推廣文',
      accent: 'strawberry',
      recommendedTools: ['currency-remit', 'salary-overtime', 'emergency-cards', 'id-watermark'],
      body: `🇻🇳 Chia sẻ web công cụ MIỄN PHÍ cực kỳ hữu ích cho anh chị em người Việt đang sống và làm việc tại Đài Loan! 🍱

Không cần tải App, không quảng cáo, không đăng ký, dùng được cả khi KHÔNG CÓ MẠNG (offline) và hỗ trợ sẵn Tiếng Việt 100%:

💱 Tính tỷ giá Đài tệ (TWD → VND) & tiền thực nhận sau phí gửi tiền về nhà:
👉 ${u('currency-remit')}

💰 Tính lương & tiền tăng ca (OT 1.34x / 1.67x, ngày nghỉ, ngày lễ theo luật Đài Loan):
👉 ${u('salary-overtime')}

🆘 Đường dây nóng 1955 / 110 / 119 & Thẻ chữ tiếng Trung cỡ lớn (đi khám bệnh, mua đồ 7-Eleven, không ăn thịt heo, gọi trà sữa):
👉 ${u('emergency-cards')}

🛡️ Đóng dấu mờ bảo vệ thẻ cư trú ARC / Hộ chiếu (xử lý 100% trên máy, không tải ảnh lên mạng, cực kỳ an toàn):
👉 ${u('id-watermark')}

⚡ Ngoài ra còn có: tính tiền điện phòng trọ, đổi cân Đài (台斤), đổi năm Dân Quốc (民國), mã ngân hàng Đài Loan (700, 822...), và mã vạch hóa đơn điện tử!

Mở dùng miễn phí ngay tại đây (bấm "Thêm vào màn hình chính" để dùng như App):
👉 ${base}

Chia sẻ bài viết này để bạn bè và đồng nghiệp bên Đài Loan cùng lưu lại dùng nhé! 💛`,
    },
    {
      id: 'id-fb',
      lang: 'id',
      platform: 'Facebook Komunitas Indonesia di Taiwan',
      audience: '在台印尼移工（PMI）與留學生',
      title: 'Bahasa Indonesia — 印尼社群（清真大字卡＋匯款＋加班費）',
      accent: 'strawberry',
      recommendedTools: ['emergency-cards', 'currency-remit', 'salary-overtime', 'id-watermark'],
      body: `🇮🇩 Rekomendasi alat bantu GRATIS untuk teman-teman PMI & mahasiswa Indonesia di Taiwan! 🍱

Gratis 100%, tanpa iklan, tanpa daftar akun, bisa dipakai OFFLINE, dan tersedia lengkap dalam Bahasa Indonesia:

🆘 Hotline Darurat 1955 / 110 / 119 & Kartu Tulisan Mandarin Besar (Layar Penuh) — tinggal tunjukkan ke penjual untuk pesan "Tanpa Babi / Halal", ke dokter, atau ke 7-Eleven:
👉 ${u('emergency-cards')}

💱 Kalkulator Kurs TWD ↔ Rupiah (IDR) & estimasi bersih kirim uang ke Indonesia:
👉 ${u('currency-remit')}

💰 Hitung Gaji & Uang Lembur (OT 1.34x / 1.67x, hari libur & tanggal merah Taiwan):
👉 ${u('salary-overtime')}

🛡️ Watermark Foto ARC / Paspor Aman (diproses 100% di HP sendiri, foto TIDAK pernah diunggah ke internet):
👉 ${u('id-watermark')}

⚡ Bonus fitur lainnya: hitung tagihan listrik kos (Taipower), kode bank Taiwan (700 Kantor Pos, 822 CTBC, dll.), konversi Tai-jin / tahun ROC, dan barcode struk belanja!

Buka gratis di sini (klik "Tambah ke Layar Utama" agar praktis):
👉 ${base}

Yuk bagikan ke teman-teman seperjuangan di Taiwan supaya makin mudah aktivitas sehari-hari! 💛`,
    },
    {
      id: 'tl-fb',
      lang: 'tl',
      platform: 'Facebook OFW / Filipino Community in Taiwan',
      audience: '在台菲律賓移工（OFW）與專業人士',
      title: 'Tagalog / English — 菲律賓社群推廣文',
      accent: 'lavender',
      recommendedTools: ['currency-remit', 'salary-overtime', 'emergency-cards', 'id-watermark'],
      body: `🇵🇭 Libre at super useful na web toolkit para sa lahat ng OFWs at Pinoy sa Taiwan! 🍱

100% FREE, walang ads, hindi kailangan mag-sign up, gumagana kahit OFFLINE, at may Tagalog / English support:

💱 TWD ↔ PHP Exchange Rate & Remittance Calculator (alamin agad ang net na matatanggap sa Pinas):
👉 ${u('currency-remit')}

💰 Taiwan Salary & Overtime (OT) Calculator (1.34x / 1.67x weekday, rest day, at holiday pay):
👉 ${u('salary-overtime')}

🆘 1955 / 110 / 119 Emergency Hotlines & Full-Screen Big Chinese Cards (ipakita lang sa 7-Eleven, ospital, o milk tea shop):
👉 ${u('emergency-cards')}

🛡️ Safe ARC / Passport Watermark Tool (100% local processing sa phone mo, hindi ina-upload ang ID photo):
👉 ${u('id-watermark')}

⚡ Kasama rin: Taiwan bank codes (700 Post, 822 CTBC, etc.), kuryente calculator sa dorm/apartment, Taiwan unit converter (Tai-jin, Ping, ROC year), at e-invoice barcode!

Buksan nang libre dito (i-add sa Home Screen para 1-tap lang):
👉 ${base}

I-share po sa mga kapwa Pinoy dito sa Taiwan para makatulong! 💛`,
    },
    {
      id: 'th-fb',
      lang: 'th',
      platform: 'Facebook กลุ่มคนไทยในไต้หวัน',
      audience: '在台泰國勞工與留學生',
      title: 'ภาษาไทย — 泰國社群推廣文',
      accent: 'peach',
      recommendedTools: ['currency-remit', 'salary-overtime', 'emergency-cards', 'taiwan-converter'],
      body: `🇹🇭 แจกเว็บเครื่องมือฟรีสำหรับพี่น้องคนไทยที่ทำงานและใช้ชีวิตอยู่ในไต้หวันครับ! 🍱

ใช้งานฟรี 100% ไม่มีโฆษณา ไม่ต้องสมัครสมาชิก ใช้แบบออฟไลน์ (ไม่มีเน็ต) ก็ได้ และมีเมนูภาษาไทยครบ:

💱 คำนวณอัตราแลกเปลี่ยน TWD ↔ บาทไทย (THB) พร้อมหักค่าธรรมเนียมโอนเงินกลับบ้าน:
👉 ${u('currency-remit')}

💰 คำนวณเงินเดือนและค่าล่วงเวลา OT (1.34x / 1.67x วันหยุดพักผ่อน และวันหยุดนักขัตฤกษ์ตามกฎหมายไต้หวัน):
👉 ${u('salary-overtime')}

🆘 สายด่วนฉุกเฉิน 1955 / 110 / 119 และการ์ดภาษาจีนตัวใหญ่เต็มจอ (ยื่นให้พนักงาน 7-11 ร้านอาหารไม่ใส่หมู หรือโรงพยาบาลดูได้ทันที):
👉 ${u('emergency-cards')}

⚖️ แปลงหน่วยไต้หวัน (ไถจิน ↔ กรัม, ผิง ↔ ตร.ม., ปีหมินกั๋ว 115 = 2026) และเช็กรหัสธนาคารไต้หวัน:
👉 ${u('taiwan-converter')}

🛡️ แถมฟรี: ใส่ลายน้ำบัตร ARC/พาสปอร์ตแบบปลอดภัยบนเครื่องเอง 100%, คำนวณค่าไฟหอพัก และบาร์โค้ดใบเสร็จอิเล็กทรอนิกส์!

เปิดใช้งานฟรีที่นี่เลยครับ (กดเพิ่มลงหน้าจอมือถือไว้ใช้สะดวกมาก):
👉 ${base}

ฝากแชร์ให้เพื่อนๆ คนไทยในไต้หวันเก็บไว้ใช้กันนะครับ 💛`,
    },
  ];
}

export interface PromoVisualCopy {
  langLabel: string;
  brandTitle: string;
  brandSub: string;
  freeBadges: string[];
  // 4 square carousel slides
  slide1Headline: string;
  slide1Sub: string;
  slide2Headline: string;
  slide2Sub: string;
  slide3Headline: string;
  slide3Sub: string;
  slide4Headline: string;
  slide4Sub: string;
  // A6 printable poster
  posterTitle: string;
  posterSubtitle: string;
  posterScanCta: string;
  posterBullets: string[];
  // 30s Vertical Video 5-scene storyboard captions
  videoHookTop: string;
  videoHookMain: string;
  videoHookSub: string;
  videoScene2Tag: string;
  videoScene2Title: string;
  videoScene2Caption: string;
  videoScene3Tag: string;
  videoScene3Title: string;
  videoScene3Caption: string;
  videoScene4Tag: string;
  videoScene4Title: string;
  videoScene4Caption: string;
  videoScene5Title: string;
  videoScene5Sub: string;
  videoScene5Cta: string;
  // Video post caption & hashtags for TikTok/Reels/Shorts
  videoSocialCaption: string;
}

export const PROMO_VISUAL_COPY: Record<LangCode, PromoVisualCopy> = {
  'zh-TW': {
    langLabel: '繁體中文',
    brandTitle: '台灣日常生活微工具',
    brandSub: '12 合 1 免費離線工具箱・支援六國語系',
    freeBadges: ['完全免費', '免下載註冊', '離線可用', '6 國語言'],
    slide1Headline: '生活在台灣必存！12 合 1 免費工具箱',
    slide1Sub: '分帳・匯率・載具・電費・加班費・急難大字卡一次搞定',
    slide2Headline: '算錢理財不求人：分帳・匯率・電費',
    slide2Sub: '聚餐一鍵產 LINE 收款＋東南亞匯款實領＋台電夏月試算',
    slide3Headline: '1955 急難熱線＋全螢幕雙語大字卡',
    slide3Sub: '不吃豬肉・看病求助・超商手搖飲，一鍵亮出超大中文字',
    slide4Headline: '台灣日常神器：載具條碼＆萬用換算',
    slide4Sub: '1 秒亮碼給店員掃＋台斤／坪數／民國年／幾折瞬間換算',
    posterTitle: '台灣日常生活微工具',
    posterSubtitle: 'Taiwan Daily Micro-Tools · 6 Languages Free Web App',
    posterScanCta: '手機掃碼立即免費使用・免下載 App',
    posterBullets: [
      '聚餐分帳 / 匯率匯款 / 加班費 / 租屋電費',
      '台斤坪數民國年換算 / 發票載具 / 銀行代碼',
      '1955 急難熱線 / 清真看病大字卡 / 證件浮水印',
      '繁中・English・Tiếng Việt・Indonesia・Tagalog・ไทย',
    ],
    videoHookTop: '生活在台灣一定要存！',
    videoHookMain: '12 合 1 免費生活微工具',
    videoHookSub: '免下載 App・零廣告・斷網也能用・6 國語系',
    videoScene2Tag: '01 · 算錢理財神器',
    videoScene2Title: '聚餐分帳 & 多國匯率匯款',
    videoScene2Caption: '一鍵產生 LINE 收款訊息・台幣即時換算東南亞多國匯率',
    videoScene3Tag: '02 · 台灣日常換算',
    videoScene3Title: '台斤・坪數・電費・加班費',
    videoScene3Caption: '台斤/坪/民國年秒換算・台電夏月電費與 1.34x 加班費一秒算清',
    videoScene4Tag: '03 · 結帳 & 急難必備',
    videoScene4Title: '發票載具條碼 & 1955 大字卡',
    videoScene4Caption: '1 秒亮碼結帳＋全螢幕中文大字溝通卡，外國與移工朋友都好用',
    videoScene5Title: '加到手機桌面・斷網也能秒開',
    videoScene5Sub: '立即掃碼或輸入網址免費使用',
    videoScene5Cta: '快收藏＋分享給在台灣的朋友！',
    videoSocialCaption: `生活在台灣必存！把 12 個最常用工具打包進一個免費網頁 🍱
✅ 聚餐分帳＋多國匯率匯款
✅ 台斤/坪數/民國年換算＋租屋電費＋加班費
✅ 發票載具條碼卡＋1955 急難大字溝通卡
✅ 免下載、免註冊、無廣告、斷網也能用、支援 6 國語系！

👉 免費使用：{{URL}}

#台灣生活 #免費工具 #省錢 #租屋電費 #發票載具 #聚餐分帳 #TaiwanLife`,
  },
  en: {
    langLabel: 'English',
    brandTitle: 'Taiwan Daily Micro-Tools',
    brandSub: '12-in-1 Free Offline Toolkit · 6 Languages',
    freeBadges: ['100% Free', 'No Sign-Up', 'Works Offline', '6 Languages'],
    slide1Headline: 'Essential 12-in-1 Web Toolkit for Taiwan',
    slide1Sub: 'Split bills, Tai-jin/Ping converter, TWD exchange, 1955 cards & more',
    slide2Headline: 'Smart Money Tools for Daily Taiwan Life',
    slide2Sub: 'Bill splitter, multi-currency remittance & Taipower electricity tiers',
    slide3Headline: '1955 Emergency Hotlines & Big Chinese Cards',
    slide3Sub: 'Full-screen cards for No Pork/Halal, Hospital, 7-Eleven & Bubble Tea',
    slide4Headline: 'E-Invoice Barcode & Taiwan Unit Converter',
    slide4Sub: '1-tap checkout barcode + Tai-jin, Ping, ROC year & % discounts',
    posterTitle: 'Taiwan Daily Micro-Tools',
    posterSubtitle: 'Free 12-in-1 Offline Web App · 6 Languages',
    posterScanCta: 'Scan to Use Free — No App Download Needed',
    posterBullets: [
      'Bill Splitter · TWD Remittance · Overtime & Rent Power',
      'Tai-jin / Ping / ROC Year · E-Invoice Barcode · Bank Codes',
      '1955 / 110 / 119 Hotlines · Big Chinese Cards · ARC Watermark',
      'English · 繁中 · Tiếng Việt · Indonesia · Tagalog · ไทย',
    ],
    videoHookTop: 'Living in Taiwan?',
    videoHookMain: '12-in-1 Free Daily Toolkit',
    videoHookSub: 'No App Download · Zero Ads · Works Offline · 6 Languages',
    videoScene2Tag: '01 · Money & Remittance',
    videoScene2Title: 'Split Bills & TWD Exchange',
    videoScene2Caption: 'Instant group bill split & live TWD remittance calculator',
    videoScene3Tag: '02 · Taiwan Math Solved',
    videoScene3Title: 'Tai-jin · Ping · Power · OT Pay',
    videoScene3Caption: 'Convert Tai-jin, Ping & ROC years + check rent power & OT pay',
    videoScene4Tag: '03 · Checkout & Safety',
    videoScene4Title: 'Invoice Barcode & 1955 Cards',
    videoScene4Caption: '1-tap 7-Eleven barcode + full-screen Chinese cards for daily life',
    videoScene5Title: 'Add to Home Screen · Use Offline',
    videoScene5Sub: 'Scan QR or visit the link — 100% Free',
    videoScene5Cta: 'Save & share with friends in Taiwan!',
    videoSocialCaption: `Living in Taiwan? Bookmark this 12-in-1 FREE offline toolkit! 🍱
✅ Tai-jin, Ping & ROC year converter + Taiwan Bank Codes
✅ Bill splitter, TWD remittance & Taipower rent calculator
✅ 7-Eleven e-invoice barcode + 1955 & big Chinese communication cards
✅ Zero ads, no sign-up, works offline in 6 languages!

👉 Try free: {{URL}}

#TaiwanLife #ExpatsInTaiwan #Taipei #TaiwanTools #FreeWebApp`,
  },
  vi: {
    langLabel: 'Tiếng Việt',
    brandTitle: 'Công Cụ Đời Sống Đài Loan',
    brandSub: '12 Công Cụ Miễn Phí · Dùng Offline · 6 Ngôn Ngữ',
    freeBadges: ['Miễn Phí 100%', 'Không Quảng Cáo', 'Dùng Offline', 'Tiếng Việt'],
    slide1Headline: '12 Công Cụ Miễn Phí Cho Người Việt Tại Đài Loan',
    slide1Sub: 'Đổi tiền VND · Tính tăng ca · Tiền điện · Thẻ 1955 · Dấu mờ ARC',
    slide2Headline: 'Tính Tiền & Gửi Tiền Về Việt Nam Siêu Nhanh',
    slide2Sub: 'Chia tiền ăn · Tỷ giá TWD → VND thực nhận · Tiền điện phòng trọ',
    slide3Headline: 'Đường Dây Nóng 1955 & Thẻ Chữ Trung Cỡ Lớn',
    slide3Sub: 'Đi khám bệnh, 7-Eleven, không ăn thịt heo — giơ màn hình là hiểu',
    slide4Headline: 'Mã Vạch Hóa Đơn & Đổi Cân Đài / Năm Dân Quốc',
    slide4Sub: 'Quét mã hóa đơn 1 giây + đổi 1 Đài cân = 600g, năm 115 = 2026',
    posterTitle: 'Công Cụ Sống Tại Đài Loan',
    posterSubtitle: '台灣日常生活微工具 · Miễn Phí 6 Ngôn Ngữ',
    posterScanCta: 'Quét Mã Dùng Miễn Phí · Không Cần Tải App',
    posterBullets: [
      'Tỷ giá TWD → VND · Tính lương tăng ca OT 1.34x/1.67x',
      'Tính tiền điện trọ · Mã ngân hàng · Đổi cân Đài / năm 115',
      'Hotline 1955 · Thẻ chữ Trung lớn · Đóng dấu mờ ARC an toàn',
      'Tiếng Việt · 繁中 · English · Indonesia · Tagalog · ไทย',
    ],
    videoHookTop: 'Sống & làm việc tại Đài Loan?',
    videoHookMain: '12 Công Cụ Miễn Phí Cực Tiện',
    videoHookSub: 'Không Tải App · Không Quảng Cáo · Dùng Offline · Tiếng Việt',
    videoScene2Tag: '01 · Tiền Bạc & Gửi Tiền',
    videoScene2Title: 'Chia Tiền & Đổi TWD → VND',
    videoScene2Caption: 'Tính tiền thực nhận khi gửi tiền về Việt Nam cực chính xác',
    videoScene3Tag: '02 · Việc Làm & Phòng Trọ',
    videoScene3Title: 'Tính Tăng Ca OT & Tiền Điện',
    videoScene3Caption: 'Tính OT 1.34x/1.67x chuẩn luật Đài Loan + đổi cân Đài, năm 115',
    videoScene4Tag: '03 · An Toàn & Giao Tiếp',
    videoScene4Title: 'Mã Hóa Đơn & Thẻ Chữ Lớn 1955',
    videoScene4Caption: 'Gọi nhanh 1955 + thẻ chữ Trung cỡ lớn khi đi khám bệnh & mua đồ',
    videoScene5Title: 'Lưu Ra Màn Hình · Dùng Offline',
    videoScene5Sub: 'Quét mã QR hoặc mở link miễn phí ngay',
    videoScene5Cta: 'Lưu lại & gửi cho bạn bè bên Đài Loan nhé!',
    videoSocialCaption: `Sống và làm việc tại Đài Loan nhất định phải lưu web miễn phí này! 🍱
✅ Đổi tỷ giá TWD → VND & tính tiền gửi về nhà
✅ Tính tăng ca OT 1.34x/1.67x & tiền điện phòng trọ
✅ Đường dây nóng 1955, thẻ chữ Trung cỡ lớn & đóng dấu mờ ARC an toàn
✅ Miễn phí 100%, không quảng cáo, dùng được khi không có mạng!

👉 Dùng ngay: {{URL}}

#NguoiVietTaiDaiLoan #DaiLoan #TangCaDaiLoan #TyGiaDaiTe #TaiwanLife`,
  },
  id: {
    langLabel: 'Bahasa Indonesia',
    brandTitle: 'Alat Harian Hidup di Taiwan',
    brandSub: '12 Alat Gratis · Bisa Offline · 6 Bahasa',
    freeBadges: ['100% Gratis', 'Tanpa Iklan', 'Bisa Offline', 'Bahasa ID'],
    slide1Headline: '12 Alat Gratis Wajib Punya di Taiwan',
    slide1Sub: 'Kurs IDR · Lembur OT · Kartu Halal/1955 · Listrik Kos · Watermark ARC',
    slide2Headline: 'Hitung Kirim Uang & Patungan Jadi Praktis',
    slide2Sub: 'Kurs TWD → Rupiah bersih + patungan makan + listrik Taipower',
    slide3Headline: 'Hotline 1955 & Kartu Mandarin Layar Penuh',
    slide3Sub: 'Tunjukkan kartu "Tanpa Babi / Halal", berobat, atau 7-Eleven dalam 1 klik',
    slide4Headline: 'Barcode Struk & Konversi Satuan Taiwan',
    slide4Sub: 'Barcode e-invoice 1 detik + ubah Tai-jin, Ping & tahun ROC 115',
    posterTitle: 'Alat Harian di Taiwan',
    posterSubtitle: '台灣日常生活微工具 · Gratis 6 Bahasa',
    posterScanCta: 'Scan QR Pakai Gratis · Tanpa Download App',
    posterBullets: [
      'Kurs TWD → IDR · Hitung Gaji & Lembur OT 1.34x/1.67x',
      'Listrik Kos Taipower · Kode Bank · Tai-jin & Tahun ROC',
      'Hotline 1955 · Kartu Halal/Tanpa Babi · Watermark ARC Aman',
      'Indonesia · 繁中 · English · Tiếng Việt · Tagalog · ไทย',
    ],
    videoHookTop: 'Tinggal & kerja di Taiwan?',
    videoHookMain: '12 Alat Gratis Serba Bisa',
    videoHookSub: 'Tanpa Download · Tanpa Iklan · Bisa Offline · Bahasa Indonesia',
    videoScene2Tag: '01 · Keuangan & Kirim Uang',
    videoScene2Title: 'Patungan & Kurs TWD → IDR',
    videoScene2Caption: 'Hitung hasil bersih kirim uang ke Indonesia dalam hitungan detik',
    videoScene3Tag: '02 · Kerja & Kos Taiwan',
    videoScene3Title: 'Hitung Lembur OT & Listrik Kos',
    videoScene3Caption: 'Cek uang lembur 1.34x/1.67x, tarif listrik & konversi Tai-jin',
    videoScene4Tag: '03 · Darurat & Kartu Halal',
    videoScene4Title: 'Barcode Struk & Kartu 1955 Halal',
    videoScene4Caption: 'Tunjukkan kartu Mandarin "Tanpa Babi / Halal" layar penuh di resto',
    videoScene5Title: 'Simpan di Layar HP · Bisa Offline',
    videoScene5Sub: 'Scan QR atau buka link gratis sekarang',
    videoScene5Cta: 'Simpan & bagikan ke teman PMI di Taiwan!',
    videoSocialCaption: `Wajib simpan buat teman-teman Indonesia di Taiwan! 🍱
✅ Hitung kurs TWD → Rupiah & uang lembur OT 1.34x/1.67x
✅ Kartu Mandarin besar layar penuh "Tanpa Babi / Halal" & hotline 1955
✅ Watermark foto ARC aman di HP sendiri + hitung listrik kos
✅ Gratis 100%, tanpa iklan, bisa offline!

👉 Buka gratis: {{URL}}

#PMITaiwan #IndonesiaDiTaiwan #InfoTaiwan #HalalTaiwan #KursTaiwan`,
  },
  tl: {
    langLabel: 'Tagalog',
    brandTitle: 'Taiwan Daily Micro-Tools',
    brandSub: '12 Libreng Tool · Gumagana Offline · 6 Wika',
    freeBadges: ['100% Libre', 'Walang Ads', 'Offline Ready', 'Tagalog'],
    slide1Headline: '12 Libreng Tool Para sa OFWs sa Taiwan',
    slide1Sub: 'TWD → PHP · OT Pay · 1955 Big Cards · Dorm Power · ARC Watermark',
    slide2Headline: 'Mabilis na Kwenta sa Remittance at Gastos',
    slide2Sub: 'Hati sa kainan · TWD → Peso remittance · Kuryente calculator',
    slide3Headline: '1955 Emergency & Full-Screen Chinese Cards',
    slide3Sub: 'Ipakita agad ang malaking Chinese text sa ospital, 7-Eleven at kainan',
    slide4Headline: 'E-Invoice Barcode & Taiwan Unit Converter',
    slide4Sub: '1-tap barcode sa cashier + Tai-jin, Ping & ROC Year 115 converter',
    posterTitle: 'Taiwan Daily Micro-Tools',
    posterSubtitle: '台灣日常生活微工具 · 100% Free in 6 Languages',
    posterScanCta: 'I-scan Para Gamitin Nang Libre · No App Needed',
    posterBullets: [
      'TWD → PHP Remittance · Taiwan Salary & OT (1.34x/1.67x)',
      'Dorm Electricity · Bank Codes · Tai-jin & ROC Year Converter',
      '1955 Hotlines · Big Chinese Cards · Local ARC Watermark',
      'Tagalog · English · 繁中 · Tiếng Việt · Indonesia · ไทย',
    ],
    videoHookTop: 'OFW o Pinoy sa Taiwan?',
    videoHookMain: '12-in-1 Libreng Daily Toolkit',
    videoHookSub: 'Walang Download · Walang Ads · Offline Ready · Tagalog',
    videoScene2Tag: '01 · Pera at Padala',
    videoScene2Title: 'Bill Split & TWD → PHP',
    videoScene2Caption: 'Alamin agad ang net na matatanggap sa remittance pauwing Pinas',
    videoScene3Tag: '02 · Trabaho at Dorm',
    videoScene3Title: 'OT Pay · Kuryente · Tai-jin',
    videoScene3Caption: 'Kwenta agad ang 1.34x/1.67x OT pay, kuryente at Taiwan units',
    videoScene4Tag: '03 · Cashier at Emergency',
    videoScene4Title: 'Invoice Barcode & 1955 Cards',
    videoScene4Caption: '1-tap e-invoice barcode + malaking Chinese card sa ospital at 7-Eleven',
    videoScene5Title: 'I-add sa Home Screen · Offline',
    videoScene5Sub: 'I-scan ang QR o buksan ang libreng link',
    videoScene5Cta: 'I-save at i-share sa kapwa Pinoy sa Taiwan!',
    videoSocialCaption: `Must-save para sa mga OFW at Pinoy sa Taiwan! 🍱
✅ TWD → PHP Remittance & Overtime (1.34x/1.67x) Calculator
✅ 1955 Emergency Hotlines + Full-screen Big Chinese Cards
✅ Safe local ARC/Passport Watermark + Dorm Electricity & Bank Codes
✅ 100% Libre, walang ads, gumagana kahit offline!

👉 Gamitin libre: {{URL}}

#OFWTaiwan #PinoyInTaiwan #TaiwanLife #OFWTools #RemittancePH`,
  },
  th: {
    langLabel: 'ภาษาไทย',
    brandTitle: 'เครื่องมือชีวิตประจำวันไต้หวัน',
    brandSub: '12 เครื่องมือฟรี · ใช้ออฟไลน์ได้ · 6 ภาษา',
    freeBadges: ['ฟรี 100%', 'ไร้โฆษณา', 'ใช้ออฟไลน์ได้', 'ภาษาไทย'],
    slide1Headline: '12 เครื่องมือฟรีสำหรับคนไทยในไต้หวัน',
    slide1Sub: 'เรทเงินบาท · คิด OT · ค่าไฟหอ · การ์ดจีน 1955 · ลายน้ำ ARC',
    slide2Headline: 'คำนวณเงินและโอนกลับไทยง่ายในคลิกเดียว',
    slide2Sub: 'หารค่าอาหาร · แปลง TWD → บาทไทย · เทียบค่าไฟหอพัก',
    slide3Headline: 'สายด่วน 1955 และการ์ดภาษาจีนตัวใหญ่เต็มจอ',
    slide3Sub: 'ยื่นให้ร้านอาหารไม่ใส่หมู 7-Eleven หรือหมออ่านได้ทันทีไม่ต้องกลัวพูดผิด',
    slide4Headline: 'บาร์โค้ดใบเสร็จและแปลงหน่วยไต้หวัน',
    slide4Sub: 'โชว์บาร์โค้ดสแกนใน 1 วิ + แปลงไถจิน ผิง และปีหมินกั๋ว 115',
    posterTitle: 'เครื่องมือคนไทยในไต้หวัน',
    posterSubtitle: '台灣日常生活微工具 · ฟรี 6 ภาษา ไม่ต้องโหลดแอป',
    posterScanCta: 'สแกน QR ใช้งานฟรีทันที ไม่ต้องโหลดแอป',
    posterBullets: [
      'แปลง TWD → บาทไทย · คำนวณเงินเดือนและ OT 1.34x/1.67x',
      'ค่าไฟหอพัก · รหัสธนาคาร · แปลงไถจิน ผิง ปีหมินกั๋ว',
      'สายด่วน 1955 · การ์ดจีนตัวใหญ่ · ลายน้ำบัตร ARC ปลอดภัย',
      'ไทย · 繁中 · English · Tiếng Việt · Indonesia · Tagalog',
    ],
    videoHookTop: 'อยู่และทำงานในไต้หวัน?',
    videoHookMain: '12 เครื่องมือฟรีสุดสะดวก',
    videoHookSub: 'ไม่ต้องโหลดแอป · ไร้โฆษณา · ใช้ออฟไลน์ได้ · เมนูภาษาไทย',
    videoScene2Tag: '01 · การเงินและโอนกลับไทย',
    videoScene2Title: 'หารค่าข้าว & แปลง TWD → บาท',
    videoScene2Caption: 'เช็กยอดเงินบาทที่จะได้รับจริงเมื่อโอนกลับไทยทันที',
    videoScene3Tag: '02 · งานและหอพักไต้หวัน',
    videoScene3Title: 'คำนวณ OT · ค่าไฟ · แปลงไถจิน',
    videoScene3Caption: 'คิดค่าล่วงเวลา 1.34x/1.67x ค่าไฟหอ และแปลงหน่วยไต้หวันครบ',
    videoScene4Tag: '03 · แคชเชียร์และฉุกเฉิน',
    videoScene4Title: 'บาร์โค้ดใบเสร็จ & การ์ดจีน 1955',
    videoScene4Caption: 'โชว์บาร์โค้ดสแกน 7-11 และการ์ดจีนตัวใหญ่เวลาหาหมอหรือสั่งอาหาร',
    videoScene5Title: 'เพิ่มลงหน้าจอมือถือ ใช้ออฟไลน์ได้',
    videoScene5Sub: 'สแกน QR หรือเปิดลิงก์ใช้งานฟรีเลย',
    videoScene5Cta: 'เซฟเก็บไว้และแชร์ให้เพื่อนคนไทยในไต้หวัน!',
    videoSocialCaption: `คนไทยในไต้หวันต้องเซฟเว็บฟรีนี้ไว้เลย! 🍱
✅ คำนวณเรท TWD → บาทไทย และค่าล่วงเวลา OT 1.34x/1.67x
✅ สายด่วน 1955 + การ์ดภาษาจีนตัวใหญ่เต็มจอ (หาหมอ/7-11/งดหมู)
✅ ใส่ลายน้ำบัตร ARC บนเครื่องปลอดภัย + ค่าไฟหอ + แปลงไถจิน
✅ ฟรี 100% ไร้โฆษณา ใช้ออฟไลน์ได้!

👉 ใช้งานฟรี: {{URL}}

#คนไทยในไต้หวัน #งานไต้หวัน #ไต้หวัน #เรทเงินไต้หวัน #TaiwanLife`,
  },
};

export const PROMO_TOOL_QUICK_LINKS = TOOL_CATALOG.map((tool) => ({
  id: tool.id,
  emoji: tool.emoji,
  shortKey: tool.shortKey,
  colorTheme: tool.colorTheme,
}));
