import React, { useMemo, useState } from 'react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, Check, Plus, X } from 'lucide-react';
import type {
  AttendanceStatus,
  Discipline,
  PulseClubDatabase,
} from '../../types/pulseclub';
import {
  calculateAttendanceRate,
  countConsecutiveAbsences,
  formatDateShort,
} from '../../utils/logic';
import { isMemberInClub, isMemberLinkedToCoach } from '../../utils/affiliations';
import { getMemberAvatar } from '../../utils/seasons';
import { Modal } from '../shared/UiPrimitives';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
export function TrackingView({
  db,
  scopedClubId,
  scopedCoachId,
  onMarkAttendance,
  onAddPerformance,
}: {
  db: PulseClubDatabase;
  scopedClubId?: string;
  scopedCoachId?: string;
  onMarkAttendance: (memberId: string, discipline: Discipline, status: AttendanceStatus, note?: string) => void;
  onAddPerformance: (payload: {
    memberId: string;
    discipline: Discipline;
    metricName: string;
    value: number;
    unit: string;
    score: number;
    coachName: string;
    comment?: string;
  }) => void;
}) {
  const disciplineOptions = useDisciplineCatalog();
  const visibleMembers = useMemo(() => {
    if (scopedCoachId) {
      const coach = (db.coaches || []).find((c) => c.id === scopedCoachId);
      return db.members.filter((m) =>
        isMemberLinkedToCoach(m, coach || { id: scopedCoachId, primaryClubId: '' })
      );
    }
    if (scopedClubId) {
      return db.members.filter((m) => isMemberInClub(m, scopedClubId));
    }
    return db.members;
  }, [db.members, db.coaches, scopedClubId, scopedCoachId]);
  const visibleMemberIds = useMemo(
    () => new Set(visibleMembers.map((m) => m.id)),
    [visibleMembers]
  );
  const visibleAttendance = useMemo(
    () =>
      scopedClubId || scopedCoachId
        ? db.attendance.filter((a) => visibleMemberIds.has(a.memberId))
        : db.attendance,
    [db.attendance, scopedClubId, scopedCoachId, visibleMemberIds]
  );

  const [selectedTab, setSelectedTab] = useState<'attendance' | 'performance'>('attendance');
  const [selectedMemberId, setSelectedMemberId] = useState(visibleMembers[0]?.id || db.members[0]?.id || '');
  const [showPerfModal, setShowPerfModal] = useState(false);

  const [metricName, setMetricName] = useState('Endurance 10km');
  const [discipline, setDiscipline] = useState<Discipline>('');
  const [value, setValue] = useState('48');
  const [unit, setUnit] = useState('min');
  const [score, setScore] = useState(85);
  const [coachName, setCoachName] = useState('Coach PulseClub');
  const [comment, setComment] = useState('');

  const dark = db.settings.darkMode;
  const globalRate = calculateAttendanceRate(visibleAttendance);

  const absenceAlerts = useMemo(
    () =>
      visibleMembers
        .map((m) => ({
          member: m,
          streak: countConsecutiveAbsences(visibleAttendance, m.id),
          rate: calculateAttendanceRate(visibleAttendance, m.id),
        }))
        .filter((x) => x.streak >= 2),
    [visibleMembers, visibleAttendance]
  );

  const memberPerfHistory = useMemo(
    () =>
      db.performances
        .filter((p) => p.memberId === selectedMemberId)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((p) => ({
          date: formatDateShort(p.date),
          score: p.score,
          label: `${p.metricName}: ${p.value} ${p.unit}`,
        })),
    [db.performances, selectedMemberId]
  );

  const handleAddPerf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discipline || !metricName.trim() || !selectedMemberId) return;
    onAddPerformance({
      memberId: selectedMemberId,
      discipline,
      metricName: metricName.trim(),
      value: Number(value) || 0,
      unit: unit.trim() || 'pts',
      score: Math.max(0, Math.min(100, score)),
      coachName: coachName.trim() || 'Coach',
      comment: comment.trim() || undefined,
    });
    setComment('');
    setShowPerfModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#1E223D] p-5 sm:p-6 text-white shadow-md">
        <img
          src={THEME_ASSETS.analytics}
          alt="Suivi des présences et performances PulseClub"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111324]/92 via-[#1E223D]/82 to-[#1E223D]/40" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Suivi des présences, absences &amp; performances
            </h1>
            <p className="mt-1 text-sm text-white/85">
              Pointage rapide, détection d’absences répétées et courbes de progression.
            </p>
          </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSelectedTab('attendance')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedTab === 'attendance'
                  ? 'bg-slate-900 text-white dark:bg-petrol-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Présences &amp; Absences
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('performance')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedTab === 'performance'
                  ? 'bg-slate-900 text-white dark:bg-petrol-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Performances
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowPerfModal(true)}
            className="btn-amber inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Saisir perf.</span>
          </button>
        </div>
        </div>
      </div>

      {/* Absence Warning Banner if needed */}
      {absenceAlerts.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-3.5 dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div>
              <strong>{absenceAlerts.length} alerte(s) d’absences consécutives</strong> :{' '}
              {absenceAlerts.map((a) => `${a.member.fullName} (${a.streak} absences)`).join(', ')}.
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
            Taux global : {globalRate}%
          </span>
        </div>
      )}

      {selectedTab === 'attendance' ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Feuille d’appel du jour
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {db.attendance.length} pointages enregistrés
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3">Adhérent</th>
                  <th className="px-4 py-3">Discipline</th>
                  <th className="px-4 py-3 text-right">Taux</th>
                  <th className="px-4 py-3 text-right">Abs. suite</th>
                  <th className="px-4 py-3 text-right">Pointage rapide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {visibleMembers.map((m) => {
                  const rate = calculateAttendanceRate(visibleAttendance, m.id);
                  const streak = countConsecutiveAbsences(visibleAttendance, m.id);
                  const primaryDisc = m.disciplines[0] || '—';
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
referrerPolicy="no-referrer"                             src={getMemberAvatar(m)}
                            alt={m.fullName}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-apricot-400/70"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{m.fullName}</div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">{m.memberCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{primaryDisc}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                        {rate}%
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${
                          streak >= 2 ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {streak}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onMarkAttendance(m.id, primaryDisc, 'present')}
                            className="inline-flex items-center gap-1 rounded-lg border border-petrol-100 bg-petrol-50 px-2.5 py-1.5 text-xs font-medium text-petrol-900 hover:bg-petrol-100 dark:border-petrol-700 dark:bg-petrol-900/50 dark:text-apricot-300 cursor-pointer"
                            aria-label={`Marquer ${m.fullName} présent`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Présent
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkAttendance(m.id, primaryDisc, 'absent')}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 cursor-pointer"
                            aria-label={`Marquer ${m.fullName} absent`}
                          >
                            <X className="h-3.5 w-3.5" />
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkAttendance(m.id, primaryDisc, 'excuse')}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label={`Marquer ${m.fullName} excusé`}
                          >
                            Excusé
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Sélectionner un athlète
            </h2>
            {visibleMembers.map((m) => {
              const active = m.id === selectedMemberId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMemberId(m.id)}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-petrol-50 text-petrol-950 font-medium dark:bg-petrol-900/50 dark:text-apricot-200'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="truncate">{m.fullName}</span>
                  <span className="font-mono text-xs tabular-nums opacity-80">{m.performanceScore}/100</span>
                </button>
              );
            })}
          </div>

          <div className="xl:col-span-8 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Courbe de progression
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {visibleMembers.find((m) => m.id === selectedMemberId)?.fullName}
                  </p>
                </div>
                <Activity className="h-4 w-4 text-apricot-600" />
              </div>
              {memberPerfHistory.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Aucune évaluation enregistrée pour cet adhérent.
                </p>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={memberPerfHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1E293B' : '#E2E8F0'} vertical={false} />
                      <XAxis dataKey="date" stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                          borderColor: dark ? '#334155' : '#E2E8F0',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Line type="monotone" dataKey="score" stroke="#F54F1B" strokeWidth={2.5} dot={{ r: 4, fill: '#F54F1B' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Historique des évaluations
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {db.performances
                  .filter((p) => p.memberId === selectedMemberId)
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((p) => (
                    <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {p.metricName} · {p.discipline}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDateShort(p.date)} · Coach {p.coachName}
                          {p.comment ? ` — ${p.comment}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {p.value} {p.unit}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-petrol-800 dark:text-apricot-400">
                          Score {p.score}/100
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Performance Modal */}
      <Modal
        open={showPerfModal}
        onClose={() => setShowPerfModal(false)}
        title="Enregistrer une évaluation de performance"
        subtitle="Met à jour immédiatement le score global de l’adhérent"
      >
        <form onSubmit={handleAddPerf} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-member" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Adhérent
              </label>
              <select
                id="pf-member"
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {visibleMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-disc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Discipline
              </label>
              <select
                id="pf-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pf-metric" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Indicateur / Épreuve
            </label>
            <input
              id="pf-metric"
              type="text"
              value={metricName}
              onChange={(e) => setMetricName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="pf-val" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Résultat
              </label>
              <input
                id="pf-val"
                type="number"
                step="0.1"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pf-unit" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Unité
              </label>
              <input
                id="pf-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pf-score" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Score (/100)
              </label>
              <input
                id="pf-score"
                type="number"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-coach" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Coach
              </label>
              <input
                id="pf-coach"
                type="text"
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="pf-comment" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Commentaire
              </label>
              <input
                id="pf-comment"
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ex: Record battu"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowPerfModal(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-petrol-800 px-5 py-2 text-sm font-medium text-white hover:bg-petrol-700 cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
