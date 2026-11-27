import React from 'react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Moose App Boundary caught error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          friendlyMessage = `${parsed.operationType || 'Operation'} on ${parsed.path || 'data'} failed: ${parsed.error}`;
        }
      } catch {
        // Plain string error
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E0D8] rounded-xl p-8 space-y-4">
            <p className="text-xs tracking-widest uppercase text-[#6E6A63]">Moose Boutique</p>
            <h1 className="font-display text-3xl font-semibold">Something paused unexpectedly</h1>
            <p className="text-sm text-[#6E6A63] leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 bg-[#181715] text-white text-sm font-medium rounded-full hover:bg-[#2F2D29] transition-colors"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
