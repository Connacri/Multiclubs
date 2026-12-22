export interface DisciplineColorTheme {
  hex: string;
  accentHex: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
  badgeClass: string;
  dotClass: string;
  barClass: string;
  legendActiveClass: string;
  borderLeftStyle: { borderLeftColor: string };
}

const PALETTE: Record<string, DisciplineColorTheme> = {
  Musculation: {
    hex: '#2563EB',
    accentHex: '#1D4ED8',
    cardBg: 'bg-blue-50/95 dark:bg-blue-950/45',
    cardBorder: 'border-blue-200 dark:border-blue-800/70',
    cardText: 'text-blue-950 dark:text-blue-100',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200',
    dotClass: 'bg-blue-600',
    barClass: 'bg-blue-600',
    legendActiveClass: 'bg-blue-600 text-white border-blue-600',
    borderLeftStyle: { borderLeftColor: '#2563EB' },
  },
  CrossFit: {
    hex: '#EA580C',
    accentHex: '#C2410C',
    cardBg: 'bg-orange-50/95 dark:bg-orange-950/45',
    cardBorder: 'border-orange-200 dark:border-orange-800/70',
    cardText: 'text-orange-950 dark:text-orange-100',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200',
    dotClass: 'bg-orange-600',
    barClass: 'bg-orange-600',
    legendActiveClass: 'bg-orange-600 text-white border-orange-600',
    borderLeftStyle: { borderLeftColor: '#EA580C' },
  },
  Natation: {
    hex: '#0284C7',
    accentHex: '#0369A1',
    cardBg: 'bg-sky-50/95 dark:bg-sky-950/45',
    cardBorder: 'border-sky-200 dark:border-sky-800/70',
    cardText: 'text-sky-950 dark:text-sky-100',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
    dotClass: 'bg-sky-600',
    barClass: 'bg-sky-600',
    legendActiveClass: 'bg-sky-600 text-white border-sky-600',
    borderLeftStyle: { borderLeftColor: '#0284C7' },
  },
  Padel: {
    hex: '#059669',
    accentHex: '#047857',
    cardBg: 'bg-emerald-50/95 dark:bg-emerald-950/45',
    cardBorder: 'border-emerald-200 dark:border-emerald-800/70',
    cardText: 'text-emerald-950 dark:text-emerald-100',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
    dotClass: 'bg-emerald-600',
    barClass: 'bg-emerald-600',
    legendActiveClass: 'bg-emerald-600 text-white border-emerald-600',
    borderLeftStyle: { borderLeftColor: '#059669' },
  },
  Tennis: {
    hex: '#65A30D',
    accentHex: '#4D7C0F',
    cardBg: 'bg-lime-50/95 dark:bg-lime-950/45',
    cardBorder: 'border-lime-200 dark:border-lime-800/70',
    cardText: 'text-lime-950 dark:text-lime-100',
    badgeClass: 'bg-lime-100 text-lime-800 dark:bg-lime-900/60 dark:text-lime-200',
    dotClass: 'bg-lime-600',
    barClass: 'bg-lime-600',
    legendActiveClass: 'bg-lime-600 text-white border-lime-600',
    borderLeftStyle: { borderLeftColor: '#65A30D' },
  },
  'Boxe & MMA': {
    hex: '#E11D48',
    accentHex: '#BE123C',
    cardBg: 'bg-rose-50/95 dark:bg-rose-950/45',
    cardBorder: 'border-rose-200 dark:border-rose-800/70',
    cardText: 'text-rose-950 dark:text-rose-100',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200',
    dotClass: 'bg-rose-600',
    barClass: 'bg-rose-600',
    legendActiveClass: 'bg-rose-600 text-white border-rose-600',
    borderLeftStyle: { borderLeftColor: '#E11D48' },
  },
  'Yoga & Pilates': {
    hex: '#7C3AED',
    accentHex: '#6D28D9',
    cardBg: 'bg-violet-50/95 dark:bg-violet-950/45',
    cardBorder: 'border-violet-200 dark:border-violet-800/70',
    cardText: 'text-violet-950 dark:text-violet-100',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200',
    dotClass: 'bg-violet-600',
    barClass: 'bg-violet-600',
    legendActiveClass: 'bg-violet-600 text-white border-violet-600',
    borderLeftStyle: { borderLeftColor: '#7C3AED' },
  },
  'Basket-ball': {
    hex: '#D97706',
    accentHex: '#B45309',
    cardBg: 'bg-amber-50/95 dark:bg-amber-950/45',
    cardBorder: 'border-amber-200 dark:border-amber-800/70',
    cardText: 'text-amber-950 dark:text-amber-100',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
    dotClass: 'bg-amber-600',
    barClass: 'bg-amber-600',
    legendActiveClass: 'bg-amber-600 text-white border-amber-600',
    borderLeftStyle: { borderLeftColor: '#D97706' },
  },
};

