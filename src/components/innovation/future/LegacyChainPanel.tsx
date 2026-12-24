import { useState } from 'react';
import { Award, GitBranch, Sprout, Users } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { LegacyNode } from '../../../utils/futureLabV4';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

interface LegacyChainPanelProps {
  nodes: LegacyNode[];
  members: Member[];
  clubs: Club[];
  activeMember?: Member;
  onAddNode: (payload: Omit<LegacyNode, 'id' | 'createdAt'>) => void;
}

const MILESTONE_META: Record<
  LegacyNode['milestone'],
  { label: string; colorClass: string }
> = {
  premiere_visite: {
    label: '1re visite guidée',
    colorClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  seance_duo: {
    label: 'Séance duo validée',
    colorClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  badge_transmis: {
    label: 'Badge transmis',
    colorClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
};

export function LegacyChainPanel({
  nodes,
  members,
  clubs,
  activeMember,
  onAddNode,
}: LegacyChainPanelProps) {
  const [rookieName, setRookieName] = useState('');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);
  const [milestone, setMilestone] = useState<LegacyNode['milestone']>('premiere_visite');
  const [note, setNote] = useState('');

  const mentorName = activeMember?.fullName || members[0]?.fullName || 'Membre PulseClub';
  const clubName = (id: string) => clubs.find((c) => c.id === id)?.name || 'Club';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rookieName.trim()) return;
    onAddNode({
      mentorName,
      rookieName: rookieName.trim(),
      clubId: clubId || clubs[0]?.id || 'club-1',
      milestone,
      note: note.trim() || 'Accueil chaleureux et présentation des espaces.',
    });
    setRookieName('');
    setNote('');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F88324]">
            <GitBranch className="h-3.5 w-3.5" />
            Première mondiale · v4
          </p>
          <h3 className="font-display text-lg font-extrabold text-[#073E46] dark:text-white">
            Chaîne de Transmission
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Documentez chaque accueil d’un nouveau membre et faites grandir l’arbre de bienveillance du club.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#073E46] p-3.5 text-white">
            <Sprout className="h-4 w-4 text-[#F88324] mb-1" />
            <p className="font-display text-xl font-extrabold tabular-nums">{nodes.length}</p>
            <p className="text-[11px] text-white/75">Liens créés</p>
          </div>
          <div className="rounded-2xl bg-emerald-500/10 p-3.5 text-emerald-800 dark:text-emerald-300">
            <Award className="h-4 w-4 mb-1" />
            <p className="font-display text-xl font-extrabold tabular-nums">
              {nodes.filter((n) => n.milestone === 'badge_transmis').length}
            </p>
            <p className="text-[11px]">Parrains certifiés</p>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Nouveau membre accompagné
          </span>
          <input
            type="text"
            value={rookieName}
            onChange={(e) => setRookieName(e.target.value)}
            placeholder="Ex: Amine Khelifi"
            className="field-input text-sm"
            required
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Club</span>
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className="field-select text-sm"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Étape</span>
            <select
              value={milestone}
              onChange={(e) => setMilestone(e.target.value as LegacyNode['milestone'])}
              className="field-select text-sm"
            >
              <option value="premiere_visite">1re visite guidée</option>
              <option value="seance_duo">Séance duo validée</option>
              <option value="badge_transmis">Badge transmis</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Souvenir / conseil partagé
          </span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex: Visite des salles et première séance en douceur..."
            className="field-input text-sm"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-2xl bg-[#F88324] px-4 py-2.5 text-sm font-extrabold text-[#073E46] hover:bg-[#FA9D52] transition cursor-pointer"
        >
          Ajouter à la chaîne
        </button>
      </form>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-extrabold text-[#073E46] dark:text-white inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-[#F88324]" />
            Arbre des parrainages actifs
          </h4>
        </div>

        <div className="space-y-3">
          {nodes.map((node) => {
            const meta = MILESTONE_META[node.milestone];
            return (
              <div
                key={node.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[#073E46] dark:text-white">
                    <span>{node.mentorName}</span>
                    <span className="text-[#F88324]">→</span>
                    <span>{node.rookieName}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.colorClass}`}>
                    {meta.label}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{node.note}</p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {clubName(node.clubId)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
