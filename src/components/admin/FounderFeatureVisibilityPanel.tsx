import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  FeatureVisibilityConfig,
  FeatureVisibilityRole,
} from '../../types/pulseclub';
import {
  FEATURE_CATALOG_BY_ROLE,
  VISIBILITY_ROLES,
  countHiddenFeaturesForRole,
  countTotalHiddenFeatures,
  createEmptyFeatureVisibility,
  sanitizeFeatureVisibility,
  setAllFeaturesForRole,
  toggleFeatureForRole,
} from '../../utils/featureVisibility';

interface FounderFeatureVisibilityPanelProps {
  config?: FeatureVisibilityConfig;
  actorEmail?: string | null;
  onSaveConfig: (next: FeatureVisibilityConfig) => void;
}

const CATEGORIES: ReadonlyArray<
  'Pilotage & Accueil' | 'Planning & Communauté' | 'Boutique & Finance' | 'Outils & Aide'
> = [
  'Pilotage & Accueil',
  'Planning & Communauté',
  'Boutique & Finance',
  'Outils & Aide',
];

export function FounderFeatureVisibilityPanel({
  config,
  actorEmail,
  onSaveConfig,
}: FounderFeatureVisibilityPanelProps) {
  const [activeRole, setActiveRole] = useState<FeatureVisibilityRole>('club');
  const [query, setQuery] = useState('');

  const safeConfig = useMemo(() => sanitizeFeatureVisibility(config), [config]);
  const hiddenSet = useMemo(
    () => new Set(safeConfig.hiddenByRole[activeRole] || []),
    [safeConfig, activeRole]
  );

  const roleMeta = VISIBILITY_ROLES.find((r) => r.id === activeRole) || VISIBILITY_ROLES[0];
  const roleFeatures = FEATURE_CATALOG_BY_ROLE[activeRole];

  const filteredFeatures = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roleFeatures;
    return roleFeatures.filter(
      (f) =>
        f.label.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [roleFeatures, query]);

  const totalHidden = countTotalHiddenFeatures(safeConfig);
  const roleHiddenCount = countHiddenFeaturesForRole(safeConfig, activeRole);
  const roleVisibleCount = roleFeatures.length - roleHiddenCount;

  const commit = (next: FeatureVisibilityConfig) => {
    onSaveConfig({
      ...next,
      updatedAt: new Date().toISOString(),
      updatedBy: actorEmail || next.updatedBy,
    });
  };

  return (
    <div className="space-y-5">
      {/* Summary Header Card */}
      <section className="card-porcelain rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-apricot-600" />
              <h2 className="font-display text-lg font-extrabold text-petrol-950 dark:text-white">
                Visibilité des onglets &amp; fonctionnalités par rôle
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Activez ou masquez instantanément chaque onglet pour les différents rôles.
              Le compte Fondateur conserve toujours l’accès complet à tous les modules.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-petrol-100 px-3 py-1.5 text-xs font-extrabold text-petrol-900 dark:bg-white/10 dark:text-white">
              <EyeOff className="h-3.5 w-3.5 text-apricot-600" />
              {totalHidden} masqué{totalHidden > 1 ? 's' : ''} au total
            </span>
            {totalHidden > 0 && (
              <button
                type="button"
                onClick={() => commit(createEmptyFeatureVisibility())}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-800 hover:bg-petrol-50 cursor-pointer dark:border-white/15 dark:bg-slate-900 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tout réinitialiser
              </button>
            )}
          </div>
        </div>

        {/* Role Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {VISIBILITY_ROLES.map((r) => {
            const active = activeRole === r.id;
            const hiddenCount = countHiddenFeaturesForRole(safeConfig, r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRole(r.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-petrol-900 text-white shadow-sm dark:bg-apricot-500 dark:text-petrol-950'
                    : 'border border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span>{r.shortLabel}</span>
                {hiddenCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-apricot-400 text-petrol-950 dark:bg-petrol-950 dark:text-white'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200'
                    }`}
                  >
                    -{hiddenCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Role Controls */}
      <section className="card-porcelain rounded-3xl p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-extrabold text-petrol-950 dark:text-white">
              {roleMeta.label} · {roleVisibleCount}/{roleFeatures.length} affichés
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {roleMeta.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => commit(setAllFeaturesForRole(safeConfig, activeRole, true))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-200"
            >
              <Eye className="h-3.5 w-3.5" />
              Tout afficher
            </button>
            <button
              type="button"
              onClick={() => commit(setAllFeaturesForRole(safeConfig, activeRole, false))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3.5 text-xs font-bold text-rose-900 hover:bg-rose-100 cursor-pointer dark:border-rose-500/40 dark:bg-rose-950/35 dark:text-rose-200"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Tout masquer (hors essentiels)
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Rechercher un onglet pour ${roleMeta.label}…`}
            className="field-input ps-10"
          />
        </div>

        {/* Categorized Toggle Grid */}
        <div className="space-y-5">
          {CATEGORIES.map((category) => {
            const items = filteredFeatures.filter((f) => f.category === category);
            if (!items.length) return null;
            return (
              <div key={category} className="space-y-2.5">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-petrol-600 dark:text-apricot-300">
                  {category}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {items.map((item) => {
                    const isVisible = !hiddenSet.has(item.id);
                    const locked = Boolean(item.protected);
                    return (
                      <div
                        key={`${activeRole}-${item.id}`}
                        className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition ${
                          locked
                            ? 'border-petrol-200/80 bg-petrol-50/60 dark:border-white/10 dark:bg-white/5'
                            : isVisible
                            ? 'border-slate-200 bg-white dark:border-white/12 dark:bg-slate-900/70'
                            : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-950/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-sm text-petrol-950 dark:text-white truncate">
                              {item.label}
                            </p>
                            {locked && (
                              <Lock
                                className="h-3.5 w-3.5 shrink-0 text-petrol-500 dark:text-slate-400"
                                aria-label="Onglet essentiel protégé"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {locked ? 'Essentiel — toujours visible' : item.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isVisible}
                          aria-label={`${isVisible ? 'Masquer' : 'Afficher'} ${item.label} pour ${roleMeta.label}`}
                          disabled={locked}
                          onClick={() =>
                            commit(
                              toggleFeatureForRole(safeConfig, activeRole, item.id, !isVisible)
                            )
                          }
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                            locked
                              ? 'bg-petrol-300 cursor-not-allowed opacity-70 dark:bg-white/20'
                              : isVisible
                              ? 'bg-emerald-600 cursor-pointer hover:bg-emerald-700'
                              : 'bg-slate-300 cursor-pointer hover:bg-slate-400 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              isVisible ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {filteredFeatures.length === 0 && (
            <p className="rounded-2xl border border-dashed border-petrol-200 p-4 text-center text-xs text-slate-500 dark:border-white/15">
              Aucun onglet ne correspond à « {query} ».
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-petrol-200/80 bg-petrol-50/70 px-3.5 py-2.5 text-[11px] text-petrol-900 flex items-center gap-2 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            Application immédiate en local et synchronisation Cloud pour tous les utilisateurs connectés.
            {safeConfig.updatedAt
              ? ` Dernière mise à jour : ${new Date(safeConfig.updatedAt).toLocaleString('fr-FR')}.`
              : ''}
          </span>
        </div>
      </section>
    </div>
  );
}
