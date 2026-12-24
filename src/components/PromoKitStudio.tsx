import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import {
  buildPromoPosts,
  buildToolPromoUrl,
  DEFAULT_PROMO_SITE_URL,
  normalizePromoSiteUrl,
  PROMO_TOOL_QUICK_LINKS,
  PROMO_VISUAL_COPY,
} from '../data/promoKitData';
import { useI18n } from '../i18n/I18nContext';
import { LangCode } from '../i18n/types';
import {
  PROMO_GRAPHIC_SPECS,
  PromoGraphicId,
  renderPromoGraphicDataUrl,
} from '../utils/promoGraphicsCanvas';
import {
  createPromoQrImage,
  drawPromoVideoFrame,
  pickSupportedVideoMimeType,
  PROMO_VIDEO_DURATION_SEC,
  PROMO_VIDEO_HEIGHT,
  PROMO_VIDEO_SCENES,
  PROMO_VIDEO_WIDTH,
  recordPromoVideo30s,
} from '../utils/promoVideoEngine';

type PromoTab = 'posts' | 'graphics' | 'video';

const STUDIO_LANGS: { code: LangCode; label: string; short: string }[] = [
  { code: 'zh-TW', label: '繁體中文', short: '繁中' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'vi', label: 'Tiếng Việt', short: '越語' },
  { code: 'id', label: 'Bahasa Indonesia', short: '印尼' },
  { code: 'tl', label: 'Tagalog', short: '菲語' },
  { code: 'th', label: 'ภาษาไทย', short: '泰語' },
];

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function triggerDownloadUrl(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.min(PROMO_VIDEO_DURATION_SEC, Math.floor(sec)));
  return `00:${String(clamped).padStart(2, '0')}`;
}

interface PromoKitStudioProps {
  onExit: () => void;
}

