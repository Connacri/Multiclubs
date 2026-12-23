import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ExternalLink,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AppRole,
  Club,
  Discipline,
  GroupGenderPolicy,
  InterestGroup,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  assembleMembersByDemographics,
  canMemberJoinGroup,
  suggestMembersForGroup,
} from '../../utils/community';
import { getClubLogo, getMemberAvatar } from '../../utils/seasons';
import { DEFAULT_MAP_CENTER, type LatLngPoint } from '../../utils/geo';
import { useFirebase } from '../../contexts/FirebaseContext';
import { fetchAccessibleClubs } from '../../lib/firestoreSync';
import { AdSlotBanner } from './AdSlotBanner';
import { EASE_SMOOTH, Modal } from './UiPrimitives';
import { MediaImagePicker } from './MediaImagePicker';
import { ClubLocationPicker } from './ClubLocationPicker';

import { useDisciplineCatalog } from '../../hooks/useDisciplineCatalog';
interface GroupsViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  scopedClubId?: string;
  activeMemberId?: string;
  authorName: string;
  onCreateGroup: (group: Omit<InterestGroup, 'id' | 'createdAt'>) => void;
  onDeleteGroup: (groupId: string) => void;
  onToggleJoinGroup: (groupId: string, memberId: string) => void;
  onClickAd?: (adId: string) => void;
  onOpenAdDetail?: (adId: string) => void;
  onOpenAdsSpace?: () => void;
}