const FALLBACK_LIST: DisciplineColorTheme[] = [
  {
    hex: '#0D9488',
    accentHex: '#0F766E',
    cardBg: 'bg-teal-50/95 dark:bg-teal-950/45',
    cardBorder: 'border-teal-200 dark:border-teal-800/70',
    cardText: 'text-teal-950 dark:text-teal-100',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
    dotClass: 'bg-teal-600',
    barClass: 'bg-teal-600',
    legendActiveClass: 'bg-teal-600 text-white border-teal-600',
    borderLeftStyle: { borderLeftColor: '#0D9488' },
  },
  {
    hex: '#DB2777',
    accentHex: '#BE185D',
    cardBg: 'bg-pink-50/95 dark:bg-pink-950/45',
    cardBorder: 'border-pink-200 dark:border-pink-800/70',
    cardText: 'text-pink-950 dark:text-pink-100',
    badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-900/60 dark:text-pink-200',
    dotClass: 'bg-pink-600',
    barClass: 'bg-pink-600',
    legendActiveClass: 'bg-pink-600 text-white border-pink-600',
    borderLeftStyle: { borderLeftColor: '#DB2777' },
  },
  {
    hex: '#4F46E5',
    accentHex: '#4338CA',
    cardBg: 'bg-indigo-50/95 dark:bg-indigo-950/45',
    cardBorder: 'border-indigo-200 dark:border-indigo-800/70',
    cardText: 'text-indigo-950 dark:text-indigo-100',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200',
    dotClass: 'bg-indigo-600',
    barClass: 'bg-indigo-600',
    legendActiveClass: 'bg-indigo-600 text-white border-indigo-600',
    borderLeftStyle: { borderLeftColor: '#4F46E5' },
  },
];

/**
 * Returns a consistent, unique visual color theme for every discipline across the app.
 */
export function getDisciplineColor(discipline?: string | null): DisciplineColorTheme {
  const key = (discipline || '').trim();
  if (key && PALETTE[key]) {
    return PALETTE[key];
  }
  const normalized = key.toLowerCase();
  const match = Object.keys(PALETTE).find((k) => k.toLowerCase() === normalized);
  if (match) return PALETTE[match];

  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_LIST[hash % FALLBACK_LIST.length];
}

export function getAllDisciplineColorEntries(): ReadonlyArray<{
  discipline: string;
  theme: DisciplineColorTheme;
}> {
  return Object.entries(PALETTE).map(([discipline, theme]) => ({ discipline, theme }));
}

function parseIsoDateUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

function toIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return toIsoDateUtc(dt);
}

/**
 * Returns the 7 ISO dates (Monday -> Sunday) containing anchorIsoDate.
 */
export function getWeekDates(anchorIsoDate: string): string[] {
  const dt = parseIsoDateUtc(anchorIsoDate);
  const dow = dt.getUTCDay(); // 0=Sun .. 6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + offsetToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(dt.getTime());
    day.setUTCDate(dt.getUTCDate() + i);
    return toIsoDateUtc(day);
  });
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, total));
  if (clamped === 24 * 60) return '24:00';
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Computes a moved start/end slot preserving the original session duration.
 */
export function computeMovedSlot(
  startTime: string,
  endTime: string,
  targetStartTime: string
): { startTime: string; endTime: string } {
  const duration = Math.max(30, toMinutes(endTime) - toMinutes(startTime));
  const targetStart = Math.max(5 * 60, Math.min(23 * 60 + 30, toMinutes(targetStartTime)));
  const targetEnd = Math.min(24 * 60, targetStart + duration);
  return {
    startTime: fromMinutes(targetStart),
    endTime: fromMinutes(targetEnd),
  };
}

/**
 * Returns only the disciplines already created in the given clubs and/or events
 * (plus any optional currently selected disciplines so active toggles stay visible),
 * deduplicated and sorted alphabetically in French.
 */
export function getCreatedDisciplines<T extends string>(
  clubs: { disciplines?: T[] }[] = [],
  events: { discipline?: T }[] = [],
  extra: T[] = []
): T[] {
  const set = new Set<T>();
  for (const club of clubs) {
    for (const d of club.disciplines || []) {
      if (d) set.add(d);
    }
  }
  for (const ev of events) {
    if (ev.discipline) set.add(ev.discipline);
  }
  for (const d of extra) {
    if (d) set.add(d);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
}

