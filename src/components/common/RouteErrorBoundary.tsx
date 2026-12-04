import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { ErrorState } from './ErrorState.tsx';
import { OfflineState } from './OfflineState.tsx';

interface RouteErrorBoundaryState {
  hasError: boolean;
}

export class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RouteErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const handleRetry = () => {
        this.setState({ hasError: false });
        window.location.reload();
      };

      return (
        <div className="min-h-[50vh] flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            {offline ? (
              <OfflineState onRetry={handleRetry} />
            ) : (
              <ErrorState
                title="Unable to load this view cleanly."
                message="If your connection briefly dropped during navigation, tap Retry to reload the page."
                onRetry={handleRetry}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      this.setState({ hasError: false });
                      window.history.back();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Go Back</span>
                  </button>
                }
              />
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
