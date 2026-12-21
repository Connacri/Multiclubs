import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, CreditCard, ShieldCheck, X } from 'lucide-react';
import type { Club, CurrencyCode, Member, PrepaidCard } from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import { DynamicQrPass } from './DynamicQrPass';
import { useI18n } from '../../i18n/I18nContext';
import { LOCALE_MAP } from '../../i18n/types';

interface FullscreenQrModalProps {
  open: boolean;
  onClose: () => void;
  member?: Member;
  card?: PrepaidCard;
  club?: Club;
  currency: CurrencyCode;
  fallbackName?: string;
  fallbackCode?: string;
}

export function FullscreenQrModal({
  open,
  onClose,
  member,
  card,
  club,
  currency,
  fallbackName,
  fallbackCode,
}: FullscreenQrModalProps) {
  const { locale } = useI18n();
  const dateLocale = LOCALE_MAP[locale].dateLocale;
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [qrSize, setQrSize] = useState<number>(() => {
    if (typeof window === 'undefined') return 200;
    const minDim = Math.min(window.innerWidth, window.innerHeight);
    if (window.innerHeight < 640 || window.innerWidth < 360) return 164;
    if (minDim < 420 || window.innerHeight < 740) return 188;
    return 220;
  });

  useEffect(() => {
    if (!open) return;
    const updateSize = () => {
      const minDim = Math.min(window.innerWidth, window.innerHeight);
      if (window.innerHeight < 640 || window.innerWidth < 360) setQrSize(164);
      else if (minDim < 420 || window.innerHeight < 740) setQrSize(188);
      else setQrSize(220);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    setClock(
      new Date().toLocaleTimeString(dateLocale, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    const id = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString(dateLocale, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, dateLocale]);

  if (!open) return null;

  const displayName = member?.fullName || fallbackName || 'Pass PulseClub';
  const baseCode = card?.code || member?.memberCode || fallbackCode || 'PULSECLUB-PASS';
  const isFallback = !member;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/92 px-3 py-4 sm:p-5 backdrop-blur-sm [padding-top:max(1rem,env(safe-area-inset-top))] [padding-bottom:max(1rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-label="Pass QR tourniquet plein écran"
      onClick={onClose}
    >
      <div
        className="my-auto w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] sm:rounded-[32px] bg-white p-4 sm:p-7 text-[#14404E] shadow-2xl space-y-3.5 sm:space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Pass tourniquet haute visibilité</span>
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-2xl font-extrabold leading-tight break-words">
              {displayName}
            </h2>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 break-words">
              {club?.name || 'Réseau PulseClub'} · Code{' '}
              <span className="font-mono">{baseCode}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le Pass QR"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl sm:rounded-3xl bg-[#14404E] p-3 sm:p-4 shadow-inner">
          <DynamicQrPass code={baseCode} holderName={displayName} size={qrSize} />
        </div>

        {isFallback && (
          <p className="rounded-xl sm:rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-[11px] sm:text-xs font-semibold text-amber-900 leading-snug">
            Aucun profil adhérent actif sélectionné — code d’accès temporaire affiché.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-[11px] sm:text-xs">
          <div className="min-w-0 rounded-2xl bg-[#14404E]/5 p-2.5 sm:p-3">
            <span className="flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#14404E]" />
              <span className="truncate">Heure locale</span>
            </span>
            <p className="mt-1 font-mono text-sm sm:text-base font-extrabold tabular-nums text-[#14404E] truncate">
              {clock}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-[#F5AA46]/15 p-2.5 sm:p-3">
            <span className="flex items-center gap-1 text-slate-600">
              <CreditCard className="h-3.5 w-3.5 shrink-0 text-[#14404E]" />
              <span className="truncate">Solde carte</span>
            </span>
            <p className="mt-1 font-mono text-sm sm:text-base font-extrabold tabular-nums text-[#14404E] truncate">
              {card ? formatCurrency(card.balance, currency) : 'Aucune carte'}
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] leading-snug text-slate-500">
          Présentez l’écran bien à plat devant le lecteur ou la caméra du kiosque. Ce code se renouvelle automatiquement toutes les 60 secondes.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] sm:min-h-[48px] rounded-2xl bg-[#14404E] text-sm font-bold text-white hover:bg-[#1a5162] cursor-pointer"
        >
          Fermer
        </button>
      </div>
    </div>,
    document.body
  );
}
