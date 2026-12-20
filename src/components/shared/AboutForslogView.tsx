import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EASE_SMOOTH } from './UiPrimitives';

interface AboutForslogViewProps {
  onNotify?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const FORSLOG_INFO = {
  company: 'Forslog Ltd',
  legalNote: 'Forslog SARL / Ltd · Solutions logicielles & mobilité',
  githubLogin: 'Connacri',
  githubUrl: 'https://github.com/Connacri',
  twitterHandle: '@forslog',
  twitterUrl: 'https://x.com/forslog',
  websiteUrl: 'https://forslog.com',
  websiteLabel: 'forslog.com',
  email: 'forslog@gmail.com',
  phoneDisplay: '+213 696 41 09 53',
  phoneHref: '+213696410953',
  whatsappHref: 'https://wa.me/213696410953',
  address: 'Malbey, Aïn El Turk, Oran, Algérie',
  locationShort: 'Oran, Algérie',
  sinceYear: '2021',
  publicRepos: 57,
  publicGists: 27,
  bio: 'Ingénierie logicielle multiplateforme, DevOps Flutter et architectures cloud temps réel hors-ligne : Firebase Firestore, Supabase, ObjectBox et SQLite.',
  avatarSrc: `${import.meta.env.BASE_URL}assets/forslog-avatar.png`,
};

const STACK_ITEMS = [
  'Flutter & DevOps',
  'Firebase Firestore',
  'Realtime Database',
  'Supabase',
  'ObjectBox',
  'SQLite Offline-First',
  'React & TypeScript',
  'PWA Multi-plateforme',
];

const FEATURED_REPOS = [
  {
    name: 'Pulseclub',
    description:
      'Plateforme tout-en-un de gestion multi-clubs, abonnements, planning, tournois et paiements hors-ligne.',
    tag: 'Web · PWA · Firebase',
    url: 'https://github.com/Connacri/Pulseclub',
  },
  {
    name: 'AnatomyZ',
    description:
      'Atlas et application interactive d’anatomie médicale conçue en TypeScript.',
    tag: 'TypeScript · Éducation',
    url: 'https://github.com/Connacri/AnatomyZ',
  },
  {
    name: 'POS',
    description:
      'Solution point de vente et encaissement rapide adossée à Firebase Firestore.',
    tag: 'Retail · Firestore',
    url: 'https://github.com/Connacri/pos',
  },
  {
    name: 'Tool',
    description:
      'Boîte à outils d’automatisation, packaging Android Play Store et utilitaires DevOps.',
    tag: 'DevOps · Android',
    url: 'https://github.com/Connacri/tool',
  },
];

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function AboutForslogView({ onNotify }: AboutForslogViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'email' | 'phone' | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('Demande de renseignements — PulseClub');
  const [message, setMessage] = useState('');

  const handleCopy = async (key: 'email' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify?.(key === 'email' ? 'E-mail copié.' : 'Téléphone copié.', 'success');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify?.(value, 'info');
    }
  };

