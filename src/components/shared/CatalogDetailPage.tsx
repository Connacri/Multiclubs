import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  Check,
  CreditCard,
  Lock,
  Minus,
  Pencil,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import type {
  AppRole,
  CatalogCategory,
  CatalogItem,
  PaymentMethod,
} from '../../types/pulseclub';
import { formatCurrency } from '../../utils/logic';
import { EASE_SMOOTH, SafeImage } from './UiPrimitives';
import { ShareTicketModal, type ShareTicketPayload } from './ShareTicketModal';

interface CatalogDetailPageProps {
  item: CatalogItem;
  relatedItems: CatalogItem[];
  clubName: string;
  clubMap: Map<string, string>;
  categoryLabel: string;
  categoryIcon: React.ComponentType<{ className?: string }>;
  roleLabel: string;
  canEdit: boolean;
  activeCardBalance?: number;
  hasActiveCard: boolean;
  onBack: () => void;
  onSelectRelated: (item: CatalogItem) => void;
  onOrder: (item: CatalogItem, qty: number, method: PaymentMethod) => void;
  onEdit: (item: CatalogItem) => void;
  onDelete: (item: CatalogItem) => void;
  onNotify?: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function CatalogDetailPage({
  item,
  relatedItems,
  clubName,
  clubMap,
  categoryLabel,
  categoryIcon: CatIcon,
  roleLabel,
  canEdit,
  activeCardBalance = 0,
  hasActiveCard,
  onBack,
  onSelectRelated,
  onOrder,
  onEdit,
  onDelete,
  onNotify,
}: CatalogDetailPageProps) {
  const maxStock = typeof item.stock === 'number' ? Math.max(0, item.stock) : 20;
  const inStock = item.isAvailable && (typeof item.stock !== 'number' || item.stock > 0);
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>(
    hasActiveCard && activeCardBalance >= item.price ? 'carte_prepayee' : 'cash'
  );
  const [ticketModal, setTicketModal] = useState<ShareTicketPayload | null>(null);

  const totalPrice = item.price * qty;
  const loyaltyPoints = Math.max(10, Math.round(totalPrice / 100));
  const cardInsufficient = method === 'carte_prepayee' && (!hasActiveCard || activeCardBalance < totalPrice);

  const handleShare = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?offer=${encodeURIComponent(item.id)}`;
    setTicketModal({
      kindLabel: 'Offre boutique',
      title: item.title,
      subtitle: item.description,
      metaLine: `${clubName} · ${categoryLabel}`,
      badgeText: formatCurrency(item.price, item.currency),
      code: `OFR-${item.id.slice(-6).toUpperCase()}`,
      imageUrl: item.imageUrl || undefined,
      shareUrl,
    });
  };

  return (
    <motion.div
      key={`catalog-detail-${item.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
      className="space-y-6 pb-24 lg:pb-8"
    >
      {/* Top sticky action bar */}
      <div className="sticky top-[56px] sm:top-[64px] z-20 -mx-1 px-1 py-2 bg-[#F6F7F9]/90 dark:bg-[#0B1C22]/90 backdrop-blur-md flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-petrol-900/12 bg-white px-4 text-xs sm:text-sm font-bold text-petrol-900 shadow-sm hover:border-petrol-800 dark:border-white/15 dark:bg-petrol-900 dark:text-white cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au catalogue</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Partager le ticket"
            title="Partager le ticket"
            className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full border border-petrol-900/12 bg-white px-3.5 text-xs font-bold text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200 cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-apricot-600" />
            <span className="hidden sm:inline">Partager le ticket</span>
          </button>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-petrol-800 px-3.5 sm:px-4 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5 text-apricot-400" />
                <span className="hidden sm:inline">Modifier</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                aria-label="Supprimer l’offre"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main 2-column Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Visual hero */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="relative overflow-hidden rounded-[28px] border border-petrol-900/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#112831] aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[420px]">
            {item.imageUrl ? (
              <SafeImage
                src={item.imageUrl}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#14404E] to-[#0B242C] text-apricot-400 p-8 text-center">
                <CatIcon className="h-16 w-16 opacity-90" />
                <p className="font-display text-lg font-bold text-white/90">{categoryLabel}</p>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 text-white">
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/80 truncate">{clubName}</p>
                <p className="text-sm font-bold truncate">{categoryLabel}</p>
              </div>
              <span
                className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg ${
                  inStock ? 'bg-emerald-600/95 text-white' : 'bg-slate-800/90 text-slate-100'
                }`}
              >
                {inStock ? 'En stock' : 'Indisponible'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Editorial specs & purchase panel */}
        <div className="lg:col-span-6 rounded-[28px] border border-petrol-900/10 bg-white p-5 sm:p-7 shadow-sm dark:border-white/10 dark:bg-[#112831] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            {/* Unboxed editorial metadata line */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span className="inline-flex items-center gap-1.5 text-petrol-800 dark:text-apricot-300 font-semibold">
                <CatIcon className="h-3.5 w-3.5" />
                {categoryLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{clubName}</span>
              {!item.isPublic && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <Lock className="h-3 w-3" />
                    Brouillon privé
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-petrol-900 dark:text-white leading-tight [text-wrap:balance]">
              {item.title}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-petrol-900 dark:text-apricot-300 font-mono tabular-nums">
                {formatCurrency(item.price, item.currency)}
              </span>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                +{Math.max(10, Math.round(item.price / 100))} pts fidélité / unité
              </span>
            </div>

            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-prose">
              {item.description}
            </p>

            {/* Trust strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <div className="rounded-2xl bg-petrol-50/70 p-3 dark:bg-white/5">
                <ShieldCheck className="h-4 w-4 text-petrol-800 dark:text-apricot-400 mb-1" />
                <p className="text-xs font-bold text-petrol-900 dark:text-white">Reçu QR immédiat</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Validation au comptoir</p>
              </div>
              <div className="rounded-2xl bg-petrol-50/70 p-3 dark:bg-white/5">
                <Store className="h-4 w-4 text-petrol-800 dark:text-apricot-400 mb-1" />
                <p className="text-xs font-bold text-petrol-900 dark:text-white">Retrait rapide</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Dans {clubName}</p>
              </div>
              <div className="rounded-2xl bg-petrol-50/70 p-3 dark:bg-white/5">
                <Sparkles className="h-4 w-4 text-petrol-800 dark:text-apricot-400 mb-1" />
                <p className="text-xs font-bold text-petrol-900 dark:text-white">Bonus fidélité</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">+{loyaltyPoints} pts gagnés</p>
              </div>
            </div>
          </div>

          {/* Interactive Purchase Controls */}
          <div className="space-y-4 border-t border-petrol-900/10 pt-5 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-petrol-900 dark:text-slate-200 mb-1.5">
                  Quantité
                </p>
                <div className="inline-flex items-center rounded-2xl border border-petrol-200 bg-petrol-50/60 p-1 dark:border-white/15 dark:bg-white/5">
                  <button
                    type="button"
                    disabled={qty <= 1 || !inStock}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Diminuer la quantité"
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-petrol-900 hover:bg-white disabled:opacity-40 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[44px] text-center font-mono text-base font-extrabold text-petrol-900 dark:text-white tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={qty >= Math.max(1, maxStock) || !inStock}
                    onClick={() => setQty((q) => Math.min(Math.max(1, maxStock), q + 1))}
                    aria-label="Augmenter la quantité"
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-petrol-900 hover:bg-white disabled:opacity-40 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-[190px]">
                <p className="text-xs font-bold text-petrol-900 dark:text-slate-200 mb-1.5">
                  Paiement
                </p>
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
                  <button
                    type="button"
                    onClick={() => setMethod('cash')}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition cursor-pointer ${
                      method === 'cash'
                        ? 'bg-white text-petrol-900 shadow-sm dark:bg-petrol-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Espèces</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('carte_prepayee')}
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition cursor-pointer ${
                      method === 'carte_prepayee'
                        ? 'bg-white text-petrol-900 shadow-sm dark:bg-petrol-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Prépayée</span>
                  </button>
                </div>
                {method === 'carte_prepayee' && (
                  <p
                    className={`mt-1.5 text-[11px] font-semibold tabular-nums ${
                      cardInsufficient ? 'text-rose-600 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {hasActiveCard
                      ? `Solde disponible : ${formatCurrency(activeCardBalance, item.currency)}`
                      : 'Aucune carte active liée — préférez Espèces.'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Total estimé</p>
                <p className="font-display text-2xl font-extrabold text-petrol-900 dark:text-apricot-300 font-mono tabular-nums">
                  {formatCurrency(totalPrice, item.currency)}
                </p>
              </div>
              <button
                type="button"
                disabled={!inStock}
                onClick={() => onOrder(item, qty, method)}
                className="btn-amber min-h-[50px] flex-1 sm:max-w-[280px] inline-flex items-center justify-center gap-2 rounded-2xl bg-apricot-500 px-6 text-sm font-extrabold text-petrol-950 shadow-md hover:bg-apricot-400 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{inStock ? 'Commander maintenant' : 'Rupture de stock'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      <div className="rounded-[28px] border border-petrol-900/10 bg-white p-5 sm:p-6 shadow-sm dark:border-white/10 dark:bg-[#112831]">
        <h2 className="font-display text-lg font-extrabold text-petrol-900 dark:text-white mb-4">
          Caractéristiques &amp; informations
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 text-sm">
          <div className="border-b border-petrol-900/8 pb-3 dark:border-white/10">
            <dt className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Club rattaché</dt>
            <dd className="inline-flex items-center gap-1.5 font-semibold text-petrol-900 dark:text-white">
              <Building2 className="h-3.5 w-3.5 text-apricot-600" />
              {clubName}
            </dd>
          </div>
          <div className="border-b border-petrol-900/8 pb-3 dark:border-white/10">
            <dt className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Responsable / Créateur</dt>
            <dd className="inline-flex items-center gap-1.5 font-semibold text-petrol-900 dark:text-white">
              <User className="h-3.5 w-3.5 text-petrol-500" />
              {item.creatorName} ({roleLabel})
            </dd>
          </div>
          <div className="border-b border-petrol-900/8 pb-3 dark:border-white/10">
            <dt className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Disponibilité &amp; Stock</dt>
            <dd className="font-semibold text-petrol-900 dark:text-white tabular-nums">
              {typeof item.stock === 'number' ? `${item.stock} unité(s) restante(s)` : 'Illimité'}
            </dd>
          </div>
          <div className="border-b border-petrol-900/8 pb-3 dark:border-white/10">
            <dt className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">Visibilité</dt>
            <dd className="font-semibold text-petrol-900 dark:text-white">
              {item.isPublic ? 'Catalogue public' : 'Privé (équipe)'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Related Catalog Items */}
      {relatedItems.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-petrol-900 dark:text-white">
              Autres offres qui pourraient vous plaire
            </h2>
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-bold text-petrol-700 hover:underline dark:text-apricot-300 cursor-pointer"
            >
              Tout voir
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedItems.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectRelated(rel)}
                className="group text-left rounded-[22px] border border-petrol-900/10 bg-white overflow-hidden shadow-sm hover:shadow-md transition dark:border-white/10 dark:bg-[#112831] cursor-pointer flex flex-col"
              >
                <div className="h-36 w-full overflow-hidden bg-petrol-900/5">
                  {rel.imageUrl ? (
                    <SafeImage
                      src={rel.imageUrl}
                      alt={rel.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-petrol-800 text-apricot-400">
                      <CatIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col gap-1 flex-1">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {clubMap.get(rel.clubId) || 'Réseau PulseClub'}
                  </p>
                  <p className="font-display text-sm font-bold text-petrol-900 dark:text-white line-clamp-1">
                    {rel.title}
                  </p>
                  <p className="mt-auto pt-1 font-mono text-sm font-extrabold text-petrol-900 dark:text-apricot-300 tabular-nums">
                    {formatCurrency(rel.price, rel.currency)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom CTA above Dock */}
      {inStock && (
        <div className="lg:hidden fixed bottom-[84px] left-3 right-3 z-30 pointer-events-none">
          <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-petrol-900/10 bg-white/95 px-4 py-2.5 shadow-[0_12px_30px_-10px_rgba(11,36,44,0.3)] backdrop-blur-xl dark:border-white/12 dark:bg-[#0D232B]/95">
            <div className="min-w-0">
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-none">
                {qty} × article
              </p>
              <p className="font-mono text-base font-extrabold text-petrol-900 dark:text-apricot-300 tabular-nums truncate">
                {formatCurrency(totalPrice, item.currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOrder(item, qty, method)}
              className="btn-amber min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-apricot-500 px-5 text-xs font-extrabold text-petrol-950 shrink-0 cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Commander</span>
            </button>
          </div>
        </div>
      )}

      <ShareTicketModal
        ticket={ticketModal}
        onClose={() => setTicketModal(null)}
        onToast={onNotify}
      />
    </motion.div>
  );
}
