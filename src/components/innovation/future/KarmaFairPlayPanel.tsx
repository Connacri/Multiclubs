import { useMemo, useState } from 'react';
import { Award, Heart, Send, Sparkles } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { KarmaTokenGift } from '../../../utils/futureLabV3';

interface KarmaFairPlayPanelProps {
  gifts: KarmaTokenGift[];
  weeklyKarmaLeft: number;
  members: Member[];
  clubs: Club[];
  activeMember?: Member;
  onSendKarma: (gift: Omit<KarmaTokenGift, 'id' | 'createdAt'>) => void;
}

export function KarmaFairPlayPanel({
  gifts,
  weeklyKarmaLeft,
  members,
  clubs,
  activeMember,
  onSendKarma,
}: KarmaFairPlayPanelProps) {
  const candidates = members.filter((m) => m.id !== activeMember?.id);
  const [toMemberId, setToMemberId] = useState(candidates[0]?.id || members[0]?.id || '');
  const [reason, setReason] = useState<KarmaTokenGift['reason']>('Fair-Play exemplaire');
  const [note, setNote] = useState('');

  const leaderboard = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    gifts.forEach((g) => {
      const prev = map.get(g.toMemberId) || { name: g.toName, count: 0 };
      map.set(g.toMemberId, { name: prev.name, count: prev.count + 1 });
    });
    return Array.from(map.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [gifts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (weeklyKarmaLeft <= 0) return;
    const recipient = members.find((m) => m.id === toMemberId) || members[0];
    if (!recipient) return;
    onSendKarma({
      fromName: activeMember?.fullName || 'Membre PulseClub',
      toMemberId: recipient.id,
      toName: recipient.fullName,
      clubId: recipient.clubId || clubs[0]?.id || 'club-centre',
      reason,
      note: note.trim() || `Merci pour ton geste : ${reason}.`,
    });
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#073E46] to-[#0B7F8C] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F88324]">
              <Sparkles className="h-3.5 w-3.5" />
              Inédit mondial · Reconnaissance positive entre pairs
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold">
              Registre Karma &amp; Fair-Play
            </h3>
            <p className="text-xs sm:text-sm text-white/80">
              Au lieu de signaler uniquement les incivilités, récompense les beaux gestes du club
              (prêt de raquette, balle remise, accueil d’un nouveau) avec tes jetons Karma hebdomadaires.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm shrink-0">
            <p className="text-2xl font-extrabold text-[#F88324] tabular-nums">{weeklyKarmaLeft}</p>
            <p className="text-[11px] uppercase tracking-wider text-white/75">Jetons restants</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-3.5"
        >
          <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#073E46] dark:text-white">
            <Heart className="h-4 w-4 text-[#F88324]" />
            Offrir un jeton Karma
          </h4>
          <div>
            <label className="field-label">Membre à remercier</label>
            <select
              value={toMemberId}
              onChange={(e) => setToMemberId(e.target.value)}
              className="field-select text-sm"
            >
              {(candidates.length > 0 ? candidates : members).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Geste récompensé</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as KarmaTokenGift['reason'])}
              className="field-select text-sm"
            >
              <option value="Fair-Play exemplaire">Fair-Play exemplaire</option>
              <option value="Prêt matériel">Prêt matériel</option>
              <option value="Encouragement">Encouragement</option>
              <option value="Rangement salle">Rangement salle</option>
            </select>
          </div>
          <div>
            <label className="field-label">Un mot sympa (optionnel)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Super ambiance sur le court 2 !"
              className="field-input text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={weeklyKarmaLeft <= 0}
            className="btn-amber w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F88324] px-4 text-sm font-extrabold text-[#073E46] disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {weeklyKarmaLeft > 0 ? 'Envoyer le jeton Karma' : 'Budget hebdomadaire utilisé'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {/* Ambassadors */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-3">
            <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#073E46] dark:text-white">
              <Award className="h-4 w-4 text-[#F88324]" />
              Ambassadeurs Fair-Play
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5"
                >
                  <span className="text-xs font-bold text-[#073E46] dark:text-white truncate">
                    {idx + 1}. {entry.name}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#F88324] tabular-nums shrink-0">
                    {entry.count} ★
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Feed */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-2.5">
            <h4 className="font-display text-base font-bold text-[#073E46] dark:text-white">
              Mur des beaux gestes
            </h4>
            {gifts.slice(0, 5).map((g) => (
              <div
                key={g.id}
                className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5 space-y-0.5"
              >
                <p className="text-xs font-bold text-[#073E46] dark:text-white">
                  {g.fromName} → {g.toName}{' '}
                  <span className="font-normal text-[#073E46] dark:text-[#F88324]">· {g.reason}</span>
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{g.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
