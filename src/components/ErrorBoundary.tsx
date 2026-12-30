import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while loading this section.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Admin ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-[600px] border border-[#E6A48C]/40 bg-[#2A1920] p-8 text-center text-[#F4E9DF]"
        >
          <AlertTriangle className="mx-auto mb-3 h-7 w-7 text-[#E6A48C]" aria-hidden="true" />
          <h2 className="font-marcellus text-[24px] text-[#F4E9DF]">
            Unable to load section
          </h2>
          <p className="mt-2 font-roboto text-[14px] leading-relaxed text-[#F4E9DF]/75">
            Please refresh the page or try signing in again.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-6 inline-flex min-h-[46px] cursor-pointer items-center justify-center bg-[#CDA67A] px-7 py-2.5 font-marcellus text-[14px] tracking-[0.04em] text-[#22141A] hover:bg-[#D8B58D]"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
