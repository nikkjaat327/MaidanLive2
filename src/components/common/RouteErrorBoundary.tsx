import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { ErrorState } from './ErrorState.tsx';
import { OfflineState } from './OfflineState.tsx';

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

export class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    if (typeof window === 'undefined') return;
    const msg = String(error?.message || '').toLowerCase();
    const isStaleBundleMismatch =
      msg.includes("reading 'usecontext'") ||
      msg.includes('invalid hook call') ||
      msg.includes('failed to fetch dynamically imported module') ||
      msg.includes('importing a module script failed');
    if (!isStaleBundleMismatch) return;
    try {
      const key = 'maidanlive_chunk_reload_at';
      const lastTs = Number(window.sessionStorage.getItem(key) || '0');
      if (!Number.isFinite(lastTs) || Date.now() - lastTs >= 15000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // Ignore storage errors
    }
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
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
