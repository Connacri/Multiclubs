import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Mail,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AdminView,
  AppRole,
  ClientView,
  Member,
  PulseClubDatabase,
} from '../../types/pulseclub';
import {
  buildRenewalMessage,
  computeOnboardingChecklist,
  computeOperationalAlerts,
  getBestQuietSlotRecommendation,
} from '../../utils/intuitiveInsights';
import { countConsecutiveAbsences, formatDateShort } from '../../utils/logic';
import { Modal } from './UiPrimitives';

interface IntuitiveAssistantBarProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeMember?: Member;
  onNavigateAdmin: (view: AdminView) => void;
  onNavigateClient: (view: ClientView) => void;
  onOpenFullscreenQr: () => void;
  onOpenCommandPalette: () => void;
  onQuickRenewMember: (memberId: string, days: number) => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const ONBOARDING_KEY = 'pulseclub_onboarding_dismissed_v1';

export function IntuitiveAssistantBar({
  db,
  role,
  activeMember,
  onNavigateAdmin,
  onNavigateClient,
  onOpenFullscreenQr,
  onOpenCommandPalette,
  onQuickRenewMember,
  onToast,
}: IntuitiveAssistantBarProps) {
  const [onboardingHidden, setOnboardingHidden] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [onboardingExpanded, setOnboardingExpanded] = useState(false);
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);

  const isClient = role === 'client';
  const quietSlot = useMemo(
    () => getBestQuietSlotRecommendation(db, activeMember),
    [db, activeMember]
  );
  const alerts = useMemo(() => computeOperationalAlerts(db), [db]);
  const onboardingSteps = useMemo(
    () => computeOnboardingChecklist(db, role, activeMember),
    [db, role, activeMember]
  );
  const doneSteps = onboardingSteps.filter((s) => s.done).length;

  const followUpCandidates = useMemo(() => {
    return db.members
      .map((m) => {
        const absences = countConsecutiveAbsences(db.attendance, m.id);
        const isExpiring = m.status === 'expire_bientot' || m.status === 'expire';
        if (!isExpiring && absences < 2) return null;
        return {
          member: m,
          kind: isExpiring ? ('expiring' as const) : ('absence' as const),
          absences,
          clubName: db.clubs.find((c) => c.id === m.clubId)?.name || 'PulseClub',
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .slice(0, 6);
  }, [db]);

  const nextClientEvent = useMemo(() => {
    if (!isClient || !activeMember) return null;
    return (
      db.events.find((ev) => ev.registeredMemberIds.includes(activeMember.id)) || null
    );
  }, [db.events, isClient, activeMember]);

  const dismissOnboarding = () => {
    setOnboardingHidden(true);
    try {
      window.localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('Message de relance copié !', 'success');
    } catch {
      onToast('Copie automatique indisponible — sélectionnez le texte manuellement.', 'info');
    }
  };

  const navigateStep = (target: {
    adminTarget?: AdminView;
    clientTarget?: ClientView;
    triggerQr?: boolean;
  }) => {
    if (target.triggerQr) {
      onOpenFullscreenQr();
      return;
    }
    if (isClient && target.clientTarget) onNavigateClient(target.clientTarget);
    else if (!isClient && target.adminTarget) onNavigateAdmin(target.adminTarget);
  };

  return (
    <div className="mb-5 space-y-2.5 print:hidden">
      {/* Contextual "Now / To Do" Strip */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-petrol-900/10 bg-white/95 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-[#102933] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-apricot-500/20 text-[#9A5B0B] dark:text-apricot-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-petrol-600 dark:text-apricot-300">
              {isClient ? 'À faire maintenant · Espace adhérent' : 'À faire maintenant · Équipe'}
            </p>
            <p className="truncate text-xs sm:text-sm font-semibold text-petrol-950 dark:text-white">
              {isClient ? (
                nextClientEvent ? (
                  <>
                    Prochain cours : <strong>{nextClientEvent.title}</strong> ({nextClientEvent.date} · {nextClientEvent.startTime})
                  </>
                ) : quietSlot ? (
                  <>
                    Meilleur créneau calme : <strong>{quietSlot.hourLabel}</strong> à {quietSlot.clubName} ({quietSlot.percent}% d’affluence)
                  </>
                ) : (
                  'Prêt pour votre prochaine séance ? Affichez votre Pass QR en 1 clic.'
                )
              ) : followUpCandidates.length > 0 ? (
                <>
                  {followUpCandidates.length} adhérent{followUpCandidates.length > 1 ? 's' : ''} à relancer ·{' '}
                  {alerts.find((a) => a.id === 'alert-pending-cash')?.label ||
                    'Vérifiez la clôture Z du jour'}
                </>
              ) : quietSlot ? (
                <>
                  Heure la plus calme estimée : <strong>{quietSlot.hourLabel}</strong> ({quietSlot.clubName})
                </>
              ) : (
                'Toutes les opérations du jour sont fluides.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50/70 px-3 text-[11px] font-bold text-petrol-900 hover:border-petrol-800 dark:border-white/15 dark:bg-white/5 dark:text-white cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Recherche</span>
            <span className="hidden sm:inline font-mono text-[11px] opacity-60">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullscreenQr}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-petrol-800 px-3 text-[11px] font-bold text-white hover:bg-petrol-700 cursor-pointer"
          >
            <QrCode className="h-3.5 w-3.5 text-apricot-400" />
            <span>Pass QR</span>
          </button>

          {!isClient && followUpCandidates.length > 0 && (
            <button
              type="button"
              onClick={() => setFollowUpModalOpen(true)}
              className="btn-amber inline-flex h-8 items-center gap-1.5 rounded-full bg-apricot-500 px-3 text-[11px] font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Relancer ({followUpCandidates.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Silent Guardrails / Operational Alerts Pills */}
      {alerts.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {alerts.slice(0, isClient ? 2 : 5).map((al) => (
            <button
              key={al.id}
              type="button"
              onClick={() => navigateStep(al)}
              title={al.detail}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold whitespace-nowrap cursor-pointer transition ${
                al.tone === 'rose'
                  ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200'
                  : al.tone === 'sky'
                  ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-200'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200'
              }`}
            >
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>{al.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Collapsible Guided Onboarding Checklist */}
      {!onboardingHidden && doneSteps < onboardingSteps.length && (
        <div className="rounded-2xl border border-dashed border-petrol-300 bg-petrol-50/60 px-4 py-2.5 dark:border-white/15 dark:bg-white/5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setOnboardingExpanded((v) => !v)}
              className="flex flex-1 items-center gap-2 text-left text-xs font-bold text-petrol-900 dark:text-white cursor-pointer"
            >
              <span>
                Démarrage rapide ({doneSteps}/{onboardingSteps.length})
              </span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-petrol-200/70 dark:bg-white/10">
                <span
                  className="block h-full rounded-full bg-apricot-500 transition-all"
                  style={{ width: `${Math.round((doneSteps / onboardingSteps.length) * 100)}%` }}
                />
              </span>
              {onboardingExpanded ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              )}
            </button>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Masquer le guide"
              className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {onboardingExpanded && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {onboardingSteps.map((step) => (
                <div
                  key={step.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-petrol-900/8 bg-white p-3 dark:border-white/10 dark:bg-petrol-950/60"
                >
                  <div className="flex items-start gap-2">
                    {step.done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-petrol-900 dark:text-white">
                        {step.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateStep(step)}
                    className="self-start rounded-lg bg-petrol-100 px-2.5 py-1 text-[11px] font-bold text-petrol-900 hover:bg-petrol-200 dark:bg-white/10 dark:text-apricot-300 cursor-pointer"
                  >
                    {step.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 1-Click Follow-Up & Renewal Modal */}
      <Modal
        open={followUpModalOpen}
        onClose={() => setFollowUpModalOpen(false)}
        title="Relances & renouvellements en 1 clic"
        subtitle="Copiez un message prêt à envoyer ou prolongez l’abonnement de 30 jours."
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {followUpCandidates.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun adhérent à relancer pour le moment.
            </p>
          ) : (
            followUpCandidates.map(({ member, kind, absences, clubName }) => {
              const msg = buildRenewalMessage(member, clubName, kind);
              const mailHref = member.email
                ? `mailto:${encodeURIComponent(member.email)}?subject=${encodeURIComponent(
                    kind === 'expiring'
                      ? `Renouvellement de votre abonnement ${clubName}`
                      : `On vous attend à ${clubName} !`
                  )}&body=${encodeURIComponent(msg)}`
                : undefined;
              return (
                <div
                  key={member.id}
                  className="rounded-2xl border border-slate-200 p-3.5 space-y-2.5 dark:border-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-petrol-900 dark:text-white">
                        {member.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {clubName} ·{' '}
                        {kind === 'expiring'
                          ? `Échéance : ${formatDateShort(member.endDate)}`
                          : `${absences} absences consécutives`}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        kind === 'expiring'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {kind === 'expiring' ? 'Expire bientôt' : 'Absence'}
                    </span>
                  </div>
                  <p className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    {msg}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(msg)}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-petrol-200 px-3 text-[11px] font-bold text-petrol-900 hover:border-petrol-800 dark:border-white/15 dark:text-white cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      Copier
                    </button>
                    {mailHref && (
                      <a
                        href={mailHref}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-petrol-200 px-3 text-[11px] font-bold text-petrol-900 hover:border-petrol-800 dark:border-white/15 dark:text-white"
                      >
                        <Mail className="h-3 w-3" />
                        E-mail
                      </a>
                    )}
                    {kind === 'expiring' && (
                      <button
                        type="button"
                        onClick={() => {
                          onQuickRenewMember(member.id, 30);
                        }}
                        className="btn-amber inline-flex h-8 items-center gap-1 rounded-full bg-apricot-500 px-3 text-[11px] font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Prolonger +30 j
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>
    </div>
  );
}
