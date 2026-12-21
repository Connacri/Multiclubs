import { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { buildDynamicPassToken } from '../../utils/qrToken';
import { QrBadge } from './UiPrimitives';

export function DynamicQrPass({
  code,
  holderName,
  size = 92,
  compact = false,
}: {
  code: string;
  holderName?: string;
  size?: number;
  compact?: boolean;
}) {
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { token, secondsLeft } = buildDynamicPassToken(code, tick);
  const pct = Math.max(0, Math.min(100, (secondsLeft / 60) * 100));

  return (
    <div
      className={`flex w-full max-w-[260px] flex-col items-center gap-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="relative max-w-full flex items-center justify-center">
        <QrBadge code={token} size={size} />
      </div>

      <div className="w-full space-y-1 text-center">
        <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          <ShieldCheck className="h-3 w-3 shrink-0" />
          <span>Pass dynamique</span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className={`h-full transition-all duration-700 ${
              secondsLeft <= 10 ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-white/80">
          <span>{secondsLeft}s</span>
          <button
            type="button"
            onClick={() => setTick(Date.now())}
            aria-label="Actualiser le code QR"
            className="inline-flex min-h-[28px] items-center gap-1 text-apricot-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Renouveler</span>
          </button>
        </div>

        {holderName && !compact && (
          <p className="text-[11px] text-white/65 truncate max-w-full mx-auto">
            Anti-partage · {code}
          </p>
        )}
      </div>
    </div>
  );
}
