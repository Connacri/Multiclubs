import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Dumbbell,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  MembershipCoachingRequest,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { formatDateShort } from '../../utils/logic';
import {
  REQUEST_KIND_META,
  REQUEST_STATUS_META,
  filterRequestsForClub,
  filterRequestsForCoach,
  getSuggestedCoachesForClub,
} from '../../utils/membershipRequests';

export interface ClubReviewOptions {
  assignedCoachId?: string;
  requireCoachConfirmation?: boolean;
  reason?: string;
}

interface MembershipRequestsQueueProps {
  db: PulseClubDatabase;
  scope: 'club' | 'coach' | 'admin';
  activeClubId?: string;
  activeCoachId?: string;
  onClubReview: (
    requestId: string,
    decision: 'valide' | 'refusee',
    options?: ClubReviewOptions
  ) => void;
  onCoachReview: (
    requestId: string,
    decision: 'valide' | 'refusee',
    reason?: string
  ) => void;
}

export function MembershipRequestsQueue({
  db,
  scope,
  activeClubId,
  activeCoachId,
  onClubReview,
  onCoachReview,
}: MembershipRequestsQueueProps) {
  const coaches = db.coaches || [];
  const [selectedCoachByReq, setSelectedCoachByReq] = useState<Record<string, string>>({});
  const [requireConfirmByReq, setRequireConfirmByReq] = useState<Record<string, boolean>>({});
  const [rejectNoteByReq, setRejectNoteByReq] = useState<Record<string, string>>({});

  const items: MembershipCoachingRequest[] = useMemo(() => {
    const all = db.membershipCoachingRequests || [];
    if (scope === 'club') return filterRequestsForClub(all, activeClubId);
    if (scope === 'coach') return filterRequestsForCoach(all, activeCoachId);
    return all;
  }, [db.membershipCoachingRequests, scope, activeClubId, activeCoachId]);

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );
  const coachMap = useMemo(
    () => Object.fromEntries(coaches.map((c) => [c.id, c.name])),
    [coaches]
  );
  const eventMap = useMemo(
    () => Object.fromEntries(db.events.map((e) => [e.id, e])),
    [db.events]
  );

  const pendingCount = items.filter(
    (r) => r.status === 'en_attente' || (scope !== 'club' && r.status === 'en_attente_coach')
  ).length;

  return (
    <section className="space-y-3 rounded-3xl border border-petrol-900/10 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="font-display text-base sm:text-lg font-bold text-petrol-950 dark:text-white flex items-center gap-2">
            {scope === 'coach' ? (
              <Dumbbell className="h-4 w-4 text-apricot-500" />
            ) : (
              <Users className="h-4 w-4 text-apricot-500" />
            )}
            <span>
              {scope === 'coach'
                ? 'Demandes de coaching personnel'
                : scope === 'club'
                ? 'Demandes créneaux & attribution coach'
                : 'Supervision des demandes Adhésion & Coach'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {scope === 'coach'
              ? 'Validez les demandes directes et les attributions proposées par les clubs.'
              : 'Validez les intégrations de créneaux ou attribuez un coach personnel (avec double confirmation optionnelle).'}
          </p>
        </div>
        {pendingCount > 0 && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
            {pendingCount} à traiter
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
          Aucune demande reçue pour le moment.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((req) => {
            const st = REQUEST_STATUS_META[req.status];
            const event = req.targetEventId ? eventMap[req.targetEventId] : undefined;
            const suggestedCoaches = getSuggestedCoachesForClub(
              coaches,
              req.clubId || activeClubId,
              req.discipline
            );
            const chosenCoachId =
              selectedCoachByReq[req.id] ??
              req.assignedCoachId ??
              suggestedCoaches[0]?.id ??
              '';
            const requireConfirm = requireConfirmByReq[req.id] ?? true;
            const rejectNote = rejectNoteByReq[req.id] || '';
            const assignedCoachName = req.assignedCoachId
              ? coachMap[req.assignedCoachId]
              : undefined;
            const requestedCoachName = req.requestedCoachId
              ? coachMap[req.requestedCoachId]
              : undefined;

            const canClubAct =
              (scope === 'club' || scope === 'admin') &&
              (req.requestKind === 'club_slot' || req.requestKind === 'club_assigned_coach') &&
              req.status === 'en_attente';

            const canCoachAct =
              (scope === 'coach' || scope === 'admin') &&
              ((req.requestKind === 'direct_coach' && req.status === 'en_attente') ||
                (req.requestKind === 'club_assigned_coach' && req.status === 'en_attente_coach'));

            return (
              <article
                key={req.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-petrol-950 dark:text-white">
                        {req.applicantName}
                      </p>
                      <span className="rounded-full bg-petrol-100 px-2.5 py-0.5 text-[10px] font-bold text-petrol-800 dark:bg-petrol-800/70 dark:text-petrol-100">
                        {REQUEST_KIND_META[req.requestKind].shortLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong>De :</strong> {req.applicantName}
                      {req.email ? ` · ${req.email}` : ''}
                      {req.phone ? ` · ${req.phone}` : ''}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong>À :</strong>{' '}
                      {req.clubId && (clubMap[req.clubId] || req.clubName)
                        ? `Club : ${clubMap[req.clubId] || req.clubName}`
                        : req.clubName
                        ? `Club : ${req.clubName}`
                        : requestedCoachName || req.requestedCoachName
                        ? `Coach : ${requestedCoachName || req.requestedCoachName}`
                        : 'PulseClub'}
                      {event
                        ? ` · Créneau : ${event.title} (${formatDateShort(event.date)} ${event.startTime})`
                        : req.targetEventTitle
                        ? ` · Créneau : ${req.targetEventTitle}`
                        : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDateShort(req.createdAt.slice(0, 10))}
                      {req.discipline ? ` · Discipline : ${req.discipline}` : ''}
                      {(requestedCoachName || req.requestedCoachName)
                        ? ` · Coach demandé : ${requestedCoachName || req.requestedCoachName}`
                        : ''}
                      {(assignedCoachName || req.assignedCoachName)
                        ? ` · Coach attribué : ${assignedCoachName || req.assignedCoachName}`
                        : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold self-start ${st.className}`}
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

                {(req.goalNote || req.availabilityNote) && (
                  <div className="flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-200 rounded-xl bg-white/80 px-3 py-2 dark:bg-petrol-950/50">
                    {req.goalNote && (
                      <span>
                        <strong>Objectif :</strong> {req.goalNote}
                      </span>
                    )}
                    {req.availabilityNote && (
                      <span>
                        <strong>Dispos :</strong> {req.availabilityNote}
                      </span>
                    )}
                  </div>
                )}

                {req.rejectionReason && (
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    Motif du refus : {req.rejectionReason}
                  </p>
                )}

                {/* Club Validation Actions */}
                {canClubAct && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                    {req.requestKind === 'club_assigned_coach' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div>
                          <label className="field-label">Attribuer un coach</label>
                          <select
                            value={chosenCoachId}
                            onChange={(e) =>
                              setSelectedCoachByReq((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="field-select"
                          >
                            {suggestedCoaches.length === 0 ? (
                              <option value="">Aucun coach disponible</option>
                            ) : (
                              suggestedCoaches.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name} ({c.specialties.join(', ') || 'Général'})
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                        <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-petrol-900 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requireConfirm}
                            onChange={(e) =>
                              setRequireConfirmByReq((prev) => ({
                                ...prev,
                                [req.id]: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-[#073E46]"
                          />
                          <span>Double confirmation du coach requise</span>
                        </label>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={rejectNote}
                        onChange={(e) =>
                          setRejectNoteByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Motif optionnel en cas de refus…"
                        className="field-input flex-1 min-w-[180px] text-xs py-2"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onClubReview(req.id, 'refusee', {
                              reason: rejectNote.trim() || 'Demande non retenue par le club.',
                            })
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-rose-100 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Refuser</span>
                        </button>
                        <button
                          type="button"
                          disabled={req.requestKind === 'club_assigned_coach' && !chosenCoachId}
                          onClick={() =>
                            onClubReview(req.id, 'valide', {
                              assignedCoachId:
                                req.requestKind === 'club_assigned_coach'
                                  ? chosenCoachId
                                  : undefined,
                              requireCoachConfirmation:
                                req.requestKind === 'club_assigned_coach'
                                  ? requireConfirm
                                  : false,
                            })
                          }
                          className="btn-amber inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-45 cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>
                            {req.requestKind === 'club_slot'
                              ? 'Valider & inscrire'
                              : requireConfirm
                              ? 'Proposer au coach'
                              : 'Attribuer directement'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Coach Validation Actions */}
                {canCoachAct && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
                    <input
                      type="text"
                      value={rejectNote}
                      onChange={(e) =>
                        setRejectNoteByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Motif optionnel en cas de refus…"
                      className="field-input flex-1 min-w-[180px] text-xs py-2"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onCoachReview(
                            req.id,
                            'refusee',
                            rejectNote.trim() || 'Indisponible sur ce créneau.'
                          )
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-rose-100 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-200 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Refuser</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCoachReview(req.id, 'valide')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Accepter le suivi</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
