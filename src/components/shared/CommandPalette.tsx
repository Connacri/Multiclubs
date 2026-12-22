import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Banknote,
  Building2,
  CalendarDays,
  Dumbbell,
  Flame,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {
  AppRole,
  ClientView,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import type { WorkspaceView } from '../../utils/roleAccess';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  db: PulseClubDatabase;
  role: AppRole;
  onNavigateAdmin: (view: WorkspaceView) => void;
  onNavigateClient: (view: ClientView) => void;
  onOpenFullscreenQr: () => void;
}

export function CommandPalette({
  open,
  onClose,
  db,
  role,
  onNavigateAdmin,
  onNavigateClient,
  onOpenFullscreenQr,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const goView = (adminTarget: WorkspaceView, clientTarget?: ClientView) => {
    if (role === 'client') {
      if (clientTarget) onNavigateClient(clientTarget);
      else onNavigateClient('home');
    } else {
      onNavigateAdmin(adminTarget);
    }
    onClose();
  };

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      {
        id: 'act-qr',
        group: 'Actions rapides',
        title: 'Afficher mon Pass QR plein écran',
        subtitle: 'Format tourniquet haute visibilité (code dynamique 60s)',
        icon: QrCode,
        onSelect: () => {
          onClose();
          onOpenFullscreenQr();
        },
      },
      {
        id: 'act-catalog',
        group: 'Actions rapides',
        title: 'Catalogue & Commandes',
        subtitle: 'Consulter les offres, commander ou encaisser une remise',
        icon: ShoppingBag,
        onSelect: () => goView('catalog', 'catalog'),
      },
      {
        id: 'act-schedule',
        group: 'Actions rapides',
        title: 'Planning & Liste d’attente',
        subtitle: 'Voir les séances disponibles et places restantes',
        icon: CalendarDays,
        onSelect: () =>
          goView(role === 'club' || role === 'coach' ? 'organizer' : 'schedule', 'schedule'),
      },
      {
        id: 'act-training',
        group: 'Actions rapides',
        title: 'Carnet d’entraînement & PR',
        subtitle: 'Checklist séances, records personnels et fil coach',
        icon: Dumbbell,
        onSelect: () => goView('training', 'training'),
      },
      {
        id: 'act-challenges',
        group: 'Actions rapides',
        title: 'Défis inter-clubs',
        subtitle: 'Classement mensuel et récompenses fidélité',
        icon: Flame,
        onSelect: () => goView('challenges', 'challenges'),
      },
      ...(role === 'admin' || role === 'client'
        ? [
            {
              id: 'act-innovation',
              group: 'Actions rapides',
              title: 'Labo Innovation (16 expériences)',
              subtitle: 'Éco-Watts, pactes, chimie duo, récupération, capsules, audio 3D, flash…',
              icon: Sparkles,
              onSelect: () => goView('innovation', 'innovation'),
            },
          ]
        : []),
    ];

    if (role === 'admin' || role === 'club') {
      items.push(
        {
          id: 'act-kiosk',
          group: 'Actions rapides',
          title: 'Ouvrir le Mode Kiosque tablette',
          subtitle: 'Scan QR / caméra pour l’accueil des membres',
          icon: QrCode,
          onSelect: () => goView('kiosk'),
        },
        {
          id: 'act-cash',
          group: 'Actions rapides',
          title: 'Caisse journalière & Z de caisse',
          subtitle: 'Ventilation espèces / prépayé et export CSV',
          icon: Banknote,
          onSelect: () => goView('cash_register'),
        }
      );
    }

    if (role === 'admin' || role === 'club') {
      db.clubs.forEach((c) => {
        items.push({
          id: `club-${c.id}`,
          group: 'Clubs',
          title: c.name,
          subtitle: `${c.city} · ${c.openingHours}`,
          icon: Building2,
          onSelect: () => goView(role === 'admin' ? 'map_discovery' : 'clubs', 'clubs_map'),
        });
      });
    } else if (role === 'client') {
      db.clubs.forEach((c) => {
        items.push({
          id: `club-${c.id}`,
          group: 'Clubs',
          title: c.name,
          subtitle: `${c.city} · ${c.openingHours}`,
          icon: Building2,
          onSelect: () => goView('clubs', 'clubs_map'),
        });
      });
    }

    if (role === 'admin' || role === 'club') {
      db.members.slice(0, 12).forEach((m) => {
        items.push({
          id: `mem-${m.id}`,
          group: 'Adhérents',
          title: m.fullName,
          subtitle: `${m.memberCode} · Statut : ${m.status.replace('_', ' ')}`,
          icon: Users,
          onSelect: () => goView('members'),
        });
      });
    }

    (db.catalog || []).slice(0, 10).forEach((cat) => {
      items.push({
        id: `cat-${cat.id}`,
        group: 'Catalogue',
        title: cat.title,
        subtitle: `${formatCurrency(cat.price, cat.currency)} · ${cat.category}`,
        icon: ShoppingBag,
        onSelect: () => goView('catalog', 'catalog'),
      });
    });

    db.events.slice(0, 8).forEach((ev) => {
      items.push({
        id: `ev-${ev.id}`,
        group: 'Séances',
        title: ev.title,
        subtitle: `${ev.date} · ${ev.startTime}–${ev.endTime} (${ev.coach})`,
        icon: CalendarDays,
        onSelect: () =>
          goView(role === 'club' || role === 'coach' ? 'organizer' : 'schedule', 'schedule'),
      });
    });

    return items;
  }, [db, role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter((it) => `${it.title} ${it.subtitle} ${it.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [allItems, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center bg-slate-950/60 px-4 pt-[10vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche rapide et actions"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[28px] border border-petrol-900/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#1A1E36]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-apricot-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Rechercher un club, un membre, une séance ou une action…"
            className="flex-1 bg-transparent text-sm font-medium text-petrol-950 placeholder:text-slate-400 outline-none dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Aucun résultat pour « {query} ».
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'bg-petrol-800 text-white'
                          : 'text-petrol-900 hover:bg-petrol-50 dark:text-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? 'bg-apricot-500 text-petrol-950'
                              : 'bg-petrol-100 text-petrol-800 dark:bg-white/10 dark:text-apricot-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">{item.title}</div>
                          <div
                            className={`truncate text-xs ${
                              active ? 'text-white/75' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.group} · {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-apricot-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
          <span>↑↓ pour naviguer · Entrée pour ouvrir</span>
          <span>Échap pour fermer</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
