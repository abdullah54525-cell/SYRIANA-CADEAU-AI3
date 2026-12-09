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
        <div className="min-h-screen bg-[#FAF8F4] text-[#1B1817] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6DFD3] rounded-xl p-8 space-y-4 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#007A3D]">
              حدث خطأ غير متوقع · Application Notice
            </h1>
            <p className="text-sm text-[#5B554E] break-words">
              {this.state.errorMessage || 'Please reload the page to continue.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#007A3D] text-white rounded-lg hover:bg-[#006130] transition-colors cursor-pointer"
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