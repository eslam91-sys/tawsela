import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'page' | 'section';
  title?: string;
  description?: string;
  resetKey?: string | number;
  onRetry?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Application ErrorBoundary caught:', error, info);
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: '' });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      const isSection = this.props.variant === 'section';
      const title =
        this.props.title ||
        (isSection ? 'تعذر تحميل هذا الجزء مؤقتاً' : 'حدث خطأ غير متوقع');
      const description =
        this.props.description ||
        (isSection
          ? 'يمكنك إعادة المحاولة الآن دون فقدان بياناتك الحالية.'
          : 'نعتذر عن هذا الخلل المؤقت. اضغط على إعادة المحاولة للمتابعة بأمان.');

      if (isSection) {
        return (
          <div
            dir="rtl"
            role="alert"
            data-testid="section-error-boundary"
            className="w-full min-h-[240px] rounded-2xl bg-[#F5F7F6] border border-[#DCE5E3] text-[#072E33] flex flex-col items-center justify-center p-6 text-center gap-3"
          >
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-[#F5820D] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#072E33]">{title}</h2>
            <p className="text-xs sm:text-sm text-[#4F6D70] max-w-sm leading-relaxed">
              {description}
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="min-h-[44px] px-5 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        );
      }

      return (
        <div
          dir="rtl"
          role="alert"
          data-testid="page-error-boundary"
          className="min-h-screen bg-[#F5F7F6] text-[#072E33] flex items-center justify-center p-6 safe-top safe-bottom"
        >
          <div className="max-w-md w-full rounded-3xl bg-white border border-[#DCE5E3] p-6 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#F5820D] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-[#072E33]">{title}</h1>
            <p className="text-sm text-[#4F6D70] leading-relaxed">
              {description}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="min-h-[46px] px-5 rounded-xl bg-[#0E6B6D] hover:bg-[#0B5A5C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[46px] px-4 rounded-xl bg-[#F5F7F6] hover:bg-[#E7EFED] text-[#072E33] border border-[#DCE5E3] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>تحديث الصفحة</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
