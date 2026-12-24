import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  CreditCard,
  LogOut,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import type { Club, Member, PulseClubDatabase } from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import { parsePassInput } from '../../utils/qrToken';
import { getClubLogo, getMemberAvatar } from '../../utils/seasons';
import { StatusText } from '../shared/UiPrimitives';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  }
}

export function KioskView({
  db,
  activeClub,
  isOnline = true,
  onCheckInMember,
  onRechargeCard,
  onExitKiosk,
  onToast,
}: {
  db: PulseClubDatabase;
  activeClub?: Club;
  isOnline?: boolean;
  onCheckInMember: (memberId: string, clubId: string, note?: string) => void;
  onRechargeCard: (cardId: string, amount: number) => void;
  onExitKiosk: () => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}) {
  const club = activeClub || db.clubs[0];
  const [scanInput, setScanInput] = useState('');
  const [matchedMember, setMatchedMember] = useState<Member | null>(null);
  const [scanStatus, setScanStatus] = useState<{
    kind: 'idle' | 'ok' | 'warning' | 'error';
    message: string;
  }>({ kind: 'idle', message: '' });

  // Live Camera QR Scanner state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const matchedCard = useMemo(() => {
    if (!matchedMember) return undefined;
    return db.prepaidCards.find(
      (c) => c.id === matchedMember.prepaidCardId || c.memberId === matchedMember.id
    );
  }, [db.prepaidCards, matchedMember]);

  const recentCheckIns = useMemo(() => {
    return db.attendance
      .filter((a) => a.status === 'present' && (!club || a.clubId === club.id))
      .slice(-6)
      .reverse();
  }, [db.attendance, club]);

  const playArrivalChime = useCallback((kind: 'ok' | 'warning' | 'error') => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        if (kind === 'ok') navigator.vibrate([40]);
        else if (kind === 'warning') navigator.vibrate([40, 50, 40]);
        else navigator.vibrate([90]);
      }
    } catch {
      // Haptics unavailable on this device
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes =
        kind === 'ok' ? [523.25, 659.25] : kind === 'warning' ? [440, 392] : [260, 210];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'ok' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.24);
      });
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 600);
    } catch {
      // Audio context blocked or unavailable
    }
  }, []);

  const handleLookup = (raw: string) => {
    const parsed = parsePassInput(raw);
    if (!parsed.valid) {
      setMatchedMember(null);
      playArrivalChime('error');
      setScanStatus({
        kind: 'error',
        message: parsed.expired
          ? 'Pass QR expiré (plus de 60s). Demandez à l’adhérent d’afficher le nouveau code.'
          : 'Code QR invalide ou non reconnu.',
      });
      return;
    }

    const q = parsed.code;
    const member = db.members.find((m) => {
      if (m.memberCode.toUpperCase() === q) return true;
      const card = db.prepaidCards.find((c) => c.id === m.prepaidCardId || c.memberId === m.id);
      if (card && card.code.toUpperCase() === q) return true;
      return m.fullName.toUpperCase().includes(q);
    });

    if (!member) {
      setMatchedMember(null);
      playArrivalChime('error');
      setScanStatus({
        kind: 'error',
        message: `Aucun adhérent trouvé pour « ${q} ».`,
      });
      return;
    }

    setMatchedMember(member);
    if (member.status === 'actif' || member.status === 'expire_bientot') {
      const visits = db.attendance.filter(
        (a) => a.memberId === member.id && a.status === 'present'
      );
      const visitCount = visits.length;
      const firstName = member.fullName.split(' ')[0] || member.fullName;
      const lastVisitDate = visits.reduce<string | null>((latest, v) => {
        if (!v.date) return latest;
        return !latest || v.date > latest ? v.date : latest;
      }, null);
      const daysSinceLast = lastVisitDate
        ? Math.floor((Date.now() - new Date(lastVisitDate).getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      const greeting =
        visitCount === 0
          ? `Bienvenue ${firstName} pour votre 1re séance !`
          : daysSinceLast >= 14
            ? `Ravi de vous revoir ${firstName} — reprise en douceur !`
            : `Bonjour ${firstName} · ${visitCount + 1}ᵉ séance ici`;

      playArrivalChime('ok');
      setScanStatus({
        kind: 'ok',
        message: parsed.isDynamic
          ? `${greeting} (Pass dynamique ✓)`
          : `${greeting} (Prêt pour le badgeage ✓)`,
      });
    } else {
      playArrivalChime('warning');
      setScanStatus({
        kind: 'warning',
        message: `Attention : abonnement ${member.status === 'suspendu' ? 'suspendu' : 'expiré'}.`,
      });
    }
  };

  const startCameraScan = async () => {
    setCameraError(null);
    setCameraOpen(true);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Caméra non disponible dans ce navigateur ou cette fenêtre. Utilisez la saisie directe ou un lecteur USB.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }

      if (typeof window.BarcodeDetector !== 'function') {
        setCameraError(
          'Caméra active, mais la détection QR native (BarcodeDetector) n’est pas supportée par ce navigateur. Saisissez le code ci-dessus ou utilisez Chrome/Android.'
        );
        return;
      }

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      let detecting = false;

      const tick = () => {
        if (!streamRef.current || !videoRef.current) return;
        if (!detecting && videoRef.current.readyState >= 2) {
          detecting = true;
          detector
            .detect(videoRef.current)
            .then((codes) => {
              const rawValue = codes[0]?.rawValue?.trim();
              if (rawValue) {
                setScanInput(rawValue);
                handleLookup(rawValue);
                stopCamera();
                onToast('QR code détecté par la caméra !', 'success');
              }
            })
            .catch(() => {
              // Ignore transient frame decode errors
            })
            .finally(() => {
              detecting = false;
            });
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      setCameraError(
        'Accès caméra refusé ou indisponible. Autorisez la caméra ou utilisez la saisie manuelle / douchette QR.'
      );
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[55] overflow-y-auto bg-gradient-to-br from-[#1A1E36] via-[#073E46] to-[#0B1E25] text-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8 flex flex-col">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 max-w-6xl w-full mx-auto pb-6">
        <div className="flex items-center gap-3.5 min-w-0">
          {club && (
            <img
referrerPolicy="no-referrer"               src={getClubLogo(club)}
              alt={club.name}
              className="h-12 w-12 rounded-full object-cover border-2 border-apricot-400 bg-white shrink-0"
            />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-apricot-300">
                Mode Kiosque Accueil (Tablette)
              </p>
              {!isOnline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  <WifiOff className="h-3 w-3" />
                  Hors-ligne (file auto)
                </span>
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate">
              {club?.name || 'PulseClub Accueil'}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onExitKiosk();
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="h-4 w-4 text-apricot-300" />
          <span>Quitter le kiosque</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Scanner / Lookup */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-[28px] bg-white/10 border border-white/15 p-5 sm:p-7 backdrop-blur-md space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-apricot-500 text-petrol-950">
                <QrCode className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold">
                  Badger un QR Pass ou saisir un code
                </h2>
                <p className="text-xs text-white/75">
                  Compatible pass dynamique anti-partage (`PC1:…`), code carte (`PC-DZ-…`) ou nom.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookup(scanInput);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                autoFocus
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Ex : PC1:… ou PC-DZ-1001 ou nom"
                className="flex-1 min-h-[54px] rounded-2xl border border-white/25 bg-white/95 px-4 text-base font-mono font-bold text-petrol-950 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-apricot-400/50"
              />
              <button
                type="submit"
                className="btn-amber min-h-[54px] shrink-0 rounded-2xl bg-apricot-500 px-7 text-base font-extrabold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
              >
                Vérifier
              </button>
              <button
                type="button"
                onClick={() => (cameraOpen ? stopCamera() : void startCameraScan())}
                className="min-h-[54px] shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-5 text-sm font-bold text-white hover:bg-white/25 cursor-pointer"
              >
                {cameraOpen ? <X className="h-5 w-5" /> : <Camera className="h-5 w-5 text-apricot-300" />}
                <span>{cameraOpen ? 'Fermer' : 'Caméra'}</span>
              </button>
            </form>

            {cameraOpen && (
              <div className="rounded-2xl overflow-hidden border border-apricot-400/40 bg-black/60 p-3 space-y-2.5">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                  {cameraReady && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-44 w-44 rounded-2xl border-2 border-apricot-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                    </div>
                  )}
                </div>
                {cameraError ? (
                  <p className="text-xs text-amber-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                    <span>{cameraError}</span>
                  </p>
                ) : (
                  <p className="text-xs text-emerald-200 text-center">
                    Placez le QR code de l’adhérent dans le cadre…
                  </p>
                )}
              </div>
            )}

            {/* Quick member tap buttons for fast tablet testing */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Accès rapide adhérents :
              </p>
              <div className="flex flex-wrap gap-2">
                {db.members.slice(0, 5).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setScanInput(m.memberCode);
                      handleLookup(m.memberCode);
                    }}
                    className="rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    {m.fullName.split(' ')[0]} · {m.memberCode}
                  </button>
                ))}
              </div>
            </div>

            {scanStatus.kind !== 'idle' && (
              <div
                className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold ${
                  scanStatus.kind === 'ok'
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-100'
                    : scanStatus.kind === 'warning'
                    ? 'bg-amber-500/20 border border-amber-400/40 text-amber-100'
                    : 'bg-rose-500/20 border border-rose-400/40 text-rose-100'
                }`}
              >
                {scanStatus.kind === 'ok' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-300" />
                )}
                <span>{scanStatus.message}</span>
              </div>
            )}
          </div>

          {/* Matched Member Action Card */}
          {matchedMember && (
            <div className="rounded-[28px] bg-white text-petrol-950 p-5 sm:p-6 shadow-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <img
referrerPolicy="no-referrer"                     src={getMemberAvatar(matchedMember)}
                    alt={matchedMember.fullName}
                    className="h-16 w-16 rounded-full object-cover border-2 border-apricot-500 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-extrabold truncate">
                      {matchedMember.fullName}
                    </h3>
                    <p className="font-mono text-xs text-slate-500">{matchedMember.memberCode}</p>
                    <div className="mt-1">
                      <StatusText status={matchedMember.status} />
                    </div>
                  </div>
                </div>
                {matchedCard && (
                  <div className="rounded-2xl bg-petrol-50 px-4 py-3 text-right shrink-0">
                    <p className="text-[11px] font-semibold text-petrol-700">Solde carte</p>
                    <p className="font-display text-xl font-extrabold font-mono text-petrol-900">
                      {formatCurrency(matchedCard.balance, db.settings.currency)}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onCheckInMember(
                      matchedMember.id,
                      club?.id || matchedMember.clubId,
                      'Check-in kiosque tablette'
                    );
                    onToast(
                      `Entrée validée pour ${matchedMember.fullName} (+15 pts fidélité) !`,
                      'success'
                    );
                    setScanInput('');
                  }}
                  className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-sm font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <UserCheck className="h-5 w-5" />
                  <span>Valider l’entrée (+15 pts)</span>
                </button>

                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-petrol-50 p-1.5 text-xs font-bold text-petrol-900">
                  <Sparkles className="h-4 w-4 text-apricot-600 ml-2 shrink-0" />
                  <span className="truncate">Expire le {matchedMember.endDate}</span>
                </div>
              </div>

              {matchedCard && matchedCard.status === 'active' && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-petrol-800 flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-apricot-600" />
                    Recharge rapide cash ({matchedCard.code})
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[2000, 5000, 10000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          onRechargeCard(matchedCard.id, amt);
                          onToast(
                            `Carte ${matchedCard.code} rechargée de +${formatCurrency(
                              amt,
                              db.settings.currency
                            )}.`,
                            'success'
                          );
                        }}
                        className="min-h-[44px] rounded-xl border border-petrol-200 bg-white font-mono text-xs sm:text-sm font-bold text-petrol-900 hover:border-apricot-500 hover:bg-apricot-50 cursor-pointer"
                      >
                        +{formatCurrency(amt, db.settings.currency)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Recent Check-ins */}
        <aside className="lg:col-span-5 rounded-[28px] bg-white/10 border border-white/15 p-5 sm:p-6 backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Dernières entrées
            </h2>
            <span className="font-mono text-xs text-white/70">{recentCheckIns.length} récentes</span>
          </div>
          {recentCheckIns.length === 0 ? (
            <p className="text-sm text-white/70 py-8 text-center">
              Aucun passage enregistré aujourd’hui sur ce kiosque.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {recentCheckIns.map((a) => {
                const m = db.members.find((x) => x.id === a.memberId);
                return (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{m?.fullName || 'Adhérent'}</p>
                      <p className="text-[11px] text-white/65 truncate">
                        {a.discipline} · {a.note || 'Accès validé'}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-300 shrink-0">
                      {a.checkInTime}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </main>
    </div>,
    document.body
  );
}
