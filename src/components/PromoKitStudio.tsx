import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Subtitles,
  Upload,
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
import {
  buildPromoSrtContent,
  buildTimedCcCues,
  DEFAULT_PROMO_VOICE_SCRIPTS,
  FiveSceneScripts,
  PROMO_VOICE_STYLE_OPTIONS,
  PromoVoiceStyleId,
} from '../data/promoVoiceData';
import { useI18n } from '../i18n/I18nContext';
import { LangCode } from '../i18n/types';
import {
  checkPromoTtsAvailability,
  clearCachedLangVoices,
  ResolvedSceneVoiceTrack,
  resolveLangVoiceTracks,
  saveCachedSceneVoice,
  synthesizeSceneVoiceApi,
} from '../utils/promoAudioManager';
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
  PromoPreviewAudioController,
  recordPromoVideo30s,
} from '../utils/promoVideoEngine';

type PromoTab = 'posts' | 'graphics' | 'video';

const SCRIPT_STORAGE_KEY = 'tw-promo-voice-scripts-v1';

const STUDIO_LANGS: { code: LangCode; label: string; short: string }[] = [
  { code: 'zh-TW', label: '繁體中文', short: '繁中' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'vi', label: 'Tiếng Việt', short: '越語' },
  { code: 'id', label: 'Bahasa Indonesia', short: '印尼' },
  { code: 'tl', label: 'Tagalog', short: '菲語' },
  { code: 'th', label: 'ภาษาไทย', short: '泰語' },
];

