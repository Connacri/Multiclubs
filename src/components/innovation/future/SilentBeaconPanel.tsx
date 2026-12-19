import { useState } from 'react';
import { BellRing, Compass, Dumbbell, HandHeart, Radio, VolumeX } from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import type { SocialBeacon, SocialBeaconMode } from '../../../utils/futureLabV4';

interface SilentBeaconPanelProps {
  beacons: SocialBeacon[];
  clubs: Club[];
  activeMember?: Member;
  onPublishBeacon: (payload: Omit<SocialBeacon, 'id' | 'pings' | 'createdAt'>) => void;
  onSendSilentPing: (beaconId: string) => void;
}

const MODE_META: Record<
  SocialBeaconMode,
  {
    label: string;
    desc: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  zen_focus: {
    label: 'Bulle Zen',
    desc: 'Concentré — ne pas déranger',
    badgeClass: 'bg-slate-900/10 text-slate-800 dark:bg-white/10 dark:text-slate-100',
    icon: VolumeX,
  },
  need_spotter: {
    label: 'Cherche spotter',
    desc: 'Besoin d’un coup de main sécurité',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    icon: Dumbbell,
  },
  open_duo: {
    label: 'Ouvert au duo',
    desc: 'Partant pour un match ou WOD à deux',
    badgeClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
    icon: Compass,
  },
  mentor_ready: {
    label: 'Prêt à guider',
    desc: 'Disponible pour conseiller un débutant',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
    icon: HandHeart,
  },
};

export function SilentBeaconPanel({
  beacons,
  clubs,
  activeMember,
  onPublishBeacon,
  onSendSilentPing,
}: SilentBeaconPanelProps) {
  const [mode, setMode] = useState<SocialBeaconMode>('open_duo');
  const [clubId, setClubId] = useState<string>(clubs[0]?.id || '');
  const [zone, setZone] = useState('Plateau Musculation');
  const [durationMin, setDurationMin] = useState<30 | 60 | 90>(60);
  const [pingedIds, setPingedIds] = useState<string[]>([]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    onPublishBeacon({
      memberName: activeMember?.fullName || 'Membre PulseClub',
      clubId: clubId || clubs[0]?.id || 'club-1',
      zone: zone.trim() || 'Zone Libre',
      mode,
      durationMin,
    });
  };

  const handlePing = (id: string) => {
    onSendSilentPing(id);
    setPingedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const clubName = (id: string) => clubs.find((c) => c.id === id)?.name || 'Club';

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form
        onSubmit={handlePublish}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F5AA46]">
              <Radio className="h-3.5 w-3.5" />
              Première mondiale · v4
            </p>
            <h3 className="font-display text-lg font-extrabold text-[#14404E] dark:text-white">
              Balise Silence Social
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Signalez en silence si vous voulez rester dans votre bulle ou être rejoint en salle, sans message intrusif.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(MODE_META) as SocialBeaconMode[]).map((m) => {
            const Icon = MODE_META[m].icon;
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#14404E] bg-[#14404E] text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-[#14404E] hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 mb-1.5 ${active ? 'text-[#F5AA46]' : ''}`} />
                <p className="text-xs font-extrabold">{MODE_META[m].label}</p>
                <p className={`text-[10px] mt-0.5 ${active ? 'text-white/75' : 'text-slate-500 dark:text-slate-400'}`}>
                  {MODE_META[m].desc}
                </p>
              </button>
            );
          })}
        </div>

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
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Durée</span>
            <select
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value) as 30 | 60 | 90)}
              className="field-select text-sm"
            >
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Salle / Zone</span>
          <input
            type="text"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="field-input text-sm"
            placeholder="Ex: Plateau Musculation, Court 2..."
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-2xl bg-[#F5AA46] px-4 py-2.5 text-sm font-extrabold text-[#14404E] hover:bg-[#F7B762] transition cursor-pointer"
        >
          Activer ma balise silencieuse
        </button>
      </form>

      <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#112831] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-extrabold text-[#14404E] dark:text-white">
            Radar des balises actives en salle
          </h4>
          <span className="rounded-full bg-[#14404E]/10 px-3 py-1 text-xs font-bold text-[#14404E] dark:bg-white/10 dark:text-slate-200 tabular-nums">
            {beacons.length} actives
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {beacons.map((b) => {
            const meta = MODE_META[b.mode];
            const Icon = meta.icon;
            const isZen = b.mode === 'zen_focus';
            const sent = pingedIds.includes(b.id);
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {b.durationMin} min
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#14404E] dark:text-white">{b.memberName}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {clubName(b.clubId)} · {b.zone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {b.pings} signe(s)
                  </span>
                  {isZen ? (
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Bulle protégée
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={sent}
                      onClick={() => handlePing(b.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        sent
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-[#14404E] text-white hover:bg-[#1C5568]'
                      }`}
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      {sent ? 'Signe envoyé' : 'Signe muet'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
