import { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  MapPin,
  Play,
  RefreshCw,
  Square,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  FlashCourtSlot,
  Member,
  PulseClubDatabase,
} from '../../../types/pulseclub';
import { SpatialAudioCoach, type AudioCoachMode } from '../../../utils/futureLab';

interface FlashCourtsAudioPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
  onRefreshFlashSlots: () => void;
  onClaimFlashSlot: (slotId: string) => void;
}

export function FlashCourtsAudioPanel({
  db,
  activeMember,
  onRefreshFlashSlots,
  onClaimFlashSlot,
}: FlashCourtsAudioPanelProps) {
  const me = activeMember || db.members[0];
  const slots = db.flashCourtSlots || [];
  const clubMap = Object.fromEntries(db.clubs.map((c) => [c.id, c.name]));

  // Spatial Audio Coach state
  const coachRef = useRef<SpatialAudioCoach | null>(null);
  const [audioRunning, setAudioRunning] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioCoachMode>('boxe');
  const [bpm, setBpm] = useState(110);
  const [cue, setCue] = useState<'gauche' | 'droite' | 'inspire' | 'expire'>('gauche');

  useEffect(() => {
    coachRef.current = new SpatialAudioCoach();
    return () => {
      coachRef.current?.stop();
    };
  }, []);

  const toggleAudio = () => {
    if (!coachRef.current) return;
    if (audioRunning) {
      coachRef.current.stop();
      setAudioRunning(false);
      return;
    }
    setAudioRunning(true);
    coachRef.current.start(audioMode, bpm, (phase) => {
      setCue(phase);
    });
  };

  useEffect(() => {
    if (!audioRunning || !coachRef.current) return;
    coachRef.current.start(audioMode, bpm, (phase) => {
      setCue(phase);
    });
  }, [audioMode, bpm, audioRunning]);

  return (
    <div className="space-y-6">
      {/* Alertes Flash Terrain Libre 10 min */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4 dark:border-white/10 dark:bg-[#0F262F]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#14404E] dark:text-white flex items-center gap-2">
              <Zap className="h-5 w-5 text-[#F5AA46]" />
              Alertes « Flash Terrain Libre · 10 min »
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Désistements de dernière minute proposés en priorité aux membres déjà sur place ou à proximité.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshFlashSlots}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#14404E] px-4 text-xs font-bold text-white hover:bg-[#1a5162] cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#F5AA46]" />
            <span>Simuler un désistement</span>
          </button>
        </div>

        {slots.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/15">
            Cliquez sur « Simuler un désistement » pour recevoir les créneaux flash disponibles à proximité.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {slots.map((slot: FlashCourtSlot) => {
              const claimedByMe = slot.claimedByMemberId === me?.id;
              const claimedByOther = Boolean(slot.claimedByMemberId && !claimedByMe);
              return (
                <div
                  key={slot.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    claimedByMe
                      ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/25'
                      : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#F5AA46] px-2.5 py-0.5 text-[11px] font-extrabold text-[#14404E]">
                        -{slot.discountPercent}% FLASH
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                        <MapPin className="h-3 w-3 text-[#F5AA46]" />
                        {slot.distanceMeters} m
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-[#14404E] dark:text-white">
                      {slot.spaceName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {(clubMap[slot.clubId] || '').replace('PulseClub ', '')} · {slot.startTime} ({slot.durationMin} min)
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={claimedByOther}
                    onClick={() => onClaimFlashSlot(slot.id)}
                    className={`min-h-[38px] w-full rounded-full text-xs font-bold cursor-pointer transition disabled:opacity-50 ${
                      claimedByMe
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-[#14404E] text-white hover:bg-[#1a5162]'
                    }`}
                  >
                    {claimedByMe
                      ? 'Réservé · Libérer'
                      : claimedByOther
                      ? `Pris par ${slot.claimedByName}`
                      : 'Réserver en 1 geste'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Coach Sonore Adaptatif sans écran */}
      <section className="rounded-3xl bg-[#14404E] p-6 text-white shadow-lg space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F5AA46]">
              <Headphones className="h-4 w-4" />
              Coach sonore adaptatif sans écran
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold">
              Audio spatial stéréo gauche / droite
            </h3>
            <p className="text-xs text-white/75">
              Portez des écouteurs : les signaux alternent entre oreille gauche et droite pour guider vos gardes, foulées ou respirations les yeux fermés.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAudio}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 text-xs font-extrabold cursor-pointer transition shrink-0 ${
              audioRunning
                ? 'bg-rose-500 text-white hover:bg-rose-600'
                : 'bg-[#F5AA46] text-[#14404E] hover:bg-[#e59a35]'
            }`}
          >
            {audioRunning ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Arrêter l’audio</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Démarrer le coach audio</span>
              </>
            )}
          </button>
        </div>

        {/* Mode selector + BPM */}
        <div className="grid gap-4 md:grid-cols-2 items-center">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'boxe', label: 'Boxe (Gauche/Droite)' },
                { id: 'hiit', label: 'HIIT (Cadence)' },
                { id: 'respiration', label: 'Respiration (Inspire/Expire)' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setAudioMode(m.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition ${
                  audioMode === m.id
                    ? 'bg-white text-[#14404E]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-[#F5AA46]" />
                {audioMode === 'respiration' ? 'Cycle doux (fixes)' : 'Cadence (BPM)'}
              </span>
              <span className="font-mono font-extrabold text-[#F5AA46]">
                {audioMode === 'respiration' ? '50 BPM' : `${bpm} BPM`}
              </span>
            </div>
            <input
              type="range"
              min={70}
              max={155}
              step={5}
              disabled={audioMode === 'respiration'}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-[#F5AA46] disabled:opacity-40"
            />
          </div>
        </div>

        {/* Spatial visualizer */}
        <div className="grid grid-cols-2 gap-4">
          <div
            className={`rounded-2xl p-6 text-center transition-all duration-150 ${
              audioRunning && (cue === 'gauche' || cue === 'inspire')
                ? 'bg-[#F5AA46] text-[#14404E] scale-[1.02] shadow-lg'
                : 'bg-white/10 text-white/60'
            }`}
          >
            <p className="font-display text-xl font-extrabold uppercase tracking-wider">
              {audioMode === 'respiration' ? 'Inspirez' : 'Gauche'}
            </p>
            <p className="text-[11px] font-semibold mt-1">Canal audio L</p>
          </div>
          <div
            className={`rounded-2xl p-6 text-center transition-all duration-150 ${
              audioRunning && (cue === 'droite' || cue === 'expire')
                ? 'bg-[#F5AA46] text-[#14404E] scale-[1.02] shadow-lg'
                : 'bg-white/10 text-white/60'
            }`}
          >
            <p className="font-display text-xl font-extrabold uppercase tracking-wider">
              {audioMode === 'respiration' ? 'Expirez' : 'Droite'}
            </p>
            <p className="text-[11px] font-semibold mt-1">Canal audio R</p>
          </div>
        </div>
      </section>
    </div>
  );
}