const GENDER_BADGE: Record<GroupGenderPolicy, { label: string; cls: string }> = {
  mixte: { label: 'Mixte', cls: 'bg-petrol-100 text-petrol-800 dark:bg-petrol-800/60 dark:text-petrol-100' },
  hommes: { label: 'Hommes', cls: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200' },
  femmes: { label: 'Femmes', cls: 'bg-apricot-200/80 text-petrol-900 dark:bg-apricot-500/25 dark:text-apricot-200' },
};

const COVER_CHOICES = [
  { label: 'Équipe & Padel', url: THEME_ASSETS.groups },
  { label: 'Entraînement', url: THEME_ASSETS.training },
  { label: 'Performance', url: THEME_ASSETS.analytics },
  { label: 'Tournoi', url: THEME_ASSETS.tournament },
  { label: 'Calendrier', url: THEME_ASSETS.holiday },
];

export function GroupsView({
  db,
  role,
  scopedClubId,
  activeMemberId,
  authorName,
  onCreateGroup,
  onDeleteGroup,
  onToggleJoinGroup,
  onClickAd,
  onOpenAdDetail,
  onOpenAdsSpace,
}: GroupsViewProps) {
  const { user, authReady, isAdmin } = useFirebase();
  const disciplineOptions = useDisciplineCatalog();
  const canManage = role === 'admin' || role === 'club' || role === 'coach';
  const groups = db.groups || [];
  const [cloudClubs, setCloudClubs] = useState<Club[]>([]);
  const [loadingClubs, setLoadingClubs] = useState(false);

  const [genderFilter, setGenderFilter] = useState<GroupGenderPolicy | 'all'>('all');
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoadingClubs(true);
    void fetchAccessibleClubs(user, isAdmin, 50)
      .then((list) => {
        if (active && list.length > 0) setCloudClubs(list);
      })
      .catch(() => {
        // Keep local db.clubs if offline or quota exceeded.
      })
      .finally(() => {
        if (active) setLoadingClubs(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin, showCreate]);

  const availableClubs = useMemo(() => {
    const byId = new Map<string, Club>();
    db.clubs.forEach((c) => byId.set(c.id, c));
    cloudClubs.forEach((c) => {
      const existing = byId.get(c.id);
      byId.set(c.id, existing ? { ...existing, ...c, logoUrl: existing.logoUrl || c.logoUrl } : c);
    });
    return Array.from(byId.values());
  }, [db.clubs, cloudClubs]);

  const clubMap = useMemo(
    () => Object.fromEntries(availableClubs.map((c) => [c.id, c.name])),
    [availableClubs]
  );
  const memberMap = useMemo(
    () => Object.fromEntries(db.members.map((m) => [m.id, m])),
    [db.members]
  );
  const activeMember = activeMemberId ? memberMap[activeMemberId] : undefined;

  const selectableClubs = useMemo(
    () =>
      role === 'club' && scopedClubId
        ? availableClubs.filter((c) => c.id === scopedClubId)
        : availableClubs,
    [availableClubs, role, scopedClubId]
  );

  // Create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [clubId, setClubId] = useState(
    role === 'club' && scopedClubId ? scopedClubId : availableClubs[0]?.id || ''
  );
  const [meetingPlace, setMeetingPlace] = useState('');
  const [meetingPoint, setMeetingPoint] = useState<LatLngPoint | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [genderPolicy, setGenderPolicy] = useState<GroupGenderPolicy>('mixte');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(40);
  const [maxCapacity, setMaxCapacity] = useState(14);
  const [level, setLevel] = useState<InterestGroup['level']>('Tous niveaux');
  const [scheduleNote, setScheduleNote] = useState('Sam · 10h00 – 11h30');
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const createdDisciplines = disciplineOptions;
  useEffect(() => {
    if (role === 'club' && scopedClubId) {
      if (clubId !== scopedClubId) setClubId(scopedClubId);
      return;
    }
    if (selectableClubs.length > 0 && clubId && !selectableClubs.some((c) => c.id === clubId)) {
      setClubId(selectableClubs[0].id);
    } else if (selectableClubs.length > 0 && !clubId && showCreate) {
      setClubId(selectableClubs[0].id);
    }
  }, [selectableClubs, clubId, showCreate, role, scopedClubId]);
  useEffect(() => {
    if (disciplines.length === 0 && disciplineOptions.length > 0) {
      setDisciplines([disciplineOptions[0]]);
    }
  }, [disciplines.length, disciplineOptions]);
  const [interestsRaw, setInterestsRaw] = useState('compétition, convivialité');
  const [imageUrl, setImageUrl] = useState<string>(THEME_ASSETS.groups);
  const [imageUploading, setImageUploading] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const demographicBuckets = useMemo(
    () => assembleMembersByDemographics(db.members),
    [db.members]
  );

  const liveSuggestions = useMemo(() => {
    const interests = interestsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return suggestMembersForGroup(db.members, {
      clubId: 'all',
      genderPolicy,
      minAge,
      maxAge,
      disciplines,
      interests,
    });
  }, [db.members, genderPolicy, minAge, maxAge, disciplines, interestsRaw]);

  const filteredGroups = useMemo(
    () =>
      groups.filter((g) =>
        genderFilter === 'all' ? true : g.genderPolicy === genderFilter
      ),
    [groups, genderFilter]
  );

  const openFromBucket = (bucket: (typeof demographicBuckets)[number]) => {
    setName(bucket.suggestedTitle);
    setDescription(
      `Groupe assemblé automatiquement pour les ${bucket.genderLabel.toLowerCase()} (${bucket.ageBucket}) autour de ${bucket.topDiscipline}.`
    );
    setGenderPolicy(bucket.genderPolicy);
    setMinAge(bucket.minAge);
    setMaxAge(bucket.maxAge);
    setDisciplines(disciplineOptions.includes(bucket.topDiscipline) ? [bucket.topDiscipline] : disciplineOptions.slice(0, 1));
    setMaxCapacity(Math.max(10, bucket.members.length + 6));
    setSelectedMemberIds(bucket.members.map((m) => m.id));
    setShowCreate(true);
  };

  const toggleDiscipline = (d: Discipline) => {
    setDisciplines((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || disciplines.length === 0) return;
    const effectiveClubId = role === 'club' && scopedClubId ? scopedClubId : clubId;
    onCreateGroup({
      name: name.trim(),
      description:
        description.trim() || 'Groupe sportif communautaire PulseClub.',
      clubId: effectiveClubId,
      disciplines,
      interests: interestsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      genderPolicy,
      minAge: Math.min(minAge, maxAge),
      maxAge: Math.max(minAge, maxAge),
      maxCapacity: Math.max(2, maxCapacity),
      memberIds: selectedMemberIds.slice(0, maxCapacity),
      level,
      scheduleNote: scheduleNote.trim() || 'À définir',
      meetingPlace: meetingPlace.trim() || undefined,
      meetingLat: meetingPoint?.lat,
      meetingLng: meetingPoint?.lng,
      imageUrl,
      createdBy: authorName,
    });
    setName('');
    setDescription('');
    setMeetingPlace('');
    setMeetingPoint(null);
    setShowLocationPicker(false);
    setSelectedMemberIds([]);
    setShowCreate(false);
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Illustrated Hero Banner */}
      <div className="card-petrol overflow-hidden rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-apricot-400">
              Communauté &amp; assemblage par âge, genre &amp; intérêts
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Groupes &amp; <span className="text-apricot-400">cercles sportifs</span>
            </h1>
            <p className="text-sm text-white/80 max-w-xl">
              Créez des groupes sur mesure (mixte, femmes, hommes), fixez la tranche d’âge et le nombre de places, et laissez le système suggérer les adhérents compatibles.
            </p>
            {canManage && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMemberIds([]);
                    setShowCreate(true);
                  }}
                  className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Créer un groupe</span>
                </button>
              </div>
            )}
          </div>

          <img
