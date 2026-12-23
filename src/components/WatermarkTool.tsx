import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  ImagePlus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { WATERMARK_PROMO_ITEMS } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { useToast } from '../context/ToastContext';
import { CompactPromoStrip } from './CompactPromoStrip';
import {
  createSampleIdDataUrl,
  getTodayTaiwanDateLabel,
  renderWatermarkedCanvas,
  TAIWAN_WATERMARK_PRESETS,
  WATERMARK_COLOR_MAP,
  WatermarkColorKey,
  WatermarkOptions,
} from '../utils/watermarkCanvas';

const DEFAULT_OPTIONS: WatermarkOptions = {
  text: TAIWAN_WATERMARK_PRESETS[0].text,
  color: 'red',
  opacity: 38,
  fontSizeScale: 30,
  angleDeg: -28,
  density: 3,
};

const DENSITY_LABELS = ['稀疏', '偏鬆', '適中', '偏密', '高密度'];

const WL: Record<string, LocalizedText> = {
  pickPhoto: {
    'zh-TW': '選擇相簿圖片',
    en: 'Choose Photo',
    vi: 'Chọn ảnh từ thư viện',
    id: 'Pilih Foto Galeri',
    tl: 'Pumili ng Larawan',
    th: 'เลือกรูปจากอัลบั้ม',
  },
  takePhoto: {
    'zh-TW': '手機直接拍照',
    en: 'Take Photo',
    vi: 'Chụp ảnh trực tiếp',
    id: 'Ambil Foto Kamera',
    tl: 'Kumuha ng Larawan',
    th: 'ถ่ายรูปด้วยกล้อง',
  },
  loadSample: {
    'zh-TW': '先載入示範樣張試用',
    en: 'Try Sample ID Card',
    vi: 'Dùng ảnh mẫu thử nghiệm',
    id: 'Coba Contoh Kartu ID',
    tl: 'Subukan ang Sample ID',
    th: 'ทดลองใช้ภาพตัวอย่าง',
  },
  addDate: {
    'zh-TW': '+ 加上今日日期',
    en: '+ Add Today Date',
    vi: '+ Thêm ngày hôm nay',
    id: '+ Tambah Tanggal Hari Ini',
    tl: '+ Idagdag Petsa Ngayon',
    th: '+ เพิ่มวันที่วันนี้',
  },
  colorLabel: {
    'zh-TW': '文字顏色',
    en: 'Text Color',
    vi: 'Màu chữ',
    id: 'Warna Teks',
    tl: 'Kulay ng Teksto',
    th: 'สีข้อความ',
  },
  opacityLabel: {
    'zh-TW': '透明度',
    en: 'Opacity',
    vi: 'Độ mờ',
    id: 'Transparansi',
    tl: 'Linaw / Opacity',
    th: 'ความโปร่งใส',
  },
  sizeLabel: {
    'zh-TW': '字體大小',
    en: 'Font Size',
    vi: 'Cỡ chữ',
    id: 'Ukuran Font',
    tl: 'Laki ng Font',
    th: 'ขนาดตัวอักษร',
  },
  angleLabel: {
    'zh-TW': '旋轉角度',
    en: 'Rotation Angle',
    vi: 'Góc xoay',
    id: 'Sudut Putar',
    tl: 'Anggulo',
    th: 'มุมหมุน',
  },
  densityLabel: {
    'zh-TW': '滿版重複密度',
    en: 'Tile Density',
    vi: 'Mật độ lặp lại',
    id: 'Kepadatan Teks',
    tl: 'Dami ng Ulit',
    th: 'ความถี่ลายน้ำ',
  },
};

