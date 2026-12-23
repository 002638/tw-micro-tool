import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Info,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { ShortcutActionStatus, ShortcutCheckResult } from '../hooks/usePWAInstall';

export interface PWAInstallController {
  isChecking: boolean;
  isLikelyInstalled: boolean;
  isIOS: boolean;
  isInAppBrowser: boolean;
  actionStatus: ShortcutActionStatus;
  existsReason: ShortcutCheckResult['reason'];
  showGuideModal: boolean;
  setShowGuideModal: (open: boolean) => void;
  handleAddShortcutClick: () => Promise<void>;
  confirmManualInstalled: () => void;
  resetInstalledRecordAndGuide: () => void;
  dismissNotice: () => void;
}

export const PWAFeedbackOverlay: React.FC<{ pwa: PWAInstallController }> = ({ pwa }) => {
  const { t } = useI18n();

  const getExistsDetail = () => {
    if (pwa.existsReason === 'standalone') return t('pwaExistsStandalone');
    if (pwa.existsReason === 'related_apps') return t('pwaExistsRelated');
    return t('pwaExistsSaved');
  };

  return (
    <>
      {/* Non-intrusive status card when triggered */}
      {(pwa.actionStatus === 'already_exists' ||
        pwa.actionStatus === 'installed_success' ||
        pwa.actionStatus === 'prompt_dismissed') && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bento-card-static p-4 text-[var(--text-primary)] border-[#4ECDC4]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {pwa.actionStatus === 'prompt_dismissed' ? (
                <Info className="w-5 h-5 text-[#D98200] dark:text-[#FFD97D] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[#147D75] dark:text-[#5CD8CF] shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-xs sm:text-sm min-w-0">
                {pwa.actionStatus === 'already_exists' && (
                  <>
                    <p className="font-display font-bold text-[#147D75] dark:text-[#5CD8CF]">
                      {t('pwaAlreadyExistsTitle')}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {getExistsDetail()}
                    </p>
                    {pwa.existsReason === 'saved_record' && (
                      <button
                        type="button"
                        onClick={pwa.resetInstalledRecordAndGuide}
                        className="mt-1.5 text-xs font-extrabold text-[#1877A8] dark:text-[#74CDF2] underline underline-offset-2 cursor-pointer"
                      >
                        {t('pwaResetGuide')}
                      </button>
                    )}
                  </>
                )}
                {pwa.actionStatus === 'installed_success' && (
                  <p className="font-display font-bold text-[#147D75] dark:text-[#5CD8CF]">
                    {t('pwaInstalledSuccess')}
                  </p>
                )}
                {pwa.actionStatus === 'prompt_dismissed' && (
                  <p className="text-xs font-semibold text-[#9A6700] dark:text-[#FFD97D]">
                    {t('pwaDismissed')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={pwa.dismissNotice}
              aria-label={t('close')}
              className="p-1.5 rounded-full bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Guided Modal for iOS Safari / In-App Browser / Manual Browser Menu */}
      {pwa.showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#2D3142]/55 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bento-card-static p-5 sm:p-6 text-[var(--text-primary)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="pwa-guide-modal-title"
                    className="font-display text-base font-bold text-[var(--text-primary)]"
                  >
                    {pwa.isInAppBrowser
                      ? t('pwaGuideTitleInApp')
                      : pwa.isIOS
                      ? t('pwaGuideTitleIOS')
                      : t('pwaGuideTitleOther')}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t('pwaGuideSub')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => pwa.setShowGuideModal(false)}
                aria-label={t('close')}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {pwa.isInAppBrowser ? (
              <ol className="mt-4 space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">1</span>
                  <span>Tap the menu button (<strong>⋮</strong> or <strong>⋯</strong>) at the corner. / 點擊角落更多選單。</span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">2</span>
                  <span className="flex items-center gap-1 flex-wrap">
                    Choose <strong>Open in Safari / Chrome</strong>（以預設瀏覽器開啟）
                    <ExternalLink className="w-3.5 h-3.5 inline text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">3</span>
                  <span>Tap <strong>{t('pwaShortBtn')}</strong> again to install.</span>
                </li>
              </ol>
            ) : pwa.isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">1</span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Safari 底部「<strong>分享 / Share</strong>」
                    <Share className="w-4 h-4 inline text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">2</span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    滑動並點選「<strong>加入主畫面 / Add to Home Screen</strong>」
                    <PlusSquare className="w-4 h-4 inline text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">3</span>
                  <span>按右上角「<strong>新增 / Add</strong>」即可從桌面一鍵開啟。</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm">
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">1</span>
                  <span className="flex items-center gap-1 flex-wrap">
                    瀏覽器選單（<MoreVertical className="w-4 h-4 inline text-[#147D75] dark:text-[#5CD8CF]" aria-hidden="true" />）或網址列安裝圖示。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">2</span>
                  <span>選擇「<strong>加到主畫面 / Install App</strong>」。</span>
                </li>
                <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)]">
                  <span className="w-6 h-6 rounded-full bg-[#4ECDC4] text-[#173533] text-xs font-extrabold flex items-center justify-center shrink-0">3</span>
                  <span>按下「<strong>新增 / Install</strong>」完成建立桌面圖示。</span>
                </li>
              </ol>
            )}

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={pwa.confirmManualInstalled}
                className="tactile-btn flex-1 min-h-[48px] px-4 py-2 text-sm font-extrabold bg-[#4ECDC4] text-[#173533] cursor-pointer"
              >
                {t('pwaConfirmAdded')}
              </button>
              <button
                type="button"
                onClick={() => pwa.setShowGuideModal(false)}
                className="tactile-btn-soft min-h-[48px] px-5 py-2 text-sm font-bold bg-[var(--bg-canvas)] text-[var(--text-secondary)] cursor-pointer"
              >
                {t('pwaLater')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
