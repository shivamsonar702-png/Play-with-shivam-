import { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading your garden.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border-4 border-[#E5DCCB] p-6 sm:p-8 text-center shadow-lg">
            <h1 className="font-display text-2xl font-bold text-[#1E293B]">
              Oops! Something hiccuped
            </h1>
            <p className="mt-2 text-sm font-semibold text-[#526072]">
              Your local progress is still safe on this device. Tap below to reload Play with Shivam.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
