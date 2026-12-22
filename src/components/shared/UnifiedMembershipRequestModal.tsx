import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Dumbbell,
  ExternalLink,
  Send,
  Sparkles,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  Discipline,
  Member,
  MembershipCoachingRequest,
  MembershipCoachingRequestKind,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import {
  getCoachAffiliationLabel,
  getCoachStartingPrice,
  isCoachIndependant,
} from '../../utils/coachProfile';
import {
  REQUEST_KIND_META,
  REQUEST_STATUS_META,
  filterRequestsForApplicant,
  getRemainingSeats,
} from '../../utils/membershipRequests';
import { getCoachAvatar } from '../../utils/seasons';
import { Modal } from './UiPrimitives';

export interface UnifiedMembershipRequestPayload {
  requestKind: MembershipCoachingRequestKind;
  applicantName: string;
  email: string;
  phone?: string;
  memberId?: string;
  clubId?: string;
  targetEventId?: string;
  discipline?: Discipline;
  requestedCoachId?: string;
  goalNote?: string;
  availabilityNote?: string;
}

interface UnifiedMembershipRequestModalProps {
  open: boolean;
  onClose: () => void;
  db: PulseClubDatabase;
  activeMember?: Member;
  userId?: string;
  userName?: string | null;
  userEmail?: string | null;
  initialKind?: MembershipCoachingRequestKind | null;
  initialCoachId?: string | null;
  onOpenCoachPublicProfile?: (coachId: string) => void;
  onSubmit: (payload: UnifiedMembershipRequestPayload) => void;
}

const PATH_OPTIONS: {
  kind: MembershipCoachingRequestKind;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
}[] = [
  { kind: 'club_slot', icon: CalendarClock, badge: 'Validation Club' },
  { kind: 'direct_coach', icon: Dumbbell, badge: 'Validation Coach' },
  { kind: 'club_assigned_coach', icon: Users, badge: 'Club → Coach' },
];

