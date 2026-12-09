import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F3F6F4] text-[#16241E] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DCE5DF] rounded-2xl p-8 space-y-4 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-[#0D5D43]">
              حدث خطأ غير متوقع · Application Notice
            </h1>
            <p className="text-sm text-[#5A6B63] break-words">
              {this.state.errorMessage || 'Please reload the page to continue.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold bg-[#0D5D43] text-white rounded-xl hover:bg-[#094733] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة · Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
