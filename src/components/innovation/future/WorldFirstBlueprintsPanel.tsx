import { useState } from 'react';
import { Flame, Plus, Rocket, Sparkles, ThumbsUp } from 'lucide-react';
import type { MoonshotIdea } from '../../../utils/worldFirstLab';

interface WorldFirstBlueprintsPanelProps {
  ideas: MoonshotIdea[];
  onToggleVote: (ideaId: string) => void;
  onAddIdea: (idea: Omit<MoonshotIdea, 'id' | 'votes' | 'votedByMe'>) => void;
}

export function WorldFirstBlueprintsPanel({
  ideas,
  onToggleVote,
  onAddIdea,
}: WorldFirstBlueprintsPanelProps) {
  const [horizonFilter, setHorizonFilter] = useState<'all' | MoonshotIdea['horizon']>('all');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [category, setCategory] = useState<MoonshotIdea['category']>('Social');
  const [horizon, setHorizon] = useState<MoonshotIdea['horizon']>('6 mois');

  const filtered = ideas
    .filter((i) => horizonFilter === 'all' || i.horizon === horizonFilter)
    .sort((a, b) => b.votes - a.votes);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagline.trim()) return;
    onAddIdea({
      title: title.trim(),
      tagline: tagline.trim(),
      category,
      horizon,
      worldFirstReason: 'Idée proposée directement par la communauté PulseClub.',
    });
    setTitle('');
    setTagline('');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#073E46] to-[#0B7F8C] p-5 sm:p-6 text-white shadow-lg">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F88324]">
          <Rocket className="h-3.5 w-3.5" />
          Roadmap participative · Votez la prochaine invention mondiale
        </p>
        <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
          6 Concepts Moonshot à Voter
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-2xl">
          Les idées jamais vues dans l’industrie du sport. Vote pour celles que tu veux voir
          construites en priorité ou soumets ton propre concept !
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['all', '6 mois', '12 mois', 'Vision 2030'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizonFilter(h)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                horizonFilter === h
                  ? 'bg-[#F88324] text-[#073E46]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {h === 'all' ? 'Tous horizons' : h}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((idea) => (
          <div
            key={idea.id}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg bg-[#F4EAD7] px-2.5 py-0.5 text-[11px] font-bold text-[#073E46] dark:bg-[#F88324]/20 dark:text-[#F88324]">
                {idea.category}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {idea.horizon}
              </span>
            </div>
            <div>
              <h4 className="font-display text-base font-extrabold text-[#073E46] dark:text-white">
                {idea.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {idea.tagline}
              </p>
            </div>
            <p className="rounded-2xl bg-slate-50 p-2.5 text-[11px] text-slate-600 dark:bg-white/5 dark:text-slate-300">
              <Sparkles className="inline h-3 w-3 text-[#F88324] mr-1" />
              {idea.worldFirstReason}
            </p>
            <div className="mt-auto pt-1 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                <Flame className="h-3.5 w-3.5 text-[#F88324]" />
                {idea.votes} votes
              </span>
              <button
                type="button"
                onClick={() => onToggleVote(idea.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  idea.votedByMe
                    ? 'bg-[#073E46] text-white'
                    : 'border border-slate-200 bg-white text-[#073E46] hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-white'
                }`}
              >
                <ThumbsUp className={`h-3.5 w-3.5 ${idea.votedByMe ? 'text-[#F88324]' : ''}`} />
                {idea.votedByMe ? 'Voté' : 'Voter'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Submit new idea */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-3"
      >
        <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#073E46] dark:text-white">
          <Plus className="h-4 w-4 text-[#F88324]" />
          Proposer une nouvelle idée inédite au monde
        </h4>
        <div className="grid gap-3 md:grid-cols-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre du concept..."
            className="field-input text-sm md:col-span-2"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MoonshotIdea['category'])}
            className="field-select text-sm"
          >
            <option value="Social">Social</option>
            <option value="Santé">Santé</option>
            <option value="Énergie">Énergie</option>
            <option value="Physique">Physique</option>
            <option value="IA & Capteurs">IA &amp; Capteurs</option>
          </select>
          <select
            value={horizon}
            onChange={(e) => setHorizon(e.target.value as MoonshotIdea['horizon'])}
            className="field-select text-sm"
          >
            <option value="6 mois">6 mois</option>
            <option value="12 mois">12 mois</option>
            <option value="Vision 2030">Vision 2030</option>
          </select>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="En une phrase : pourquoi ce serait une première mondiale ?"
            className="field-input text-sm flex-1"
            required
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#073E46] px-5 py-3 text-sm font-bold text-white hover:bg-[#0B7F8C] cursor-pointer shrink-0"
          >
            <Rocket className="h-4 w-4 text-[#F88324]" />
            Soumettre
          </button>
        </div>
      </form>
    </div>
  );
}
