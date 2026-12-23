import React, { useEffect, useState } from 'react';
import {
  Copy,
  Maximize2,
  Moon,
  PhoneCall,
  ShieldAlert,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useToast } from '../context/ToastContext';
import { LocalizedText } from '../i18n/types';

interface HotlineItem {
  number: string;
  urgent?: boolean;
  name: LocalizedText;
  desc: LocalizedText;
}

const TAIWAN_HOTLINES: HotlineItem[] = [
  {
    number: '110',
    urgent: true,
    name: {
      'zh-TW': '報警專線',
      en: 'Police Emergency',
      vi: 'Cảnh sát khẩn cấp',
      id: 'Polisi Darurat',
      tl: 'Pulis (Emergency)',
      th: 'ตำรวจฉุกเฉิน',
    },
    desc: {
      'zh-TW': '24H 治安報案、車禍事故、緊急危險',
      en: '24/7 Police, traffic accidents & crime',
      vi: '24/7 Báo án, tai nạn giao thông',
      id: '24/7 Polisi, kecelakaan & darurat',
      tl: '24/7 Pulis at aksidente',
      th: 'แจ้งเหตุร้าย อุบัติเหตุ 24 ชม.',
    },
  },
  {
    number: '119',
    urgent: true,
    name: {
      'zh-TW': '救護車 / 火警',
      en: 'Ambulance & Fire',
      vi: 'Cấp cứu & Cứu hỏa',
      id: 'Ambulans & Pemadam',
      tl: 'Ambulansya at Sunog',
      th: 'รถพยาบาล / ดับเพลิง',
    },
    desc: {
      'zh-TW': '24H 緊急傷病送醫、火災搶救',
      en: '24/7 Medical emergency & fire rescue',
      vi: '24/7 Cấp cứu y tế & hỏa hoạn',
      id: '24/7 Medis darurat & kebakaran',
      tl: '24/7 Medikal at sunog',
      th: 'เจ็บป่วยฉุกเฉิน ไฟไหม้ 24 ชม.',
    },
  },
  {
    number: '1955',
    urgent: true,
    name: {
      'zh-TW': '1955 移工諮詢保護專線',
      en: '1955 Migrant Worker Hotline',
      vi: '1955 Đường dây nóng lao động (Tiếng Việt)',
      id: '1955 Hotline PMI (Bhs. Indonesia)',
      tl: '1955 OFW Hotline (Tagalog)',
      th: '1955 สายด่วนแรงงาน (ภาษาไทย)',
    },
    desc: {
      'zh-TW': '24H 免費六語（中英越印菲泰）：薪資爭議、雇主申訴、急難協助',
      en: 'Free 24/7 in ZH/EN/VI/ID/TL/TH: salary, rights & legal help',
      vi: 'Miễn phí 24/7 tiếng Việt: lương, tranh chấp, bảo vệ quyền lợi',
      id: 'Gratis 24/7 Bhs. Indonesia: gaji, hukum & perlindungan PMI',
      tl: 'Libre 24/7 Tagalog: sahod, kontrata at tulong legal',
      th: 'โทรฟรี 24 ชม. มีภาษาไทย: ปัญหาเงินเดือน นายจ้าง กฎหมาย',
    },
  },
  {
    number: '1990',
    name: {
      'zh-TW': '1990 外來人士生活諮詢',
      en: '1990 Foreigners in Taiwan Hotline',
      vi: '1990 Tư vấn đời sống người nước ngoài',
      id: '1990 Layanan Informasi Orang Asing',
      tl: '1990 Hotline para sa Dayuhan',
      th: '1990 สายด่วนให้คำปรึกษาชาวต่างชาติ',
    },
    desc: {
      'zh-TW': '居留證 ARC、簽證、健保、租屋與生活資訊多語免費諮詢',
      en: 'Free multilingual help for ARC, visa, NHI, housing & daily life',
      vi: 'Tư vấn ARC, visa, bảo hiểm y tế, đời sống',
      id: 'Info ARC, visa, asuransi kesehatan & kehidupan',
      tl: 'Tulong sa ARC, visa, NHI at pamumuhay',
      th: 'สอบถามเรื่องบัตร ARC วีซ่า ประกันสุขภาพ',
    },
  },
  {
    number: '165',
    name: {
      'zh-TW': '165 反詐騙專線',
      en: '165 Anti-Scam Hotline',
      vi: '165 Chống lừa đảo',
      id: '165 Anti-Penipuan',
      tl: '165 Kontra-Scam',
      th: '165 สายด่วนป้องกันมิจฉาชีพ',
    },
    desc: {
      'zh-TW': '查證可疑電話、假檢警、假網購、地下匯兌詐騙',
      en: 'Verify suspicious calls, fake police, remittance scams',
      vi: 'Kiểm tra cuộc gọi lừa đảo, chuyển tiền chui',
      id: 'Cek penipuan telepon, belanja & remitansi ilegal',
      tl: 'I-report ang scam call at pekeng padala',
      th: 'ตรวจสอบเบอร์มิจฉาชีพและการหลอกโอนเงิน',
    },
  },
  {
    number: '1922',
    name: {
      'zh-TW': '1922 防疫達人專線',
      en: '1922 Health & CDC Hotline',
      vi: '1922 Đường dây y tế phòng dịch',
      id: '1922 Hotline Kesehatan CDC',
      tl: '1922 Health / CDC Hotline',
      th: '1922 สายด่วนควบคุมโรค',
    },
    desc: {
      'zh-TW': '傳染病諮詢、疫苗與公衛醫療資訊',
      en: 'Infectious disease & vaccine info',
      vi: 'Tư vấn dịch bệnh & vắc-xin',
      id: 'Informasi penyakit menular & vaksin',
      tl: 'Impormasyon sa bakuna at sakit',
      th: 'สอบถามเรื่องโรคติดต่อและวัคซีน',
    },
  },
];

