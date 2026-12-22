import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Lock,
  MessageSquarePlus,
  Search,
  Send,
  Star,
  ThumbsUp,
  Users,
} from 'lucide-react';
import type {
  AppRole,
  Discipline,
  FeedbackItem,
  FeedbackKind,
  FeedbackStatus,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { THEME_ASSETS } from '../../data/themeAssets';
import { filterFeedbacks } from '../../utils/community';
import { formatDateShort } from '../../utils/logic';
import { ROLE_LABELS } from '../../utils/roleAccess';
import { getClubLogo, getCoachAvatar, getMemberAvatar } from '../../utils/seasons';
import { EASE_SMOOTH, Modal } from './UiPrimitives';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
interface FeedbackViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  authorName: string;
  authorId?: string;
  activeClubId?: string;
  onAddFeedback: (item: Omit<FeedbackItem, 'id' | 'createdAt' | 'status'>) => void;
  onUpdateFeedback: (id: string, patch: Partial<FeedbackItem>) => void;
  onSuggestGroupFromFeedback?: (item: FeedbackItem) => void;
}

const KIND_META: Record<
  FeedbackKind,
  { label: string; icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  feedback: {
    label: 'Feedback',
    icon: ThumbsUp,
    badge: 'bg-petrol-100 text-petrol-800 dark:bg-petrol-800/60 dark:text-petrol-100',
  },
  signalement: {
    label: 'Signalement',
    icon: AlertTriangle,
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
  },
  recommandation: {
    label: 'Recommandation',
    icon: Star,
    badge: 'bg-apricot-200/80 text-petrol-900 dark:bg-apricot-500/25 dark:text-apricot-200',
  },
  suggestion: {
    label: 'Suggestion',
    icon: Lightbulb,
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
};

const STATUS_META: Record<FeedbackStatus, { label: string; cls: string }> = {
  nouveau: { label: 'Nouveau', cls: 'bg-apricot-500 text-petrol-950' },
  en_cours: { label: 'En cours', cls: 'bg-petrol-800 text-white' },
  resolu: { label: 'Résolu', cls: 'bg-emerald-600 text-white' },
};

export function FeedbackView({
  db,
  role,
  authorName,
  authorId,
  activeClubId,
  onAddFeedback,
  onUpdateFeedback,
  onSuggestGroupFromFeedback,
}: FeedbackViewProps) {
  const disciplineOptions = useDisciplineCatalog();
  const { clubs: availableClubs } = useMergedClubs(db.clubs);
  const [kindFilter, setKindFilter] = useState<FeedbackKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<FeedbackStatus | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<AppRole | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [kind, setKind] = useState<FeedbackKind>('suggestion');
  const [priority, setPriority] = useState<'basse' | 'normale' | 'haute'>('normale');
  const [clubId, setClubId] = useState(activeClubId || availableClubs[0]?.id || '');
  useSyncClubId(availableClubs, clubId, setClubId, activeClubId, { allowEmpty: true });
  const [discipline, setDiscipline] = useState<Discipline | ''>('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  // Reply state
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const isAdminOrClub = role === 'admin' || role === 'club';
  const feedbacks = db.feedbacks || [];
  const clubMap = useMemo(
    () => Object.fromEntries(availableClubs.map((c) => [c.id, c.name])),
    [availableClubs]
  );

  const filtered = useMemo(
    () =>
      filterFeedbacks(feedbacks, {
        kind: kindFilter,
        status: statusFilter,
        role: roleFilter,
        search,
      }),
    [feedbacks, kindFilter, statusFilter, roleFilter, search]
  );

  const newCount = feedbacks.filter((f) => f.status === 'nouveau').length;
  const alertsCount = feedbacks.filter((f) => f.kind === 'signalement' && f.status !== 'resolu').length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    onAddFeedback({
      authorName,
      authorRole: role,
      authorId,
      clubId: clubId || undefined,
      discipline: discipline || undefined,
      kind,
      priority,
      rating: kind === 'feedback' || kind === 'recommandation' ? rating : undefined,
      title: title.trim(),
      message: message.trim(),
    });
    setTitle('');
    setMessage('');
    setShowCreate(false);
  };

  const handleSaveReply = (item: FeedbackItem) => {
    if (!replyText.trim()) return;
    onUpdateFeedback(item.id, {
      adminReply: replyText.trim(),
      status: item.status === 'nouveau' ? 'en_cours' : item.status,
    });
    setReplyTargetId(null);
    setReplyText('');
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Illustrated Hero Banner matching Petrol & Peach theme */}
      <div className="card-peach overflow-hidden rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-apricot-600">
              {role === 'visiteur'
                ? 'Espace Visiteur · Votes & Feedbacks'
                : 'Écoute de tous les rôles · Client · Coach · Club · Admin'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-petrol-900 dark:text-white leading-tight">
              Feedbacks, signalements &amp; <span className="text-apricot-600">suggestions</span>
            </h1>
            <p className="text-sm text-petrol-700/85 dark:text-slate-300 max-w-xl">
              {role === 'visiteur'
                ? 'Partagez un avis, une suggestion ou un signalement directement avec l’équipe.'
                : 'Remontez une amélioration, signalez un incident matériel ou proposez un nouveau groupe sportif.'}
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>{role === 'visiteur' ? 'Envoyer un feedback' : 'Nouveau retour / signalement'}</span>
              </button>
            </div>
          </div>

          <img
referrerPolicy="no-referrer"             src={THEME_ASSETS.feedback}
            alt="Feedback et suggestions"
            className="h-32 w-32 sm:h-36 sm:w-36 shrink-0 rounded-3xl object-cover shadow-md self-center sm:self-auto"
          />
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="card-porcelain rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-petrol-600 dark:text-slate-400">Total</p>
          <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-petrol-900 dark:text-white">
            {feedbacks.length}
          </p>
        </div>
        <div className="card-petrol rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-white/75">Nouveaux</p>
          <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-apricot-400">
            {newCount}
          </p>
        </div>
        <div className="card-peach rounded-2xl p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-petrol-700 dark:text-apricot-200">Signalements</p>
          <p className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-petrol-900 dark:text-white">
            {alertsCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card-porcelain rounded-3xl p-4 space-y-3 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'feedback', 'signalement', 'recommandation', 'suggestion'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`min-h-[38px] rounded-full px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                kindFilter === k
                  ? 'bg-petrol-800 text-white'
                  : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              {k === 'all' ? 'Tout' : KIND_META[k].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-petrol-600/60" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un retour…"
              className="field-input pl-10"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as AppRole | 'all')}
            aria-label="Filtrer par rôle"
            className="field-select"
          >
            <option value="all">Tous les rôles</option>
            <option value="visiteur">Visiteurs</option>
            <option value="client">Adhérents</option>
            <option value="coach">Coachs</option>
            <option value="club">Clubs</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as FeedbackStatus | 'all')}
            aria-label="Filtrer par statut"
            className="field-select"
          >
            <option value="all">Tous les statuts</option>
            <option value="nouveau">Nouveau</option>
            <option value="en_cours">En cours</option>
            <option value="resolu">Résolu</option>
          </select>
        </div>
      </div>

      {/* Feedback Feed */}
      <div className="space-y-3.5 min-w-0">
        {filtered.length === 0 ? (
          <div className="card-porcelain rounded-3xl p-8 text-center text-sm text-petrol-700/75 dark:text-slate-300">
            Aucun retour ne correspond à vos filtres.
          </div>
        ) : (
          filtered.map((item, idx) => {
            const meta = KIND_META[item.kind];
            const KindIcon = meta.icon;
            const status = STATUS_META[item.status];
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.18), ease: EASE_SMOOTH }}
                className="card-porcelain rounded-[24px] p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <img
referrerPolicy="no-referrer"                       src={
                        item.authorRole === 'club'
                          ? getClubLogo(db.clubs.find((c) => c.id === item.clubId))
                          : item.authorRole === 'coach' || item.authorRole === 'admin'
                          ? getCoachAvatar((db.coaches || []).find((c) => c.id === item.authorId || c.name === item.authorName))
                          : getMemberAvatar(db.members.find((m) => m.id === item.authorId || m.fullName === item.authorName))
                      }
                      alt={item.authorName}
                      className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-apricot-400/70 bg-white"
                    />
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.badge}`}>
                      <KindIcon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-petrol-50 px-2.5 py-1 text-[11px] font-semibold text-petrol-800 dark:bg-white/10 dark:text-slate-200">
                      {ROLE_LABELS[item.authorRole]} · {item.authorName}
                    </span>
                    {item.clubId && clubMap[item.clubId] && (
                      <span className="text-[11px] text-petrol-600/80 dark:text-slate-400">
                        {clubMap[item.clubId].replace('PulseClub ', '')}
                      </span>
                    )}
                  </div>

                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${status.cls}`}>
                    {status.label}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-petrol-700/85 dark:text-slate-300 leading-relaxed">
                    {item.message}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-petrol-600/75 dark:text-slate-400">
                    <span>{formatDateShort(item.createdAt.slice(0, 10))}</span>
                    {item.discipline && <span>• {item.discipline}</span>}
                    {item.rating && (
                      <span className="inline-flex items-center gap-0.5 text-apricot-600 font-bold">
                        <Star className="h-3 w-3 fill-apricot-500 text-apricot-500" />
                        {item.rating}/5
                      </span>
                    )}
                  </div>
                </div>

                {item.adminReply && (
                  <div className="rounded-2xl bg-apricot-100/80 p-3 text-xs sm:text-sm text-petrol-900 dark:bg-apricot-500/15 dark:text-apricot-100">
                    <span className="font-bold">Réponse direction : </span>
                    {item.adminReply}
                  </div>
                )}

                {isAdminOrClub && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-petrol-900/8 dark:border-white/10">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpdateFeedback(item.id, { status: e.target.value as FeedbackStatus })
                      }
                      aria-label="Changer le statut"
                      className="min-h-[38px] rounded-full border border-petrol-200 bg-white px-3 text-xs font-semibold text-petrol-900 dark:border-white/15 dark:bg-petrol-950 dark:text-white cursor-pointer"
                    >
                      <option value="nouveau">Statut : Nouveau</option>
                      <option value="en_cours">Statut : En cours</option>
                      <option value="resolu">Statut : Résolu</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setReplyTargetId(replyTargetId === item.id ? null : item.id);
                        setReplyText(item.adminReply || '');
                      }}
                      className="min-h-[38px] rounded-full bg-petrol-50 px-3.5 text-xs font-bold text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-white cursor-pointer"
                    >
                      Répondre
                    </button>

                    {(item.kind === 'suggestion' || item.kind === 'recommandation') &&
                      onSuggestGroupFromFeedback && (
                        <button
                          type="button"
                          onClick={() => onSuggestGroupFromFeedback(item)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-100 px-3.5 text-xs font-bold text-petrol-900 hover:bg-apricot-200 cursor-pointer"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>Assembler un groupe</span>
                        </button>
                      )}
                  </div>
                )}

                {replyTargetId === item.id && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Votre réponse officielle…"
                      className="field-input flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveReply(item)}
                      className="btn-amber inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 cursor-pointer shrink-0"
                    >
                      <Send className="h-4 w-4" />
                      <span>Envoyer</span>
                    </button>
                  </div>
                )}
              </motion.article>
            );
          })
        )}
      </div>

      {/* Create Feedback Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Envoyer un retour, signalement ou suggestion"
        subtitle={`Publié en tant que ${authorName} (${ROLE_LABELS[role]})`}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['feedback', 'signalement', 'recommandation', 'suggestion'] as FeedbackKind[]).map((k) => {
              const Icon = KIND_META[k].icon;
              const active = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'border-petrol-800 bg-petrol-800 text-white'
                      : 'border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{KIND_META[k].label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="field-label">Titre</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Ajouter un créneau Padel débutants le jeudi"
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Détails</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Décrivez votre expérience, recommandation ou le problème constaté…"
              className="field-input min-h-[96px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Club concerné</label>
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select"
              >
                <option value="">Tous les clubs</option>
                {availableClubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.replace('PulseClub ', '')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Discipline</label>
              <select
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as Discipline | '')}
                className="field-select"
              >
                <option value="">Général</option>
                {disciplineOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Priorité</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'basse' | 'normale' | 'haute')}
                className="field-select"
              >
                <option value="basse">Basse</option>
                <option value="normale">Normale</option>
                <option value="haute">Haute</option>
              </select>
            </div>
          </div>

          {(kind === 'feedback' || kind === 'recommandation') && (
            <div>
              <label className="field-label">Note ({rating}/5)</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Note ${n} sur 5`}
                    className="p-2 rounded-xl bg-apricot-50 hover:bg-apricot-100 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        n <= rating ? 'fill-apricot-500 text-apricot-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-2xl bg-petrol-50/70 p-3 text-xs text-petrol-800 dark:bg-white/5 dark:text-slate-300">
            <Lock className="h-4 w-4 shrink-0 text-apricot-600 mt-0.5" />
            <span>
              Conformité confidentialité (Loi 18-07) : vos retours et signalements sont réservés à la direction et ne sont jamais partagés hors du réseau.
            </span>
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[46px] rounded-full border border-petrol-200 px-5 text-sm font-semibold text-petrol-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Publier</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
