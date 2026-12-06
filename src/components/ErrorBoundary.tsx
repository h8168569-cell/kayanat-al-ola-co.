import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyText = `${parsed.operationType || 'operation'} failed on ${parsed.path || 'database'}: ${parsed.error}`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#F4ECF8] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DFC9EC] rounded-[8px] p-6 text-center shadow-sm">
            <div className="mx-auto w-10 h-10 rounded-[4px] bg-[#FFEAEF] text-[#D83A52] flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-base font-semibold text-[#231F20]">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs text-[#5E466E] break-words leading-relaxed">
              {friendlyText}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0068B3] hover:bg-[#00528E] rounded-[4px] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
