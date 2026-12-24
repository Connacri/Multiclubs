import { useEffect, useRef, useState } from 'react';
import { AudioWaveform, BookmarkPlus, Play, Sparkles, Square, Volume2 } from 'lucide-react';
import type { Club } from '../../../types/pulseclub';
import type { SavedSoundSignature } from '../../../utils/futureLabV3';
import { useSyncClubId } from '../../../hooks/useSyncClubId';

type PresetKey = 'zen' | 'focus' | 'cardio';

const PRESETS: Record<PresetKey, { label: string; bpm: number; baseHz: number; desc: string }> = {
  zen: { label: 'Flow Zen', bpm: 72, baseHz: 174, desc: 'Nappe harmonique douce pour récupération, étirements et yoga.' },
  focus: { label: 'Focus Padel', bpm: 98, baseHz: 220, desc: 'Pulsation équilibrée pour tactique, précision et calme mental.' },
  cardio: { label: 'Cardio Pulse', bpm: 126, baseHz: 246.94, desc: 'Rythme dynamique motivant pour HIIT, boxe et fractionné.' },
};

interface SoundSymphonyPanelProps {
  clubs: Club[];
  signatures: SavedSoundSignature[];
  onSaveSignature: (sig: Omit<SavedSoundSignature, 'id' | 'createdAt'>) => void;
}

export function SoundSymphonyPanel({
  clubs,
  signatures,
  onSaveSignature,
}: SoundSymphonyPanelProps) {
  const [preset, setPreset] = useState<PresetKey>('focus');
  const [clubId, setClubId] = useState(clubs[0]?.id || '');
  useSyncClubId(clubs, clubId, setClubId);
  const [volume, setVolume] = useState(0.18);
  const [playing, setPlaying] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscRef = useRef<OscillatorNode[]>([]);
  const pulseTimerRef = useRef<number | null>(null);

  const stopAudio = () => {
    setPlaying(false);
    if (pulseTimerRef.current) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    oscRef.current.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore
      }
    });
    oscRef.current = [];
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => undefined);
      ctxRef.current = null;
    }
    gainRef.current = null;
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(volume, ctxRef.current.currentTime, 0.08);
    }
  }, [volume]);

  const startAudio = () => {
    stopAudio();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = volume;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset === 'zen' ? 520 : preset === 'focus' ? 920 : 1400;

    masterGain.connect(filter);
    filter.connect(ctx.destination);

    const spec = PRESETS[preset];
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = preset === 'cardio' ? 'triangle' : 'sine';
    osc1.frequency.value = spec.baseHz;
    // Gentle fifth or harmonic offset for organic club ambience
    osc2.frequency.value = spec.baseHz * (preset === 'zen' ? 1.5 : preset === 'focus' ? 1.498 : 1.334);

    osc1.connect(masterGain);
    osc2.connect(masterGain);
    osc1.start();
    osc2.start();

    // Subtle rhythmic pulse synced to club BPM
    const intervalMs = Math.round(60000 / spec.bpm);
    pulseTimerRef.current = window.setInterval(() => {
      if (!ctxRef.current || !gainRef.current) return;
      const now = ctx.currentTime;
      gainRef.current.gain.cancelScheduledValues(now);
      gainRef.current.gain.setValueAtTime(volume, now);
      gainRef.current.gain.linearRampToValueAtTime(Math.max(0.02, volume * 0.48), now + intervalMs / 2200);
      gainRef.current.gain.linearRampToValueAtTime(volume, now + intervalMs / 1100);
    }, intervalMs);

    ctxRef.current = ctx;
    gainRef.current = masterGain;
    oscRef.current = [osc1, osc2];
    setPlaying(true);
  };

  const selectedClubName = clubs.find((c) => c.id === clubId)?.name || 'Club PulseClub';
  const spec = PRESETS[preset];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-[#073E46] via-[#073E46] to-[#236A7E] p-5 sm:p-6 text-white shadow-lg">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F88324]">
          <Sparkles className="h-3.5 w-3.5" />
          Inédit mondial · Synthèse audio générative en direct
        </p>
        <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
          Symphonie Sonore du Club
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-white/80 max-w-2xl">
          Génère en temps réel une signature sonore unique sans fichier MP3 ni streaming externe,
          accordée sur le rythme (BPM) et l’énergie de votre salle.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#073E46] dark:text-white">
                <AudioWaveform className="h-4 w-4 text-[#F88324]" />
                Console harmonique
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {spec.baseHz} Hz · {spec.bpm} BPM · {selectedClubName}
              </p>
            </div>
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              className="field-select text-xs sm:w-56"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {(Object.keys(PRESETS) as PresetKey[]).map((key) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPreset(key);
                    if (playing) stopAudio();
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#073E46] bg-[#073E46] text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-[#073E46] hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-white'
                  }`}
                >
                  <p className="text-xs font-extrabold">{PRESETS[key].label}</p>
                  <p className={`text-[11px] tabular-nums mt-0.5 ${active ? 'text-[#F88324]' : 'text-slate-500 dark:text-slate-400'}`}>
                    {PRESETS[key].bpm} BPM · {PRESETS[key].baseHz} Hz
                  </p>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">{spec.desc}</p>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#073E46] dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-[#F88324]" />
                Volume ambiant
              </span>
              <span className="tabular-nums">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.03}
              max={0.45}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-[#F88324]"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            {!playing ? (
              <button
                type="button"
                onClick={startAudio}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#073E46] px-6 text-sm font-bold text-white hover:bg-[#0B7F8C] cursor-pointer"
              >
                <Play className="h-4 w-4 text-[#F88324]" />
                Écouter la symphonie
              </button>
            ) : (
              <button
                type="button"
                onClick={stopAudio}
                className="btn-amber inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#F88324] px-6 text-sm font-extrabold text-[#073E46] cursor-pointer"
              >
                <Square className="h-4 w-4" />
                Arrêter l’audio
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onSaveSignature({
                  title: `${spec.label} · ${selectedClubName.split(' ')[0]}`,
                  preset,
                  bpm: spec.bpm,
                  baseHz: spec.baseHz,
                  clubName: selectedClubName,
                })
              }
              className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-slate-200 px-4 text-xs font-bold text-[#073E46] hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4 text-[#F88324]" />
              Sauvegarder la signature
            </button>
          </div>
        </div>

        {/* Saved signatures */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#073e46] space-y-3">
          <h4 className="font-display text-base font-bold text-[#073E46] dark:text-white">
            Signatures sonores archivées
          </h4>
          <div className="space-y-2.5">
            {signatures.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-white/5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#073E46] dark:text-white truncate">{s.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {s.clubName} · {PRESETS[s.preset]?.label || s.preset}
                  </p>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#073E46] dark:text-[#F88324] tabular-nums shrink-0">
                  {s.bpm} BPM
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
