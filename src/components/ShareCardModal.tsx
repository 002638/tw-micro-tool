import React, { useEffect, useMemo, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useToast } from '../context/ToastContext';
import { renderBentoShareCardDataUrl, ShareCardSpec } from '../utils/shareCardCanvas';

interface ShareCardModalProps {
  spec: ShareCardSpec | null;
  fileName: string;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  spec,
  fileName,
  onClose,
}) => {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [canNativeFileShare, setCanNativeFileShare] = useState(false);

  const imageDataUrl = useMemo(() => {
    if (!spec) return '';
    return renderBentoShareCardDataUrl(spec);
  }, [spec]);

  useEffect(() => {
    if (!spec) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spec, onClose]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('share' in navigator) || !('canShare' in navigator)) {
      setCanNativeFileShare(false);
      return;
    }
    try {
      const testFile = new File(['x'], 'card.png', { type: 'image/png' });
      setCanNativeFileShare(navigator.canShare({ files: [testFile] }));
    } catch {
      setCanNativeFileShare(false);
    }
  }, []);

  if (!spec || !imageDataUrl) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `${fileName}.png`;
    link.href = imageDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(t('shareCardSaved'), 'mint');
  };

  const handleNativeShare = async () => {
    try {
      const res = await fetch(imageDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `${fileName}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: spec.title,
          text: `${spec.title} · ${spec.heroValue}`,
          files: [file],
        });
        showToast(t('shareCardShared'), 'mint');
        return;
      }
      handleDownload();
    } catch {
      // User dismissed native share sheet or unsupported; fall back quietly
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-modal-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bento-card-static w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-card-modal-title"
              className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)]"
            >
              🖼️ {t('shareCardTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {t('shareCardSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-h-[44px] min-w-[44px] rounded-full bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-[18px] overflow-hidden border-2 border-[var(--border-notebook)] bg-[#FAF8F5] p-1.5">
          <img
            src={imageDataUrl}
            alt={spec.title}
            className="w-full h-auto block rounded-[14px]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {canNativeFileShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="tactile-btn flex-1 min-h-[48px] px-5 py-2.5 bg-[#4ECDC4] hover:bg-[#41BEB5] text-[#133734] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('shareCardNativeShare')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className={`tactile-btn flex-1 min-h-[48px] px-5 py-2.5 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
              canNativeFileShare
                ? 'bg-[#FF8A80] hover:bg-[#F2776C] text-white'
                : 'bg-[#4ECDC4] hover:bg-[#41BEB5] text-[#133734]'
            }`}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t('shareCardDownload')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