export const WatermarkTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const [options, setOptions] = useState<WatermarkOptions>(DEFAULT_OPTIONS);
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [isSampleImage, setIsSampleImage] = useState<boolean>(false);
  const [fileNameBase, setFileNameBase] = useState<string>('證件浮水印');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [downloaded, setDownloaded] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const albumInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Re-render canvas whenever image or options change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImage) return;
    renderWatermarkedCanvas(canvas, sourceImage, options);
  }, [sourceImage, options]);

  const loadImageFromFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('請選擇圖片檔案（JPG、PNG、HEIC 等常見照片格式）。');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const strippedName = file.name.replace(/\.[^/.]+$/, '').trim() || '證件';
      setFileNameBase(`${strippedName}_浮水印`);
      setIsSampleImage(false);
      setSourceImage(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setErrorMsg('無法讀取此圖片格式，建議改用 JPG 或 PNG 照片再試一次。');
    };
    img.src = objectUrl;
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadImageFromFile(file);
    }
    e.target.value = '';
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    const dataUrl = createSampleIdDataUrl();
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      setFileNameBase('示範證件_浮水印');
      setIsSampleImage(true);
      setSourceImage(img);
    };
    img.src = dataUrl;
  };

  const handleClearImage = () => {
    setSourceImage(null);
    setIsSampleImage(false);
    setErrorMsg(null);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleAppendTodayDate = () => {
    const dateLabel = `（${getTodayTaiwanDateLabel()}）`;
    setOptions((prev) => {
      if (prev.text.includes(dateLabel)) return prev;
      return {
        ...prev,
        text: `${prev.text.trim()} ${dateLabel}`.trim(),
      };
    });
  };

  const handleResetOptions = () => {
    setOptions(DEFAULT_OPTIONS);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImage) return;

    renderWatermarkedCanvas(canvas, sourceImage, options);

    const downloadFilename = `${fileNameBase}.jpg`;
    const triggerAnchorDownload = (href: string, revokeAfter?: string) => {
      const link = document.createElement('a');
      link.download = downloadFilename;
      link.href = href;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (revokeAfter) {
        window.setTimeout(() => URL.revokeObjectURL(revokeAfter), 1500);
      }
      setDownloaded(true);
      showToast(t('toastDownloaded'), 'lavender');
      window.setTimeout(() => setDownloaded(false), 2400);
    };

    if (canvas.toBlob) {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            triggerAnchorDownload(url, url);
          } else {
            const fallbackUrl = canvas.toDataURL('image/jpeg', 0.95);
            triggerAnchorDownload(fallbackUrl);
          }
        },
        'image/jpeg',
        0.95
      );
    } else {
      const fallbackUrl = canvas.toDataURL('image/jpeg', 0.95);
      triggerAnchorDownload(fallbackUrl);
    }
  };

  return (
    <section
      id="tool-5"
      aria-labelledby="tool-5-heading"
      className={isActive ? 'block space-y-6' : 'hidden'}
    >
      {/* Hidden File Inputs for Album & Mobile Camera */}
      <input
        ref={albumInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Section Header + Cute Local-Only Shield Badge */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#F3EEFD] dark:bg-[#2D2542] text-[#5E40B8] dark:text-[#CCB9F7] border-2 border-[#E3D7FA] dark:border-[#493A6E] shadow-xs">
            <ShieldCheck className="w-4 h-4 text-[#A084E8] dark:text-[#B59DF0]" aria-hidden="true" />
            <span>{t('localPrivacyBadge')}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FAF8F5] dark:bg-[#302A27] text-[#6B7280] dark:text-[#B5ABA2] border-2 border-[#F0ECE6] dark:border-[#3B3430]">
            HTML5 Canvas 離線繪製
          </span>
        </div>

        <h1
          id="tool-5-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2D3142] dark:text-[#FAF5F0] text-balance"
        >
          🛡️ {t('tool_watermark_full')}
        </h1>
        <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#B5ABA2] max-w-2xl">
          {t('tool_watermark_desc')}
        </p>
      </div>

      {/* Cute Privacy Guarantee Pastel Banner */}
      <div className="bento-card-static bg-[#F3EEFD] dark:bg-[#2D2542] border-[#E3D7FA] dark:border-[#493A6E] p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-[#A084E8] dark:bg-[#7A5CD6] text-white flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="text-xs sm:text-sm text-[#3F2E75] dark:text-[#E6DCFA] leading-relaxed">
          <strong className="font-extrabold text-[#5E40B8] dark:text-[#D9C8FF]">
            100% 瀏覽器本地處理，照片絕不上傳任何伺服器：
          </strong>
          所有圖片讀取、斜向浮水印繪製與高畫質合成皆在您的手機／電腦記憶體中完成，關閉分頁即自動消失，身分證、居留證（ARC）、健保卡都能安心防護。
        </div>
      </div>

      {/* Main 2-Column Desktop Workbench (Left: Controls / Right: Sticky Live Preview) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Upload & Watermark Controls */}
        <div className="lg:col-span-6 space-y-6">
          {/* Upload / Camera Card */}
          <div className="bento-card-static p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#2D3142] dark:text-[#FAF5F0]">
                {t('wm_uploadStep')}
              </h2>
              {sourceImage && (
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#C62834] dark:text-[#FFA0A6] bg-[#FFECEE] dark:bg-[#3E2125] hover:brightness-95 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('clear')}
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) loadImageFromFile(dropped);
              }}
              className={`rounded-[18px] border-2 border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? 'border-[#A084E8] dark:border-[#B59DF0] bg-[#F3EEFD] dark:bg-[#2D2542]'
                  : 'border-[#E0D6F5] dark:border-[#493A6E] bg-[#FAF8F5] dark:bg-[#1C1917]'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => albumInputRef.current?.click()}
                  className="tactile-btn min-h-[48px] px-4 py-2.5 text-sm font-extrabold text-white bg-[#A084E8] hover:bg-[#8E6FE0] dark:bg-[#8D6EE2] dark:hover:bg-[#9D80EB] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{pick(WL.pickPhoto)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="tactile-btn-soft min-h-[48px] px-4 py-2.5 text-sm font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] border-[#E3D7FA] dark:border-[#493A6E] hover:bg-[#E8DDFC] dark:hover:bg-[#382E52] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>{pick(WL.takePhoto)}</span>
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#6B7280] dark:text-[#B5ABA2]">
                <span>JPG / PNG</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] hover:underline cursor-pointer"
                >
                  ✨ {pick(WL.loadSample)}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="mt-3 text-xs font-bold text-[#C62834] dark:text-[#FFA0A6] bg-[#FFECEE] dark:bg-[#3E2125] px-3.5 py-2 rounded-xl">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Watermark Controls Card */}
          <div className="bento-card-static p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b-2 border-[#F0ECE6] dark:border-[#3B3430]">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#2D3142] dark:text-[#FAF5F0]">
                {t('wm_styleStep')}
              </h2>
              <button
                type="button"
                onClick={handleResetOptions}
                className="tactile-btn-soft inline-flex items-center gap-1 min-h-[38px] px-3 text-xs font-bold text-[#6B7280] dark:text-[#B5ABA2] bg-[#FAF8F5] dark:bg-[#302A27] hover:text-[#5E40B8] dark:hover:text-[#CCB9F7] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t('reset')}
              </button>
            </div>

            {/* Quick Presets & Text Input */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <label
                  htmlFor="watermark-text-input"
                  className="text-sm font-bold text-[#2D3142] dark:text-[#FAF5F0]"
                >
                  {t('wm_styleStep')}
                </label>
                <button
                  type="button"
                  onClick={handleAppendTodayDate}
                  className="text-xs font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] px-3 py-1 rounded-full hover:brightness-95 transition-all cursor-pointer"
                >
                  {pick(WL.addDate)}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-3.5">
                {TAIWAN_WATERMARK_PRESETS.map((preset) => {
                  const active = options.text.startsWith(preset.text);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, text: preset.text }))
                      }
                      className={`min-h-[40px] px-3.5 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer ${
                        active
                          ? 'tactile-btn bg-[#A084E8] dark:bg-[#8D6EE2] text-white'
                          : 'tactile-btn-soft bg-[#FAF8F5] dark:bg-[#302A27] text-[#2D3142] dark:text-[#FAF5F0] hover:border-[#A084E8]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <input
                id="watermark-text-input"
                type="text"
                maxLength={60}
                value={options.text}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, text: e.target.value }))
                }
                placeholder="輸入自訂警示文字，例如：僅供〇〇公司報到使用"
                className="tactile-input tactile-input-lavender w-full px-4 py-2.5 text-base sm:text-sm font-medium placeholder:text-[#9CA3AF] dark:placeholder:text-[#7F756D]"
              />
            </div>

            {/* Color Selection */}
            <div className="pt-4 border-t-2 border-[#F0ECE6] dark:border-[#3B3430]">
              <span className="block text-sm font-bold text-[#2D3142] dark:text-[#FAF5F0] mb-2.5">
                {pick(WL.colorLabel)}
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(['black', 'white', 'red'] as WatermarkColorKey[]).map(
                  (colorKey) => {
                    const info = WATERMARK_COLOR_MAP[colorKey];
                    const selected = options.color === colorKey;
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({ ...prev, color: colorKey }))
                        }
                        className={`min-h-[46px] px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          selected
                            ? 'tactile-btn bg-[#A084E8] dark:bg-[#8D6EE2] text-white'
                            : 'tactile-btn-soft bg-[#FAF8F5] dark:bg-[#302A27] text-[#2D3142] dark:text-[#FAF5F0] hover:border-[#A084E8]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-3.5 h-3.5 rounded-full shrink-0 ${info.swatchClass}`}
                        />
                        <span>{info.label}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Sliders */}
            <div className="pt-4 border-t-2 border-[#F0ECE6] dark:border-[#3B3430] space-y-4">
              {/* Opacity */}
              <div>
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                  <label
                    htmlFor="wm-opacity"
                    className="font-bold text-[#2D3142] dark:text-[#FAF5F0]"
                  >
                    {pick(WL.opacityLabel)}
                  </label>
                  <span className="font-mono tabular-nums font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] px-2.5 py-0.5 rounded-full">
                    {options.opacity}%
                  </span>
                </div>
                <input
                  id="wm-opacity"
                  type="range"
                  min={10}
                  max={90}
                  step={2}
                  value={options.opacity}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      opacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#A084E8] dark:accent-[#B59DF0] cursor-pointer h-6"
                />
              </div>

              {/* Font Size */}
              <div>
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                  <label
                    htmlFor="wm-fontsize"
                    className="font-bold text-[#2D3142] dark:text-[#FAF5F0]"
                  >
                    {pick(WL.sizeLabel)}
                  </label>
                  <span className="font-mono tabular-nums font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] px-2.5 py-0.5 rounded-full">
                    {options.fontSizeScale}
                  </span>
                </div>
                <input
                  id="wm-fontsize"
                  type="range"
                  min={16}
                  max={60}
                  step={2}
                  value={options.fontSizeScale}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      fontSizeScale: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#A084E8] dark:accent-[#B59DF0] cursor-pointer h-6"
                />
              </div>

              {/* Angle */}
              <div>
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                  <label
                    htmlFor="wm-angle"
                    className="font-bold text-[#2D3142] dark:text-[#FAF5F0]"
                  >
                    {pick(WL.angleLabel)}
                  </label>
                  <span className="font-mono tabular-nums font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] px-2.5 py-0.5 rounded-full">
                    {options.angleDeg > 0
                      ? `+${options.angleDeg}°`
                      : `${options.angleDeg}°`}
                  </span>
                </div>
                <input
                  id="wm-angle"
                  type="range"
                  min={-60}
                  max={60}
                  step={2}
                  value={options.angleDeg}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      angleDeg: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#A084E8] dark:accent-[#B59DF0] cursor-pointer h-6"
                />
              </div>

              {/* Density */}
              <div>
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                  <label
                    htmlFor="wm-density"
                    className="font-bold text-[#2D3142] dark:text-[#FAF5F0]"
                  >
                    {pick(WL.densityLabel)}
                  </label>
                  <span className="font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] px-2.5 py-0.5 rounded-full">
                    {DENSITY_LABELS[options.density - 1] ?? '適中'}
                  </span>
                </div>
                <input
                  id="wm-density"
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={options.density}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      density: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#A084E8] dark:accent-[#B59DF0] cursor-pointer h-6"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Live Canvas Preview & Download */}
        <div className="lg:col-span-6 lg:sticky lg:top-6">
          <div className="bento-card-static overflow-hidden">
            <div className="bg-[#A084E8] dark:bg-[#5E40B8] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base sm:text-lg font-extrabold">
                    {t('wm_previewTitle')}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    100% Local
                  </span>
                </div>
                <p className="text-xs text-[#F3EEFD] mt-0.5">
                  {sourceImage
                    ? isSampleImage
                      ? 'Sample ID · Ready'
                      : 'Ready to download'
                    : t('wm_uploadStep')}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {sourceImage ? (
                <div className="rounded-[18px] overflow-hidden border-2 border-[#F0ECE6] dark:border-[#3B3430] bg-[#FAF8F5] dark:bg-[#1C1917] p-1">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-auto block max-h-[520px] object-contain mx-auto rounded-[14px]"
                  />
                </div>
              ) : (
                <div className="rounded-[18px] border-2 border-dashed border-[#E3D7FA] dark:border-[#493A6E] bg-[#FAF8F5] dark:bg-[#1C1917] min-h-[290px] flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 rounded-3xl bg-[#F3EEFD] dark:bg-[#2D2542] flex items-center justify-center mb-3.5">
                    <ShieldCheck
                      className="w-8 h-8 text-[#A084E8] dark:text-[#B59DF0]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="font-display text-base font-extrabold text-[#2D3142] dark:text-[#FAF5F0]">
                    {t('wm_uploadStep')}
                  </p>
                  <p className="mt-1.5 text-xs text-[#6B7280] dark:text-[#B5ABA2] max-w-xs leading-relaxed">
                    {t('localPrivacyBadge')}
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="tactile-btn-soft mt-4 min-h-[44px] px-5 py-2 text-xs sm:text-sm font-extrabold text-[#5E40B8] dark:text-[#CCB9F7] bg-[#F3EEFD] dark:bg-[#2D2542] border-[#E3D7FA] dark:border-[#493A6E] hover:bg-[#E8DDFC] dark:hover:bg-[#382E52] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>{pick(WL.loadSample)}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={!sourceImage}
                onClick={handleDownload}
                className={`tactile-btn mt-5 w-full min-h-[52px] px-5 py-3 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 ${
                  !sourceImage
                    ? 'bg-[#E6E0D8] dark:bg-[#38322E] text-[#9A9088] dark:text-[#756B63] border-b-0 cursor-not-allowed'
                    : downloaded
                    ? 'bg-[#4ECDC4] text-[#0E3F3B] cursor-pointer'
                    : 'bg-[#A084E8] hover:bg-[#8E6FE0] dark:bg-[#8D6EE2] dark:hover:bg-[#9D80EB] text-white cursor-pointer'
                }`}
              >
                {downloaded ? (
                  <>
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <span>{t('toastDownloaded')}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" aria-hidden="true" />
                    <span>{t('wm_downloadBtn')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <CompactPromoStrip
        sectionId="watermark-promo-section"
        heading="證件加上浮水印還不夠？全方位守護數位個資與實體防盜"
        subHint="加密 VPN 與 RFID 防盜卡夾精選"
        items={WATERMARK_PROMO_ITEMS}
      />
    </section>
  );
};