referrerPolicy="no-referrer"             src={THEME_ASSETS.groups}
            alt="Groupes sportifs algériens"
            className="h-32 w-32 sm:h-36 sm:w-36 shrink-0 rounded-3xl object-cover shadow-lg ring-4 ring-white/10 self-center sm:self-auto"
          />
        </div>
      </div>

      {/* Admin Smart Demographic Assembly Suggestions */}
      {canManage && demographicBuckets.length > 0 && (
        <section className="card-peach rounded-[28px] p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-apricot-600 shrink-0" />
            <h2 className="font-display text-base font-bold text-petrol-900 dark:text-white">
              Assemblage intelligent suggéré (par âge &amp; genre)
            </h2>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {demographicBuckets.slice(0, 6).map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => openFromBucket(b)}
                className="flex min-w-[210px] shrink-0 flex-col justify-between rounded-2xl border border-apricot-400/40 bg-white p-3.5 text-left shadow-xs hover:border-petrol-800 transition-colors cursor-pointer dark:bg-petrol-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${GENDER_BADGE[b.genderPolicy].cls}`}>
                      {b.genderLabel}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-petrol-700 dark:text-apricot-400">
                      {b.ageBucket}
                    </span>
                  </div>
                  <p className="mt-2 font-display text-sm font-bold text-petrol-900 dark:text-white">
                    {b.topDiscipline}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {b.members.slice(0, 4).map((m) => (
                        <img
referrerPolicy="no-referrer"                           key={m.id}
                          src={getMemberAvatar(m)}
                          alt={m.fullName}
                          className="h-6 w-6 rounded-full object-cover ring-2 ring-white dark:ring-petrol-900"
                        />
                      ))}
                    </div>
                    <p className="text-xs text-petrol-600 dark:text-slate-300">
                      {b.members.length} adhérent{b.members.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-apricot-600">
                  <UserPlus className="h-3.5 w-3.5" />
                  Assembler ce groupe
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'mixte', 'femmes', 'hommes'] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenderFilter(g)}
            className={`min-h-[40px] rounded-full px-4 text-xs font-bold transition-colors cursor-pointer ${
              genderFilter === g
                ? 'bg-petrol-800 text-white'
                : 'bg-white border border-petrol-200/70 text-petrol-800 hover:bg-petrol-50 dark:bg-petrol-900 dark:text-slate-200'
            }`}
          >
            {g === 'all' ? 'Tous les groupes' : GENDER_BADGE[g].label}
          </button>
        ))}
      </div>

      {/* Native Sponsored Feed Card Ad */}
      <AdSlotBanner
        ads={db.ads}
        placement="feed_card"
        audience={role === 'client' ? 'client' : role === 'coach' ? 'coach' : role === 'club' ? 'club' : role === 'visiteur' || role === 'extra' ? 'visiteur' : 'admin'}
        onClickAd={onClickAd}
        onOpenAdDetail={onOpenAdDetail}
        onOpenAdsSpace={onOpenAdsSpace}
      />

      {/* Group Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        {filteredGroups.map((group, idx) => {
          const isMember = activeMember ? group.memberIds.includes(activeMember.id) : false;
          const joinCheck = activeMember ? canMemberJoinGroup(activeMember, group) : { ok: false };
          const seatsLeft = Math.max(0, group.maxCapacity - group.memberIds.length);
          const pct = Math.min(100, Math.round((group.memberIds.length / group.maxCapacity) * 100));

          return (
            <motion.article
              key={group.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.2), ease: EASE_SMOOTH }}
              className="card-porcelain rounded-[26px] overflow-hidden flex flex-col min-w-0"
            >
              <div className="flex gap-3.5 p-4 sm:p-5 min-w-0">
                <img
referrerPolicy="no-referrer"                   src={group.imageUrl || THEME_ASSETS.groups}
                  alt={group.name}
                  className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl object-cover shadow-xs"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${GENDER_BADGE[group.genderPolicy].cls}`}>
                      {GENDER_BADGE[group.genderPolicy].label}
                    </span>
                    <span className="rounded-full bg-apricot-100 px-2 py-0.5 text-[11px] font-bold text-petrol-900">
                      {group.minAge}–{group.maxAge} ans
                    </span>
                    <span className="rounded-full bg-petrol-50 px-2 py-0.5 text-[11px] font-semibold text-petrol-700">
                      {group.level}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white leading-snug">
                    {group.name}
                  </h3>
                  <p className="text-xs text-petrol-700/80 dark:text-slate-300 line-clamp-2">
                    {group.description}
                  </p>
                </div>
              </div>

              <div className="px-4 sm:px-5 pb-4 sm:pb-5 mt-auto space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-petrol-800 dark:text-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
referrerPolicy="no-referrer"                       src={getClubLogo(availableClubs.find((c) => c.id === group.clubId))}
                      alt=""
                      className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-petrol-900/10 bg-white"
                    />
                    <span className="truncate">
                      {clubMap[group.clubId]
                        ? clubMap[group.clubId].replace('PulseClub ', '')
                        : 'Groupe libre'}
                    </span>
                    <span>•</span>
                    <span className="truncate">{group.scheduleNote}</span>
                  </div>
                  {group.memberIds.length > 0 && (
                    <div className="flex -space-x-2 shrink-0">
                      {group.memberIds.slice(0, 4).map((id) => {
                        const m = memberMap[id];
                        if (!m) return null;
                        return (
                          <img
referrerPolicy="no-referrer"                             key={id}
                            src={getMemberAvatar(m)}
                            alt={m.fullName}
                            title={m.fullName}
                            className="h-6 w-6 rounded-full object-cover ring-2 ring-white dark:ring-petrol-900"
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {(group.meetingPlace ||
                  (typeof group.meetingLat === 'number' &&
                    typeof group.meetingLng === 'number')) && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-petrol-50/80 px-2.5 py-1.5 text-[11px] text-petrol-700 dark:bg-white/5 dark:text-slate-300">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-apricot-600" />
                      <span className="truncate">
                        {group.meetingPlace ||
                          `${group.meetingLat?.toFixed(4)}, ${group.meetingLng?.toFixed(4)}`}
                      </span>
                    </span>
                    {typeof group.meetingLat === 'number' &&
                      typeof group.meetingLng === 'number' && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${group.meetingLat}&mlon=${group.meetingLng}#map=16/${group.meetingLat}/${group.meetingLng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-bold text-petrol-800 hover:underline dark:text-apricot-400"
                        >
                          <span>Carte</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                  </div>
                )}

                {/* Progress bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-petrol-800 dark:text-apricot-400">
                      {seatsLeft > 0 ? `${seatsLeft} place${seatsLeft > 1 ? 's' : ''} dispo` : 'Complet'}
                    </span>
                    <span className="font-mono tabular-nums text-petrol-600 dark:text-slate-400">
                      {group.memberIds.length}/{group.maxCapacity}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-petrol-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-apricot-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1 min-w-0">
                    {group.disciplines.map((d) => (
                      <span
                        key={d}
                        className="rounded-lg bg-petrol-50 px-2 py-0.5 text-[11px] font-medium text-petrol-700 dark:bg-white/10 dark:text-slate-200"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  {role === 'client' && activeMember ? (
                    <button
                      type="button"
                      disabled={!isMember && !joinCheck.ok}
                      title={!isMember && !joinCheck.ok ? joinCheck.reason : undefined}
                      onClick={() => onToggleJoinGroup(group.id, activeMember.id)}
                      className={`min-h-[40px] rounded-full px-4 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                        isMember
                          ? 'border border-petrol-800 bg-white text-petrol-900'
                          : 'bg-petrol-800 text-white hover:bg-petrol-700'
                      }`}
                    >
                      {isMember
                        ? 'Quitter'
                        : joinCheck.ok
                        ? 'Rejoindre'
                        : joinCheck.reason || 'Indisponible'}
                    </button>
                  ) : (
                    canManage &&
                    (role !== 'club' || !scopedClubId || group.clubId === scopedClubId) && (
                      <button
                        type="button"
                        onClick={() => onDeleteGroup(group.id)}
                        aria-label={`Supprimer ${group.name}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Create Group Modal with Smart Suggestions */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Créer un groupe & suggérer des adhérents"
        subtitle="Définissez le genre, l’âge, le nombre de places et les centres d’intérêt"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label">Nom du groupe</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Cercle Padel Femmes 25–35"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">
                {role === 'club' && scopedClubId ? 'Votre club' : 'Club (facultatif)'}
              </label>
              <select
                value={role === 'club' && scopedClubId ? scopedClubId : clubId}
                disabled={role === 'club' && Boolean(scopedClubId)}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {!(role === 'club' && scopedClubId) && (
                  <option value="">Aucun club (groupe libre)</option>
                )}
                {selectableClubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.city ? ` — ${c.city}` : ''}
                  </option>
                ))}
              </select>
              {selectableClubs.length === 0 && (
                <p className="mt-1 text-[11px] text-petrol-600 dark:text-slate-400">
                  {loadingClubs
                    ? 'Chargement des clubs du réseau…'
                    : 'Aucun club disponible pour le moment. Vous pouvez créer un groupe libre.'}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="field-label">Description (facultatif)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objectif du groupe, ambiance et fréquence…"
              className="field-input min-h-[72px]"
            />
          </div>

          {/* Optional Meeting Place & Map Location */}
          <div className="rounded-2xl border border-petrol-200/70 bg-petrol-50/50 p-3.5 space-y-2.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="field-label mb-0 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                <span>Lieu de rencontre ou carte (facultatif)</span>
              </label>
              <div className="flex items-center gap-2">
                {meetingPoint && (
                  <button
                    type="button"
                    onClick={() => setMeetingPoint(null)}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 cursor-pointer dark:bg-petrol-900 dark:border-rose-500/30"
                  >
                    <X className="h-3 w-3" />
                    <span>Retirer la position</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowLocationPicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-petrol-800 border border-petrol-200 hover:bg-petrol-50 cursor-pointer dark:bg-petrol-900 dark:text-slate-100 dark:border-white/15"
                >
                  <MapPin className="h-3.5 w-3.5 text-apricot-600" />
                  <span>{showLocationPicker ? 'Masquer la carte' : 'Choisir sur la carte'}</span>
                </button>
              </div>
            </div>

            <input
              type="text"
              value={meetingPlace}
              onChange={(e) => setMeetingPlace(e.target.value)}
              placeholder="Ex. Stade du 5 Juillet, café du parc, salle principale…"
              className="field-input bg-white dark:bg-petrol-950/60"
            />

            {meetingPoint && (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Position enregistrée ({meetingPoint.lat.toFixed(5)}, {meetingPoint.lng.toFixed(5)})
                </span>
              </p>
            )}

            {showLocationPicker && (
              <div className="pt-1 w-full min-w-0">
                <ClubLocationPicker
                  value={meetingPoint || DEFAULT_MAP_CENTER}
                  onChange={(pt, meta) => {
                    setMeetingPoint(pt);
                    if (meta?.address && !meetingPlace.trim()) {
                      setMeetingPlace(meta.address);
                    }
                  }}
                  heightClass="h-[220px]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="field-label">Genre</label>
              <select
                value={genderPolicy}
                onChange={(e) => setGenderPolicy(e.target.value as GroupGenderPolicy)}
                className="field-select"
              >
                <option value="mixte">Mixte</option>
                <option value="femmes">Femmes</option>
                <option value="hommes">Hommes</option>
              </select>
            </div>
            <div>
              <label className="field-label">Âge min</label>
              <input
                type="number"
                min={10}
                max={80}
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value) || 18)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Âge max</label>
              <input
                type="number"
                min={12}
                max={90}
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value) || 40)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Places max</label>
              <input
                type="number"
                min={2}
                max={100}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value) || 12)}
                className="field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Niveau</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as InterestGroup['level'])}
                className="field-select"
              >
                <option value="Tous niveaux">Tous niveaux</option>
                <option value="Débutant">Débutant</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Avancé">Avancé</option>
              </select>
            </div>
            <div>
              <label className="field-label">Horaire souhaité</label>
              <input
                type="text"
                value={scheduleNote}
                onChange={(e) => setScheduleNote(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Centres d’intérêt</label>
              <input
                type="text"
                value={interestsRaw}
                onChange={(e) => setInterestsRaw(e.target.value)}
                placeholder="compétition, bien-être, matin"
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Disciplines</label>
            <div className="flex flex-wrap gap-1.5">
              {createdDisciplines.map((d) => {
                const active = disciplines.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDiscipline(d)}
                    className={`min-h-[36px] rounded-full px-3 text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-petrol-800 text-white'
                        : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cover artwork choice */}
          <div className="space-y-2.5">
            <label className="field-label">Illustration du groupe</label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {COVER_CHOICES.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setImageUrl(c.url)}
                  className={`relative shrink-0 rounded-2xl p-1 border-2 cursor-pointer ${
                    imageUrl === c.url ? 'border-apricot-500' : 'border-transparent'
                  }`}
                >
                  <img
referrerPolicy="no-referrer"                     src={c.url}
                    alt={c.label}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                </button>
              ))}
            </div>
            <MediaImagePicker
              label="Ou importer une photo personnalisée"
              helperText="Remplace l’illustration par défaut du groupe."
              value={imageUrl}
              onChange={(url) => setImageUrl(url || THEME_ASSETS.groups)}
              folder="clubs"
              ownerId={clubId || 'group'}
              shape="landscape"
              compact
              uploadLabel="Importer photo"
              onUploadingChange={setImageUploading}
            />
          </div>

          {/* Live Smart Member Suggestions */}
          <div className="rounded-2xl border border-apricot-400/40 bg-apricot-50 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-petrol-900 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-apricot-600" />
                Adhérents suggérés ({liveSuggestions.length}) · {selectedMemberIds.length} sélectionnés
              </p>
              {liveSuggestions.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedMemberIds(
                      liveSuggestions.slice(0, maxCapacity).map((s) => s.member.id)
                    )
                  }
                  className="text-xs font-bold text-petrol-800 underline cursor-pointer"
                >
                  Tout sélectionner
                </button>
              )}
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {liveSuggestions.slice(0, 10).map(({ member, score, reasons }) => {
                const picked = selectedMemberIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      setSelectedMemberIds((prev) =>
                        prev.includes(member.id)
                          ? prev.filter((id) => id !== member.id)
                          : [...prev, member.id]
                      )
                    }
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      picked
                        ? 'bg-petrol-800 text-white'
                        : 'bg-white text-petrol-900 hover:bg-petrol-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
referrerPolicy="no-referrer"                         src={getMemberAvatar(member)}
                        alt={member.fullName}
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/40"
                      />
                      <div className="min-w-0">
                        <p className="font-bold truncate">{member.fullName}</p>
                        <p className={`text-[11px] truncate ${picked ? 'text-white/75' : 'text-petrol-600'}`}>
                          {reasons.join(' · ')}
                        </p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold shrink-0 ${picked ? 'bg-apricot-500 text-petrol-950' : 'bg-apricot-100 text-petrol-900'}`}>
                      {picked && <Check className="h-3 w-3" />}
                      {score}%
                    </span>
                  </button>
                );
              })}
              {liveSuggestions.length === 0 && (
                <p className="text-xs text-petrol-700/75 py-2">
                  Aucun adhérent ne correspond encore à cette tranche d’âge et ce genre.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[46px] rounded-full border border-petrol-200 px-5 text-sm font-semibold text-petrol-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={imageUploading}
              className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 cursor-pointer disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>Créer le groupe</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
