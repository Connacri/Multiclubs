import type {
  AdCampaign,
  Club,
  CoachClubApplication,
  CoachMasterclassProposal,
  Discipline,
  Member,
  ScheduleEvent,
} from '../types/pulseclub';
import { validateTimeRange } from './logic';

export const ALGERIAN_PHONE_REGEX = /^(?:\+213|00213|0)[567]\d{8}$/;

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[\s.\-()]/g, '');
}

export function isValidAlgerianPhone(phone: string): boolean {
  const clean = normalizePhoneDigits(phone);
  return ALGERIAN_PHONE_REGEX.test(clean);
}

/**
 * Finds all clubs offering the same discipline as a coach's stage/masterclass or application.
 */
export function findMatchingClubsForDiscipline(
  clubs: Club[],
  discipline: Discipline
): Club[] {
  const target = discipline.toLowerCase();
  return clubs.filter((club) =>
    club.disciplines.some((d) => d.toLowerCase() === target)
  );
}

/**
 * Finds all adhérents whose practiced disciplines match a given stage/masterclass discipline.
 */
export function findMatchingMembersForDiscipline(
  members: Member[],
  discipline: Discipline
): Member[] {
  const target = discipline.toLowerCase();
  return members.filter((m) =>
    m.disciplines.some((d) => d.toLowerCase() === target)
  );
}

export interface FreeSlotEntry {
  date: string;
  startTime: string;
  endTime: string;
}

/**
 * Computes open hourly slots between 08:00 and 20:00 for a given club over a week
 * so an independent coach can spot available hours and propose their services.
 */
export function computeFreeSlotsForClubWeek(
  events: ScheduleEvent[],
  clubId: string,
  weekDates: string[]
): FreeSlotEntry[] {
  const clubEvents = events.filter((e) => e.clubId === clubId);
  const busy = new Set<string>();
  for (const ev of clubEvents) {
    const startH = Number(ev.startTime.split(':')[0] || 0);
    const endH = Math.ceil(
      Number(ev.endTime.split(':')[0] || 0) +
        Number(ev.endTime.split(':')[1] || 0) / 60
    );
    for (let h = startH; h < Math.max(startH + 1, endH); h++) {
      busy.add(`${ev.date}|${h}`);
    }
  }

  const free: FreeSlotEntry[] = [];
  for (const date of weekDates) {
    for (let h = 8; h <= 20; h++) {
      if (!busy.has(`${date}|${h}`)) {
        free.push({
          date,
          startTime: `${String(h).padStart(2, '0')}:00`,
          endTime: `${String(h + 1).padStart(2, '0')}:00`,
        });
      }
    }
  }
  return free;
}

export function validateCoachApplication(
  input: Pick<
    CoachClubApplication,
    'coachName' | 'phone' | 'clubId' | 'proposedDisciplines' | 'hourlyRateDzd'
  >
): { ok: boolean; error?: string } {
  if (!input.coachName.trim() || input.coachName.trim().length < 2) {
    return { ok: false, error: 'Veuillez renseigner votre nom complet.' };
  }
  if (!input.clubId.trim()) {
    return { ok: false, error: 'Veuillez sélectionner un club cible.' };
  }
  if (!input.proposedDisciplines.length) {
    return { ok: false, error: 'Sélectionnez au moins une discipline proposée.' };
  }
  if (input.phone.trim() && !isValidAlgerianPhone(input.phone)) {
    return {
      ok: false,
      error: 'Numéro algérien invalide (ex: 0550 12 34 56 ou +213550123456).',
    };
  }
  if (input.hourlyRateDzd < 0) {
    return { ok: false, error: 'Le tarif horaire (DZD) doit être positif.' };
  }
  return { ok: true };
}

export function validateMasterclassProposal(
  input: Pick<
    CoachMasterclassProposal,
    'title' | 'coachName' | 'date' | 'startTime' | 'endTime' | 'capacity' | 'priceDzd' | 'phone'
  >
): { ok: boolean; error?: string } {
  if (!input.title.trim() || input.title.trim().length < 4) {
    return { ok: false, error: 'Saisissez un titre clair pour le stage ou masterclass.' };
  }
  if (!input.coachName.trim()) {
    return { ok: false, error: 'Nom du coach requis.' };
  }
  if (!input.date) {
    return { ok: false, error: 'Choisissez une date avec le sélecteur.' };
  }
  const timeCheck = validateTimeRange(input.startTime, input.endTime);
  if (!timeCheck.ok) {
    return { ok: false, error: timeCheck.error };
  }
  if (input.capacity < 2) {
    return { ok: false, error: 'La capacité minimale est de 2 participants.' };
  }
  if (input.priceDzd < 0) {
    return { ok: false, error: 'Le tarif en DZD doit être positif.' };
  }
  if (input.phone.trim() && !isValidAlgerianPhone(input.phone)) {
    return {
      ok: false,
      error: 'Numéro algérien invalide (ex: 0661 22 33 44 ou +213661223344).',
    };
  }
  return { ok: true };
}

/**
 * Generates an automatic active AdCampaign whenever an independent coach publishes
 * a Stage or Masterclass so it reaches both matching clubs and adhérents.
 */
export function buildMasterclassAdCampaign(
  proposal: CoachMasterclassProposal,
  matchingClubsCount: number,
  matchingMembersCount: number
): AdCampaign {
  const now = new Date();
  const startsAt = now.toISOString();
  const endDate = new Date(now.getTime() + 14 * 86400_000);
  const label = proposal.format === 'masterclass' ? 'Masterclass' : 'Stage intensif';
  const refSuffix = String(Date.now()).slice(-4);

  return {
    id: `ad-mc-${proposal.id}`,
    referenceCode: `ADS-MC-${refSuffix}`,
    title: `${label} · ${proposal.title}`,
    subtitle: `${proposal.discipline} par Coach ${proposal.coachName} · ${proposal.priceDzd.toLocaleString('fr-FR')} DZD`,
    fullDescription: `${proposal.description}\n\nDate : ${proposal.date} (${proposal.startTime}–${proposal.endTime}) · ${proposal.capacity} places · ${proposal.locationNote}.\nSuggéré automatiquement à ${matchingClubsCount} club(s) ${proposal.discipline} et ${matchingMembersCount} adhérent(s).`,
    locationNote: proposal.locationNote || 'En attente de club hôte ou salle partenaire',
    ctaLabel: 'Voir la proposition',
    targetUrl: '#coach-masterclass',
    advertiserName: `Coach ${proposal.coachName}`,
    advertiserType: 'coach',
    advertiserContact: proposal.phone || proposal.email,
    placement: 'feed_card',
    targetAudience: ['club', 'client', 'all'],
    imageUrl: proposal.imageUrl,
    durationDays: 14,
    price: 0,
    paymentMethod: 'cash',
    status: 'active',
    impressions: 1,
    clicks: 0,
    createdAt: startsAt,
    startsAt,
    endsAt: endDate.toISOString(),
  };
}
