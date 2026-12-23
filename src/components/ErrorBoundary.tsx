import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center p-6 text-center night-sky-bg text-[#f5ede0]"
        >
          <div className="max-w-md w-full rounded-2xl bg-[#250712]/90 p-8 shadow-2xl border border-[#d8b468]/25">
            <h1 className="font-serif-ar text-3xl text-[#e6c67c] mb-3">
              حصل خطأ بسيط
            </h1>
            <p className="text-sm text-[#e7d8c3]/80 leading-relaxed mb-6">
              حاول تحديث الصفحة مرة تانية، ولو المشكلة فضلت موجودة تأكد من إعدادات قاعدة البيانات.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="gold-gradient-btn px-6 py-2.5 rounded-full text-sm font-semibold cursor-pointer transition-transform active:scale-95"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
