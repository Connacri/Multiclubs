import { isMemberInClub } from './affiliations';
import type {
  AppRole,
  Discipline,
  FeedbackItem,
  FeedbackKind,
  FeedbackStatus,
  GroupGenderPolicy,
  InterestGroup,
  Member,
} from '../types/pulseclub';
import { addDays } from './logic';

export interface GroupCriteria {
  clubId?: string;
  genderPolicy: GroupGenderPolicy;
  minAge: number;
  maxAge: number;
  disciplines: Discipline[];
  interests?: string[];
}

export interface SuggestedMemberMatch {
  member: Member;
  score: number;
  reasons: string[];
}

export function getAgeBucket(age?: number): string {
  if (!age || age < 18) return 'Moins de 18 ans';
  if (age <= 25) return '18–25 ans';
  if (age <= 35) return '26–35 ans';
  if (age <= 45) return '36–45 ans';
  return '46+ ans';
}

export function canMemberJoinGroup(
  member: Member,
  group: InterestGroup
): { ok: boolean; reason?: string } {
  if (group.memberIds.includes(member.id)) {
    return { ok: false, reason: 'Déjà membre du groupe' };
  }
  if (group.memberIds.length >= group.maxCapacity) {
    return { ok: false, reason: 'Groupe complet' };
  }
  if (group.genderPolicy === 'hommes' && member.gender && member.gender !== 'homme') {
    return { ok: false, reason: 'Groupe réservé aux hommes' };
  }
  if (group.genderPolicy === 'femmes' && member.gender && member.gender !== 'femme') {
    return { ok: false, reason: 'Groupe réservé aux femmes' };
  }
  if (typeof member.age === 'number') {
    if (member.age < group.minAge || member.age > group.maxAge) {
      return {
        ok: false,
        reason: `Tranche d’âge requise : ${group.minAge}–${group.maxAge} ans`,
      };
    }
  }
  return { ok: true };
}

export function suggestMembersForGroup(
  members: Member[],
  criteria: GroupCriteria,
  excludeIds: string[] = []
): SuggestedMemberMatch[] {
  const interestSet = new Set(
    (criteria.interests || []).map((i) => i.trim().toLowerCase()).filter(Boolean)
  );
  const excluded = new Set(excludeIds);

  return members
    .filter((m) => !excluded.has(m.id))
    .filter((m) => {
      if (criteria.clubId && criteria.clubId !== 'all' && !isMemberInClub(m, criteria.clubId)) {
        return false;
      }
      if (criteria.genderPolicy === 'hommes' && m.gender !== 'homme') return false;
      if (criteria.genderPolicy === 'femmes' && m.gender !== 'femme') return false;
      if (typeof m.age === 'number') {
        if (m.age < criteria.minAge || m.age > criteria.maxAge) return false;
      }
      return true;
    })
    .map((member) => {
      let score = 40;
      const reasons: string[] = [];

      if (typeof member.age === 'number') {
        score += 20;
        reasons.push(`${member.age} ans`);
      }
      if (criteria.genderPolicy !== 'mixte' && member.gender) {
        score += 10;
        reasons.push(member.gender === 'femme' ? 'Femme' : 'Homme');
      }

      const discMatches = member.disciplines.filter((d) =>
        criteria.disciplines.includes(d)
      );
      if (discMatches.length > 0) {
        score += discMatches.length * 15;
        reasons.push(discMatches.join(', '));
      }

      const intMatches = (member.interests || []).filter((i) =>
        interestSet.has(i.trim().toLowerCase())
      );
      if (intMatches.length > 0) {
        score += intMatches.length * 10;
        reasons.push(...intMatches);
      }

      return { member, score: Math.min(100, score), reasons };
    })
    .sort((a, b) => b.score - a.score);
}

export interface DemographicBucket {
  key: string;
  ageBucket: string;
  genderLabel: string;
  genderPolicy: GroupGenderPolicy;
  minAge: number;
  maxAge: number;
  members: Member[];
  topDiscipline: Discipline;
  suggestedTitle: string;
}

export function assembleMembersByDemographics(
  members: Member[]
): DemographicBucket[] {
  const ranges: { label: string; min: number; max: number }[] = [
    { label: '18–25 ans', min: 18, max: 25 },
    { label: '26–35 ans', min: 26, max: 35 },
    { label: '36–45 ans', min: 36, max: 45 },
    { label: '46+ ans', min: 46, max: 75 },
  ];

  const buckets: DemographicBucket[] = [];
  for (const r of ranges) {
    for (const gender of ['femme', 'homme'] as const) {
      const matched = members.filter(
        (m) =>
          (m.gender || 'homme') === gender &&
          typeof m.age === 'number' &&
          m.age >= r.min &&
          m.age <= r.max
      );
      if (matched.length === 0) continue;

      const discCounts: Partial<Record<Discipline, number>> = {};
      for (const m of matched) {
        for (const d of m.disciplines) {
          discCounts[d] = (discCounts[d] || 0) + 1;
        }
      }
      const topDiscipline = (Object.entries(discCounts).sort(
        (a, b) => (b[1] || 0) - (a[1] || 0)
      )[0]?.[0] || '') as Discipline;

      const genderLabel = gender === 'femme' ? 'Femmes' : 'Hommes';
      buckets.push({
        key: `${r.min}-${r.max}-${gender}`,
        ageBucket: r.label,
        genderLabel,
        genderPolicy: gender === 'femme' ? 'femmes' : 'hommes',
        minAge: r.min,
        maxAge: r.max,
        members: matched,
        topDiscipline,
        suggestedTitle: topDiscipline ? `Cercle ${topDiscipline} · ${genderLabel} ${r.label}` : `Cercle sportif · ${genderLabel} ${r.label}`,
      });
    }
  }
  return buckets.sort((a, b) => b.members.length - a.members.length);
}

export function filterFeedbacks(
  items: FeedbackItem[],
  opts: {
    kind?: FeedbackKind | 'all';
    status?: FeedbackStatus | 'all';
    role?: AppRole | 'all';
    search?: string;
  }
): FeedbackItem[] {
  const q = (opts.search || '').trim().toLowerCase();
  return [...items]
    .filter((item) => {
      if (opts.kind && opts.kind !== 'all' && item.kind !== opts.kind) return false;
      if (opts.status && opts.status !== 'all' && item.status !== opts.status) return false;
      if (opts.role && opts.role !== 'all' && item.authorRole !== opts.role) return false;
      if (q) {
        const hay = `${item.title} ${item.message} ${item.authorName} ${item.discipline || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function buildDateRange(startIso: string, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(addDays(startIso, i));
  }
  return out;
}
