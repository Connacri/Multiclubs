import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Home,
  Trophy,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ClientView,
  Discipline,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { ALL_DISCIPLINES, CLUB_IMAGES } from '../../data/seedData';
import {
  calculateAttendanceRate,
  formatCurrency,
  formatDateShort,
  formatDateTime,
  getPlanById,
} from '../../utils/logic';
import {
  EASE_SMOOTH,
  PWAInstallButton,
  QrBadge,
  SafeImage,
  StatusText,
} from '../shared/UiPrimitives';

export function ClientPortal({
  db,
  activeView,
  onChangeView,
  onChangeClientMember,
  onToggleRegister,
  onRechargeSelf,
  onMarkAllNotificationsRead,
}: {
  db: PulseClubDatabase;
  activeView: ClientView;
  onChangeView: (view: ClientView) => void;
  onChangeClientMember: (memberId: string) => void;
  onToggleRegister: (eventId: string, memberId: string) => void;
  onRechargeSelf: (cardId: string, amount: number) => void;
  onMarkAllNotificationsRead: () => void;
}) {
  const [discFilter, setDiscFilter] = useState<'all' | Discipline>('all');
  const [clubFilter, setClubFilter] = useState('all');

  const member =
    db.members.find((m) => m.id === db.settings.activeClientMemberId) || db.members[0];
  const card = member
    ? db.prepaidCards.find((c) => c.id === member.prepaidCardId || c.memberId === member.id)
    : undefined;
  const plan = member ? getPlanById(db.plans, member.planType) : undefined;
  const club = member ? db.clubs.find((c) => c.id === member.clubId) : undefined;
  const currency = db.settings.currency;
  const dark = db.settings.darkMode;

  const clubMap = useMemo(
    () => Object.fromEntries(db.clubs.map((c) => [c.id, c.name])),
    [db.clubs]
  );

  const attendanceRate = member ? calculateAttendanceRate(db.attendance, member.id) : 0;
  const myEvents = useMemo(
    () =>
      member
        ? db.events
            .filter((ev) => ev.registeredMemberIds.includes(member.id))
            .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
        : [],
    [db.events, member]
  );

  const filteredSchedule = useMemo(
    () =>
      db.events
        .filter((ev) => {
          if (ev.kind === 'tournoi') return false;
          if (discFilter !== 'all' && ev.discipline !== discFilter) return false;
          if (clubFilter !== 'all' && ev.clubId !== clubFilter) return false;
          return true;
        })
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [db.events, discFilter, clubFilter]
  );

  const tournaments = useMemo(
    () => db.events.filter((ev) => ev.kind === 'tournoi').sort((a, b) => a.date.localeCompare(b.date)),
    [db.events]
  );

  const myPerf = useMemo(
    () =>
      member
        ? db.performances
            .filter((p) => p.memberId === member.id)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((p) => ({
              date: formatDateShort(p.date),
              score: p.score,
              label: `${p.metricName} (${p.value} ${p.unit})`,
            }))
        : [],
    [db.performances, member]
  );

  const navItems: { id: ClientView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Accueil', icon: Home },
    { id: 'schedule', label: 'Planning', icon: CalendarDays },
    { id: 'tournaments', label: 'Tournois', icon: Trophy },
    { id: 'card', label: 'Ma Carte', icon: CreditCard },
    { id: 'progress', label: 'Suivi', icon: Activity },
  ];

  if (!member) return null;

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Client Sub-toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="hidden md:flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="client-tab-pill"
                    transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                    className="absolute inset-0 rounded-lg bg-slate-900 dark:bg-teal-600"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onChangeView('notifications')}
            className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'notifications'
                ? 'bg-slate-900 text-white dark:bg-teal-600'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Alertes</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <select
            value={member.id}
            onChange={(e) => onChangeClientMember(e.target.value)}
            aria-label="Choisir le profil adhérent affiché"
            className="min-w-0 flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {db.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName}
              </option>
            ))}
          </select>
          <PWAInstallButton compact />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: EASE_SMOOTH }}
        >
          {activeView === 'home' && (
            <div className="space-y-6">
              {/* Hero Welcome Split */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 min-h-[260px] flex flex-col justify-end">
                  <SafeImage
                    src={club?.imageUrl || CLUB_IMAGES.centre}
                    alt={club?.name || 'PulseClub'}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/65 to-slate-950/25" />
                  <div className="relative z-10 p-6 sm:p-8 text-white">
                    <p className="text-xs text-teal-200 font-medium drop-shadow-sm">
                      Espace adhérent · {club?.name || 'PulseClub'}
                    </p>
                    <h1 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight drop-shadow-sm [text-wrap:balance]">
                      Bonjour {member.fullName.split(' ')[0]}
                    </h1>
                    <p className="mt-2 max-w-md text-sm text-slate-100 drop-shadow-sm">
                      Formule {plan?.label} · Valide jusqu’au {formatDateShort(member.endDate)}. Réservez vos séances et suivez votre progression.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onChangeView('schedule')}
                        className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-white hover:bg-teal-600 transition-colors cursor-pointer"
                      >
                        Réserver une séance
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeView('card')}
                        className="rounded-lg bg-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/25 transition-colors cursor-pointer"
                      >
                        Mon badge QR
                      </button>
                    </div>
                  </div>
                </div>

                {/* Member Quick Summary */}
                <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between gap-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Statut d’adhésion</p>
                      <div className="mt-1">
                        <StatusText status={member.status} />
                      </div>
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Code membre</p>
                      <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {member.memberCode}
                      </p>
                    </div>
                    <QrBadge code={member.memberCode} size={84} />
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Présence</p>
                      <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {attendanceRate}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Perf.</p>
                      <p className="font-display text-xl font-bold tabular-nums text-teal-700 dark:text-teal-400">
                        {member.performanceScore}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Prépayé</p>
                      <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {card ? formatCurrency(card.balance, currency) : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Next bookings */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-4">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Mes prochaines séances &amp; tournois ({myEvents.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => onChangeView('schedule')}
                    className="self-start sm:self-auto text-xs font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 whitespace-nowrap cursor-pointer"
                  >
                    Explorer le planning
                  </button>
                </div>
                {myEvents.length === 0 ? (
                  <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                    Aucune réservation active. Choisissez un créneau selon vos disciplines préférées.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {myEvents.map((ev) => (
                      <div key={ev.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDateShort(ev.date)} · {ev.startTime} – {ev.endTime} · {ev.discipline}
                          </p>
                          <p className="font-medium text-sm text-slate-900 dark:text-slate-100 mt-0.5">
                            {ev.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · {ev.room}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleRegister(ev.id, member.id)}
                          className="self-start sm:self-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeView === 'schedule' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Choisir mes séances &amp; disciplines
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Réservez librement les créneaux qui vous conviennent dans nos clubs.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={clubFilter}
                  onChange={(e) => setClubFilter(e.target.value)}
                  aria-label="Filtrer par salle"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="all">Toutes les salles</option>
                  {db.clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setDiscFilter('all')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      discFilter === 'all'
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-600 dark:bg-teal-600'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Toutes
                  </button>
                  {ALL_DISCIPLINES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDiscFilter(d)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                        discFilter === d
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredSchedule.map((ev) => {
                  const booked = ev.registeredMemberIds.includes(member.id);
                  const full = ev.registeredMemberIds.length >= ev.capacity;
                  return (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {ev.discipline} · {ev.level}
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                            {ev.startTime} – {ev.endTime}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {ev.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {formatDateShort(ev.date)} · {(clubMap[ev.clubId] || '').replace('PulseClub ', '')} · Coach {ev.coach}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {ev.capacity - ev.registeredMemberIds.length} place(s) libre(s)
                        </span>
                        <button
                          type="button"
                          disabled={!booked && full}
                          onClick={() => onToggleRegister(ev.id, member.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                            booked
                              ? 'border border-teal-600 text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40'
                              : 'bg-teal-600 text-white hover:bg-teal-700'
                          }`}
                        >
                          {booked && <CheckCircle2 className="h-3.5 w-3.5" />}
                          <span>{booked ? 'Réservé · Annuler' : full ? 'Complet' : 'Réserver'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'tournaments' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Tournois &amp; challenges inter-clubs
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Inscrivez-vous seul ou en équipe aux compétitions organisées par nos salles.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {tournaments.map((t) => {
                  const booked = t.registeredMemberIds.includes(member.id);
                  return (
                    <div
                      key={t.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col"
                    >
                      <div className="relative h-44 w-full">
                        <SafeImage
                          src={t.imageUrl || CLUB_IMAGES.tournament}
                          alt={t.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 text-white">
                          <p className="text-xs text-amber-300 font-medium">{t.discipline} · {t.tournamentFormat}</p>
                          <h2 className="font-display text-lg font-bold">{t.title}</h2>
                        </div>
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                          <p>{formatDateShort(t.date)} · {t.startTime} – {t.endTime}</p>
                          <p>{clubMap[t.clubId]} · {t.room}</p>
                          {t.prizePool && (
                            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                              Récompense : {t.prizePool}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                          <span className="font-mono text-xs tabular-nums text-slate-500">
                            {t.registeredMemberIds.length}/{t.capacity} inscrits · {formatCurrency(t.extraPrice, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleRegister(t.id, member.id)}
                            className={`rounded-lg px-4 py-2 text-xs font-medium cursor-pointer ${
                              booked
                                ? 'border border-teal-600 text-teal-700 dark:text-teal-400'
                                : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700'
                            }`}
                          >
                            {booked ? 'Inscrit · Se retirer' : 'Participer'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'card' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-5">
                <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-6 sm:p-7 text-white shadow-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-teal-200">Carte membre &amp; prépayée</p>
                      <h2 className="mt-1 font-display text-xl font-bold">{member.fullName}</h2>
                    </div>
                    <span className="font-mono text-xs text-teal-100">{member.memberCode}</span>
                  </div>

                  <div className="mt-8 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-300">Solde prépayé disponible</p>
                      <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                        {card ? formatCurrency(card.balance, currency) : formatCurrency(0, currency)}
                      </p>
                      {card && (
                        <p className="mt-1 font-mono text-xs text-slate-300">{card.code}</p>
                      )}
                    </div>
                    <QrBadge code={card?.code || member.memberCode} size={78} />
                  </div>
                </div>

                {card && card.status === 'active' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                      Recharge rapide
                    </h3>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[25, 50, 100].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => onRechargeSelf(card.id, amt)}
                          className="rounded-xl border border-slate-200 py-2.5 text-sm font-mono font-semibold text-slate-800 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          +{formatCurrency(amt, currency)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Historique de mes paiements
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {db.payments
                    .filter((p) => p.memberId === member.id)
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{p.description}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatDateTime(p.date)} · {p.method === 'cash' ? 'Espèces' : 'Prépayée'}
                          </p>
                        </div>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatCurrency(p.amount, currency)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {activeView === 'progress' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Mes performances &amp; assiduité
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Objectif : {member.sessionsGoalPerWeek} séances par semaine · Taux de présence : {attendanceRate}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Évolution du score performance
                </h2>
                {myPerf.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Aucune évaluation coach saisie pour le moment.
                  </p>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={myPerf}>
                        <XAxis dataKey="date" stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} stroke={dark ? '#94A3B8' : '#64748B'} fontSize={12} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: dark ? '#0F172A' : '#FFFFFF',
                            borderColor: dark ? '#334155' : '#E2E8F0',
                            borderRadius: '12px',
                            fontSize: '12px',
                          }}
                        />
                        <Line type="monotone" dataKey="score" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4, fill: '#0D9488' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeView === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Notifications
                </h1>
                <button
                  type="button"
                  onClick={onMarkAllNotificationsRead}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 cursor-pointer"
                >
                  Tout marquer lu
                </button>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
                {db.notifications.map((n) => (
                  <div key={n.id} className="p-4">
                    <p className="text-xs text-slate-500 font-mono">{formatDateTime(n.createdAt)}</p>
                    <p className="font-medium text-sm text-slate-900 dark:text-slate-100 mt-0.5">{n.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Mobile Bottom Thumb-Zone Tab Bar */}
      <nav
        aria-label="Navigation mobile client"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors cursor-pointer ${
                  active ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
