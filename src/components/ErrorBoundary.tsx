import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  private handleReset = () => {
    try {
      window.localStorage.removeItem('laurel.certificate.draft.v1');
      window.localStorage.removeItem('laurel.certificate.registry.v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center px-6 bg-white text-[#0D0D0D] dark:bg-[#0B0B0D] dark:text-[#F5F5F7]">
          <div className="max-w-md text-center space-y-4">
            <h1 className="font-serif text-[36px] font-medium tracking-[-0.03em] leading-tight">
              Something went wrong.
            </h1>
            <p className="text-[14px] text-[#5C5C60] dark:text-[#A1A1A6] leading-relaxed">
              Laurel encountered an unexpected error while rendering your workspace. Resetting local draft data usually resolves it.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 text-[13px] font-medium rounded-full border border-black/[0.1] dark:border-white/[0.14] hover:bg-[#F5F5F7] dark:hover:bg-[#1C1C1E]"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2.5 text-[13px] font-medium rounded-full bg-[#0D0D0D] text-white dark:bg-[#F5F5F7] dark:text-[#0D0D0D]"
              >
                Reset &amp; reload
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
