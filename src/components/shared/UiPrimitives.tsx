import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Dumbbell,
  WifiOff,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import type { MemberStatus } from '../../types/pulseclub';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

export const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] inset-x-3 z-[130] flex flex-col gap-2 sm:inset-x-auto sm:end-5 sm:bottom-20 sm:w-full sm:max-w-sm pointer-events-none"
      aria-live="polite"
      role="region"
      aria-label="Notifications"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: EASE_SMOOTH }}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${
              toast.tone === 'error'
                ? 'border-red-200 bg-red-50/95 text-red-900 dark:border-red-900/60 dark:bg-red-950/90 dark:text-red-100'
                : toast.tone === 'success'
                ? 'border-petrol-100 bg-white/95 text-slate-900 dark:border-petrol-700/60 dark:bg-slate-900/95 dark:text-slate-100'
                : 'border-slate-200 bg-white/95 text-slate-900 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-apricot-600 dark:text-apricot-400" />
            )}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fermer la notification"
              className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center px-0 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 36 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 28 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className={`relative z-10 w-full ${maxWidth} max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] sm:max-h-[90dvh] min-h-0 flex flex-col rounded-t-[28px] sm:rounded-[28px] border border-petrol-900/10 bg-white shadow-[0_24px_60px_-16px_rgba(17, 19, 36,0.45)] dark:border-white/12 dark:bg-[#1A1E36] overflow-hidden`}
          >
            <div className="sm:hidden mx-auto mt-2.5 mb-0.5 h-1.5 w-11 rounded-full bg-petrol-900/15 dark:bg-white/25 shrink-0" />
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-petrol-900/8 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3.5 sm:py-4 dark:border-white/10 dark:bg-[#1A1E36]/95 shrink-0">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-base sm:text-xl font-extrabold text-petrol-900 dark:text-white leading-snug">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs sm:text-sm text-petrol-600 dark:text-slate-300 leading-snug">{subtitle}</p>
                )}
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Fermer la fenêtre"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-petrol-50 text-petrol-700 hover:bg-petrol-100 hover:text-petrol-950 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15 active:scale-95 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain px-4 sm:px-6 py-4 sm:py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: EASE_SMOOTH }}
            className="relative z-10 flex h-full w-full max-w-full sm:max-w-lg flex-col border-l border-petrol-900/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#1A1E36]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-petrol-900/8 px-4 sm:px-6 py-4 pt-[max(1rem,env(safe-area-inset-top))] dark:border-white/10 shrink-0">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-lg font-bold text-petrol-900 dark:text-white truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-sm text-petrol-600 dark:text-slate-300 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Fermer le panneau"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 active:scale-95 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function StatusText({ status }: { status: MemberStatus }) {
  if (status === 'actif') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-petrol-800 dark:text-apricot-400 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Actif
      </span>
    );
  }
  if (status === 'expire_bientot') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        Expire bientôt
      </span>
    );
  }
  if (status === 'en_attente') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8380B] dark:text-apricot-300 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        En attente club
      </span>
    );
  }
  if (status === 'revoque') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-800 dark:text-rose-300 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Révoqué
      </span>
    );
  }
  if (status === 'suspendu') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Suspendu
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      Expiré
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  eager = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Dumbbell className="h-8 w-8 mb-1 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/** Real ISO-compliant scannable QR code keyed on the member, card, or certificate code */
export function QrBadge({
  code,
  size = 112,
  darkColor = '#1E223D',
}: {
  code: string;
  size?: number;
  darkColor?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(code || 'PULSECLUB', {
      width: Math.max(256, size * 2),
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkColor,
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (alive) setDataUrl(url);
      })
      .catch(() => {
        if (alive) setDataUrl('');
      });
    return () => {
      alive = false;
    };
  }, [code, size, darkColor]);

  return (
    <div
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1.5 border border-petrol-900/15 shadow-xs"
      style={{ width: size + 12, height: size + 12 }}
      aria-label={`Code QR ${code}`}
    >
      {dataUrl ? (
        <img
referrerPolicy="no-referrer"           src={dataUrl}
          alt={`QR ${code}`}
          width={size}
          height={size}
          className="block rounded-md object-contain"
        />
      ) : (
        <span className="font-mono text-[11px] text-petrol-700 text-center px-1 break-all">
          QR…
        </span>
      )}
    </div>
  );
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] inset-x-3 md:inset-x-auto md:bottom-4 md:start-4 z-50 flex items-center gap-2 rounded-2xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Mode hors-ligne actif — données locales enregistrées en sécurité</span>
    </div>
  );
}

export function PWAInstallButton({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'border border-petrol-200 bg-white px-3 py-1.5 text-xs text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200 dark:hover:bg-white/10'
            : 'bg-petrol-800 px-4 py-2 text-sm text-white hover:bg-petrol-700'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{compact ? 'Installer' : 'Installer (Windows / Mobile)'}</span>
      </button>

      <Modal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="Installer PulseClub sur votre appareil"
        subtitle="Accès rapide bureau Windows ou mobile avec base de données hors-ligne"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
          {isIOS ? (
            <div className="space-y-2">
              <p className="font-medium text-slate-900 dark:text-slate-100">Sur iPhone / iPad (Safari)</p>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Touchez le bouton <strong>Partager</strong> dans la barre Safari.</li>
                <li>Sélectionnez <strong>Sur l’écran d’accueil</strong>.</li>
                <li>Validez pour lancer PulseClub comme une application mobile.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Windows (Chrome ou Edge)</p>
                <p className="mt-1">
                  Cliquez sur l’icône d’installation dans la barre d’adresse du navigateur ou ouvrez le menu <strong>Applications → Installer PulseClub</strong> pour créer le raccourci bureau Windows hors-ligne.
                </p>
              </div>
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="font-medium text-slate-900 dark:text-slate-100">Android (Chrome)</p>
                <p className="mt-1">
                  Ouvrez le menu du navigateur puis touchez <strong>Ajouter à l’écran d’accueil</strong>.
                </p>
              </div>
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-petrol-600 dark:hover:bg-petrol-500 cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-petrol-200 bg-petrol-50/40 px-6 py-10 text-center dark:border-white/15 dark:bg-white/[0.03] ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-petrol-100 text-petrol-700 dark:bg-apricot-500/15 dark:text-apricot-300">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-petrol-950 dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-300">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          data-keep-label="true"
          onClick={onAction}
          className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-full bg-petrol-800 px-5 text-sm font-bold text-white hover:bg-petrol-700 dark:bg-apricot-500 dark:text-petrol-950 dark:hover:bg-apricot-400 transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
