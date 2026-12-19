import type { PulseClubDatabase } from '../types/pulseclub';

export interface HourlyBar {
  hour: string;
  percent: number;
  isCurrent: boolean;
}

export interface ClubOccupancyInfo {
  countToday: number;
  capacity: number;
  percent: number;
  level: 'creuse' | 'moderee' | 'forte';
  label: string;
  recommendation: string;
  hourlyBars: HourlyBar[];
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeClubOccupancy(
  db: PulseClubDatabase,
  clubId: string,
  now: Date = new Date()
): ClubOccupancyInfo {
  const club = db.clubs.find((c) => c.id === clubId);
  const capacity = Math.max(10, club?.capacity || 60);
  const todayIso = getTodayIso();
  const currentHour = now.getHours();

  const todayCheckins = db.attendance.filter(
    (a) => a.clubId === clubId && a.date === todayIso
  );
  const todayEvents = db.events.filter((e) => e.clubId === clubId && e.date === todayIso);
  const registeredLoad = todayEvents.reduce(
    (acc, ev) => acc + ev.registeredMemberIds.length,
    0
  );

  // Typical hourly profile for a multi-sport club (peaks at 10h and 18h-20h)
  const curve = [
    { h: 8, w: 0.32 },
    { h: 10, w: 0.52 },
    { h: 12, w: 0.44 },
    { h: 14, w: 0.28 },
    { h: 16, w: 0.48 },
    { h: 18, w: 0.86 },
    { h: 20, w: 0.72 },
    { h: 21, w: 0.38 },
  ];

  // Combine real today activity with club base profile so indicators remain meaningful
  const activeWeight =
    curve.reduce((best, c) => (Math.abs(c.h - currentHour) < Math.abs(best.h - currentHour) ? c : best), curve[0]).w;
  const realCount = todayCheckins.length + Math.round(registeredLoad * 0.45);
  const simulatedBase = Math.round(capacity * activeWeight * 0.42);
  const estimatedPresent = Math.min(capacity, Math.max(realCount, Math.round((realCount + simulatedBase) * 0.8)));

  // Deterministic club offset for visual variety across clubs
  const clubHash = clubId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % 14;
  const percent = Math.max(8, Math.min(98, Math.round((estimatedPresent / capacity) * 100) + (clubHash - 6)));

  let level: ClubOccupancyInfo['level'] = 'creuse';
  let label = 'Heures creuses';
  let recommendation = 'Idéal pour s’entraîner au calme';

  if (percent >= 72) {
    level = 'forte';
    label = 'Forte affluence';
    recommendation = 'Privilégiez 14h–16h pour plus d’espace';
  } else if (percent >= 42) {
    level = 'moderee';
    label = 'Affluence modérée';
    recommendation = 'Accès fluide sur la plupart des zones';
  }

  const hourlyBars: HourlyBar[] = curve.map((slot, idx) => {
    const bump = ((clubHash + idx * 3) % 10) - 5;
    const slotPercent = Math.max(12, Math.min(96, Math.round(slot.w * 100) + bump));
    return {
      hour: `${slot.h}h`,
      percent: slotPercent,
      isCurrent: Math.abs(slot.h - currentHour) <= 1,
    };
  });

  return {
    countToday: todayCheckins.length,
    capacity,
    percent,
    level,
    label,
    recommendation,
    hourlyBars,
  };
}