export function PromoKitStudio({ onExit }: PromoKitStudioProps) {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<PromoTab>('posts');
  const [siteUrlInput, setSiteUrlInput] = useState<string>(DEFAULT_PROMO_SITE_URL);
  const [studioLang, setStudioLang] = useState<LangCode>('zh-TW');
  const [postFilter, setPostFilter] = useState<'all' | LangCode>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Graphics state
  const [graphicUrls, setGraphicUrls] = useState<Partial<Record<PromoGraphicId, string>>>({});
  const [isRenderingGraphics, setIsRenderingGraphics] = useState<boolean>(false);

  // 30s Vertical Video preview & recording state
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrCacheRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const currentSecRef = useRef<number>(0);
  const [withMusic, setWithMusic] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [recordSec, setRecordSec] = useState<number>(0);
  const recordAbortRef = useRef<AbortController | null>(null);

  const normalizedUrl = useMemo(() => normalizePromoSiteUrl(siteUrlInput), [siteUrlInput]);
  const allPosts = useMemo(() => buildPromoPosts(normalizedUrl), [normalizedUrl]);
  const visiblePosts = useMemo(
    () => (postFilter === 'all' ? allPosts : allPosts.filter((p) => p.lang === postFilter)),
    [allPosts, postFilter]
  );

  const visualCopy = PROMO_VISUAL_COPY[studioLang];
  const videoCaptionText = useMemo(
    () => visualCopy.videoSocialCaption.replace('{{URL}}', normalizedUrl),
    [visualCopy, normalizedUrl]
  );
  const videoSupportInfo = useMemo(() => pickSupportedVideoMimeType(), []);

  // Generate QR code cache whenever target URL changes
  useEffect(() => {
    let cancelled = false;
    void createPromoQrImage(normalizedUrl)
      .then((qrCanvas) => {
        if (!cancelled) {
          qrCacheRef.current = qrCanvas;
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            drawPromoVideoFrame(ctx, currentSecRef.current, studioLang, normalizedUrl, qrCanvas);
          }
        }
      })
      .catch(() => {
        // Ignore QR generation errors
      });
    return () => {
      cancelled = true;
    };
  }, [normalizedUrl, studioLang]);

  // Render all 5 HD promotional PNG graphics when Graphics tab is open or lang/url changes
  useEffect(() => {
    if (activeTab !== 'graphics') return;
    let cancelled = false;
    setIsRenderingGraphics(true);

    const renderAll = async () => {
      const next: Partial<Record<PromoGraphicId, string>> = {};
      for (const spec of PROMO_GRAPHIC_SPECS) {
        if (cancelled) return;
        const url = await renderPromoGraphicDataUrl(spec.id, studioLang, normalizedUrl);
        next[spec.id] = url;
      }
      if (!cancelled) {
        setGraphicUrls(next);
        setIsRenderingGraphics(false);
      }
    };

    void renderAll();
    return () => {
      cancelled = true;
    };
  }, [activeTab, studioLang, normalizedUrl]);

  // Live 9:16 Video Canvas Preview Loop
  useEffect(() => {
    if (activeTab !== 'video') return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    drawPromoVideoFrame(ctx, currentSecRef.current, studioLang, normalizedUrl, qrCacheRef.current);

    if (!isPlaying || isRecording) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      let next = currentSecRef.current + dt;
      if (next >= PROMO_VIDEO_DURATION_SEC) {
        next = 0;
      }
      currentSecRef.current = next;
      setCurrentSec(next);
      drawPromoVideoFrame(ctx, next, studioLang, normalizedUrl, qrCacheRef.current);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, isPlaying, isRecording, studioLang, normalizedUrl]);

  // Abort active recording if component unmounts
  useEffect(() => {
    return () => {
      recordAbortRef.current?.abort();
    };
  }, []);

  const handleCopy = async (id: string, text: string, toastMsg = '已複製到剪貼簿 ✨') => {
    const ok = await copyTextReliable(text);
    if (ok) {
      setCopiedId(id);
      showToast(toastMsg, 'mint');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  const handleDownloadSingleGraphic = (id: PromoGraphicId) => {
    const dataUrl = graphicUrls[id];
    const spec = PROMO_GRAPHIC_SPECS.find((s) => s.id === id);
    if (!dataUrl || !spec) return;
    triggerDownloadUrl(dataUrl, `${spec.filenamePrefix}-${studioLang}.png`);
    showToast(`已下載高清圖卡（${spec.dimensionsLabel}）✨`, 'mint');
  };

  const handleDownloadAllGraphics = () => {
    PROMO_GRAPHIC_SPECS.forEach((spec, idx) => {
      const dataUrl = graphicUrls[spec.id];
      if (!dataUrl) return;
      window.setTimeout(() => {
        triggerDownloadUrl(dataUrl, `${spec.filenamePrefix}-${studioLang}.png`);
      }, idx * 260);
    });
    showToast('已開始依序下載全部 5 張高清宣傳圖卡 ✨', 'mint');
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(PROMO_VIDEO_DURATION_SEC, sec));
    currentSecRef.current = clamped;
    setCurrentSec(clamped);
    const ctx = previewCanvasRef.current?.getContext('2d');
    if (ctx) {
      drawPromoVideoFrame(ctx, clamped, studioLang, normalizedUrl, qrCacheRef.current);
    }
  };

  const handleStartRecordVideo = async () => {
    if (isRecording) return;
    const controller = new AbortController();
    recordAbortRef.current = controller;
    setIsRecording(true);
    setIsPlaying(false);
    setRecordProgress(0);
    setRecordSec(0);

    try {
      const result = await recordPromoVideo30s({
        lang: studioLang,
        siteUrl: normalizedUrl,
        withMusic,
        signal: controller.signal,
        onProgress: (ratio, sec) => {
          setRecordProgress(Math.round(ratio * 100));
          setRecordSec(sec);
          currentSecRef.current = sec;
          setCurrentSec(sec);
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            drawPromoVideoFrame(ctx, sec, studioLang, normalizedUrl, qrCacheRef.current);
          }
        },
      });

      const objectUrl = URL.createObjectURL(result.blob);
      triggerDownloadUrl(objectUrl, `tw-micro-tool-30s-${studioLang}.${result.extension}`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
      showToast(`30 秒直式短片已生成並下載（.${result.extension}）✨`, 'mint');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'RECORDING_ABORTED') {
        showToast('已取消錄製短片', 'peach');
      } else {
        showToast('此瀏覽器暫不支援影片錄製，建議改用 Chrome 或 Edge 桌面版開啟', 'peach');
      }
    } finally {
      recordAbortRef.current = null;
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const handleCancelRecording = () => {
    recordAbortRef.current?.abort();
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Clean Single-Row Studio Header */}
      <header className="sticky top-0 z-30 h-16 bg-[var(--bg-card)]/95 backdrop-blur-md border-b-2 border-[var(--border-notebook)]">
        <div className="max-w-[1120px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onExit}
            className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>返回工具箱</span>
          </button>

          <div className="min-w-0 text-center">
            <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
              站長專屬推廣素材工作室
            </h1>
            <div className="hidden sm:flex items-center justify-center gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
              <span>隱藏網址 ?promo=1</span>
              <span aria-hidden="true">·</span>
              <span>六國貼文</span>
              <span aria-hidden="true">·</span>
              <span>實機圖卡與海報</span>
              <span aria-hidden="true">·</span>
              <span>9:16 30秒短片</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy('promo-studio-url', `${normalizedUrl}?promo=1`, '已複製站長隱藏頁網址 ✨')}
            className="tactile-btn-soft min-h-[40px] px-3 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedId === 'promo-studio-url' ? (
              <Check className="w-3.5 h-3.5 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
            ) : (
              <Link2 className="w-3.5 h-3.5 text-[#1877A8] dark:text-[#74CDF2]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">複製本頁連結</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Global Controls: Target URL + 6-Language Preview Switcher */}
        <section className="bento-card-static p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="space-y-1.5">
              <label
                htmlFor="promo-site-url"
                className="block text-xs font-extrabold text-[var(--text-secondary)]"
              >
                對外推廣正式網址（所有貼文、QR Code 與短片結尾自動同步）
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="promo-site-url"
                  type="url"
                  value={siteUrlInput}
                  onChange={(e) => setSiteUrlInput(e.target.value)}
                  className="tactile-input flex-1 px-4 text-sm font-mono tabular-nums"
                  placeholder={DEFAULT_PROMO_SITE_URL}
                />
                {siteUrlInput !== DEFAULT_PROMO_SITE_URL && (
                  <button
                    type="button"
                    onClick={() => setSiteUrlInput(DEFAULT_PROMO_SITE_URL)}
                    className="tactile-btn-soft min-h-[48px] px-3.5 text-xs font-bold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    重設預設
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-[var(--text-secondary)] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>圖卡與 30 秒短片字幕語系</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STUDIO_LANGS.map((item) => {
                  const selected = studioLang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      disabled={isRecording}
                      onClick={() => setStudioLang(item.code)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        selected
                          ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142]'
                          : 'bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3 Main Studio Tabs */}
          <div className="pt-2 border-t-2 border-[var(--border-notebook)] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-extrabold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'posts'
                  ? 'bg-[#FF8A80] text-[#2D3142] shadow-sm'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>1. 六國推廣貼文 (7)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('graphics')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-extrabold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'graphics'
                  ? 'bg-[#4ECDC4] text-[#173533] shadow-sm'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ImageIcon className="w-4 h-4" aria-hidden="true" />
              <span>2. 實機展示圖 & QR 海報 (5)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-extrabold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'video'
                  ? 'bg-[#A084E8] text-white shadow-sm'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Film className="w-4 h-4" aria-hidden="true" />
              <span>3. 30 秒直式教學短片 (9:16)</span>
            </button>
          </div>
        </section>

        {/* ================================================================ */}
        {/* TAB 1: 6-Language Social Post Templates + 12 Tool Deep Links     */}
        {/* ================================================================ */}
        {activeTab === 'posts' && (
          <div className="space-y-6">
            {/* Platform / Language Filter Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPostFilter('all')}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-extrabold cursor-pointer ${
                  postFilter === 'all'
                    ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142]'
                    : 'bg-[var(--bg-card)] border-2 border-[var(--border-notebook)] text-[var(--text-secondary)]'
                }`}
              >
                全部語系 ({allPosts.length})
              </button>
              {STUDIO_LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setPostFilter(l.code)}
                  className={`min-h-[38px] px-3.5 rounded-full text-xs font-extrabold cursor-pointer ${
                    postFilter === l.code
                      ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142]'
                      : 'bg-[var(--bg-card)] border-2 border-[var(--border-notebook)] text-[var(--text-secondary)]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            {/* Post Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {visiblePosts.map((post) => {
                const isCopied = copiedId === post.id;
                return (
                  <article
                    key={post.id}
                    className="bento-card-static p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-secondary)] flex items-center flex-wrap gap-1.5">
                            <span className="text-[#D94E43] dark:text-[#FF9E96] font-extrabold">
                              {post.platform}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.audience}</span>
                          </div>
                          <h2 className="mt-1 font-display text-base font-extrabold text-[var(--text-primary)]">
                            {post.title}
                          </h2>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(post.id, post.body, `已複製「${post.platform}」推廣貼文 ✨`)
                          }
                          className={`tactile-btn min-h-[40px] px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            isCopied
                              ? 'bg-[#147D75] text-white'
                              : 'bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533]'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>已複製</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>複製貼文</span>
                            </>
                          )}
                        </button>
                      </div>

                      <pre className="p-4 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-xs sm:text-[13px] leading-relaxed font-sans whitespace-pre-wrap break-words text-[var(--text-primary)] max-h-[340px] overflow-y-auto">
                        {post.body}
                      </pre>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 12 Tool Direct Deep-Link Copy Board */}
            <section className="bento-card-static p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  12 大工具專屬直達網址（分眾留言回覆專用）
                </h2>
                <p className="text-xs font-semibold text-[var(--text-secondary)] mt-0.5">
                  在租屋、省錢、移工或旅遊討論串回覆問題時，直接貼上單一工具網址轉化率最高。
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PROMO_TOOL_QUICK_LINKS.map((tool) => {
                  const link = buildToolPromoUrl(normalizedUrl, tool.id);
                  const isCopied = copiedId === `link-${tool.id}`;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => void handleCopy(`link-${tool.id}`, link, `已複製「${t(tool.shortKey)}」專屬連結 ✨`)}
                      className="p-3 rounded-2xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border-2 border-[var(--border-notebook)] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {tool.emoji} {t(tool.shortKey)}
                        </span>
                        <span className="block font-mono text-[11px] text-[var(--text-secondary)] truncate">
                          ?tool={tool.id}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF]">
                        {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: HD Realistic Promo Graphics (4x 1080x1080 + A6 QR Poster) */}
        {/* ================================================================ */}
        {activeTab === 'graphics' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                  高畫質實機展示圖卡與實體 QR Code 海報（目前語系：{visualCopy.langLabel}）
                </h2>
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  適合直接搭配 Threads、Dcard、FB 社團與 IG 輪播發文；第 5 張 A6 海報可直接列印張貼於商店或佈告欄。
                </p>
              </div>
              <button
                type="button"
                disabled={isRenderingGraphics}
                onClick={handleDownloadAllGraphics}
                className="tactile-btn min-h-[44px] px-5 py-2 text-xs sm:text-sm font-extrabold bg-[#FF8A80] hover:bg-[#F57A70] text-[#2D3142] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>下載全部 5 張高清 PNG</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PROMO_GRAPHIC_SPECS.map((spec) => {
                const src = graphicUrls[spec.id];
                const isPoster = spec.id === 'poster-a6-qr';
                return (
                  <div
                    key={spec.id}
                    className={`bento-card-static p-4 flex flex-col gap-3.5 ${
                      isPoster ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                          {spec.label}
                        </h3>
                        <div className="font-mono tabular-nums text-[11px] font-semibold text-[var(--text-secondary)]">
                          {spec.dimensionsLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!src || isRenderingGraphics}
                        onClick={() => handleDownloadSingleGraphic(spec.id)}
                        className="tactile-btn min-h-[40px] px-4 py-1.5 text-xs font-extrabold bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>下載 PNG</span>
                      </button>
                    </div>

                    <div
                      className={`rounded-2xl overflow-hidden border-2 border-[var(--border-notebook)] bg-[var(--bg-canvas)] flex items-center justify-center ${
                        isPoster ? 'max-w-[440px] mx-auto w-full' : 'w-full'
                      }`}
                    >
                      {src && !isRenderingGraphics ? (
                        <img
                          src={src}
                          alt={spec.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto block"
                        />
                      ) : (
                        <div
                          className={`w-full bg-[var(--bg-subtle)] animate-pulse ${
                            isPoster ? 'aspect-[1240/1748]' : 'aspect-square'
                          }`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: 30-Second Vertical 9:16 Tutorial Video Studio             */}
        {/* ================================================================ */}
        {activeTab === 'video' && (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
            {/* Left Column: Live 9:16 Canvas Player */}
            <div className="bento-card-static p-4 space-y-3.5">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[var(--border-notebook)] bg-[#FAF8F5] aspect-[9/16] w-full max-w-[340px] mx-auto">
                <canvas
                  ref={previewCanvasRef}
                  width={PROMO_VIDEO_WIDTH}
                  height={PROMO_VIDEO_HEIGHT}
                  className="w-full h-full block"
                />
                {isRecording && (
                  <div className="absolute inset-x-3 top-3 rounded-2xl bg-[#2D3142]/92 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span>錄製中 {formatClock(recordSec)} / 00:30</span>
                    <span className="font-mono tabular-nums text-[#FFD166]">{recordProgress}%</span>
                  </div>
                )}
              </div>

              {/* Playback Scrubber & Controls */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums font-bold text-[var(--text-secondary)]">
                  <span>{formatClock(currentSec)}</span>
                  <span>00:30</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={PROMO_VIDEO_DURATION_SEC}
                  step={0.1}
                  disabled={isRecording}
                  value={currentSec}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="影片時間軸"
                  className="w-full accent-[#A084E8] cursor-pointer disabled:opacity-50"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="tactile-btn-soft flex-1 min-h-[42px] px-3 py-2 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>暫停預覽</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>播放預覽</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      handleSeek(0);
                      setIsPlaying(true);
                    }}
                    className="tactile-btn-soft min-h-[42px] px-3.5 py-2 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>重播</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Export Controls, Storyboard & Social Caption */}
            <div className="space-y-5">
              {/* Main Recording & Export Card */}
              <div className="bento-card-static p-5 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    30 秒直式教學短片匯出（1080×1920 · 9:16）
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] mt-1">
                    純瀏覽器本機 30fps 渲染錄製，零浮水印、零 API 費用。目前語系：
                    <strong className="text-[var(--text-primary)]"> {visualCopy.langLabel}</strong>
                    （可在上方隨時切換 6 國字幕各產一支短片！）。
                  </p>
                </div>

                {/* Audio BGM Toggle */}
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {withMusic ? (
                      <Volume2 className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF] shrink-0" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                        {withMusic ? '附帶輕快無版權合成配樂' : '靜音匯出（方便到 TikTok／Reels 配熱門音樂）'}
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        內建 Web Audio 原創柔美音效，上傳各平台皆不會有版權警告
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => setWithMusic((prev) => !prev)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                      withMusic
                        ? 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] border-2 border-[#4ECDC4]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-2 border-[var(--border-notebook)]'
                    }`}
                  >
                    {withMusic ? '已開啟配樂' : '改開配樂'}
                  </button>
                </div>

                {/* Recording Progress Bar */}
                {isRecording && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-[#5E40B8] dark:text-[#CCB9F7]">
                        正在即時錄製高畫質 30 秒短片，請保持此分頁在前景…
                      </span>
                      <span className="font-mono tabular-nums">{recordProgress}%</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-notebook)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#A084E8] transition-all duration-150"
                        style={{ width: `${recordProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Primary Export CTA */}
                <div className="flex flex-wrap items-center gap-3">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={!videoSupportInfo}
                      onClick={() => void handleStartRecordVideo()}
                      className="tactile-btn min-h-[50px] px-6 py-2.5 text-sm font-extrabold bg-[#A084E8] hover:bg-[#8E70DC] text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>
                        一鍵錄製並下載 30 秒短片（.{videoSupportInfo?.extension ?? 'webm'}）
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCancelRecording}
                      className="tactile-btn min-h-[50px] px-6 py-2.5 text-sm font-extrabold bg-[#FF5964] text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>取消錄製</span>
                    </button>
                  )}

                  {!videoSupportInfo && (
                    <span className="text-xs font-bold text-[#D94E43]">
                      目前瀏覽器不支援 MediaRecorder，建議改用 Chrome／Edge 桌面版開啟即可一鍵下載。
                    </span>
                  )}
                </div>
              </div>

              {/* 5-Scene Storyboard Quick-Jump Timeline */}
              <div className="bento-card-static p-5 space-y-3">
                <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                  30 秒 5 段分鏡導覽（點擊可立即跳轉預覽）
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PROMO_VIDEO_SCENES.map((scene) => {
                    const isCurrent =
                      currentSec >= scene.startSec &&
                      (currentSec < scene.endSec ||
                        (scene.index === PROMO_VIDEO_SCENES.length - 1 &&
                          currentSec <= PROMO_VIDEO_DURATION_SEC));
                    return (
                      <button
                        key={scene.index}
                        type="button"
                        disabled={isRecording}
                        onClick={() => handleSeek(scene.startSec + 0.35)}
                        className={`px-3.5 py-2.5 rounded-2xl text-left text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 ${
                          isCurrent
                            ? 'bg-[#F3EEFD] dark:bg-[#2D2542] text-[#5E40B8] dark:text-[#CCB9F7] border-2 border-[#A084E8]'
                            : 'bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border-2 border-[var(--border-notebook)]'
                        }`}
                      >
                        <span className="font-mono tabular-nums">{scene.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Matching TikTok / Reels / Shorts Caption + Hashtags */}
              <div className="bento-card-static p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                    搭配短片發布說明文＋Hashtags（{visualCopy.langLabel}）
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('video-caption', videoCaptionText, '已複製短片說明文與標籤 ✨')
                    }
                    className="tactile-btn min-h-[38px] px-3.5 py-1.5 text-xs font-extrabold bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === 'video-caption' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>已複製</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>複製說明文</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-xs leading-relaxed font-sans whitespace-pre-wrap break-words text-[var(--text-primary)]">
                  {videoCaptionText}
                </pre>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
