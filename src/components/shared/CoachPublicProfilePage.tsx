import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  MapPin,
  Mail,
  Phone,
  Share2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { CoachProfile, PulseClubDatabase } from '../../types/pulseclub';
import {
  formatCoachServiceFormat,
  getCoachAffiliationLabel,
  getCoachStartingPrice,
  isCoachIndependant,
} from '../../utils/coachProfile';
import { getDisciplineColor } from '../../utils/disciplineColors';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { getCoachAvatar } from '../../utils/seasons';
import { FreshnessBadge, ModerationStatusPill } from './FreshnessBadge';
import { ProfileBanner } from './ProfileBanner';

interface CoachPublicProfilePageProps {
  db: PulseClubDatabase;
  coach: CoachProfile;
  device?: 'desktop' | 'mobile';
  canEdit?: boolean;
  onBack?: () => void;
  onEdit?: () => void;
  onRequestCoach?: (coachId: string) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function CoachPublicProfilePage({
  db,
  coach,
  device = 'desktop',
  canEdit = false,
  onBack,
  onEdit,
  onRequestCoach,
  onNotify,
}: CoachPublicProfilePageProps) {
  const currency = db.settings.currency;
  const indep = isCoachIndependant(coach, db.clubs);
  const affiliationLabel = getCoachAffiliationLabel(coach, db.clubs);
  const startingPrice = getCoachStartingPrice(coach);
  const services = coach.services || [];
  const certifications = coach.certifications || [];
  const languages = coach.languages || [];

  const coachEvents = useMemo(
    () =>
      db.events
        .filter((e) => e.coach.toLowerCase() === coach.name.toLowerCase())
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
        .slice(0, 6),
    [db.events, coach.name]
  );

  const coachMasterclasses = useMemo(
    () =>
      (db.masterclasses || []).filter(
        (mc) =>
          mc.status === 'publiee' &&
          (mc.coachName.toLowerCase() === coach.name.toLowerCase() ||
            (coach.email && mc.email.toLowerCase() === coach.email.toLowerCase()))
      ),
    [db.masterclasses, coach.name, coach.email]
  );

  const handleShare = async () => {
    const shareText = `Coach ${coach.name} (${affiliationLabel}) — ${coach.specialties.join(', ')}${
      startingPrice ? ` · Dès ${formatCurrency(startingPrice, currency)}` : ''
    }`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Coach ${coach.name}`, text: shareText });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        onNotify?.('Résumé de la fiche copié dans le presse-papiers.', 'success');
        return;
      }
    } catch {
      // User cancelled share dialog
    }
    onNotify?.(shareText, 'info');
  };

  return (
    <div className="space-y-5">
      {/* Top Action Row */}
      {(onBack || onEdit) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Partager la fiche</span>
            </button>
            {canEdit && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="btn-amber inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-apricot-500 px-4 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Modifier ma fiche services</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Profile Header */}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-petrol-900 via-petrol-800 to-petrol-950 text-white">
        <ProfileBanner
          tone={indep ? 'coach_indep' : 'coach'}
          label={indep ? 'Coach indépendant' : 'Coach rattaché'}
          affiliation={indep ? undefined : affiliationLabel}
          statusText={coach.acceptsNewClients !== false ? 'Disponible' : undefined}
          visibility={coach.isPublic !== false ? 'public' : 'private'}
          visibilityLabel={coach.isPublic !== false ? 'Fiche publique' : 'Fiche privée'}
          size="hero"
          className="border-b border-white/10"
        />
        <div className="p-5 sm:p-6 space-y-5">
        <div
          className={`flex gap-4 items-start ${
            device === 'mobile' ? 'flex-col' : 'flex-col sm:flex-row'
          }`}
        >
          <img
            referrerPolicy="no-referrer"
            src={getCoachAvatar(coach)}
            alt={coach.name}
            className="h-24 w-24 rounded-3xl object-cover ring-4 ring-apricot-400/50 bg-white shrink-0"
          />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {coach.acceptsNewClients !== false && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Ouvert aux nouveaux élèves</span>
                </span>
              )}
              <ModerationStatusPill status={coach.status || 'valide'} />
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Coach {coach.name}
            </h2>

            <p className="text-sm text-white/85 leading-relaxed max-w-2xl">
              {coach.bio ||
                (indep
                  ? 'Coach sportif indépendant (free-lance) disponible pour accompagnement personnalisé, séances individuelles ou en petit groupe, et collaborations avec les clubs.'
                  : `Coach certifié au sein de ${affiliationLabel}, disponible pour cours collectifs et coaching personnalisé.`)}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <FreshnessBadge
                label="Données"
                dateIso={coach.lastUpdatedAt}
                thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
              />
              <FreshnessBadge
                label="Planning"
                dateIso={coach.scheduleUpdatedAt || coach.lastUpdatedAt}
                thresholdDays={db.settings.monthlyWarningDaysThreshold || 30}
              />
            </div>
          </div>
        </div>

        {/* Key Stats */}
        <div
          className={`grid gap-2.5 ${
            device === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[11px] text-white/70">Expérience</p>
            <p className="mt-0.5 font-display text-base sm:text-lg font-extrabold tabular-nums">
              {coach.experienceYears ? `${coach.experienceYears} ans` : 'Certifié'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[11px] text-white/70">Tarif dès</p>
            <p className="mt-0.5 font-display text-base sm:text-lg font-extrabold tabular-nums text-apricot-300">
              {startingPrice ? formatCurrency(startingPrice, currency) : 'Sur devis'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[11px] text-white/70">Zone</p>
            <p className="mt-0.5 text-xs sm:text-sm font-bold truncate">
              {coach.city || coach.serviceZone || 'Algérie'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-[11px] text-white/70">Prestations</p>
            <p className="mt-0.5 font-display text-base sm:text-lg font-extrabold tabular-nums">
              {services.length || 1}
            </p>
          </div>
        </div>

        {/* Primary CTA */}
        {onRequestCoach && (
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onRequestCoach(coach.id)}
              className="btn-amber inline-flex min-h-[44px] items-center gap-2 rounded-full bg-apricot-500 px-5 text-xs sm:text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              <span>Demander ce coach personnel</span>
            </button>
          </div>
        )}
        </div>
      </div>

      {/* Disciplines & Key Details Grid */}
      <div
        className={`grid gap-4 ${
          device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'
        }`}
      >
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2.5 dark:border-white/10 dark:bg-slate-900">
          <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white">
            Disciplines encadrées
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {coach.specialties.length === 0 ? (
              <span className="text-xs text-slate-500">Multisport & Coaching</span>
            ) : (
              coach.specialties.map((disc) => {
                const theme = getDisciplineColor(disc);
                return (
                  <span
                    key={disc}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${theme.badgeClass}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${theme.dotClass}`} />
                    {disc}
                  </span>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200">
          <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white">
            Disponibilités &amp; Zone
          </h3>
          <p className="flex items-start gap-2">
            <Clock className="h-4 w-4 text-apricot-500 shrink-0 mt-0.5" />
            <span>
              {coach.availabilitySummary || 'Créneaux flexibles en semaine et le week-end.'}
            </span>
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-apricot-500 shrink-0 mt-0.5" />
            <span>
              {coach.serviceZone || coach.city || 'Intervention locale ou en ligne'}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {coach.worksOnHolidays ? 'Disponible jours fériés DZ' : 'Repos jours fériés DZ'}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200">
          <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white">
            Contact &amp; Langues
          </h3>
          {coach.phone && (
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-apricot-500 shrink-0" />
              <span>{coach.phone}</span>
            </p>
          )}
          {coach.email && (
            <p className="flex items-center gap-2 break-all">
              <Mail className="h-4 w-4 text-apricot-500 shrink-0" />
              <span>{coach.email}</span>
            </p>
          )}
          {languages.length > 0 && (
            <p className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-apricot-500 shrink-0" />
              <span>{languages.join(' · ')}</span>
            </p>
          )}
        </div>
      </div>

      {/* Certifications & Diplomas */}
      {certifications.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-2.5 dark:border-white/10 dark:bg-slate-900">
          <h3 className="font-display text-sm font-bold text-petrol-950 dark:text-white flex items-center gap-1.5">
            <Award className="h-4 w-4 text-apricot-500" />
            <span>Diplômes &amp; Certifications</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {certifications.map((cert, i) => (
              <span
                key={`${cert}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-200"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{cert}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Services & Pricing Catalog */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-bold text-petrol-950 dark:text-white flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-apricot-500" />
            <span>Services &amp; Prestations détaillés ({services.length})</span>
          </h3>
          {indep && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
              Ouvert aux collaborations club &amp; suivi privé
            </span>
          )}
        </div>

        {services.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-xs text-slate-600 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300 space-y-1">
            <p className="font-bold text-petrol-950 dark:text-white">
              Accompagnement personnalisé{' '}
              {coach.hourlyRateDzd
                ? `— ${formatCurrency(coach.hourlyRateDzd, currency)} / heure`
                : '— sur demande'}
            </p>
            <p>
              Ce coach n’a pas encore détaillé ses forfaits. Envoyez-lui une demande directe pour convenir d’un programme adapté à vos objectifs.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {services.map((srv) => {
              const discTheme = srv.discipline ? getDisciplineColor(srv.discipline) : null;
              return (
                <article
                  key={srv.id}
                  style={discTheme ? discTheme.borderLeftStyle : undefined}
                  className={`rounded-2xl border bg-white p-4 space-y-2 dark:bg-slate-900 dark:border-white/10 ${
                    discTheme ? 'border-l-4 border-slate-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-petrol-100 px-2.5 py-0.5 text-[10px] font-bold text-petrol-800 dark:bg-petrol-800/70 dark:text-petrol-100">
                          {formatCoachServiceFormat(srv.format)}
                        </span>
                        {srv.discipline && discTheme && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${discTheme.badgeClass}`}
                          >
                            {srv.discipline}
                          </span>
                        )}
                      </div>
                      <h4 className="font-display text-sm sm:text-base font-bold text-petrol-950 dark:text-white">
                        {srv.title}
                      </h4>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm sm:text-base font-extrabold text-petrol-900 dark:text-apricot-400 tabular-nums">
                        {formatCurrency(srv.priceDzd, currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {srv.durationMinutes} min
                      </p>
                    </div>
                  </div>
                  {srv.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {srv.description}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Published Independent Masterclasses / Stages */}
      {coachMasterclasses.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-petrol-950 dark:text-white flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-apricot-500" />
            <span>Stages &amp; Masterclasses ouverts ({coachMasterclasses.length})</span>
          </h3>
          <div
            className={`grid gap-3 ${
              device === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {coachMasterclasses.map((mc) => {
              const theme = getDisciplineColor(mc.discipline);
              return (
                <div
                  key={mc.id}
                  style={theme.borderLeftStyle}
                  className="rounded-2xl border border-l-4 border-slate-200 bg-white p-4 space-y-1.5 dark:border-white/10 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${theme.badgeClass}`}
                    >
                      {mc.format} · {mc.discipline}
                    </span>
                    <span className="font-mono text-xs font-bold text-petrol-900 dark:text-apricot-400">
                      {formatCurrency(mc.priceDzd, currency)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-petrol-950 dark:text-white">{mc.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateShort(mc.date)} · {mc.startTime}–{mc.endTime} · {mc.locationNote}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Club Schedule Events (when linked / scheduled) */}
      {coachEvents.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-petrol-950 dark:text-white flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-apricot-500" />
            <span>Cours &amp; créneaux publics ({coachEvents.length})</span>
          </h3>
          <div className="space-y-2">
            {coachEvents.map((ev) => {
              const theme = getDisciplineColor(ev.discipline);
              return (
                <div
                  key={ev.id}
                  style={theme.borderLeftStyle}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-l-4 border-slate-200 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-petrol-950 dark:text-white truncate">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDateShort(ev.date)} · {ev.startTime}–{ev.endTime} · {ev.discipline} · {ev.room}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-petrol-800 dark:text-apricot-400 whitespace-nowrap">
                    {ev.registeredMemberIds.length}/{ev.capacity}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
