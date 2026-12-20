import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!open) return;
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
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, dateLocale]);

  if (!open) return null;

  const displayName = member?.fullName || fallbackName || 'Pass PulseClub';
  const baseCode = card?.code || member?.memberCode || fallbackCode || 'PULSECLUB-PASS';
  const isFallback = !member;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pass QR tourniquet plein écran"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[32px] bg-white p-6 sm:p-8 text-[#14404E] shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Pass tourniquet haute visibilité
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">
              {displayName}
            </h2>
            <p className="text-xs font-medium text-slate-500">
              {club?.name || 'Réseau PulseClub'} · Code {baseCode}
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

        <div className="flex flex-col items-center justify-center rounded-3xl bg-[#14404E] p-4 shadow-inner">
          <DynamicQrPass code={baseCode} holderName={displayName} size={220} />
        </div>

        {isFallback && (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-center text-xs font-semibold text-amber-900">
            Aucun profil adhérent actif sélectionné — code d’accès temporaire affiché.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-[#14404E]/5 p-3">
            <span className="flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5 text-[#14404E]" />
              Heure locale
            </span>
            <p className="mt-1 font-mono text-base font-extrabold text-[#14404E]">{clock}</p>
          </div>
          <div className="rounded-2xl bg-[#F5AA46]/15 p-3">
            <span className="flex items-center gap-1 text-slate-600">
              <CreditCard className="h-3.5 w-3.5 text-[#14404E]" />
              Solde carte
            </span>
            <p className="mt-1 font-mono text-base font-extrabold text-[#14404E]">
              {card ? formatCurrency(card.balance, currency) : 'Aucune carte'}
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Présentez l’écran bien à plat devant le lecteur ou la caméra du kiosque. Ce code se renouvelle automatiquement toutes les 60 secondes.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-2xl bg-[#14404E] text-sm font-bold text-white hover:bg-[#1a5162] cursor-pointer"
        >
          Fermer
        </button>
      </div>
    </div>
  );
}
