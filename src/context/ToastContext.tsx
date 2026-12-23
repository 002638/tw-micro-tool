import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Check, Heart, ShieldCheck, Sparkles } from 'lucide-react';

export type ToastTone = 'mint' | 'peach' | 'lavender' | 'strawberry';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, { bg: string; iconBg: string; text: string }> = {
  mint: {
    bg: 'bg-[#2D3142] dark:bg-[#FAF5F0] border-[#4ECDC4]',
    iconBg: 'bg-[#4ECDC4] text-[#1A3533]',
    text: 'text-white dark:text-[#2D3142]',
  },
  peach: {
    bg: 'bg-[#2D3142] dark:bg-[#FAF5F0] border-[#FF8A80]',
    iconBg: 'bg-[#FFD166] text-[#2D3142]',
    text: 'text-white dark:text-[#2D3142]',
  },
  lavender: {
    bg: 'bg-[#2D3142] dark:bg-[#FAF5F0] border-[#A084E8]',
    iconBg: 'bg-[#A084E8] text-white',
    text: 'text-white dark:text-[#2D3142]',
  },
  strawberry: {
    bg: 'bg-[#2D3142] dark:bg-[#FAF5F0] border-[#FF5964]',
    iconBg: 'bg-[#FF5964] text-white',
    text: 'text-white dark:text-[#2D3142]',
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'mint') => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 2400);
  }, []);

  const renderIcon = (tone: ToastTone) => {
    switch (tone) {
      case 'peach':
        return <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />;
      case 'lavender':
        return <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />;
      case 'strawberry':
        return <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />;
      default:
        return <Check className="w-3.5 h-3.5 stroke-[2.8]" aria-hidden="true" />;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed top-16 sm:top-5 left-1/2 -translate-x-1/2 z-[70] pointer-events-none px-4 w-full max-w-sm flex justify-center"
        >
          <div
            className={`animate-toast-pop pointer-events-auto inline-flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full border-2 shadow-[0_12px_28px_rgba(45,49,66,0.22)] ${TONE_STYLES[toast.tone].bg}`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${TONE_STYLES[toast.tone].iconBg}`}
            >
              {renderIcon(toast.tone)}
            </span>
            <span
              className={`text-xs sm:text-sm font-bold tracking-tight ${TONE_STYLES[toast.tone].text}`}
            >
              {toast.message}
            </span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