  const handleSendMail = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      senderName ? `Nom : ${senderName}` : '',
      senderEmail ? `E-mail : ${senderEmail}` : '',
      '',
      message.trim() || 'Bonjour Forslog Ltd,',
    ].filter(Boolean);
    const mailto = `mailto:${FORSLOG_INFO.email}?subject=${encodeURIComponent(
      subject.trim() || 'Contact Forslog Ltd'
    )}&body=${encodeURIComponent(lines.join('\n'))}`;
    window.location.href = mailto;
    onNotify?.('Ouverture de votre messagerie vers forslog@gmail.com…', 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SMOOTH }}
      className="space-y-6 pb-8"
    >
      {/* Hero Identity Card */}
      <section className="card-petrol relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-apricot-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
            <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-[26px] border-2 border-apricot-400/70 bg-white shadow-xl">
              {!imgFailed ? (
                <img
                  src={FORSLOG_INFO.avatarSrc}
                  alt="Logo Forslog Ltd / Connacri"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#14404E] text-2xl font-display font-extrabold text-apricot-400">
                  FL
                </div>
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-apricot-300">
                <Sparkles className="h-3.5 w-3.5" />
                Éditeur de PulseClub · GitHub @{FORSLOG_INFO.githubLogin}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {FORSLOG_INFO.company}
              </h1>
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-white/85">
                {FORSLOG_INFO.bio}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-apricot-400 shrink-0" />
                  {FORSLOG_INFO.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                  Actif sur GitHub depuis {FORSLOG_INFO.sinceYear}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0 md:w-56">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="font-mono text-2xl font-extrabold tabular-nums text-apricot-300">
                {FORSLOG_INFO.publicRepos}
              </p>
              <p className="text-[11px] font-semibold text-white/75">Dépôts publics</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <p className="font-mono text-2xl font-extrabold tabular-nums text-white">
                {FORSLOG_INFO.publicGists}
              </p>
              <p className="text-[11px] font-semibold text-white/75">Gists publiés</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap gap-2.5">
          <a
            href={FORSLOG_INFO.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-petrol-900 shadow-sm transition hover:bg-apricot-50"
          >
            <GithubIcon className="h-4 w-4" />
            <span>github.com/{FORSLOG_INFO.githubLogin}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </a>
          <a
            href={FORSLOG_INFO.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-apricot-500 px-4 text-xs font-extrabold text-petrol-950 shadow-sm transition hover:bg-apricot-400"
          >
            <Globe className="h-4 w-4" />
            <span>{FORSLOG_INFO.websiteLabel}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
          </a>
          <a
            href={FORSLOG_INFO.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <MessageCircle className="h-4 w-4 text-emerald-300" />
            <span>WhatsApp</span>
          </a>
        </div>
      </section>

      {/* Main Two-Column Grid: Direct Contacts & Message Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="card-porcelain rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-petrol-900 dark:text-white">
                Coordonnées directes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {FORSLOG_INFO.legalNote}
              </p>
            </div>

            <div className="space-y-2.5">
              {/* Email */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-petrol-900/8 bg-petrol-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                <a
                  href={`mailto:${FORSLOG_INFO.email}`}
                  className="flex min-w-0 items-center gap-3 text-petrol-900 dark:text-white hover:underline"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-petrol-800 text-apricot-400">
                    <Mail className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      E-mail
                    </span>
                    <span className="block truncate text-sm font-bold">{FORSLOG_INFO.email}</span>
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy('email', FORSLOG_INFO.email)}
                  aria-label="Copier l’e-mail"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-100 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  {copiedKey === 'email' ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Phone */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-petrol-900/8 bg-petrol-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                <a
                  href={`tel:${FORSLOG_INFO.phoneHref}`}
                  className="flex min-w-0 items-center gap-3 text-petrol-900 dark:text-white hover:underline"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Phone className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Téléphone / WhatsApp
                    </span>
                    <span className="block truncate font-mono text-sm font-bold tabular-nums">
                      {FORSLOG_INFO.phoneDisplay}
                    </span>
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy('phone', FORSLOG_INFO.phoneDisplay)}
                  aria-label="Copier le numéro de téléphone"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-100 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  {copiedKey === 'phone' ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Address */}
              <div className="flex items-center gap-3 rounded-2xl border border-petrol-900/8 bg-petrol-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-apricot-500 text-petrol-950">
                  <MapPin className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Siège
                  </span>
                  <span className="block text-sm font-bold text-petrol-900 dark:text-white">
                    {FORSLOG_INFO.address}
                  </span>
                </div>
              </div>

              {/* Social */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <a
                  href={FORSLOG_INFO.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/12 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  <GithubIcon className="h-4 w-4" />
                  <span>GitHub</span>
                </a>
                <a
                  href={FORSLOG_INFO.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-white/12 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  <XIcon className="h-3.5 w-3.5" />
                  <span>{FORSLOG_INFO.twitterHandle}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Tech stack */}
          <div className="card-peach rounded-3xl p-5 space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-petrol-900 dark:text-apricot-200">
              <Code2 className="h-4 w-4 text-apricot-600 dark:text-apricot-300" />
              Expertises &amp; Stack technique
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {STACK_ITEMS.map((item) => (
                <span
                  key={item}
                  className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-petrol-900 shadow-xs dark:bg-petrol-950/50 dark:text-white"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSendMail}
          className="card-porcelain rounded-3xl p-6 sm:p-7 space-y-4 lg:col-span-7"
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-petrol-900 dark:text-white">
              Écrire à Forslog Ltd
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Besoin d’un déploiement multi-clubs, d’une intégration sur mesure ou d’un support ?
              Ce formulaire prépare votre message vers {FORSLOG_INFO.email}.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fl-name" className="field-label">
                Votre nom / club
              </label>
              <input
                id="fl-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Ex. Club Olympique Oran"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="fl-email" className="field-label">
                Votre e-mail
              </label>
              <input
                id="fl-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="contact@votreclub.dz"
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fl-subject" className="field-label">
              Objet
            </label>
            <input
              id="fl-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="fl-message" className="field-label">
              Message
            </label>
            <textarea
              id="fl-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Décrivez votre besoin (nombre de salles, disciplines, fonctionnalités souhaitées…)"
              className="field-input resize-y py-3"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Réponse directe via <strong className="text-petrol-800 dark:text-slate-200">{FORSLOG_INFO.email}</strong>
            </span>
            <button
              type="submit"
              className="btn-amber inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-apricot-500 px-6 text-sm font-extrabold text-petrol-950 shadow-sm transition hover:bg-apricot-400 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Envoyer le message</span>
            </button>
          </div>
        </form>
      </div>

      {/* Featured GitHub Repositories */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-petrol-900 dark:text-white">
              Projets &amp; dépôts publics ({FORSLOG_INFO.githubLogin})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sélection de réalisations open-source et produits édités par Forslog.
            </p>
          </div>
          <a
            href={`${FORSLOG_INFO.githubUrl}?tab=repositories`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-petrol-700 hover:text-petrol-900 dark:text-apricot-300 dark:hover:text-apricot-200 whitespace-nowrap"
          >
            <span>Voir les {FORSLOG_INFO.publicRepos} dépôts</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_REPOS.map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-porcelain group flex flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-apricot-400/60"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-extrabold text-petrol-900 dark:text-white">
                    {repo.name}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-apricot-500" />
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {repo.description}
                </p>
              </div>
              <p className="mt-4 pt-3 border-t border-petrol-900/6 dark:border-white/8 text-[11px] font-bold text-petrol-600 dark:text-apricot-300">
                {repo.tag}
              </p>
            </a>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