type CardCategory = 'food' | 'drink' | 'store' | 'clinic' | 'rent';

interface ShowCardItem {
  id: string;
  category: CardCategory;
  zhBig: string;
  pinyin: string;
  meaning: LocalizedText;
}

const CARD_CATEGORY_LABELS: Record<CardCategory, LocalizedText> = {
  food: {
    'zh-TW': '飲食與宗教',
    en: 'Food & Diet',
    vi: 'Ăn uống',
    id: 'Makanan / Halal',
    tl: 'Pagkain',
    th: 'อาหาร / ข้อจำกัด',
  },
  drink: {
    'zh-TW': '手搖飲客製',
    en: 'Bubble Tea',
    vi: 'Trà sữa',
    id: 'Minuman',
    tl: 'Milk Tea',
    th: 'สั่งเครื่องดื่ม',
  },
  store: {
    'zh-TW': '超商 7-11/全家',
    en: '7-11 / Store',
    vi: 'Cửa hàng 7-11',
    id: '7-11 / Minimarket',
    tl: '7-11 / Store',
    th: 'เซเว่น / ร้านสะดวกซื้อ',
  },
  clinic: {
    'zh-TW': '醫院與藥局',
    en: 'Clinic & Pharmacy',
    vi: 'Bệnh viện / Thuốc',
    id: 'Klinik / Apotek',
    tl: 'Klinika / Botika',
    th: 'คลินิก / ร้านยา',
  },
  rent: {
    'zh-TW': '租屋與搭車',
    en: 'Rent & Taxi',
    vi: 'Thuê nhà / Taxi',
    id: 'Kos / Taksi',
    tl: 'Renta / Taxi',
    th: 'หอพัก / แท็กซี่',
  },
};