function loadSavedScripts(): Record<LangCode, FiveSceneScripts> {
  const base: Record<LangCode, FiveSceneScripts> = {
    'zh-TW': [...DEFAULT_PROMO_VOICE_SCRIPTS['zh-TW']] as FiveSceneScripts,
    en: [...DEFAULT_PROMO_VOICE_SCRIPTS.en] as FiveSceneScripts,
    vi: [...DEFAULT_PROMO_VOICE_SCRIPTS.vi] as FiveSceneScripts,
    id: [...DEFAULT_PROMO_VOICE_SCRIPTS.id] as FiveSceneScripts,
    tl: [...DEFAULT_PROMO_VOICE_SCRIPTS.tl] as FiveSceneScripts,
    th: [...DEFAULT_PROMO_VOICE_SCRIPTS.th] as FiveSceneScripts,
  };
  try {
    const raw = window.localStorage.getItem(SCRIPT_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<LangCode, unknown>>;
    (Object.keys(base) as LangCode[]).forEach((lang) => {
      const val = parsed[lang];
      if (Array.isArray(val) && val.length === 5 && val.every((x) => typeof x === 'string')) {
        base[lang] = val as FiveSceneScripts;
      }
    });
  } catch {
    // Ignore storage errors
  }
  return base;
}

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

function triggerDownloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  // Include UTF-8 BOM so Windows players, Premiere & YouTube Studio decode CJK/Thai/Vietnamese cleanly
  const blob = new Blob([`\uFEFF${content}`], { type: mime });
  const url = URL.createObjectURL(blob);
  triggerDownloadUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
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
  const previewAudioRef = useRef<PromoPreviewAudioController | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetSceneRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentSec, setCurrentSec] = useState<number>(0);
  const currentSecRef = useRef<number>(0);

  // Voiceover, BGM & CC Subtitle states
  const [withVoice, setWithVoice] = useState<boolean>(true);
  const [withMusic, setWithMusic] = useState<boolean>(true);
  const [showCcSubtitles, setShowCcSubtitles] = useState<boolean>(true);
  const [voiceVolume, setVoiceVolume] = useState<number>(0.95);
  const [musicVolume, setMusicVolume] = useState<number>(0.7);
  const [voiceStyle, setVoiceStyle] = useState<PromoVoiceStyleId>('bright-sweet');
  const [scriptsByLang, setScriptsByLang] = useState<Record<LangCode, FiveSceneScripts>>(loadSavedScripts);

  const [ttsAvailable, setTtsAvailable] = useState<boolean>(false);
  const [ttsChecked, setTtsChecked] = useState<boolean>(false);
  const [voiceTracks, setVoiceTracks] = useState<ResolvedSceneVoiceTrack[]>([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState<boolean>(false);
  const [synthProgress, setSynthProgress] = useState<{ active: boolean; current: number; total: number }>({
    active: false,
    current: 0,
    total: 0,
  });
  const synthAbortRef = useRef<AbortController | null>(null);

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
  const currentScripts = scriptsByLang[studioLang];
  const defaultScripts = DEFAULT_PROMO_VOICE_SCRIPTS[studioLang];
  const ccCues = useMemo(() => buildTimedCcCues(currentScripts), [currentScripts]);
  const videoCaptionText = useMemo(
    () => visualCopy.videoSocialCaption.replace('{{URL}}', normalizedUrl),
    [visualCopy, normalizedUrl]
  );
  const videoSupportInfo = useMemo(() => pickSupportedVideoMimeType(), []);

  const readyVoiceCount = useMemo(
    () => voiceTracks.filter((tr) => tr.buffer !== null).length,
    [voiceTracks]
  );
  const hasStaleVoice = useMemo(
    () => voiceTracks.some((tr) => tr.buffer !== null && !tr.scriptMatches),
    [voiceTracks]
  );
  const hasCustomVoiceOrScript = useMemo(() => {
    const scriptChanged = currentScripts.some((s, i) => s.trim() !== defaultScripts[i].trim());
    const hasCustomClip = voiceTracks.some((tr) => tr.source === 'custom');
    return scriptChanged || hasCustomClip;
  }, [currentScripts, defaultScripts, voiceTracks]);

  const rawVoiceBuffers = useMemo(
    () => [0, 1, 2, 3, 4].map((idx) => voiceTracks.find((tr) => tr.sceneIndex === idx)?.buffer ?? null),
    [voiceTracks]
  );

  const selectedStyleMeta = useMemo(
    () => PROMO_VOICE_STYLE_OPTIONS.find((opt) => opt.id === voiceStyle) ?? PROMO_VOICE_STYLE_OPTIONS[0],
    [voiceStyle]
  );

  // Persist edited scripts locally
  useEffect(() => {
    try {
      window.localStorage.setItem(SCRIPT_STORAGE_KEY, JSON.stringify(scriptsByLang));
    } catch {
      // Ignore storage errors
    }
  }, [scriptsByLang]);

  // Check if backend AI TTS synthesis API is available (AI Studio vs static GitHub Pages)
  useEffect(() => {
    let cancelled = false;
    void checkPromoTtsAvailability().then((status) => {
      if (!cancelled) {
        setTtsAvailable(status.available);
        setTtsChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Resolve voice tracks for current language (IndexedDB custom cache -> bundled static MP3)
  const refreshVoiceTracks = useCallback(
    async (lang: LangCode, scripts: FiveSceneScripts) => {
      setIsLoadingVoices(true);
      const resolved = await resolveLangVoiceTracks(lang, scripts, DEFAULT_PROMO_VOICE_SCRIPTS[lang]);
      setVoiceTracks(resolved);
      setIsLoadingVoices(false);
      return resolved;
    },
    []
  );

  useEffect(() => {
    if (activeTab !== 'video') return;
    let cancelled = false;
    setIsLoadingVoices(true);
    void resolveLangVoiceTracks(studioLang, currentScripts, defaultScripts).then((resolved) => {
      if (!cancelled) {
        setVoiceTracks(resolved);
        setIsLoadingVoices(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, studioLang, currentScripts, defaultScripts]);

  // Stop audio preview when switching tabs, changing languages, or starting recording
  const stopPreviewAudio = useCallback(() => {
    previewAudioRef.current?.stop();
  }, []);

  useEffect(() => {
    stopPreviewAudio();
    setIsPlaying(false);
  }, [activeTab, studioLang, stopPreviewAudio]);

  // Generate QR code cache whenever target URL changes
  useEffect(() => {
    let cancelled = false;
    void createPromoQrImage(normalizedUrl)
      .then((qrCanvas) => {
        if (!cancelled) {
          qrCacheRef.current = qrCanvas;
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            drawPromoVideoFrame(ctx, currentSecRef.current, studioLang, normalizedUrl, qrCanvas, {
              showCcSubtitles,
              ccCues,
            });
          }
        }
      })
      .catch(() => {
        // Ignore QR generation errors
      });
    return () => {
      cancelled = true;
    };
  }, [normalizedUrl, studioLang, showCcSubtitles, ccCues]);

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

    drawPromoVideoFrame(ctx, currentSecRef.current, studioLang, normalizedUrl, qrCacheRef.current, {
      showCcSubtitles,
      ccCues,
    });

    if (!isPlaying || isRecording) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const next = currentSecRef.current + dt;
      if (next >= PROMO_VIDEO_DURATION_SEC) {
        currentSecRef.current = 0;
        setCurrentSec(0);
        setIsPlaying(false);
        stopPreviewAudio();
        drawPromoVideoFrame(ctx, 0, studioLang, normalizedUrl, qrCacheRef.current, {
          showCcSubtitles,
          ccCues,
        });
        return;
      }
      currentSecRef.current = next;
      setCurrentSec(next);
      drawPromoVideoFrame(ctx, next, studioLang, normalizedUrl, qrCacheRef.current, {
        showCcSubtitles,
        ccCues,
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, isPlaying, isRecording, studioLang, normalizedUrl, showCcSubtitles, ccCues, stopPreviewAudio]);

  // Cleanup audio & recordings on unmount
  useEffect(() => {
    return () => {
      recordAbortRef.current?.abort();
      synthAbortRef.current?.abort();
      previewAudioRef.current?.stop();
    };
  }, []);

  const ensureAudioController = (): PromoPreviewAudioController => {
    if (!previewAudioRef.current) {
      previewAudioRef.current = new PromoPreviewAudioController();
    }
    return previewAudioRef.current;
  };

  const startPlaybackFrom = useCallback(
    (startSec: number, tracksOverride?: (ArrayBuffer | null)[]) => {
      const clamped = Math.max(0, Math.min(PROMO_VIDEO_DURATION_SEC - 0.1, startSec));
      currentSecRef.current = clamped;
      setCurrentSec(clamped);
      setIsPlaying(true);
      const ctrl = ensureAudioController();
      void ctrl.start({
        fromSec: clamped,
        withVoice,
        withMusic,
        voiceVolume,
        musicVolume,
        voiceRawTracks: tracksOverride ?? rawVoiceBuffers,
      });
    },
    [withVoice, withMusic, voiceVolume, musicVolume, rawVoiceBuffers]
  );

  const handleTogglePlay = () => {
    if (isRecording) return;
    if (isPlaying) {
      stopPreviewAudio();
      setIsPlaying(false);
    } else {
      const startAt = currentSecRef.current >= PROMO_VIDEO_DURATION_SEC - 0.25 ? 0 : currentSecRef.current;
      startPlaybackFrom(startAt);
    }
  };

  const handleSeek = (sec: number, resumeAudio = false) => {
    const clamped = Math.max(0, Math.min(PROMO_VIDEO_DURATION_SEC, sec));
    currentSecRef.current = clamped;
    setCurrentSec(clamped);
    const ctx = previewCanvasRef.current?.getContext('2d');
    if (ctx) {
      drawPromoVideoFrame(ctx, clamped, studioLang, normalizedUrl, qrCacheRef.current, {
        showCcSubtitles,
        ccCues,
      });
    }
    if (resumeAudio || isPlaying) {
      startPlaybackFrom(clamped);
    }
  };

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

  const handleScriptChange = (sceneIdx: number, value: string) => {
    setScriptsByLang((prev) => {
      const nextLangScripts = [...prev[studioLang]] as FiveSceneScripts;
      nextLangScripts[sceneIdx] = value;
      return { ...prev, [studioLang]: nextLangScripts };
    });
  };

  const handleSynthesizeScenes = async (sceneIndices: number[]) => {
    if (synthProgress.active || isRecording) return;
    stopPreviewAudio();
    setIsPlaying(false);

    const controller = new AbortController();
    synthAbortRef.current = controller;
    setSynthProgress({ active: true, current: 0, total: sceneIndices.length });

    let successCount = 0;
    try {
      for (let i = 0; i < sceneIndices.length; i += 1) {
        const idx = sceneIndices[i];
        setSynthProgress({ active: true, current: i + 1, total: sceneIndices.length });
        const scriptText = currentScripts[idx].trim() || defaultScripts[idx];
        const result = await synthesizeSceneVoiceApi({
          lang: studioLang,
          voiceStyle,
          text: scriptText,
          signal: controller.signal,
        });
        await saveCachedSceneVoice(
          studioLang,
          idx,
          voiceStyle,
          scriptText,
          result.mimeType,
          result.buffer
        );
        successCount += 1;
      }

      const updated = await refreshVoiceTracks(studioLang, currentScripts);
      if (sceneIndices.length === 1) {
        const sIdx = sceneIndices[0];
        showToast(`第 ${sIdx + 1} 段甜美女聲已合成完成 ✨`, 'mint');
        const nextBuffers = [0, 1, 2, 3, 4].map(
          (idx) => updated.find((tr) => tr.sceneIndex === idx)?.buffer ?? null
        );
        startPlaybackFrom(PROMO_VIDEO_SCENES[sIdx].startSec, nextBuffers);
      } else {
        showToast(`已完成「${visualCopy.langLabel}」全部 ${successCount} 段甜美女聲合成 ✨`, 'mint');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        showToast('已取消語音合成', 'peach');
      } else {
        showToast(err instanceof Error ? err.message : '甜美女聲合成失敗，請重試', 'peach');
      }
    } finally {
      synthAbortRef.current = null;
      setSynthProgress({ active: false, current: 0, total: 0 });
    }
  };

  const handleSynthesizeAllSixLanguages = async () => {
    if (synthProgress.active || isRecording) return;
    stopPreviewAudio();
    setIsPlaying(false);

    const controller = new AbortController();
    synthAbortRef.current = controller;
    const total = STUDIO_LANGS.length * 5;
    setSynthProgress({ active: true, current: 0, total });

    let done = 0;
    try {
      for (const item of STUDIO_LANGS) {
        const langScripts = scriptsByLang[item.code];
        const fallbackScripts = DEFAULT_PROMO_VOICE_SCRIPTS[item.code];
        for (let idx = 0; idx < 5; idx += 1) {
          done += 1;
          setSynthProgress({ active: true, current: done, total });
          const text = langScripts[idx].trim() || fallbackScripts[idx];
          const result = await synthesizeSceneVoiceApi({
            lang: item.code,
            voiceStyle,
            text,
            signal: controller.signal,
          });
          await saveCachedSceneVoice(
            item.code,
            idx,
            voiceStyle,
            text,
            result.mimeType,
            result.buffer
          );
        }
      }
      await refreshVoiceTracks(studioLang, currentScripts);
      showToast('全部 6 國語言（30 段）AI 甜美女聲已合成並快取完成 ✨', 'mint');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        showToast('已取消 6 國批次語音合成', 'peach');
      } else {
        showToast(err instanceof Error ? err.message : '批次合成甜美女聲失敗，請稍後重試', 'peach');
      }
      await refreshVoiceTracks(studioLang, currentScripts);
    } finally {
      synthAbortRef.current = null;
      setSynthProgress({ active: false, current: 0, total: 0 });
    }
  };

  const handleDownloadLangAudioPack = () => {
    const ready = voiceTracks.filter((tr) => tr.buffer !== null);
    if (ready.length === 0) return;
    ready.forEach((tr, i) => {
      if (!tr.buffer) return;
      const ext = tr.mimeType.includes('wav') ? 'wav' : 'mp3';
      window.setTimeout(() => {
        const blob = new Blob([tr.buffer!.slice(0)], { type: tr.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        triggerDownloadUrl(url, `scene-${tr.sceneIndex}.${ext}`);
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }, i * 240);
    });
    showToast(`已開始下載「${visualCopy.langLabel}」${ready.length} 段女聲音檔（可放入 public/promo-audio/${studioLang}/ 供靜態站內建）✨`, 'mint');
  };

  const handleCancelSynth = () => {
    synthAbortRef.current?.abort();
  };

  const handleResetLangVoiceAndScript = async () => {
    if (synthProgress.active || isRecording) return;
    stopPreviewAudio();
    setIsPlaying(false);
    await clearCachedLangVoices(studioLang);
    const resetScripts = [...defaultScripts] as FiveSceneScripts;
    setScriptsByLang((prev) => ({ ...prev, [studioLang]: resetScripts }));
    await refreshVoiceTracks(studioLang, resetScripts);
    showToast(`已恢復「${visualCopy.langLabel}」預設旁白與內建甜美女聲 ✨`, 'mint');
  };

  const handleTriggerImportAudio = (sceneIndex: number) => {
    importTargetSceneRef.current = sceneIndex;
    if (importInputRef.current) {
      importInputRef.current.value = '';
      importInputRef.current.click();
    }
  };

  const handleImportAudioFile = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const sceneIdx = importTargetSceneRef.current;
    try {
      const buf = await file.arrayBuffer();
      if (buf.byteLength < 512) {
        showToast('音檔過小或格式無效，請選擇有效的 MP3 或 WAV 檔案', 'peach');
        return;
      }
      await saveCachedSceneVoice(
        studioLang,
        sceneIdx,
        voiceStyle,
        currentScripts[sceneIdx],
        file.type || 'audio/mpeg',
        buf
      );
      await refreshVoiceTracks(studioLang, currentScripts);
      showToast(`已匯入第 ${sceneIdx + 1} 段自訂配音 ✨`, 'mint');
    } catch {
      showToast('無法讀取此音檔，請改選 MP3 或 WAV 格式', 'peach');
    }
  };

  const handleDownloadSceneAudio = (sceneIdx: number) => {
    const track = voiceTracks.find((tr) => tr.sceneIndex === sceneIdx);
    if (!track?.buffer) return;
    const ext = track.mimeType.includes('wav') ? 'wav' : 'mp3';
    const blob = new Blob([track.buffer.slice(0)], { type: track.mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    triggerDownloadUrl(url, `tw-micro-tool-voice-${studioLang}-scene-${sceneIdx + 1}.${ext}`);
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    showToast(`已下載第 ${sceneIdx + 1} 段女聲音檔 ✨`, 'mint');
  };

  const handleDownloadCurrentSrt = () => {
    const srt = buildPromoSrtContent(currentScripts);
    triggerDownloadTextFile(srt, `tw-micro-tool-30s-${studioLang}.srt`, 'application/x-subrip;charset=utf-8');
    showToast(`已下載「${visualCopy.langLabel}」CC 字幕檔（.srt）✨`, 'mint');
  };

  const handleDownloadAllSixSrt = () => {
    STUDIO_LANGS.forEach((item, idx) => {
      const srt = buildPromoSrtContent(scriptsByLang[item.code]);
      window.setTimeout(() => {
        triggerDownloadTextFile(
          srt,
          `tw-micro-tool-30s-${item.code}.srt`,
          'application/x-subrip;charset=utf-8'
        );
      }, idx * 240);
    });
    showToast('已開始依序下載 6 國語言標準 .srt 字幕包 ✨', 'mint');
  };

  const handleStartRecordVideo = async () => {
    if (isRecording || synthProgress.active) return;
    stopPreviewAudio();
    setIsPlaying(false);

    // If voice is enabled and some clips are missing while AI server is ready, synthesize them first
    let activeBuffers = rawVoiceBuffers;
    if (withVoice) {
      const missingIndices = [0, 1, 2, 3, 4].filter((idx) => !rawVoiceBuffers[idx]);
      if (missingIndices.length > 0 && ttsAvailable) {
        showToast(`先自動合成缺少的 ${missingIndices.length} 段甜美女聲，完成後立即開始錄影…`, 'mint');
        await handleSynthesizeScenes(missingIndices);
        const refreshed = await refreshVoiceTracks(studioLang, currentScripts);
        activeBuffers = [0, 1, 2, 3, 4].map(
          (idx) => refreshed.find((tr) => tr.sceneIndex === idx)?.buffer ?? null
        );
      }
    }

    const controller = new AbortController();
    recordAbortRef.current = controller;
    setIsRecording(true);
    setRecordProgress(0);
    setRecordSec(0);

    try {
      const result = await recordPromoVideo30s({
        lang: studioLang,
        siteUrl: normalizedUrl,
        withMusic,
        withVoice,
        voiceVolume,
        musicVolume,
        voiceRawTracks: activeBuffers,
        showCcSubtitles,
        ccCues,
        signal: controller.signal,
        onProgress: (ratio, sec) => {
          setRecordProgress(Math.round(ratio * 100));
          setRecordSec(sec);
          currentSecRef.current = sec;
          setCurrentSec(sec);
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            drawPromoVideoFrame(ctx, sec, studioLang, normalizedUrl, qrCacheRef.current, {
              showCcSubtitles,
              ccCues,
            });
          }
        },
      });

      const objectUrl = URL.createObjectURL(result.blob);
      triggerDownloadUrl(objectUrl, `tw-micro-tool-30s-${studioLang}.${result.extension}`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
      showToast(`30 秒有聲直式短片已生成並下載（.${result.extension}）✨`, 'mint');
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

  const isBusy = isRecording || synthProgress.active;

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Hidden audio file input for optional custom audio clip import */}
      <input
        ref={importInputRef}
        type="file"
        accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/webm,audio/*"
        onChange={(e) => void handleImportAudioFile(e)}
        className="hidden"
      />

      {/* Clean Single-Row Studio Header */}
      <header className="sticky top-0 z-30 h-16 bg-[var(--bg-card)]/95 backdrop-blur-md border-b-2 border-[var(--border-notebook)]">
        <div className="max-w-[1160px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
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
              <span>9:16 甜美女聲＋CC短片</span>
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

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Global Controls: Target URL + 6-Language Switcher */}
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
                <span>圖卡、甜美女聲與 CC 字幕語系</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STUDIO_LANGS.map((item) => {
                  const selected = studioLang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      disabled={isBusy}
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
              <span>3. 30 秒甜美女聲教學短片 (9:16)</span>
            </button>
          </div>
        </section>

        {/* ================================================================ */}
        {/* TAB 1: 6-Language Social Post Templates + 12 Tool Deep Links     */}
        {/* ================================================================ */}
        {activeTab === 'posts' && (
          <div className="space-y-6">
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
        {/* TAB 3: 30-Second Vertical 9:16 Tutorial Video + Voice + CC Studio */}
        {/* ================================================================ */}
        {activeTab === 'video' && (
          <div className="grid grid-cols-1 lg:grid-cols-[356px_1fr] gap-6 items-start">
            {/* Left Column: Sticky 9:16 Live Canvas & Audio-Synced Preview Player */}
            <div className="bento-card-static p-4 space-y-3.5 lg:sticky lg:top-20">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[var(--border-notebook)] bg-[#FAF8F5] aspect-[9/16] w-full max-w-[332px] mx-auto">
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
                  disabled={isBusy}
                  value={currentSec}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="影片時間軸"
                  className="w-full accent-[#A084E8] cursor-pointer disabled:opacity-50"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleTogglePlay}
                    className={`tactile-btn flex-1 min-h-[42px] px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      isPlaying
                        ? 'bg-[#2D3142] dark:bg-[#FAF5F0] text-white dark:text-[#2D3142]'
                        : 'bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>暫停有聲預覽</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>播放有聲預覽</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => startPlaybackFrom(0)}
                    className="tactile-btn-soft min-h-[42px] px-3.5 py-2 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>從頭聽</span>
                  </button>
                </div>

                {/* Quiet inline audio readiness metadata */}
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <span>語系：{visualCopy.langLabel}</span>
                  <span className="font-mono tabular-nums">
                    {isLoadingVoices
                      ? '載入語音中…'
                      : readyVoiceCount === 5
                        ? '甜美女聲 5/5 段就緒'
                        : `女聲就緒 ${readyVoiceCount}/5 段`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Mix & Export, Voice Style & 5-Scene Script Editor, Social Caption */}
            <div className="space-y-5">
              {/* Card 1: Audio Mixing, CC Subtitle Toggle & Export CTA */}
              <div className="bento-card-static p-5 space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    30 秒有聲教學短片與 CC 字幕匯出（1080×1920）
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                    甜美女聲介紹＋自動閃避降音配樂＋高對比動態 CC 字幕一次整合，並可同步匯出標準
                    <code className="mx-1 font-mono text-[var(--text-primary)]">.srt</code>
                    上傳 YouTube 多語系 CC 軌道。
                  </p>
                </div>

                {/* Clean single-elevation mixer rows separated by hairline borders */}
                <div className="divide-y divide-[var(--border-notebook)] border-y-2 border-[var(--border-notebook)]">
                  {/* Row 1: Sweet Female Voiceover */}
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {withVoice ? (
                        <Mic className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96] shrink-0" aria-hidden="true" />
                      ) : (
                        <MicOff className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                          甜美女聲語音介紹（{visualCopy.langLabel}）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          {readyVoiceCount === 5
                            ? hasStaleVoice
                              ? '偵測到旁白文字已微調，可於下方點擊「重新生成 AI 女聲」同步語音'
                              : '5 段分鏡女聲已就緒，播放預覽與匯出短片自動精準對時'
                            : ttsAvailable
                              ? '尚未合成此語系女聲，點擊下方按鈕或直接按錄製將自動生成'
                              : '可於各段匯入 MP3／WAV 配音，或於 AI Studio 工作室一鍵合成'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {withVoice && (
                        <label className="flex items-center gap-2 text-[11px] font-mono tabular-nums font-bold text-[var(--text-secondary)]">
                          <span>{Math.round(voiceVolume * 100)}%</span>
                          <input
                            type="range"
                            min={0.2}
                            max={1}
                            step={0.05}
                            disabled={isBusy}
                            value={voiceVolume}
                            onChange={(e) => setVoiceVolume(Number(e.target.value))}
                            aria-label="女聲旁白音量"
                            className="w-20 accent-[#FF8A80] cursor-pointer"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          stopPreviewAudio();
                          setIsPlaying(false);
                          setWithVoice((prev) => !prev);
                        }}
                        className={`min-h-[36px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                          withVoice
                            ? 'bg-[#FFF0EE] dark:bg-[#3A2220] text-[#D94E43] dark:text-[#FF9E96] border-2 border-[#FF8A80]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-2 border-[var(--border-notebook)]'
                        }`}
                      >
                        {withVoice ? '女聲開啟' : '女聲關閉'}
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Auto-Ducked Gentle BGM */}
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {withMusic ? (
                        <Volume2 className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF] shrink-0" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                          無版權輕快合成配樂（自動閃避降音）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          開啟女聲時自動壓低配樂襯底音量，關閉後可輸出純人聲方便外加熱門配樂
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {withMusic && (
                        <label className="flex items-center gap-2 text-[11px] font-mono tabular-nums font-bold text-[var(--text-secondary)]">
                          <span>{Math.round(musicVolume * 100)}%</span>
                          <input
                            type="range"
                            min={0.15}
                            max={1}
                            step={0.05}
                            disabled={isBusy}
                            value={musicVolume}
                            onChange={(e) => setMusicVolume(Number(e.target.value))}
                            aria-label="背景配樂音量"
                            className="w-20 accent-[#4ECDC4] cursor-pointer"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          stopPreviewAudio();
                          setIsPlaying(false);
                          setWithMusic((prev) => !prev);
                        }}
                        className={`min-h-[36px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                          withMusic
                            ? 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] border-2 border-[#4ECDC4]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-2 border-[var(--border-notebook)]'
                        }`}
                      >
                        {withMusic ? '配樂開啟' : '配樂關閉'}
                      </button>
                    </div>
                  </div>

                  {/* Row 3: Burned-In Dynamic CC Subtitles */}
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Subtitles
                        className={`w-4 h-4 shrink-0 ${
                          showCcSubtitles
                            ? 'text-[#5E40B8] dark:text-[#CCB9F7]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                          影片畫面內動態 CC 字幕（安全區高對比黑底白字）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          自動對應 5 段旁白拆成 {ccCues.length} 段精準時間碼；若想僅用 YouTube 外掛字幕可關閉
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setShowCcSubtitles((prev) => !prev)}
                      className={`min-h-[36px] px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        showCcSubtitles
                          ? 'bg-[#F3EEFD] dark:bg-[#2D2542] text-[#5E40B8] dark:text-[#CCB9F7] border-2 border-[#A084E8]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-2 border-[var(--border-notebook)]'
                      }`}
                    >
                      {showCcSubtitles ? '畫面 CC 開啟' : '畫面 CC 關閉'}
                    </button>
                  </div>
                </div>

                {/* Recording Progress Bar */}
                {isRecording && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-[#5E40B8] dark:text-[#CCB9F7]">
                        正在即時混音錄製 30 秒高畫質短片，請保持此分頁在前景…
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

                {/* Primary Export CTAs: Video + Single SRT + All 6 SRT */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={!videoSupportInfo || synthProgress.active}
                      onClick={() => void handleStartRecordVideo()}
                      className="tactile-btn min-h-[48px] px-5 py-2.5 text-sm font-extrabold bg-[#A084E8] hover:bg-[#8E70DC] text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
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
                      className="tactile-btn min-h-[48px] px-5 py-2.5 text-sm font-extrabold bg-[#FF5964] text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>取消錄製</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={handleDownloadCurrentSrt}
                    className="tactile-btn-soft min-h-[48px] px-4 py-2 text-xs sm:text-sm font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Subtitles className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                    <span>下載本語系 .srt</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={handleDownloadAllSixSrt}
                    className="tactile-btn-soft min-h-[48px] px-4 py-2 text-xs sm:text-sm font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96]" aria-hidden="true" />
                    <span>下載全部 6 國 .srt</span>
                  </button>

                  {!videoSupportInfo && (
                    <span className="text-xs font-bold text-[#D94E43]">
                      目前瀏覽器不支援影片錄製，建議改用 Chrome／Edge 桌面版開啟即可一鍵下載。
                    </span>
                  )}
                </div>
              </div>

              {/* Card 2: Sweet Female Voice Style Selector & 5-Scene Script Editor */}
              <div className="bento-card-static p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                      甜美女聲語氣與 5 段旁白／CC 字幕腳本（{visualCopy.langLabel}）
                    </h3>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      修改任一段文字會即時同步至畫面動態 CC 字幕與 .srt 檔案；點按分鏡時間即可立即試聽對時。
                    </p>
                  </div>

                  {hasCustomVoiceOrScript && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleResetLangVoiceAndScript()}
                      className="tactile-btn-soft min-h-[38px] px-3 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>還原預設</span>
                    </button>
                  )}
                </div>

                {/* 3 Sweet Female Voice Tone Segmented Controls */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                      {PROMO_VOICE_STYLE_OPTIONS.map((opt) => {
                        const active = voiceStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() => setVoiceStyle(opt.id)}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              active
                                ? 'bg-[#FF8A80] text-[#2D3142] shadow-sm'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* AI Synthesis & Audio Pack Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      {ttsAvailable ? (
                        synthProgress.active ? (
                          <button
                            type="button"
                            onClick={handleCancelSynth}
                            className="tactile-btn min-h-[40px] px-4 py-1.5 text-xs font-extrabold bg-[#FF5964] text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>
                              合成女聲中 {synthProgress.current}/{synthProgress.total}（點此取消）
                            </span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isRecording}
                              onClick={() => void handleSynthesizeScenes([0, 1, 2, 3, 4])}
                              className="tactile-btn min-h-[40px] px-4 py-1.5 text-xs font-extrabold bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {readyVoiceCount === 5 ? '重錄本語系 5 段女聲' : '合成 5 段 AI 甜美女聲'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isRecording}
                              onClick={() => void handleSynthesizeAllSixLanguages()}
                              className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <Globe className="w-3.5 h-3.5 text-[#5E40B8] dark:text-[#CCB9F7]" aria-hidden="true" />
                              <span>一次合成 6 國 (30 段)</span>
                            </button>
                          </>
                        )
                      ) : (
                        ttsChecked && (
                          <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                            靜態網站模式：自動讀取內建女聲；改詞重錄請於 AI Studio 執行或匯入音檔
                          </span>
                        )
                      )}

                      {readyVoiceCount > 0 && !synthProgress.active && (
                        <button
                          type="button"
                          disabled={isRecording}
                          onClick={handleDownloadLangAudioPack}
                          className="tactile-btn-soft min-h-[40px] px-3.5 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>下載本語系音檔包</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    目前語氣說明：{selectedStyleMeta.description}
                  </p>
                </div>

                {/* 5-Scene Editable Script & Audio Control List */}
                <div className="divide-y divide-[var(--border-notebook)] border-t-2 border-[var(--border-notebook)]">
                  {PROMO_VIDEO_SCENES.map((scene) => {
                    const track = voiceTracks.find((tr) => tr.sceneIndex === scene.index);
                    const hasAudio = Boolean(track?.buffer);
                    const isCurrent =
                      currentSec >= scene.startSec &&
                      (currentSec < scene.endSec ||
                        (scene.index === PROMO_VIDEO_SCENES.length - 1 &&
                          currentSec <= PROMO_VIDEO_DURATION_SEC));

                    const statusText = !hasAudio
                      ? '尚無音檔'
                      : !track?.scriptMatches
                        ? '文案已改・待重錄'
                        : track?.source === 'custom'
                          ? '自訂女聲已就緒'
                          : '內建甜美女聲';

                    return (
                      <div key={scene.index} className="py-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startPlaybackFrom(scene.startSec)}
                              className={`font-mono tabular-nums font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                                isCurrent
                                  ? 'text-[#5E40B8] dark:text-[#CCB9F7]'
                                  : 'text-[var(--text-primary)] hover:text-[#5E40B8] dark:hover:text-[#CCB9F7]'
                              }`}
                            >
                              <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                              <span>{scene.label}</span>
                            </button>
                            <span aria-hidden="true" className="text-[var(--text-secondary)]">
                              ·
                            </span>
                            <span
                              className={`font-bold ${
                                !hasAudio
                                  ? 'text-[#D94E43] dark:text-[#FF9E96]'
                                  : !track?.scriptMatches
                                    ? 'text-[#B45309] dark:text-[#FFD166]'
                                    : 'text-[#147D75] dark:text-[#5CD8CF]'
                              }`}
                            >
                              {statusText}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {ttsAvailable && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSynthesizeScenes([scene.index])}
                                className="min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-notebook)] text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                <span>重錄本段</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleTriggerImportAudio(scene.index)}
                              className="min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-notebook)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <Upload className="w-3 h-3" aria-hidden="true" />
                              <span>匯入</span>
                            </button>
                            {hasAudio && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDownloadSceneAudio(scene.index)}
                                className="min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-notebook)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                <Download className="w-3 h-3" aria-hidden="true" />
                                <span>音檔</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          maxLength={260}
                          disabled={isBusy}
                          value={currentScripts[scene.index]}
                          onChange={(e) => handleScriptChange(scene.index, e.target.value)}
                          aria-label={`${scene.label} 旁白與 CC 字幕腳本`}
                          className="w-full rounded-xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] focus:border-[#A084E8] focus:outline-none px-3.5 py-2 text-xs sm:text-[13px] font-semibold leading-relaxed text-[var(--text-primary)] resize-none disabled:opacity-60"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 3: Matching TikTok / Reels / Shorts Caption + Hashtags */}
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