export function UnifiedMembershipRequestModal({
  open,
  onClose,
  db,
  activeMember,
  userId,
  userName,
  userEmail,
  initialKind = null,
  initialCoachId = null,
  onOpenCoachPublicProfile,
  onSubmit,
}: UnifiedMembershipRequestModalProps) {
  const disciplineOptions = useDisciplineCatalog();
  const { clubs: availableClubs } = useMergedClubs(db.clubs, { enabled: open, refreshKey: open });
  const coaches = db.coaches || [];
  const [selectedKind, setSelectedKind] = useState<MembershipCoachingRequestKind | null>(
    initialKind
  );
  const [clubId, setClubId] = useState<string>(activeMember?.clubId || availableClubs[0]?.id || '');
  useSyncClubId(availableClubs, clubId, setClubId, activeMember?.clubId);
  const [discipline, setDiscipline] = useState<Discipline | ''>(
    activeMember?.disciplines?.[0] || ''
  );
  const [targetEventId, setTargetEventId] = useState<string>('');
  const [requestedCoachId, setRequestedCoachId] = useState<string>(
    initialCoachId || coaches[0]?.id || ''
  );
  const [applicantName, setApplicantName] = useState<string>(
    activeMember?.fullName || userName || ''
  );
  const [email, setEmail] = useState<string>(activeMember?.email || userEmail || '');
  const [phone, setPhone] = useState<string>(activeMember?.phone || '');
  const [goalNote, setGoalNote] = useState<string>('');
  const [availabilityNote, setAvailabilityNote] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    if (open && initialCoachId) {
      setSelectedKind('direct_coach');
      setRequestedCoachId(initialCoachId);
      setApplicantName(activeMember?.fullName || userName || '');
      setEmail(activeMember?.email || userEmail || '');
      setPhone(activeMember?.phone || '');
      setFormError('');
    }
  }, [open, initialCoachId, activeMember?.fullName, activeMember?.email, activeMember?.phone, userName, userEmail]);

  const myCoach = useMemo(
    () =>
      activeMember?.personalCoachId
        ? coaches.find((c) => c.id === activeMember.personalCoachId)
        : undefined,
    [activeMember?.personalCoachId, coaches]
  );

  const myRequests: MembershipCoachingRequest[] = useMemo(
    () =>
      filterRequestsForApplicant(db.membershipCoachingRequests || [], {
        userId,
        memberId: activeMember?.id,
        email: email || userEmail || activeMember?.email,
      }),
    [db.membershipCoachingRequests, userId, activeMember?.id, activeMember?.email, email, userEmail]
  );

  const clubEvents = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return db.events
      .filter((ev) => {
        if (clubId && ev.clubId !== clubId) return false;
        if (discipline && ev.discipline.toLowerCase() !== discipline.toLowerCase()) return false;
        return ev.date >= today || db.events.every((x) => x.date < today);
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [db.events, clubId, discipline]);

  const filteredCoaches = useMemo(() => {
    if (!discipline) return coaches;
    const matches = coaches.filter((c) =>
      c.specialties.some((sp) => sp.toLowerCase() === discipline.toLowerCase())
    );
    return matches.length > 0 ? matches : coaches;
  }, [coaches, discipline]);

  const resetToPicker = () => {
    setSelectedKind(null);
    setFormError('');
  };

  const handleOpenKind = (kind: MembershipCoachingRequestKind) => {
    setSelectedKind(kind);
    setFormError('');
    setApplicantName(activeMember?.fullName || userName || '');
    setEmail(activeMember?.email || userEmail || '');
    setPhone(activeMember?.phone || '');
    const nextClub = clubId || activeMember?.clubId || db.clubs[0]?.id || '';
    setClubId(nextClub);
    if (kind === 'direct_coach' && !requestedCoachId && coaches[0]?.id) {
      setRequestedCoachId(coaches[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKind) return;
    setFormError('');

    const cleanName = applicantName.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail) {
      setFormError('Veuillez renseigner votre nom complet et votre adresse email.');
      return;
    }

    if ((selectedKind === 'club_slot' || selectedKind === 'club_assigned_coach') && !clubId) {
      setFormError('Veuillez sélectionner un club.');
      return;
    }

    if (selectedKind === 'club_slot' && db.events.length > 0 && !targetEventId && clubEvents.length > 0) {
      setFormError('Veuillez sélectionner un créneau souhaité.');
      return;
    }

    if (selectedKind === 'direct_coach' && !requestedCoachId) {
      setFormError('Veuillez choisir un coach personnel.');
      return;
    }

    const chosenEvent = clubEvents.find((ev) => ev.id === targetEventId);

    onSubmit({
      requestKind: selectedKind,
      applicantName: cleanName,
      email: cleanEmail,
      phone: phone.trim() || undefined,
      memberId: activeMember?.id,
      clubId:
        selectedKind === 'club_slot' || selectedKind === 'club_assigned_coach'
          ? clubId
          : undefined,
      targetEventId: selectedKind === 'club_slot' ? targetEventId || undefined : undefined,
      discipline: (discipline || chosenEvent?.discipline || undefined) as Discipline | undefined,
      requestedCoachId: selectedKind === 'direct_coach' ? requestedCoachId : undefined,
      goalNote: goalNote.trim() || undefined,
      availabilityNote: availabilityNote.trim() || undefined,
    });

    setGoalNote('');
    setAvailabilityNote('');
    setTargetEventId('');
    setSelectedKind(null);
  };

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );
  const coachMap = useMemo(
    () => Object.fromEntries(coaches.map((c) => [c.id, c.name])),
    [coaches]
  );

  return (
    <Modal
      open={open}
      onClose={() => {
        resetToPicker();
        onClose();
      }}
      title="Adhésion club & Coach personnel"
      subtitle="Choisissez votre parcours en une étape : intégrer un créneau, contacter un coach, ou laisser le club vous en attribuer un."
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        {myCoach && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-950/30">
            <img
              referrerPolicy="no-referrer"
              src={getCoachAvatar(myCoach)}
              alt={myCoach.name}
              className="h-11 w-11 rounded-full object-cover ring-2 ring-emerald-500/40 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Votre coach personnel actuel
              </p>
              <p className="text-sm font-bold text-petrol-950 dark:text-white truncate">
                {myCoach.name}
              </p>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-200/80 truncate">
                {myCoach.specialties.join(', ')}
              </p>
            </div>
          </div>
        )}

        {!selectedKind ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PATH_OPTIONS.map(({ kind, icon: Icon, badge }) => {
                const meta = REQUEST_KIND_META[kind];
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => handleOpenKind(kind)}
                    className="group flex flex-col justify-between gap-3 rounded-2xl border border-petrol-900/10 bg-white p-4 text-left transition-all hover:border-apricot-500 hover:shadow-sm cursor-pointer dark:border-white/10 dark:bg-white/5 dark:hover:border-apricot-400"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400 shrink-0">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-petrol-50 px-2.5 py-0.5 text-[10px] font-bold text-petrol-800 dark:bg-white/10 dark:text-apricot-300">
                          {badge}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-extrabold text-petrol-950 dark:text-white leading-snug">
                        {meta.label}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {meta.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-apricot-600 dark:text-apricot-400">
                      <span>Choisir ce parcours</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            {myRequests.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 dark:border-white/10 dark:bg-white/5">
                <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-apricot-600" />
                  <span>Mes demandes ({myRequests.length})</span>
                </h3>
                <div className="space-y-2">
                  {myRequests.slice(0, 6).map((req) => {
                    const st = REQUEST_STATUS_META[req.status];
                    const coachId = req.assignedCoachId || req.requestedCoachId;
                    const event = req.targetEventId
                      ? db.events.find((e) => e.id === req.targetEventId)
                      : undefined;
                    return (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-petrol-950/50"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold text-petrol-950 dark:text-white">
                            {REQUEST_KIND_META[req.requestKind].shortLabel}
                            {req.clubId && clubMap[req.clubId] ? ` · ${clubMap[req.clubId]}` : ''}
                            {coachId && coachMap[coachId] ? ` · Coach ${coachMap[coachId]}` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {event
                              ? `${event.title} (${formatDateShort(event.date)} · ${event.startTime})`
                              : req.discipline || 'Demande enregistrée'}{' '}
                            · {formatDateShort(req.createdAt.slice(0, 10))}
                          </p>
                          {req.rejectionReason && (
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              Motif : {req.rejectionReason}
                            </p>
                          )}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${st.className}`}
                        >
                          {req.status === 'valide' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : req.status === 'refusee' ? (
                            <XCircle className="h-3 w-3" />
                          ) : (
                            <Clock3 className="h-3 w-3" />
                          )}
                          <span>{st.label}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <button
              type="button"
              onClick={resetToPicker}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-700 hover:text-petrol-950 dark:text-apricot-300 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Changer de parcours</span>
            </button>

            <div className="rounded-2xl bg-petrol-900 p-4 text-white space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-apricot-400">
                {REQUEST_KIND_META[selectedKind].validatorLabel}
              </p>
              <h3 className="font-display text-base sm:text-lg font-extrabold">
                {REQUEST_KIND_META[selectedKind].label}
              </h3>
              <p className="text-xs text-white/80">
                {REQUEST_KIND_META[selectedKind].description}
              </p>
            </div>

            {formError && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                {formError}
              </p>
            )}

            {(selectedKind === 'club_slot' || selectedKind === 'club_assigned_coach') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="umr-club" className="field-label flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" /> Club souhaité *
                  </label>
                  <select
                    id="umr-club"
                    value={clubId}
                    onChange={(e) => {
                      setClubId(e.target.value);
                      setTargetEventId('');
                    }}
                    className="field-select"
                  >
                    {availableClubs.length === 0 ? (
                      <option value="">Aucun club disponible</option>
                    ) : (
                      availableClubs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.city})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label htmlFor="umr-disc" className="field-label">
                    Discipline {selectedKind === 'club_assigned_coach' ? '(recommandé)' : '(optionnel)'}
                  </label>
                  <select
                    id="umr-disc"
                    value={discipline}
                    onChange={(e) => {
                      setDiscipline(e.target.value as Discipline | '');
                      setTargetEventId('');
                    }}
                    className="field-select"
                  >
                    <option value="">Toutes disciplines</option>
                    {disciplineOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {selectedKind === 'club_slot' && (
              <div className="space-y-2">
                <p className="field-label">Créneau souhaité *</p>
                {clubEvents.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-xs text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                    Aucun créneau planifié pour ce club / cette discipline pour le moment. Vous pouvez envoyer votre demande d’adhésion pour être contacté dès l’ouverture.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {clubEvents.slice(0, 12).map((ev) => {
                      const seats = getRemainingSeats(ev);
                      const active = targetEventId === ev.id;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setTargetEventId(ev.id)}
                          className={`rounded-xl border p-3 text-left text-xs transition cursor-pointer ${
                            active
                              ? 'border-apricot-500 bg-apricot-50/80 dark:bg-apricot-500/15'
                              : 'border-slate-200 bg-white hover:border-petrol-400 dark:border-white/10 dark:bg-white/5'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-petrol-950 dark:text-white leading-snug">
                              {ev.title}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                seats > 0
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                              }`}
                            >
                              {seats > 0 ? `${seats} place${seats > 1 ? 's' : ''}` : 'Attente'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                            {formatDateShort(ev.date)} · {ev.startTime}–{ev.endTime} · {ev.discipline}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ev.room} · Coach {ev.coach}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {selectedKind === 'direct_coach' && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="umr-coach-disc" className="field-label">
                    Filtrer par discipline (optionnel)
                  </label>
                  <select
                    id="umr-coach-disc"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value as Discipline | '')}
                    className="field-select"
                  >
                    <option value="">Toutes disciplines</option>
                    {disciplineOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredCoaches.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-xs text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                    Aucun coach personnel n’est encore enregistré. Vous pouvez utiliser le parcours « Demander un coach au club ».
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                    {filteredCoaches.map((coach) => {
                      const active = requestedCoachId === coach.id;
                      const indep = isCoachIndependant(coach, db.clubs);
                      const affiliation = getCoachAffiliationLabel(coach, db.clubs);
                      const startingPrice = getCoachStartingPrice(coach);
                      return (
                        <div
                          key={coach.id}
                          className={`flex flex-col gap-2 rounded-xl border p-3 transition ${
                            active
                              ? 'border-apricot-500 bg-apricot-50/80 dark:bg-apricot-500/15'
                              : 'border-slate-200 bg-white hover:border-petrol-400 dark:border-white/10 dark:bg-white/5'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setRequestedCoachId(coach.id)}
                            className="flex items-center gap-3 text-left cursor-pointer"
                          >
                            <img
                              referrerPolicy="no-referrer"
                              src={getCoachAvatar(coach)}
                              alt={coach.name}
                              className="h-10 w-10 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-petrol-950 dark:text-white truncate">
                                {coach.name}
                              </p>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                                {coach.specialties.join(', ') || 'Coaching général'}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    indep
                                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200'
                                      : 'bg-petrol-100 text-petrol-800 dark:bg-white/10 dark:text-slate-200'
                                  }`}
                                >
                                  {indep ? (
                                    <Briefcase className="h-2.5 w-2.5" />
                                  ) : (
                                    <Building2 className="h-2.5 w-2.5" />
                                  )}
                                  <span className="truncate max-w-[140px]">{affiliation}</span>
                                </span>
                                {startingPrice && (
                                  <span className="font-mono text-[10px] font-bold text-petrol-900 dark:text-apricot-300">
                                    dès {formatCurrency(startingPrice, db.settings.currency)}
                                  </span>
                                )}
                              </div>
                            </div>
                            {active && <UserCheck className="h-4 w-4 text-apricot-600 shrink-0" />}
                          </button>
                          {onOpenCoachPublicProfile && (
                            <button
                              type="button"
                              onClick={() => onOpenCoachPublicProfile(coach.id)}
                              className="inline-flex items-center gap-1 self-end text-[11px] font-bold text-petrol-700 hover:text-apricot-600 dark:text-apricot-300 cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Voir sa fiche</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="umr-name" className="field-label">Nom complet *</label>
                <input
                  id="umr-name"
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Votre nom"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="umr-email" className="field-label">Email *</label>
                <input
                  id="umr-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@mail.dz"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="umr-phone" className="field-label">Téléphone</label>
                <input
                  id="umr-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+213 550 00 00 00"
                  className="field-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="umr-avail" className="field-label">Disponibilités souhaitées</label>
                <input
                  id="umr-avail"
                  type="text"
                  value={availabilityNote}
                  onChange={(e) => setAvailabilityNote(e.target.value)}
                  placeholder="Ex. Soirs dès 18h, week-end matin"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="umr-goal" className="field-label">Objectif / niveau</label>
                <input
                  id="umr-goal"
                  type="text"
                  value={goalNote}
                  onChange={(e) => setGoalNote(e.target.value)}
                  placeholder="Ex. Débutant, remise en forme, compétition"
                  className="field-input"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetToPicker}
                className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
              >
                Retour
              </button>
              <button
                type="submit"
                className="btn-amber inline-flex min-h-[42px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Envoyer la demande</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
