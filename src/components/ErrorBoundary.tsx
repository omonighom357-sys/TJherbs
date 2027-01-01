import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let msg = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(msg) as { error?: string };
      if (parsed.error) msg = parsed.error;
    } catch {
      // plain text error
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error) {
    console.error('Application boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF9F4] px-6 py-16 text-center">
          <div className="max-w-md border border-[#E4DDD0] bg-white p-8">
            <h1 className="font-serif text-3xl font-semibold text-[#143225]">Something interrupted this view</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#525C55]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 bg-[#143225] px-6 py-2.5 text-sm font-medium text-[#FBF9F4] transition-colors hover:bg-[#1E4735]"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
