import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed.error && parsed.operationType) {
        friendly = `Erreur Firestore (${parsed.operationType}${parsed.path ? ` · ${parsed.path}` : ''}) : ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7F8] p-6 text-petrol-900 dark:bg-[#0B1C22] dark:text-white">
        <div className="max-w-md w-full rounded-[28px] bg-white p-6 shadow-xl border border-petrol-900/10 space-y-4 dark:bg-[#0F262F] dark:border-white/10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-extrabold">
            Oups, un incident est survenu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 break-words">
            {friendly}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-petrol-800 px-5 text-sm font-bold text-white cursor-pointer hover:bg-petrol-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Recharger l’application</span>
          </button>
        </div>
      </div>
    );
  }
}
