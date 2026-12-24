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
  buildPromoDynamicTimeline,
  buildPromoSrtContent,
  buildPromoSrtFromCues,
  DEFAULT_PROMO_VOICE_SCRIPTS,
  FiveSceneScripts,
  LEGACY_PROMO_VOICE_SCRIPTS_V1,
  PROMO_VOICE_STYLE_OPTIONS,
  PromoDynamicTimeline,
  PromoVoiceStyleId,
  SceneSpeechAnalysis,
} from '../data/promoVoiceData';
import { useI18n } from '../i18n/I18nContext';
import { LangCode } from '../i18n/types';
import {
  checkPromoTtsAvailability,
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
  analyzeVoiceRawTracks,
  createPromoQrImage,
  drawPromoVideoFrame,
  pickSupportedVideoMimeType,
  PROMO_VIDEO_HEIGHT,
  PROMO_VIDEO_WIDTH,
  PromoPreviewAudioController,
  recordPromoVideo30s,
} from '../utils/promoVideoEngine';

type PromoTab = 'posts' | 'graphics' | 'video';

const SCRIPT_STORAGE_KEY_V2 = 'tw-promo-voice-scripts-v2';
const SCRIPT_STORAGE_KEY_V1 = 'tw-promo-voice-scripts-v1';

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
    const rawV2 = window.localStorage.getItem(SCRIPT_STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<Record<LangCode, unknown>>;
      (Object.keys(base) as LangCode[]).forEach((lang) => {
        const val = parsed[lang];
        if (Array.isArray(val) && val.length === 5 && val.every((x) => typeof x === 'string')) {
          base[lang] = val as FiveSceneScripts;
        }
      });
      return base;
    }

    // Smoothly migrate v1 storage: keep user-edited custom lines, upgrade untouched v1 defaults to tighter v2
    const rawV1 = window.localStorage.getItem(SCRIPT_STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Partial<Record<LangCode, unknown>>;
      (Object.keys(base) as LangCode[]).forEach((lang) => {
        const val = parsedV1[lang];
        if (Array.isArray(val) && val.length === 5 && val.every((x) => typeof x === 'string')) {
          const legacyDefaults = LEGACY_PROMO_VOICE_SCRIPTS_V1[lang];
          const upgraded = val.map((line, idx) =>
            line.trim() === legacyDefaults[idx].trim() ? base[lang][idx] : line
          ) as FiveSceneScripts;
          base[lang] = upgraded;
        }
      });
    }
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
  const blob = new Blob([`\uFEFF${content}`], { type: mime });
  const url = URL.createObjectURL(blob);
  triggerDownloadUrl(url, filename);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function formatClock(sec: number, maxSec?: number): string {
  const upper = maxSec !== undefined ? Math.max(0, maxSec) : Number.POSITIVE_INFINITY;
  const clamped = Math.max(0, Math.min(upper, Math.round(sec)));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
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

  // 30s Vertical Video preview & export state
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrCacheRef = useRef<HTMLCanvasElement | null>(null);
  const previewAudioRef = useRef<PromoPreviewAudioController | null>(null);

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

  // Automatic AI Voice Synthesis & Waveform Analysis state
  const [ttsAvailable, setTtsAvailable] = useState<boolean>(false);
  const [ttsChecked, setTtsChecked] = useState<boolean>(false);
  const [voiceTracks, setVoiceTracks] = useState<ResolvedSceneVoiceTrack[]>([]);
  const [voiceAnalyses, setVoiceAnalyses] = useState<(SceneSpeechAnalysis | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const [autoSynthState, setAutoSynthState] = useState<{
    status: 'idle' | 'checking' | 'generating' | 'ready' | 'error';
    currentScene: number | null;
    doneCount: number;
    totalCount: number;
    errorMessage: string;
  }>({
    status: 'idle',
    currentScene: null,
    doneCount: 0,
    totalCount: 0,
    errorMessage: '',
  });
  const [autoRetryNonce, setAutoRetryNonce] = useState<number>(0);
  const autoSynthAbortRef = useRef<AbortController | null>(null);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportSec, setExportSec] = useState<number>(0);
  const [exportTotalSec, setExportTotalSec] = useState<number>(29);
  const exportAbortRef = useRef<AbortController | null>(null);

  const normalizedUrl = useMemo(() => normalizePromoSiteUrl(siteUrlInput), [siteUrlInput]);
  const allPosts = useMemo(() => buildPromoPosts(normalizedUrl), [normalizedUrl]);
  const visiblePosts = useMemo(
    () => (postFilter === 'all' ? allPosts : allPosts.filter((p) => p.lang === postFilter)),
    [allPosts, postFilter]
  );

  const visualCopy = PROMO_VISUAL_COPY[studioLang];
  const currentScripts = scriptsByLang[studioLang];
  const defaultScripts = DEFAULT_PROMO_VOICE_SCRIPTS[studioLang];
  const currentScriptsKey = useMemo(() => currentScripts.join('\u0001'), [currentScripts]);

  const rawVoiceBuffers = useMemo(
    () => [0, 1, 2, 3, 4].map((idx) => voiceTracks.find((tr) => tr.sceneIndex === idx)?.buffer ?? null),
    [voiceTracks]
  );

  // Unified audio-driven timeline shared across Canvas, Web Audio, on-screen CC, and .srt
  const timeline = useMemo(
    () => buildPromoDynamicTimeline(currentScripts, withVoice ? voiceAnalyses : undefined),
    [currentScripts, withVoice, voiceAnalyses]
  );
  const timelineRef = useRef<PromoDynamicTimeline>(timeline);
  timelineRef.current = timeline;

  const totalDurationSec = timeline.totalDurationSec;
  const roundedTotalSec = Math.max(1, Math.round(totalDurationSec));
  const ccCues = timeline.ccCues;

  const videoCaptionText = useMemo(
    () => visualCopy.videoSocialCaption.replace('{{URL}}', normalizedUrl),
    [visualCopy, normalizedUrl]
  );
  const videoSupportInfo = useMemo(() => pickSupportedVideoMimeType(), []);

  const readyMatchingCount = useMemo(
    () => voiceTracks.filter((tr) => tr.buffer !== null && tr.scriptMatches).length,
    [voiceTracks]
  );
  const hasEditedScript = useMemo(
    () => currentScripts.some((s, i) => s.trim() !== defaultScripts[i].trim()),
    [currentScripts, defaultScripts]
  );

  const selectedStyleMeta = useMemo(
    () => PROMO_VOICE_STYLE_OPTIONS.find((opt) => opt.id === voiceStyle) ?? PROMO_VOICE_STYLE_OPTIONS[0],
    [voiceStyle]
  );

  // Persist edited scripts locally (v2)
  useEffect(() => {
    try {
      window.localStorage.setItem(SCRIPT_STORAGE_KEY_V2, JSON.stringify(scriptsByLang));
    } catch {
      // Ignore storage errors
    }
  }, [scriptsByLang]);

  // Analyze decoded PCM waveform whenever any scene voice buffer changes
  useEffect(() => {
    let cancelled = false;
    void analyzeVoiceRawTracks(rawVoiceBuffers).then((analyses) => {
      if (!cancelled) {
        setVoiceAnalyses(analyses);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [rawVoiceBuffers]);

  // Clamp scrubber position cleanly if dynamic duration shrinks
  useEffect(() => {
    if (currentSecRef.current > totalDurationSec) {
      currentSecRef.current = 0;
      setCurrentSec(0);
    }
  }, [totalDurationSec]);

  // Check backend AI TTS engine availability once on mount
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

  const stopPreviewAudio = useCallback(() => {
    previewAudioRef.current?.stop();
  }, []);

  /**
   * Core automatic voice track resolver & incremental synthesizer.
   * Resolves cached/bundled clips first, then automatically synthesizes ONLY missing or edited scenes.
   */
  const ensureVoicesReady = useCallback(
    async (
      targetLang: LangCode,
      targetStyle: PromoVoiceStyleId,
      targetScripts: FiveSceneScripts,
      signal?: AbortSignal
    ): Promise<(ArrayBuffer | null)[]> => {
      const defScripts = DEFAULT_PROMO_VOICE_SCRIPTS[targetLang];
      setAutoSynthState((prev) => ({
        ...prev,
        status: 'checking',
        errorMessage: '',
      }));

      let resolved = await resolveLangVoiceTracks(targetLang, targetStyle, targetScripts, defScripts);
      if (signal?.aborted) {
        return [0, 1, 2, 3, 4].map((i) => resolved[i]?.buffer ?? null);
      }
      setVoiceTracks(resolved);

      const scenesNeedingVoice = resolved
        .filter((tr) => !tr.buffer || !tr.scriptMatches)
        .map((tr) => tr.sceneIndex);

      if (scenesNeedingVoice.length === 0) {
        setAutoSynthState({
          status: 'ready',
          currentScene: null,
          doneCount: 5,
          totalCount: 5,
          errorMessage: '',
        });
        return [0, 1, 2, 3, 4].map((i) => resolved[i]?.buffer ?? null);
      }

      if (!ttsAvailable) {
        setAutoSynthState({
          status: 'idle',
          currentScene: null,
          doneCount: 5 - scenesNeedingVoice.length,
          totalCount: 5,
          errorMessage: '',
        });
        return [0, 1, 2, 3, 4].map((i) => resolved[i]?.buffer ?? null);
      }

      // Automatically synthesize missing or modified scenes via Gemini TTS
      try {
        for (let step = 0; step < scenesNeedingVoice.length; step += 1) {
          if (signal?.aborted) break;
          const sceneIdx = scenesNeedingVoice[step];
          setAutoSynthState({
            status: 'generating',
            currentScene: sceneIdx,
            doneCount: step,
            totalCount: scenesNeedingVoice.length,
            errorMessage: '',
          });

          const textToSpeak = targetScripts[sceneIdx].trim() || defScripts[sceneIdx];
          const synth = await synthesizeSceneVoiceApi({
            lang: targetLang,
            voiceStyle: targetStyle,
            text: textToSpeak,
            signal,
          });

          if (signal?.aborted) break;

          await saveCachedSceneVoice(
            targetLang,
            sceneIdx,
            targetStyle,
            textToSpeak,
            synth.mimeType,
            synth.buffer
          );

          resolved = await resolveLangVoiceTracks(targetLang, targetStyle, targetScripts, defScripts);
          if (!signal?.aborted) {
            setVoiceTracks(resolved);
          }
        }

        if (!signal?.aborted) {
          setAutoSynthState({
            status: 'ready',
            currentScene: null,
            doneCount: 5,
            totalCount: 5,
            errorMessage: '',
          });
        }
      } catch (err) {
        if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return [0, 1, 2, 3, 4].map((i) => resolved[i]?.buffer ?? null);
        }
        const msg = err instanceof Error ? err.message : '甜美女聲音軌自動生成暫時失敗';
        setAutoSynthState({
          status: 'error',
          currentScene: null,
          doneCount: resolved.filter((tr) => tr.buffer !== null && tr.scriptMatches).length,
          totalCount: 5,
          errorMessage: msg,
        });
      }

      return [0, 1, 2, 3, 4].map((i) => resolved[i]?.buffer ?? null);
    },
    [ttsAvailable]
  );

  // Automatically trigger background AI voice generation whenever:
  // - entering Tab 3 (video)
  // - switching language or sweet voice style
  // - finishing a script edit (debounced cleanly so typing never spams API)
  const prevLangStyleRef = useRef<string>('');
  useEffect(() => {
    if (activeTab !== 'video' || !ttsChecked || !withVoice || isExporting) return;

    const langStyleKey = `${studioLang}:${voiceStyle}`;
    const isLangOrStyleSwitch = prevLangStyleRef.current !== langStyleKey;
    prevLangStyleRef.current = langStyleKey;

    autoSynthAbortRef.current?.abort();
    const controller = new AbortController();
    autoSynthAbortRef.current = controller;

    // Immediate on language/style switch; gentle 1.1s debounce when editing text
    const delayMs = isLangOrStyleSwitch ? 80 : 1100;
    const timer = window.setTimeout(() => {
      void ensureVoicesReady(studioLang, voiceStyle, scriptsByLang[studioLang], controller.signal);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    activeTab,
    ttsChecked,
    withVoice,
    isExporting,
    studioLang,
    voiceStyle,
    currentScriptsKey,
    autoRetryNonce,
    ensureVoicesReady,
    scriptsByLang,
  ]);

  // Stop audio preview when switching tabs, language, or voice style
  useEffect(() => {
    stopPreviewAudio();
    setIsPlaying(false);
  }, [activeTab, studioLang, voiceStyle, stopPreviewAudio]);

  // Generate QR code cache whenever target URL changes
  useEffect(() => {
    let cancelled = false;
    void createPromoQrImage(normalizedUrl)
      .then((qrCanvas) => {
        if (!cancelled) {
          qrCacheRef.current = qrCanvas;
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            const tl = timelineRef.current;
            const previewSec =
              !isPlaying && !isExporting && currentSecRef.current === 0
                ? Math.min(1.1, tl.scenes[0].voiceStartSec + 0.55)
                : currentSecRef.current;
            drawPromoVideoFrame(ctx, previewSec, studioLang, normalizedUrl, qrCanvas, {
              showCcSubtitles,
              ccCues: tl.ccCues,
              timeline: tl,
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
  }, [normalizedUrl, studioLang, showCcSubtitles, timeline, isPlaying, isExporting]);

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

  // Live 9:16 Video Canvas Preview Loop (driven directly by Web Audio master clock)
  useEffect(() => {
    if (activeTab !== 'video') return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const tl = timelineRef.current;
    const initialSec =
      !isPlaying && !isExporting && currentSecRef.current === 0
        ? Math.min(1.1, tl.scenes[0].voiceStartSec + 0.55)
        : currentSecRef.current;
    drawPromoVideoFrame(ctx, initialSec, studioLang, normalizedUrl, qrCacheRef.current, {
      showCcSubtitles,
      ccCues: tl.ccCues,
      timeline: tl,
    });

    if (!isPlaying || isExporting) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const activeTl = timelineRef.current;
      const next = previewAudioRef.current
        ? previewAudioRef.current.getCurrentTimeSec()
        : currentSecRef.current + dt;

      if (next >= activeTl.totalDurationSec) {
        currentSecRef.current = 0;
        setCurrentSec(0);
        setIsPlaying(false);
        stopPreviewAudio();
        drawPromoVideoFrame(
          ctx,
          Math.min(1.1, activeTl.scenes[0].voiceStartSec + 0.55),
          studioLang,
          normalizedUrl,
          qrCacheRef.current,
          {
            showCcSubtitles,
            ccCues: activeTl.ccCues,
            timeline: activeTl,
          }
        );
        return;
      }

      currentSecRef.current = next;
      setCurrentSec(next);
      drawPromoVideoFrame(ctx, next, studioLang, normalizedUrl, qrCacheRef.current, {
        showCcSubtitles,
        ccCues: activeTl.ccCues,
        timeline: activeTl,
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, isPlaying, isExporting, studioLang, normalizedUrl, showCcSubtitles, timeline, stopPreviewAudio]);

  // Cleanup audio & tasks on unmount
  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
      autoSynthAbortRef.current?.abort();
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
    async (startSec: number) => {
      stopPreviewAudio();
      setIsPlaying(false);

      let activeTracks = rawVoiceBuffers;
      if (withVoice && readyMatchingCount < 5 && ttsAvailable) {
        autoSynthAbortRef.current?.abort();
        const ctrl = new AbortController();
        autoSynthAbortRef.current = ctrl;
        activeTracks = await ensureVoicesReady(studioLang, voiceStyle, currentScripts, ctrl.signal);
        if (ctrl.signal.aborted) return;
      }

      // Compute exact waveform-synced timeline from the final voice tracks BEFORE audio starts
      const activeAnalyses = withVoice
        ? await analyzeVoiceRawTracks(activeTracks)
        : [null, null, null, null, null];
      if (withVoice) {
        setVoiceAnalyses(activeAnalyses);
      }
      const activeTimeline = buildPromoDynamicTimeline(
        currentScripts,
        withVoice ? activeAnalyses : undefined
      );
      timelineRef.current = activeTimeline;

      const clamped = Math.max(0, Math.min(activeTimeline.totalDurationSec - 0.1, startSec));
      currentSecRef.current = clamped;
      setCurrentSec(clamped);

      const audioCtrl = ensureAudioController();
      // Await audio decode & hardware clock lock BEFORE starting Canvas RAF loop (zero startup lag!)
      const started = await audioCtrl.start({
        fromSec: clamped,
        withVoice,
        withMusic,
        voiceVolume,
        musicVolume,
        voiceRawTracks: activeTracks,
        timeline: activeTimeline,
      });
      if (!started) return;

      setIsPlaying(true);
    },
    [
      stopPreviewAudio,
      rawVoiceBuffers,
      withVoice,
      readyMatchingCount,
      ttsAvailable,
      ensureVoicesReady,
      studioLang,
      voiceStyle,
      currentScripts,
      withMusic,
      voiceVolume,
      musicVolume,
    ]
  );

  const handleTogglePlay = () => {
    if (isExporting) return;
    if (isPlaying) {
      stopPreviewAudio();
      setIsPlaying(false);
    } else {
      const startAt =
        currentSecRef.current >= totalDurationSec - 0.25 ? 0 : currentSecRef.current;
      void startPlaybackFrom(startAt);
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(totalDurationSec, sec));
    currentSecRef.current = clamped;
    setCurrentSec(clamped);
    const ctx = previewCanvasRef.current?.getContext('2d');
    if (ctx) {
      drawPromoVideoFrame(ctx, clamped, studioLang, normalizedUrl, qrCacheRef.current, {
        showCcSubtitles,
        ccCues,
        timeline,
      });
    }
    if (isPlaying) {
      void startPlaybackFrom(clamped);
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

  const handleResetDefaultScripts = () => {
    if (isExporting) return;
    stopPreviewAudio();
    setIsPlaying(false);
    const resetScripts = [...defaultScripts] as FiveSceneScripts;
    setScriptsByLang((prev) => ({ ...prev, [studioLang]: resetScripts }));
    showToast(`已恢復「${visualCopy.langLabel}」預設旁白與 CC 字幕腳本 ✨`, 'mint');
  };

  const handleDownloadCurrentSrt = () => {
    const srt = buildPromoSrtFromCues(timeline.ccCues);
    triggerDownloadTextFile(
      srt,
      `tw-micro-tool-${roundedTotalSec}s-${studioLang}.srt`,
      'application/x-subrip;charset=utf-8'
    );
    showToast(`已下載「${visualCopy.langLabel}」語音同步 CC 字幕檔（.srt）✨`, 'mint');
  };

  const handleDownloadAllSixSrt = async () => {
    for (let idx = 0; idx < STUDIO_LANGS.length; idx += 1) {
      const item = STUDIO_LANGS[idx];
      const langScripts = scriptsByLang[item.code];
      let srt: string;
      let durLabel = 29;
      try {
        const resolved = await resolveLangVoiceTracks(
          item.code,
          voiceStyle,
          langScripts,
          DEFAULT_PROMO_VOICE_SCRIPTS[item.code]
        );
        const buffers = [0, 1, 2, 3, 4].map(
          (i) => resolved.find((tr) => tr.sceneIndex === i)?.buffer ?? null
        );
        const hasAny = buffers.some((b) => b !== null);
        const analyses = hasAny ? await analyzeVoiceRawTracks(buffers) : undefined;
        const langTl = buildPromoDynamicTimeline(langScripts, analyses);
        durLabel = Math.max(1, Math.round(langTl.totalDurationSec));
        srt = buildPromoSrtFromCues(langTl.ccCues);
      } catch {
        srt = buildPromoSrtContent(langScripts);
      }

      window.setTimeout(() => {
        triggerDownloadTextFile(
          srt,
          `tw-micro-tool-${durLabel}s-${item.code}.srt`,
          'application/x-subrip;charset=utf-8'
        );
      }, idx * 240);
    }
    showToast('已開始依序下載 6 國語言同步 .srt 字幕包 ✨', 'mint');
  };

  const handleGenerateAndDownloadVideo = async () => {
    if (isExporting) return;
    stopPreviewAudio();
    setIsPlaying(false);

    const controller = new AbortController();
    exportAbortRef.current = controller;
    setIsExporting(true);
    setExportProgress(0);
    setExportSec(0);
    setExportTotalSec(totalDurationSec);

    try {
      // Step 1: Automatically ensure all 5 sweet female voice clips match the latest script & tone
      let activeBuffers = rawVoiceBuffers;
      if (withVoice && (readyMatchingCount < 5 || autoSynthState.status === 'generating')) {
        autoSynthAbortRef.current?.abort();
        activeBuffers = await ensureVoicesReady(
          studioLang,
          voiceStyle,
          currentScripts,
          controller.signal
        );
        if (controller.signal.aborted) {
          throw new Error('RECORDING_ABORTED');
        }
      }

      // Step 2: Analyze exact waveform timings so video frames, 1.0x voice & CC are locked 1:1
      const activeAnalyses = withVoice
        ? await analyzeVoiceRawTracks(activeBuffers)
        : [null, null, null, null, null];
      if (withVoice) {
        setVoiceAnalyses(activeAnalyses);
      }
      const activeTimeline = buildPromoDynamicTimeline(
        currentScripts,
        withVoice ? activeAnalyses : undefined
      );
      timelineRef.current = activeTimeline;
      setExportTotalSec(activeTimeline.totalDurationSec);

      // Step 3: Record 1080x1920 vertical video driven by unified Web Audio master clock
      const result = await recordPromoVideo30s({
        lang: studioLang,
        siteUrl: normalizedUrl,
        scripts: currentScripts,
        withMusic,
        withVoice,
        voiceVolume,
        musicVolume,
        voiceRawTracks: activeBuffers,
        showCcSubtitles,
        timeline: activeTimeline,
        signal: controller.signal,
        onProgress: (ratio, sec, totalDur) => {
          setExportProgress(Math.round(ratio * 100));
          setExportSec(sec);
          setExportTotalSec(totalDur);
          currentSecRef.current = sec;
          setCurrentSec(sec);
          const ctx = previewCanvasRef.current?.getContext('2d');
          if (ctx) {
            drawPromoVideoFrame(ctx, sec, studioLang, normalizedUrl, qrCacheRef.current, {
              showCcSubtitles,
              ccCues: activeTimeline.ccCues,
              timeline: activeTimeline,
            });
          }
        },
      });

      const finalSec = Math.max(1, Math.round(result.durationSec));
      const objectUrl = URL.createObjectURL(result.blob);
      triggerDownloadUrl(objectUrl, `tw-micro-tool-${finalSec}s-${studioLang}.${result.extension}`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
      showToast(`${finalSec} 秒音畫同步教學短片已自動生成並下載（.${result.extension}）✨`, 'mint');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'RECORDING_ABORTED') {
        showToast('已取消短片輸出', 'peach');
      } else {
        showToast('此瀏覽器暫不支援短片匯出，建議改用 Chrome 或 Edge 桌面版開啟', 'peach');
      }
    } finally {
      exportAbortRef.current = null;
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  const isAutoGeneratingVoice = autoSynthState.status === 'generating';

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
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
              <span>9:16 自動配音＋CC短片</span>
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
                <span>圖卡、自動甜美女聲與 CC 字幕語系</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STUDIO_LANGS.map((item) => {
                  const selected = studioLang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      disabled={isExporting}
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
              <span>3. 甜美女聲教學短片 (9:16)</span>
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
        {/* TAB 3: Fully Automatic 30s Sweet Female Voice + CC Video Studio  */}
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

                {isAutoGeneratingVoice && !isExporting && (
                  <div className="absolute inset-x-3 top-3 rounded-2xl bg-[#2D3142]/92 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[#FFD166]" aria-hidden="true" />
                      <span className="truncate">依腳本自動生成甜美女聲…</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#FFD166] shrink-0">
                      {autoSynthState.doneCount + 1}/{autoSynthState.totalCount}
                    </span>
                  </div>
                )}

                {isExporting && (
                  <div className="absolute inset-x-3 top-3 rounded-2xl bg-[#2D3142]/92 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="font-mono tabular-nums">
                      {isAutoGeneratingVoice
                        ? `自動生成女聲 ${autoSynthState.doneCount + 1}/${autoSynthState.totalCount}`
                        : `輸出短片 ${formatClock(exportSec, exportTotalSec)} / ${formatClock(exportTotalSec)}`}
                    </span>
                    <span className="font-mono tabular-nums text-[#FFD166]">{exportProgress}%</span>
                  </div>
                )}
              </div>

              {/* Playback Scrubber & Controls */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums font-bold text-[var(--text-secondary)]">
                  <span>{formatClock(currentSec, totalDurationSec)}</span>
                  <span>{formatClock(totalDurationSec)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.1}
                  disabled={isExporting}
                  value={Math.min(currentSec, totalDurationSec)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="影片時間軸"
                  className="w-full accent-[#A084E8] cursor-pointer disabled:opacity-50"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isExporting}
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
                    disabled={isExporting}
                    onClick={() => void startPlaybackFrom(0)}
                    className="tactile-btn-soft min-h-[42px] px-3.5 py-2 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>從頭聽</span>
                  </button>
                </div>

                {/* Quiet automatic voice status strip */}
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <span>
                    {visualCopy.langLabel} · {selectedStyleMeta.label}
                  </span>
                  <span className="font-mono tabular-nums">
                    {!withVoice
                      ? '女聲已關閉'
                      : isAutoGeneratingVoice
                        ? `自動生成中 ${autoSynthState.doneCount + 1}/${autoSynthState.totalCount}`
                        : readyMatchingCount === 5
                          ? '甜美女聲 5/5 就緒'
                          : autoSynthState.status === 'checking'
                            ? '檢查音軌中…'
                            : `已就緒 ${readyMatchingCount}/5`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Auto Mix & Export, Voice Style & 5-Scene Script Editor, Social Caption */}
            <div className="space-y-5">
              {/* Card 1: Auto Voice Mix, CC Subtitle Toggle & Export CTAs */}
              <div className="bento-card-static p-5 space-y-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    自動配音教學短片與 CC 字幕（1080×1920 · 約{' '}
                    <span className="font-mono tabular-nums">{roundedTotalSec}</span> 秒）
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                    系統自動依旁白生成甜美女聲，並依真實語音起訖與句中停頓點動態同步換場、畫面 CC 字幕與 .srt，完整播放不截斷也不加速。
                  </p>
                </div>

                {/* Error recovery banner only when AI TTS fails */}
                {withVoice && autoSynthState.status === 'error' && (
                  <div className="p-3.5 rounded-2xl bg-[#FFF0EE] dark:bg-[#3A2220] border-2 border-[#FF8A80] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-bold text-[#B42318] dark:text-[#FFACA6]">
                      {autoSynthState.errorMessage}
                    </p>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => setAutoRetryNonce((n) => n + 1)}
                      className="tactile-btn-soft min-h-[36px] px-3.5 py-1.5 text-xs font-extrabold bg-white dark:bg-[#2D2522] text-[#2D3142] dark:text-[#FAF5F0] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>重新自動生成</span>
                    </button>
                  </div>
                )}

                {/* Helpful static-host note when opened on GitHub Pages without cached/bundled audio */}
                {withVoice && ttsChecked && !ttsAvailable && readyMatchingCount < 5 && (
                  <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-xs font-semibold text-[var(--text-secondary)]">
                    提示：全自動 AI 甜美女聲生成需於 AI Studio 預覽頁執行；在純靜態 GitHub Pages 環境仍可直接預覽並匯出含動態 CC 字幕、輕快配樂與 6 國 .srt 的短片。
                  </div>
                )}

                {/* Clean single-elevation mixer rows separated by hairline borders */}
                <div className="divide-y divide-[var(--border-notebook)] border-y-2 border-[var(--border-notebook)]">
                  {/* Row 1: Automatic Sweet Female Voiceover */}
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {withVoice ? (
                        <Mic className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96] shrink-0" aria-hidden="true" />
                      ) : (
                        <MicOff className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                          AI 自動甜美女聲旁白（{visualCopy.langLabel}）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          切換語系、變更語氣或微調文字後自動產生對應音軌並本機快取，點播放或產生短片即自動混入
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
                            disabled={isExporting}
                            value={voiceVolume}
                            onChange={(e) => setVoiceVolume(Number(e.target.value))}
                            aria-label="女聲旁白音量"
                            className="w-20 accent-[#FF8A80] cursor-pointer"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={isExporting}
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
                          無版權輕快配樂（有女聲時自動降音襯底）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          自動閃避女聲不互搶；若想在 TikTok／Reels 外加熱門音樂可單獨關閉配樂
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
                            disabled={isExporting}
                            value={musicVolume}
                            onChange={(e) => setMusicVolume(Number(e.target.value))}
                            aria-label="背景配樂音量"
                            className="w-20 accent-[#4ECDC4] cursor-pointer"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={isExporting}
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
                          影片畫面內動態 CC 字幕（高對比安全區）
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          自動對應 5 段旁白拆成 {ccCues.length} 段精準時間碼；若僅需 YouTube 外掛字幕可關閉
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isExporting}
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

                {/* Export Progress Bar */}
                {isExporting && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-[#5E40B8] dark:text-[#CCB9F7]">
                        {isAutoGeneratingVoice
                          ? `正在自動補齊最新甜美女聲音軌（${autoSynthState.doneCount + 1}/${autoSynthState.totalCount}），完成後立即自動合成短片…`
                          : `正在依真實語音主時鐘同步輸出 ${Math.round(exportTotalSec)} 秒高畫質短片，請保持此分頁在前景…`}
                      </span>
                      <span className="font-mono tabular-nums">{exportProgress}%</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-notebook)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#A084E8] transition-all duration-150"
                        style={{ width: `${exportProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Independent Export CTAs: Dynamic Video / Single SRT / All 6 SRT */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {!isExporting ? (
                    <button
                      type="button"
                      disabled={!videoSupportInfo}
                      onClick={() => void handleGenerateAndDownloadVideo()}
                      className="tactile-btn min-h-[48px] px-5 py-2.5 text-sm font-extrabold bg-[#A084E8] hover:bg-[#8E70DC] text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>
                        一鍵產生並下載{' '}
                        <span className="font-mono tabular-nums">{roundedTotalSec}</span> 秒短片（.
                        {videoSupportInfo?.extension ?? 'webm'}）
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCancelExport}
                      className="tactile-btn min-h-[48px] px-5 py-2.5 text-sm font-extrabold bg-[#FF5964] text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>取消輸出</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={handleDownloadCurrentSrt}
                    className="tactile-btn-soft min-h-[48px] px-4 py-2 text-xs sm:text-sm font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Subtitles className="w-4 h-4 text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                    <span>下載本語系 .srt</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleDownloadAllSixSrt()}
                    className="tactile-btn-soft min-h-[48px] px-4 py-2 text-xs sm:text-sm font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 text-[#D94E43] dark:text-[#FF9E96]" aria-hidden="true" />
                    <span>下載全部 6 國 .srt</span>
                  </button>

                  {!videoSupportInfo && (
                    <span className="text-xs font-bold text-[#D94E43]">
                      目前瀏覽器不支援短片輸出，建議改用 Chrome／Edge 桌面版開啟即可一鍵下載。
                    </span>
                  )}
                </div>
              </div>

              {/* Card 2: Streamlined Sweet Female Voice Style & 5-Scene Script Editor */}
              <div className="bento-card-static p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                      甜美女聲語氣與 5 段旁白／CC 字幕腳本（{visualCopy.langLabel}）
                    </h3>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">
                      直接選擇語氣或修改下方文字即可，系統會自動更新甜美女聲音軌、畫面動態 CC 字幕與 .srt 時間軸。
                    </p>
                  </div>

                  {hasEditedScript && (
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleResetDefaultScripts}
                      className="tactile-btn-soft min-h-[38px] px-3 py-1.5 text-xs font-extrabold bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>還原預設腳本</span>
                    </button>
                  )}
                </div>

                {/* 3 Sweet Female Voice Tone Segmented Controls */}
                <div className="space-y-2">
                  <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                    {PROMO_VOICE_STYLE_OPTIONS.map((opt) => {
                      const active = voiceStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isExporting}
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
                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    目前語氣：{selectedStyleMeta.description}
                  </p>
                </div>

                {/* Minimal 5-Scene Script List with Live Voice-Synced Timecodes */}
                <div className="divide-y divide-[var(--border-notebook)] border-t-2 border-[var(--border-notebook)]">
                  {timeline.scenes.map((scene) => {
                    const track = voiceTracks.find((tr) => tr.sceneIndex === scene.index);
                    const isGeneratingThis =
                      isAutoGeneratingVoice && autoSynthState.currentScene === scene.index;
                    const isReady = Boolean(track?.buffer && track.scriptMatches);
                    const isCurrent =
                      currentSec >= scene.startSec &&
                      (currentSec < scene.endSec ||
                        (scene.index === timeline.scenes.length - 1 &&
                          currentSec <= totalDurationSec));

                    const statusLabel = !withVoice
                      ? '僅顯示 CC 字幕'
                      : isGeneratingThis
                        ? 'AI 自動生成甜美女聲中…'
                        : isReady
                          ? scene.hasRealVoice
                            ? `已同步語音（${scene.audioTrimDurationSec.toFixed(1)}s）`
                            : '語音波形對齊中…'
                          : autoSynthState.status === 'error'
                            ? '尚未生成（可點上方重試）'
                            : track?.buffer && !track.scriptMatches
                              ? '文字已微調，將自動更新女聲'
                              : ttsAvailable
                                ? '排隊自動生成中'
                                : '純靜態字幕模式';

                    return (
                      <div key={scene.index} className="py-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            disabled={isExporting}
                            onClick={() => void startPlaybackFrom(scene.startSec)}
                            className={`font-mono tabular-nums font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                              isCurrent
                                ? 'text-[#5E40B8] dark:text-[#CCB9F7]'
                                : 'text-[var(--text-primary)] hover:text-[#5E40B8] dark:hover:text-[#CCB9F7]'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                            <span>{scene.label}</span>
                          </button>

                          <span
                            className={`inline-flex items-center gap-1.5 font-bold ${
                              isGeneratingThis
                                ? 'text-[#5E40B8] dark:text-[#CCB9F7]'
                                : isReady
                                  ? 'text-[#147D75] dark:text-[#5CD8CF]'
                                  : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {isGeneratingThis && (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            )}
                            <span>{statusLabel}</span>
                          </span>
                        </div>

                        <textarea
                          rows={2}
                          maxLength={260}
                          disabled={isExporting}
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
