import { useMemo, useState } from 'react';
import {
  CloudSun,
  Flame,
  Lightbulb,
  Music,
  Sparkles,
  Users,
  VolumeX,
  Wind,
  Zap,
  Compass,
  BatteryLow,
} from 'lucide-react';
import type { Club, Member } from '../../../types/pulseclub';
import {
  MOOD_META,
  computeClubWeather,
  type MoodCheckIn,
  type MoodVibe,
} from '../../../utils/worldFirstLab';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

const MOOD_ICONS: Record<MoodVibe, React.ComponentType<{ className?: string }>> = {
  fire: Flame,
  calm: Wind,
  tired: BatteryLow,
  curious: Compass,
  team: Users,
};

interface BiorhythmWeatherPanelProps {
  clubs: Club[];
  checkIns: MoodCheckIn[];
  activeMember?: Member;
  onLogMood: (clubId: string, mood: MoodVibe, energyLevel: number) => void;
}

export function BiorhythmWeatherPanel({
  clubs,
  checkIns,
  activeMember,
  onLogMood,
}: BiorhythmWeatherPanelProps) {
  const [selectedClubId, setSelectedClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, selectedClubId, setSelectedClubId);
  const [selectedMood, setSelectedMood] = useState<MoodVibe>('team');
  const [energy, setEnergy] = useState(8);

  const weatherByClub = useMemo(
    () => computeClubWeather(clubs, checkIns),
    [clubs, checkIns]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogMood(selectedClubId, selectedMood, energy);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#073E46] via-[#1B5365] to-[#1398A3] p-5 sm:p-6 text-white shadow-lg">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F88324]">
          <Sparkles className="h-3.5 w-3.5" />
          Inédit mondial · Température sociale temps réel
        </p>
        <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
          Météo Biométrique Collective
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-2xl">
          Chaque membre partage son énergie pré-séance en 1 clic. Le club ajuste alors le tempo
          musical (BPM), la température d’éclairage (Kelvin) et active des fenêtres « Silence / Flow ».
        </p>
      </div>

      {/* Quick mood check-in */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="font-display text-base font-bold text-[#073E46] dark:text-white">
              Ton check-in météo ({activeMember?.fullName.split(' ')[0] || 'Membre'})
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Influence instantanément l’ambiance recommandée du club sélectionné.
            </p>
          </div>
          <select
            value={selectedClubId}
            onChange={(e) => setSelectedClubId(e.target.value)}
            className="field-select text-sm sm:w-64"
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {(Object.keys(MOOD_META) as MoodVibe[]).map((mood) => {
            const Icon = MOOD_ICONS[mood];
            const active = selectedMood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => setSelectedMood(mood)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer ${
                  active
                    ? 'border-[#073E46] bg-[#073E46] text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-[#073E46] hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#F88324]' : ''}`} />
                <span className="text-xs font-bold">{MOOD_META[mood].label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
          <div className="flex-1 max-w-md space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#073E46] dark:text-slate-200">
              <span>Niveau d’énergie</span>
              <span className="tabular-nums text-[#F88324]">{energy} / 10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={energy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              className="w-full accent-[#F88324]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F88324] px-5 py-3 text-sm font-extrabold text-[#073E46] hover:bg-[#FA9D52] cursor-pointer"
          >
            <Zap className="h-4 w-4" />
            Diffuser mon énergie
          </button>
        </div>
      </form>

      {/* Live weather cards per club */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {weatherByClub.map((w) => {
          const DominantIcon = MOOD_ICONS[w.dominantMood];
          return (
            <div
              key={w.clubId}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <CloudSun className="h-3.5 w-3.5 text-[#F88324]" />
                    {w.totalCheckIns} relevés
                  </p>
                  <h4 className="font-display text-lg font-extrabold text-[#073E46] dark:text-white">
                    {w.clubName}
                  </h4>
                  <p className="text-xs font-semibold text-[#073E46] dark:text-[#E6D5B7]">
                    {w.weatherLabel}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4EAD7] text-[#073E46] dark:bg-[#F88324]/20 dark:text-[#F88324]">
                  <DominantIcon className="h-5 w-5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Music className="h-3.5 w-3.5" />
                    Playlist
                  </p>
                  <p className="mt-0.5 font-display text-base font-extrabold text-[#073E46] dark:text-white tabular-nums">
                    {w.recommendedBpm} BPM
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Lumière
                  </p>
                  <p className="mt-0.5 font-display text-base font-extrabold text-[#073E46] dark:text-white tabular-nums">
                    {w.recommendedKelvin}K
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {w.ambientTip}
              </p>

              <div className="mt-auto flex items-center justify-between gap-2 rounded-2xl bg-[#073E46]/5 px-3 py-2 text-[11px] font-bold text-[#073E46] dark:bg-white/5 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <VolumeX className="h-3.5 w-3.5 text-[#F88324]" />
                  {w.silenceWindow}
                </span>
                <span className="tabular-nums text-emerald-700 dark:text-emerald-300">
                  Synergie {w.synergyScore}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