const BILINGUAL_CARDS: ShowCardItem[] = [
  {
    id: 'no-pork',
    category: 'food',
    zhBig: '我不吃豬肉，也不能加豬油，謝謝！',
    pinyin: 'Wǒ bù chī zhūròu, yě bù néng jiā zhūyóu, xièxie!',
    meaning: {
      'zh-TW': '我不吃豬肉與豬油（清真 Halal）',
      en: 'I do not eat pork or pork lard (Halal), thank you!',
      vi: 'Tôi không ăn thịt heo và mỡ heo, cảm ơn!',
      id: 'Saya tidak makan babi dan minyak babi (Halal), terima kasih!',
      tl: 'Hindi po ako kumakain ng baboy o mantika ng baboy, salamat!',
      th: 'ฉันไม่ทานเนื้อหมูและน้ำมันหมู (ฮาลาล) ขอบคุณครับ/ค่ะ',
    },
  },
  {
    id: 'vegetarian',
    category: 'food',
    zhBig: '我吃素，不吃肉和海鮮，謝謝！',
    pinyin: 'Wǒ chī sù, bù chī ròu hé hǎixiān, xièxie!',
    meaning: {
      'zh-TW': '吃素（不吃肉與海鮮）',
      en: 'I am vegetarian (no meat or seafood), thank you!',
      vi: 'Tôi ăn chay, không ăn thịt và hải sản, cảm ơn!',
      id: 'Saya vegetarian, tidak makan daging dan seafood.',
      tl: 'Vegetarian po ako, walang karne at seafood.',
      th: 'ฉันทานมังสวิรัติ ไม่ทานเนื้อสัตว์และอาหารทะเล',
    },
  },
  {
    id: 'no-beef',
    category: 'food',
    zhBig: '我不吃牛肉，請問這道菜有牛嗎？',
    pinyin: 'Wǒ bù chī niúròu, qǐngwèn zhè dào cài yǒu niú ma?',
    meaning: {
      'zh-TW': '不吃牛肉詢問',
      en: 'I do not eat beef. Does this dish contain beef?',
      vi: 'Tôi không ăn thịt bò, món này có thịt bò không?',
      id: 'Saya tidak makan daging sapi, apakah ini mengandung sapi?',
      tl: 'Hindi ako kumakain ng baka, may baka ba ito?',
      th: 'ฉันไม่ทานเนื้อวัว เมนูนี้มีเนื้อวัวไหมครับ/คะ?',
    },
  },
  {
    id: 'no-spicy',
    category: 'food',
    zhBig: '請問可以「不要辣」嗎？謝謝！',
    pinyin: 'Qǐngwèn kěyǐ búyào là ma? Xièxie!',
    meaning: {
      'zh-TW': '不要辣',
      en: 'Could you make it NOT spicy, please?',
      vi: 'Cho tôi không cay nhé, cảm ơn!',
      id: 'Tolong jangan pedas ya, terima kasih!',
      tl: 'Puwede po bang hindi maanghang? Salamat!',
      th: 'ขอแบบไม่เผ็ดได้ไหมครับ/คะ ขอบคุณ!',
    },
  },
  {
    id: 'drink-sugarfree',
    category: 'drink',
    zhBig: '我要「無糖、去冰」，謝謝！',
    pinyin: 'Wǒ yào wútáng, qùbīng, xièxie!',
    meaning: {
      'zh-TW': '手搖飲：無糖、去冰',
      en: 'Sugar-free (0% sugar), No ice, thank you!',
      vi: 'Cho tôi không đường, không đá, cảm ơn!',
      id: 'Saya mau tanpa gula (0%) dan tanpa es, terima kasih!',
      tl: 'Walang asukal (0%) at walang yelo po, salamat!',
      th: 'เอาแบบไม่หวาน (0%) ไม่ใส่น้ำแข็ง ขอบคุณครับ/ค่ะ',
    },
  },
  {
    id: 'drink-less',
    category: 'drink',
    zhBig: '我要「微糖（三分糖）、微冰」，謝謝！',
    pinyin: 'Wǒ yào wéitáng, wéibīng, xièxie!',
    meaning: {
      'zh-TW': '手搖飲：微糖、微冰',
      en: '30% sugar (less sweet) and less ice, please!',
      vi: 'Cho tôi 30% đường, ít đá, cảm ơn!',
      id: 'Gula 30% (sedikit manis) dan sedikit es, terima kasih!',
      tl: '30% asukal at konting yelo po, salamat!',
      th: 'เอาหวานน้อย (30%) น้ำแข็งน้อย ขอบคุณครับ/ค่ะ',
    },
  },
  {
    id: 'store-pickup',
    category: 'store',
    zhBig: '你好，我要領取包裹（免付款／貨到付款）',
    pinyin: 'Nǐ hǎo, wǒ yào lǐngqǔ bāoguǒ.',
    meaning: {
      'zh-TW': '超商領包裹',
      en: 'Hello, I am here to pick up my parcel.',
      vi: 'Xin chào, tôi muốn lấy bưu kiện (hàng Shopee).',
      id: 'Halo, saya mau ambil paket belanjaan saya.',
      tl: 'Hello, kukunin ko po ang parcel / package ko.',
      th: 'สวัสดีครับ/ค่ะ มารับพัสดุครับ/ค่ะ',
    },
  },
  {
    id: 'store-microwave',
    category: 'store',
    zhBig: '你好，這個可以幫我「微波加熱」嗎？謝謝！',
    pinyin: 'Nǐ hǎo, zhège kěyǐ bāng wǒ wēibō jiārè ma?',
    meaning: {
      'zh-TW': '超商微波加熱',
      en: 'Could you please microwave/heat this for me?',
      vi: 'Làm ơn hâm nóng bằng lò vi sóng giúp tôi nhé!',
      id: 'Tolong panaskan makanan ini di microwave ya!',
      tl: 'Puwede po bang ipa-microwave ito? Salamat!',
      th: 'ช่วยอุ่นไมโครเวฟอันนี้ให้หน่อยได้ไหมครับ/ค่ะ?',
    },
  },
  {
    id: 'store-easycard',
    category: 'store',
    zhBig: '你好，我想幫「悠遊卡加值」，謝謝！',
    pinyin: 'Nǐ hǎo, wǒ xiǎng bāng Yōuyóukǎ jiāzhí.',
    meaning: {
      'zh-TW': '悠遊卡加值',
      en: 'Hello, I would like to top up my EasyCard.',
      vi: 'Xin chào, tôi muốn nạp tiền vào thẻ EasyCard.',
      id: 'Halo, saya mau isi saldo (top up) EasyCard.',
      tl: 'Hello, magpapa-top up po ako ng EasyCard.',
      th: 'สวัสดีครับ/ค่ะ ขอเติมเงินบัตร EasyCard ครับ/ค่ะ',
    },
  },
  {
    id: 'clinic-cold',
    category: 'clinic',
    zhBig: '我發燒、咳嗽、流鼻水，想看醫生／買感冒藥',
    pinyin: 'Wǒ fāshāo, késòu, liúbíshuǐ, xiǎng kàn yīshēng.',
    meaning: {
      'zh-TW': '發燒、咳嗽、流鼻水',
      en: 'I have a fever, cough & runny nose. Need doctor / cold medicine.',
      vi: 'Tôi bị sốt, ho, sổ mũi, muốn khám bác sĩ / mua thuốc cảm.',
      id: 'Saya demam, batuk, pilek, ingin periksa / beli obat flu.',
      tl: 'May lagnat, ubo, at sipon po ako. Kailangan ng gamot.',
      th: 'ฉันมีไข้ ไอ น้ำมูกไหล อยากพบแพทย์ / ซื้อยาแก้หวัด',
    },
  },
  {
    id: 'clinic-stomach',
    category: 'clinic',
    zhBig: '我肚子痛、拉肚子，想買腸胃藥',
    pinyin: 'Wǒ dùzi tòng, lādùzi, xiǎng mǎi chángwèi yào.',
    meaning: {
      'zh-TW': '肚子痛、拉肚子',
      en: 'I have a stomachache and diarrhea. Need stomach medicine.',
      vi: 'Tôi bị đau bụng, tiêu chảy, muốn mua thuốc đau bụng.',
      id: 'Saya sakit perut dan diare, ingin beli obat perut.',
      tl: 'Masakit ang tiyan ko at nagtatae, kailangan ng gamot.',
      th: 'ฉันปวดท้อง ท้องเสีย อยากซื้อยาแก้ท้องเสีย',
    },
  },
  {
    id: 'rent-repair',
    category: 'rent',
    zhBig: '您好，房間的冷氣／熱水器壞了，請問何時能維修？',
    pinyin: 'Nínhǎo, fángjiān de lěngqì / rèshuǐqì huài le.',
    meaning: {
      'zh-TW': '租屋報修冷氣／熱水器',
      en: 'Hello, the AC / water heater in my room is broken. When can it be fixed?',
      vi: 'Xin chào, máy lạnh / máy nước nóng bị hỏng, khi nào sửa được ạ?',
      id: 'Halo, AC / pemanas air kamar rusak, kapan bisa diperbaiki?',
      tl: 'Hello, sira po ang aircon / heater sa kwarto, kailan maaayos?',
      th: 'สวัสดีครับ/ค่ะ แอร์ / เครื่องทำน้ำอุ่นเสีย ซ่อมได้เมื่อไหร่ครับ/คะ?',
    },
  },
  {
    id: 'rent-taxi',
    category: 'rent',
    zhBig: '司機您好，請載我到這個地址，謝謝！',
    pinyin: 'Sījī nínhǎo, qǐng zài wǒ dào zhège dìzhǐ, xièxie!',
    meaning: {
      'zh-TW': '請計程車載我到這個地址',
      en: 'Hello driver, please take me to this address, thank you!',
      vi: 'Bác tài ơi, vui lòng chở tôi đến địa chỉ này, cảm ơn!',
      id: 'Pak sopir, tolong antar saya ke alamat ini, terima kasih!',
      tl: 'Manong driver, pakidala po ako sa address na ito, salamat!',
      th: 'สวัสดีครับ/ค่ะ ช่วยไปส่งที่อยู่นี้ด้วย ขอบคุณครับ/ค่ะ',
    },
  },
];

