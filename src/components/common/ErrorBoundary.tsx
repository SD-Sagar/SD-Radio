import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Radio } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SD-Radio boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-void text-ink">
          <div className="sd-panel max-w-md w-full rounded-2xl p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-surface border border-hairline">
              <Radio className="h-6 w-6 text-arc-bright" />
            </div>
            <h1 className="font-display text-xl font-semibold">Signal Interrupted</h1>
            <p className="text-sm text-ink-secondary">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="sd-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Receiver
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
