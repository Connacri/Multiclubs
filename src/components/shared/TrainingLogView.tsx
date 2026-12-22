import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Dumbbell,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Trophy,
  TrendingUp,
} from 'lucide-react';
import type {
  AppRole,
  CoachNote,
  Discipline,
  Member,
  PersonalRecord,
  PulseClubDatabase,
  TrainingPlanItem,
} from '../../types/pulseclub';
import { formatDateShort } from '../../utils/logic';
import { THEME_ASSETS } from '../../data/themeAssets';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
interface TrainingLogViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  activeMember?: Member;
  actorName: string;
  onAddPlanItem: (item: Omit<TrainingPlanItem, 'id' | 'createdAt' | 'completed'>) => void;
  onTogglePlanItem: (id: string) => void;
  onDeletePlanItem: (id: string) => void;
  onAddPr: (pr: Omit<PersonalRecord, 'id'>) => void;
  onDeletePr: (id: string) => void;
  onAddNote: (note: Omit<CoachNote, 'id' | 'createdAt'>) => void;
}

export function TrainingLogView({
  db,
  role,
  activeMember,
  actorName,
  onAddPlanItem,
  onTogglePlanItem,
  onDeletePlanItem,
  onAddPr,
  onDeletePr,
  onAddNote,
}: TrainingLogViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const isStaff = role === 'admin' || role === 'club' || role === 'coach';
  const showRecords = role !== 'club';
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    activeMember?.id || db.members[0]?.id || ''
  );

  const effectiveMemberId = isStaff
    ? selectedMemberId || db.members[0]?.id || ''
    : activeMember?.id || db.members[0]?.id || '';

  const currentMember = db.members.find((m) => m.id === effectiveMemberId) || activeMember;

  // Plan form
  const [planTitle, setPlanTitle] = useState('');
  const [planDiscipline, setPlanDiscipline] = useState<Discipline>('');
  const [planSets, setPlanSets] = useState('4 × 10 rép.');
  const [planLoad, setPlanLoad] = useState('');
  const [planDay, setPlanDay] = useState('Lundi');

  // PR form
  const [prExercise, setPrExercise] = useState('');
  const [prValue, setPrValue] = useState('');
  const [prUnit, setPrUnit] = useState('kg');
  const [prNotes, setPrNotes] = useState('');

  // Note form
  const [noteMessage, setNoteMessage] = useState('');

  const memberPlans = useMemo(() => {
    const raw = db.trainingPlans || [];
    return raw.filter((item) => item.memberId === effectiveMemberId);
  }, [db.trainingPlans, effectiveMemberId]);

  const memberPrs = useMemo(() => {
    const raw = db.personalRecords || [];
    return raw
      .filter((pr) => pr.memberId === effectiveMemberId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.personalRecords, effectiveMemberId]);

  const memberNotes = useMemo(() => {
    const raw = db.coachNotes || [];
    return raw
      .filter((n) => n.memberId === effectiveMemberId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [db.coachNotes, effectiveMemberId]);

  const completedCount = memberPlans.filter((p) => p.completed).length;
  const completionRate = memberPlans.length
    ? Math.round((completedCount / memberPlans.length) * 100)
    : 0;

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim() || !planDiscipline || !effectiveMemberId) return;
    onAddPlanItem({
      memberId: effectiveMemberId,
      clubId: currentMember?.clubId || db.clubs[0]?.id || 'club-centre',
      title: planTitle.trim(),
      discipline: planDiscipline,
      setsReps: planSets.trim() || '3 × 12',
      targetLoad: planLoad.trim() || undefined,
      coachName: actorName,
      dayLabel: planDay,
    });
    setPlanTitle('');
    setPlanLoad('');
  };

  const handlePrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(prValue);
    if (!prExercise.trim() || !Number.isFinite(num) || num <= 0 || !effectiveMemberId) return;
    const today = new Date().toISOString().slice(0, 10);
    onAddPr({
      memberId: effectiveMemberId,
      exercise: prExercise.trim(),
      value: num,
      unit: prUnit,
      date: today,
      notes: prNotes.trim() || undefined,
    });
    setPrExercise('');
    setPrValue('');
    setPrNotes('');
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim() || !effectiveMemberId) return;
    onAddNote({
      memberId: effectiveMemberId,
      authorRole: role,
      authorName: actorName,
      message: noteMessage.trim(),
    });
    setNoteMessage('');
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-6 text-white shadow-lg">
        <img
          src={THEME_ASSETS.trainingLog}
          alt="Carnet d’entraînement PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111324]/92 via-[#1E223D]/82 to-[#1E223D]/45" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F54F1B]">
              Suivi Coach ↔ Adhérent
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              {showRecords ? 'Carnet d’entraînement & records personnels' : 'Carnet d’entraînement'}
            </h2>
            <p className="mt-1 text-sm text-white/85">
              {showRecords
                ? 'Plan de séances, suivi des charges, records (PR) et échanges directs avec le coach.'
                : 'Plan de séances, suivi des charges et échanges directs avec le coach.'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/12 px-4 py-3 text-center backdrop-blur-sm border border-white/15">
            <div className="text-2xl font-extrabold text-[#F54F1B]">{completionRate}%</div>
            <div className="text-[11px] uppercase tracking-wider text-white/80">
              {completedCount}/{memberPlans.length} séance(s)
            </div>
          </div>
        </div>

        {isStaff && db.members.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4">
            <label className="text-xs font-medium text-white/80">Adhérent suivi :</label>
            <select
              value={effectiveMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-[#F54F1B]"
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id} className="text-[#1E223D]">
                  {m.fullName} ({m.memberCode})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className={showRecords ? 'grid gap-6 lg:grid-cols-2' : 'grid gap-6'}>
        {/* Workout Plan Checklist */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E223D]/10 text-[#1E223D]">
                <Dumbbell className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#1E223D]">Programme de la semaine</h3>
                <p className="text-xs text-slate-500">
                  {currentMember?.fullName || 'Adhérent'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#F54F1B] transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>

          {memberPlans.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              Aucun exercice programmé pour le moment. Ajoutez votre première séance ci-dessous.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {memberPlans.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start justify-between gap-3 rounded-2xl border px-3.5 py-3 transition ${
                    item.completed
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200 bg-white hover:border-[#1E223D]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onTogglePlanItem(item.id)}
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold ${
                          item.completed ? 'text-slate-500 line-through' : 'text-[#1E223D]'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-[#1E223D]/80">{item.dayLabel}</span>
                        <span>· {item.discipline}</span>
                        <span>· {item.setsReps}</span>
                        {item.targetLoad && (
                          <span className="rounded-md bg-[#F54F1B]/20 px-1.5 py-0.5 font-semibold text-[#1E223D]">
                            {item.targetLoad}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlanItem(item.id)}
                    aria-label="Supprimer l'exercice"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handlePlanSubmit} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Ajouter un exercice
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="Ex: Squat barre guidée"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
                required
              />
              <select
                value={planDiscipline}
                onChange={(e) => setPlanDiscipline(e.target.value as Discipline)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={planDay}
                onChange={(e) => setPlanDay(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
              >
                {['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                value={planSets}
                onChange={(e) => setPlanSets(e.target.value)}
                placeholder="Ex: 4 × 10 rép."
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={planLoad}
                onChange={(e) => setPlanLoad(e.target.value)}
                placeholder="Charge cible (optionnel, ex: 60 kg)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E223D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#343b67]"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </button>
            </div>
          </form>
        </section>

        {/* Personal Records (PR) */}
        {showRecords && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F54F1B]/20 text-[#1E223D]">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1E223D]">Records personnels (PR)</h3>
              <p className="text-xs text-slate-500">Suivi des meilleures performances</p>
            </div>
          </div>

          {memberPrs.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              Aucun record enregistré. Notez votre premier PR (charge, temps, distance…).
            </p>
          ) : (
            <div className="space-y-2.5">
              {memberPrs.map((pr) => (
                <div
                  key={pr.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E223D] text-[#F54F1B]">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#1E223D]">{pr.exercise}</div>
                      <div className="text-xs text-slate-500">
                        {formatDateShort(pr.date)}
                        {pr.notes ? ` · ${pr.notes}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-[#F54F1B]/25 px-3 py-1 text-sm font-extrabold text-[#1E223D]">
                      {pr.value} {pr.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePr(pr.id)}
                      aria-label="Supprimer le record"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handlePrSubmit} className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Enregistrer un nouveau record
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={prExercise}
                onChange={(e) => setPrExercise(e.target.value)}
                placeholder="Ex: Développé couché"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D] sm:col-span-2"
                required
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={prValue}
                  onChange={(e) => setPrValue(e.target.value)}
                  placeholder="90"
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-[#1E223D]"
                  required
                />
                <select
                  value={prUnit}
                  onChange={(e) => setPrUnit(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2 py-2 text-sm outline-none focus:border-[#1E223D]"
                >
                  <option value="kg">kg</option>
                  <option value="rép">rép</option>
                  <option value="min">min</option>
                  <option value="km">km</option>
                  <option value="pts">pts</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={prNotes}
                onChange={(e) => setPrNotes(e.target.value)}
                placeholder="Note optionnelle (ex: tempo contrôlé)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1E223D]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F54F1B] px-4 py-2 text-sm font-bold text-[#1E223D] transition hover:bg-[#e79c35]"
              >
                <Plus className="h-4 w-4" />
                Noter
              </button>
            </div>
          </form>
        </section>
        )}
      </div>

      {/* Shared Coach <-> Member Notes Thread */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E223D]/10 text-[#1E223D]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#1E223D]">Fil de feedback coach ↔ adhérent</h3>
            <p className="text-xs text-slate-500">
              Retours techniques, sensations après séance et ajustements
            </p>
          </div>
        </div>

        <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-2xl bg-slate-50 p-3">
          {memberNotes.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun message encore. Démarrez l’échange avec un retour sur votre dernière séance.
            </p>
          ) : (
            memberNotes.map((note) => {
              const fromCoach =
                note.authorRole === 'coach' ||
                note.authorRole === 'admin' ||
                note.authorRole === 'club';
              return (
                <div
                  key={note.id}
                  className={`flex flex-col ${fromCoach ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      fromCoach
                        ? 'bg-white text-[#1E223D] ring-1 ring-slate-200'
                        : 'bg-[#1E223D] text-white'
                    }`}
                  >
                    <div
                      className={`mb-0.5 text-[11px] font-bold ${
                        fromCoach ? 'text-[#1E223D]/70' : 'text-[#F54F1B]'
                      }`}
                    >
                      {note.authorName} · {note.authorRole}
                    </div>
                    <p>{note.message}</p>
                  </div>
                  <span className="mt-0.5 px-1 text-[11px] text-slate-400">
                    {formatDateShort(note.createdAt.slice(0, 10))}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleNoteSubmit} className="mt-3 flex gap-2">
          <input
            type="text"
            value={noteMessage}
            onChange={(e) => setNoteMessage(e.target.value)}
            placeholder="Écrire un feedback, une question ou un ajustement de charge..."
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1E223D]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E223D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#343b67]"
          >
            <Send className="h-4 w-4" />
            Envoyer
          </button>
        </form>
      </section>
    </div>
  );
}
