import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error.message, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <div className="bento-card-static max-w-md w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFECEE] dark:bg-[#3E2125] text-[#D63240] dark:text-[#FF858E] flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-extrabold">頁面暫時遇到一點小狀況</h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              別擔心，您的本機收藏與紀錄都安全保留。請點選下方按鈕重新載入即可恢復正常。
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="tactile-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 text-sm font-extrabold bg-[#4ECDC4] hover:bg-[#43BEB5] text-[#173533] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>重新載入頁面</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
