import type { Club, CoachProfile, Holiday } from '../types/pulseclub';

export function getHolidayForDate(
  holidays: Holiday[] | undefined,
  isoDate: string,
  clubId?: string
): Holiday | undefined {
  if (!holidays || !isoDate) return undefined;
  // Prefer club-specific holiday when clubId matches, else national / all-club holiday
  if (clubId) {
    const specific = holidays.find(
      (h) => h.date === isoDate && h.clubId === clubId
    );
    if (specific) return specific;
  }
  const national = holidays.find((h) => h.date === isoDate && !h.clubId);
  if (national) return national;
  if (!clubId) {
    return holidays.find((h) => h.date === isoDate);
  }
  return undefined;
}

export function getClubHolidayStatus(
  club: Club,
  holiday?: Holiday
): { open: boolean; hours: string; label: string } {
  if (!holiday || (holiday.clubId && holiday.clubId !== club.id)) {
    return {
      open: true,
      hours: club.openingHours,
      label: `Ouvert (${club.openingHours})`,
    };
  }
  if (holiday.clubId && holiday.clubId === club.id && holiday.scope === 'club') {
    return {
      open: false,
      hours: 'Fermé',
      label: `Fermé · ${holiday.title}`,
    };
  }
  const works = club.worksOnHolidays !== false;
  if (!works) {
    return {
      open: false,
      hours: 'Fermé',
      label: 'Fermé les jours fériés',
    };
  }
  const hours = club.holidayHours?.trim() || '09h00 – 14h00';
  return {
    open: true,
    hours,
    label: `Ouvert (${hours})`,
  };
}

export function getCoachHolidayStatus(
  coach: CoachProfile,
  club?: Club,
  holiday?: Holiday
): { working: boolean; label: string } {
  if (!holiday) {
    return { working: true, label: 'Disponible' };
  }
  if (club) {
    const clubState = getClubHolidayStatus(club, holiday);
    if (!clubState.open) {
      return { working: false, label: 'Club fermé ce jour' };
    }
  }
  if (coach.worksOnHolidays) {
    return { working: true, label: 'Assure les jours fériés' };
  }
  return { working: false, label: 'Repos (jour férié)' };
}

export function getUpcomingHolidays(
  holidays: Holiday[] | undefined,
  fromIso: string,
  limit = 10
): Holiday[] {
  if (!holidays) return [];
  return [...holidays]
    .filter((h) => h.date >= fromIso)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
}

export function getMonthDaysMatrix(year: number, monthIndex: number): (string | null)[] {
  // Monday-first grid matching Algerian / French week layout
  const first = new Date(year, monthIndex, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = Array(startOffset).fill(null);
  const mm = String(monthIndex + 1).padStart(2, '0');
  for (let d = 1; d <= totalDays; d++) {
    cells.push(`${year}-${mm}-${String(d).padStart(2, '0')}`);
  }
  return cells;
}