export const EmergencyCardsTool: React.FC<{
  isActive: boolean;
  initialCardId?: string | null;
  onConsumedInitialCard?: () => void;
}> = ({ isActive, initialCardId, onConsumedInitialCard }) => {
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [selectedCat, setSelectedCat] = useState<CardCategory>('food');
  const [activeModalCard, setActiveModalCard] = useState<{
    zhBig: string;
    pinyin?: string;
    subtitle: string;
  } | null>(null);
  const [modalHighContrastLight, setModalHighContrastLight] = useState<boolean>(false);
  const [customText, setCustomText] = useState<string>('');

  const cardsInCategory = BILINGUAL_CARDS.filter((c) => c.category === selectedCat);

  useEffect(() => {
    if (!isActive || !initialCardId) return;
    const matched = BILINGUAL_CARDS.find((c) => c.id === initialCardId);
    if (matched) {
      setSelectedCat(matched.category);
      setActiveModalCard({
        zhBig: matched.zhBig,
        pinyin: matched.pinyin,
        subtitle: pick(matched.meaning),
      });
    }
    onConsumedInitialCard?.();
  }, [isActive, initialCardId, onConsumedInitialCard, pick]);

  useEffect(() => {
    if (!activeModalCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModalCard(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModalCard]);

  const handleSpeakMandarin = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-TW';
      utter.rate = 0.88;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech errors
    }
  };

  const handleCopyCardText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('toastCopied'), 'strawberry');
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(t('toastCopied'), 'strawberry');
    }
  };

  if (!isActive) return null;

  return (
    <section id="emergency-cards" aria-labelledby="emergency-heading" className="space-y-7">
      {/* Section Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#FFECEE] dark:bg-[#3E2125] text-[#C62834] dark:text-[#FFA0A6] border-2 border-[#FFD2D6] dark:border-[#6A353B]">
            <ShieldAlert className="w-4 h-4 text-[#FF5964] dark:text-[#FF757E]" aria-hidden="true" />
            <span className="tabular-nums">110 · 119 · 1955 · 1990 · 165</span>
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#FAF8F5] dark:bg-[#302A27] text-[#6B7280] dark:text-[#B5ABA2] border-2 border-[#F0ECE6] dark:border-[#3B3430]">
            100% 離線可用・支援語音朗讀
          </span>
        </div>

        <h1
          id="emergency-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2D3142] dark:text-[#FAF5F0] text-balance"
        >
          🆘 {t('tool_emergency_full')}
        </h1>
        <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#B5ABA2] max-w-2xl">
          {t('tool_emergency_desc')}
        </p>
      </div>

      {/* Part 1: One-Tap Dial Taiwan Emergency Hotlines */}
      <div>
        <h2 className="font-display text-base sm:text-lg font-extrabold text-[#2D3142] dark:text-[#FAF5F0] mb-3.5 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-[#FFECEE] dark:bg-[#3E2125] flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-[#FF5964] dark:text-[#FF757E]" aria-hidden="true" />
          </span>
          <span>{t('em_hotlineTitle')}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TAIWAN_HOTLINES.map((hotline) => (
            <a
              key={hotline.number}
              href={`tel:${hotline.number}`}
              className={`bento-card group p-4 sm:p-5 flex items-start justify-between gap-3 ${
                hotline.urgent
                  ? 'bg-[#FFF5F6] dark:bg-[#321E21] border-[#FFD3D7] dark:border-[#6A353B] hover:border-[#FF5964]'
                  : 'hover:border-[#FF5964] dark:hover:border-[#FF757E]'
              }`}
            >
              <div className="min-w-0">
                <div
                  className={`font-mono font-extrabold text-2xl sm:text-3xl tabular-nums leading-none ${
                    hotline.urgent
                      ? 'text-[#E13845] dark:text-[#FF858E]'
                      : 'text-[#2D3142] dark:text-[#FAF5F0]'
                  }`}
                >
                  {hotline.number}
                </div>
                <div className="mt-2 text-sm font-extrabold text-[#2D3142] dark:text-[#FAF5F0]">
                  {pick(hotline.name)}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#6B7280] dark:text-[#B5ABA2]">
                  {pick(hotline.desc)}
                </p>
              </div>
              <span
                className={`tactile-btn w-11 h-11 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                  hotline.urgent
                    ? 'bg-[#FF5964] text-white'
                    : 'bg-[#FFECEE] dark:bg-[#3E2125] text-[#C62834] dark:text-[#FFA0A6] border-b-[#F3C5C9] dark:border-b-[#5B2B31]'
                }`}
              >
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Part 2: Bilingual Point-and-Show Fullscreen Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#2D3142] dark:text-[#FAF5F0] flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#FFECEE] dark:bg-[#3E2125] flex items-center justify-center">
              <Maximize2 className="w-4 h-4 text-[#FF5964] dark:text-[#FF757E]" aria-hidden="true" />
            </span>
            <span>{t('em_cardsTitle')}</span>
          </h2>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Show Card Categories"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 bg-[#F5F1EB] dark:bg-[#302A27] rounded-full border-2 border-[#F0ECE6] dark:border-[#3B3430]"
        >
          {(['food', 'drink', 'store', 'clinic', 'rent'] as CardCategory[]).map((cat) => {
            const active = selectedCat === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCat(cat)}
                className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'tactile-btn bg-[#FF5964] text-white'
                    : 'text-[#6B7280] dark:text-[#B5ABA2] hover:text-[#2D3142] dark:hover:text-[#FAF5F0]'
                }`}
              >
                {pick(CARD_CATEGORY_LABELS[cat])}
              </button>
            );
          })}
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cardsInCategory.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                setActiveModalCard({
                  zhBig: card.zhBig,
                  pinyin: card.pinyin,
                  subtitle: pick(card.meaning),
                })
              }
              className="bento-card text-left p-5 flex flex-col justify-between gap-3.5 hover:border-[#FF5964] dark:hover:border-[#FF757E] cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="font-display text-lg sm:text-xl font-extrabold text-[#2D3142] dark:text-[#FAF5F0] leading-snug">
                  {card.zhBig}
                </div>
                <span className="w-9 h-9 rounded-full bg-[#FFECEE] dark:bg-[#3E2125] text-[#C62834] dark:text-[#FFA0A6] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-[#6B7280] dark:text-[#B5ABA2]">
                <span>{pick(card.meaning)}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Custom Fullscreen Big Text Input */}
        <div className="bento-card-static p-4 sm:p-5 space-y-2.5">
          <label
            htmlFor="custom-giant-card-input"
            className="block text-xs sm:text-sm font-extrabold text-[#2D3142] dark:text-[#FAF5F0]"
          >
            ✏️ {t('em_customLabel')}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="custom-giant-card-input"
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="台北市信義區市府路 45 號..."
              className="tactile-input tactile-input-strawberry flex-1 px-4 py-2.5 text-base sm:text-sm font-medium placeholder:text-[#9CA3AF] dark:placeholder:text-[#7F756D]"
            />
            <button
              type="button"
              disabled={!customText.trim()}
              onClick={() =>
                setActiveModalCard({
                  zhBig: customText.trim(),
                  subtitle: t('em_customLabel'),
                })
              }
              className="tactile-btn min-h-[48px] px-6 py-2.5 bg-[#FF5964] hover:bg-[#EB4652] text-white text-sm font-extrabold disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('em_showFullscreen')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen High-Contrast Giant-Text Display Modal */}
      {activeModalCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="全螢幕大字卡顯示模式"
          className={`fixed inset-0 z-50 flex flex-col justify-between p-5 sm:p-10 transition-colors ${
            modalHighContrastLight
              ? 'bg-[#FFFFFF] text-[#111827]'
              : 'bg-[#0B0C10] text-[#FFFFFF]'
          }`}
        >
          {/* Top Bar: Subtitle + High-Contrast Light/Dark Switch + Giant Close */}
          <div className="flex items-center justify-between gap-3">
            <span
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold border-2 ${
                modalHighContrastLight
                  ? 'bg-[#FFF0F1] text-[#C62834] border-[#FFD3D7]'
                  : 'bg-white/10 text-[#FFD166] border-white/15'
              }`}
            >
              {activeModalCard.subtitle}
            </span>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalHighContrastLight((prev) => !prev)}
                className={`tactile-btn min-h-[48px] px-4 py-2 text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalHighContrastLight
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#FAF8F5] text-[#2D3142]'
                }`}
              >
                {modalHighContrastLight ? (
                  <>
                    <Moon className="w-4 h-4" aria-hidden="true" />
                    <span>黑底高對比</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4" aria-hidden="true" />
                    <span>白底高對比</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveModalCard(null)}
                aria-label={t('close')}
                className={`min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  modalHighContrastLight
                    ? 'bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827]'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Center Giant High-Contrast Text */}
          <div className="my-auto py-8 text-center max-w-5xl mx-auto space-y-6 px-2">
            <p className="font-display text-4xl sm:text-6xl md:text-7xl font-black leading-[1.18] tracking-tight text-balance">
              {activeModalCard.zhBig}
            </p>
            {activeModalCard.pinyin && (
              <p
                className={`text-base sm:text-2xl font-mono font-bold ${
                  modalHighContrastLight ? 'text-[#C62834]' : 'text-[#FFD166]'
                }`}
              >
                {activeModalCard.pinyin}
              </p>
            )}
          </div>

          {/* Bottom Giant Action Pills */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pb-safe">
            <button
              type="button"
              onClick={() => handleSpeakMandarin(activeModalCard.zhBig)}
              className="tactile-btn w-full sm:w-auto min-h-[56px] px-7 py-3 bg-[#FF5964] hover:bg-[#EB4652] text-white font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Volume2 className="w-6 h-6" aria-hidden="true" />
              <span>播放中文語音 (Speak Mandarin)</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyCardText(activeModalCard.zhBig)}
              className={`tactile-btn w-full sm:w-auto min-h-[56px] px-6 py-3 font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer ${
                modalHighContrastLight
                  ? 'bg-[#4ECDC4] text-[#0E3F3B]'
                  : 'bg-[#4ECDC4] text-[#0E3F3B]'
              }`}
            >
              <Copy className="w-5 h-5" aria-hidden="true" />
              <span>{t('copy')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModalCard(null)}
              className={`tactile-btn w-full sm:w-auto min-h-[56px] px-6 py-3 font-extrabold text-base cursor-pointer ${
                modalHighContrastLight
                  ? 'bg-[#E5E7EB] hover:bg-[#D1D5DB] text-[#111827]'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              {t('close')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
