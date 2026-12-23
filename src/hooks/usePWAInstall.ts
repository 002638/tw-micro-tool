import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface RelatedApp {
  platform: string;
  url?: string;
  id?: string;
}

type NavigatorWithPWA = Navigator & {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<RelatedApp[]>;
};

export type ShortcutActionStatus =
  | 'idle'
  | 'already_exists'
  | 'installed_success'
  | 'prompt_dismissed'
  | 'ios_guide'
  | 'in_app_guide'
  | 'manual_guide';

export interface ShortcutCheckResult {
  status: ShortcutActionStatus;
  reason?: 'standalone' | 'related_apps' | 'saved_record';
}

const INSTALLED_STORAGE_KEY = 'tw_microtools_pwa_installed_v1';

function detectIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithPWA;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    nav.standalone === true
  );
}

function detectIsIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isAppleTouch =
    /iphone|ipad|ipod/i.test(ua) ||
    (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  return isAppleTouch;
}

function detectIsInAppBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(ua);
}

function readStoredInstalledFlag(): boolean {
  try {
    return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredInstalledFlag(installed: boolean): void {
  try {
    if (installed) {
      window.localStorage.setItem(INSTALLED_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(INSTALLED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(detectIsStandalone);
  const [hasSavedInstall, setHasSavedInstall] = useState<boolean>(
    readStoredInstalledFlag
  );
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [actionStatus, setActionStatus] =
    useState<ShortcutActionStatus>('idle');
  const [existsReason, setExistsReason] = useState<
    ShortcutCheckResult['reason']
  >(undefined);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  const isIOS = detectIsIOS();
  const isInAppBrowser = detectIsInAppBrowser();

  useEffect(() => {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');

    const syncDisplayMode = () => {
      const standalone = detectIsStandalone();
      setIsStandalone(standalone);
      if (standalone) {
        writeStoredInstalledFlag(true);
        setHasSavedInstall(true);
      }
    };

    syncDisplayMode();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // Browser fired beforeinstallprompt -> app is NOT currently installed
      writeStoredInstalledFlag(false);
      setHasSavedInstall(false);
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      writeStoredInstalledFlag(true);
      setHasSavedInstall(true);
      setDeferredPrompt(null);
      setActionStatus('installed_success');
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener('change', syncDisplayMode);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener('change', syncDisplayMode);
    };
  }, []);

  const checkShortcutExists = useCallback(async (): Promise<{
    exists: boolean;
    reason?: ShortcutCheckResult['reason'];
  }> => {
    if (detectIsStandalone()) {
      writeStoredInstalledFlag(true);
      setIsStandalone(true);
      setHasSavedInstall(true);
      return { exists: true, reason: 'standalone' };
    }

    const nav = window.navigator as NavigatorWithPWA;
    if (typeof nav.getInstalledRelatedApps === 'function') {
      try {
        const relatedApps = await nav.getInstalledRelatedApps();
        if (Array.isArray(relatedApps) && relatedApps.length > 0) {
          writeStoredInstalledFlag(true);
          setHasSavedInstall(true);
          return { exists: true, reason: 'related_apps' };
        }
      } catch {
        // Safe fallback when getInstalledRelatedApps is blocked (e.g., iframe)
      }
    }

    // If browser has NOT fired beforeinstallprompt and we have a confirmed install record
    if (!deferredPrompt && readStoredInstalledFlag()) {
      return { exists: true, reason: 'saved_record' };
    }

    return { exists: false };
  }, [deferredPrompt]);

  const handleAddShortcutClick = useCallback(async () => {
    setIsChecking(true);
    try {
      const checkResult = await checkShortcutExists();

      if (checkResult.exists) {
        setExistsReason(checkResult.reason);
        setActionStatus('already_exists');
        setShowGuideModal(false);
        return;
      }

      if (deferredPrompt) {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          writeStoredInstalledFlag(true);
          setHasSavedInstall(true);
          setDeferredPrompt(null);
          setActionStatus('installed_success');
        } else {
          setActionStatus('prompt_dismissed');
        }
        return;
      }

      if (isInAppBrowser) {
        setActionStatus('in_app_guide');
        setShowGuideModal(true);
        return;
      }

      if (isIOS) {
        setActionStatus('ios_guide');
        setShowGuideModal(true);
        return;
      }

      setActionStatus('manual_guide');
      setShowGuideModal(true);
    } finally {
      setIsChecking(false);
    }
  }, [checkShortcutExists, deferredPrompt, isIOS, isInAppBrowser]);

  const confirmManualInstalled = useCallback(() => {
    writeStoredInstalledFlag(true);
    setHasSavedInstall(true);
    setActionStatus('installed_success');
    setShowGuideModal(false);
  }, []);

  const resetInstalledRecordAndGuide = useCallback(() => {
    writeStoredInstalledFlag(false);
    setHasSavedInstall(false);
    setExistsReason(undefined);
    if (deferredPrompt) {
      void handleAddShortcutClick();
      return;
    }
    if (isInAppBrowser) {
      setActionStatus('in_app_guide');
    } else if (isIOS) {
      setActionStatus('ios_guide');
    } else {
      setActionStatus('manual_guide');
    }
    setShowGuideModal(true);
  }, [deferredPrompt, handleAddShortcutClick, isIOS, isInAppBrowser]);

  const dismissNotice = useCallback(() => {
    setActionStatus('idle');
    setShowGuideModal(false);
  }, []);

  const isLikelyInstalled =
    isStandalone || (!deferredPrompt && hasSavedInstall);

  return {
    isChecking,
    isLikelyInstalled,
    isStandalone,
    isIOS,
    isInAppBrowser,
    canOneTapInstall: Boolean(deferredPrompt),
    actionStatus,
    existsReason,
    showGuideModal,
    setShowGuideModal,
    handleAddShortcutClick,
    confirmManualInstalled,
    resetInstalledRecordAndGuide,
    dismissNotice,
  };
}
