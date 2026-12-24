import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { THEME_ASSETS } from '../../data/themeAssets';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CreditCard,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Package,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  AppRole,
  CatalogCategory,
  CatalogItem,
  CatalogOrder,
  CatalogOrderStatus,
  CurrencyCode,
  PaymentMethod,
  PulseClubDatabase,
} from '../../types/pulseclub';
import { useFirebase } from '../../contexts/FirebaseContext';
import { useMergedClubs, useSyncClubId } from '../../hooks/useSyncClubId';
import { isQuotaExceededError } from '../../lib/firebase';
import {
  deleteCatalogItemFromCloud,
  fetchMyCatalogOrders,
  fetchSellerCatalogOrders,
  placeCatalogOrderTransaction,
  saveCatalogItemToCloud,
  subscribeCatalogItems,
  updateCatalogOrderStatusCloud,
} from '../../lib/firestoreSync';
import { formatCurrency, formatDateShort } from '../../utils/logic';
import { ROLE_LABELS } from '../../utils/roleAccess';
import { EmptyState, Modal, QrBadge, SafeImage } from './UiPrimitives';
import { CatalogDetailPage } from './CatalogDetailPage';
import { MediaImagePicker } from './MediaImagePicker';

const CATEGORY_META: Record<
  CatalogCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  abonnement: {
    label: 'Abonnement',
    icon: Ticket,
    badgeClass: 'bg-petrol-100 text-petrol-900 dark:bg-petrol-800/70 dark:text-petrol-100',
  },
  pack: {
    label: 'Pack séances',
    icon: Package,
    badgeClass: 'bg-apricot-100 text-[#B04F07] dark:bg-apricot-500/20 dark:text-apricot-200',
  },
  coaching: {
    label: 'Coaching',
    icon: Dumbbell,
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  equipement: {
    label: 'Équipement',
    icon: ShoppingBag,
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  },
  nutrition: {
    label: 'Nutrition',
    icon: Sparkles,
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
  evenement: {
    label: 'Événement',
    icon: Store,
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
  },
};

const CURRENCIES: CurrencyCode[] = ['DZD', 'EUR', 'MAD', 'CHF', 'CAD'];

function getStarterCatalogItems(db: PulseClubDatabase): CatalogItem[] {
  const c0 = db.clubs[0];
  const c2 = db.clubs[2] || c0;
  const coach0 = db.coaches?.[0];
  return [
    {
      id: 'cat-pass-decouverte',
      ownerUid: 'seed-club',
      creatorName: c0?.managerName || 'Direction PulseClub',
      creatorRole: 'club',
      clubId: c0?.id || 'club-centre',
      title: 'Pack Découverte 5 Séances',
      category: 'pack',
      description:
        'Accès flexible à 5 séances multi-disciplines (Musculation, CrossFit, Yoga) valable 60 jours dans votre club.',
      price: 4500,
      currency: db.settings.currency || 'DZD',
      stock: 40,
      imageUrl: '/assets/aistudio/34962716c0fb2c9575010a46cccfc621_b77cab00.jpg',
      isAvailable: true,
      isPublic: true,
      isLocalOnly: true,
    },
    {
      id: 'cat-coaching-perso',
      ownerUid: 'seed-coach',
      creatorName: coach0?.name || 'Coach Certifié',
      creatorRole: 'coach',
      clubId: coach0?.primaryClubId || c0?.id || 'club-centre',
      title: 'Coaching Individuel 1h + Bilan',
      category: 'coaching',
      description:
        'Séance sur mesure avec analyse de posture, plan de progression hebdomadaire et suivi des performances.',
      price: 3000,
      currency: db.settings.currency || 'DZD',
      stock: 15,
      imageUrl: '/assets/aistudio/8447bb6cbe492dbabf731d910a291d9e_b2976e22.jpg',
      isAvailable: true,
      isPublic: true,
      isLocalOnly: true,
    },
    {
      id: 'cat-pack-hydratation',
      ownerUid: 'seed-partenaire',
      creatorName: 'DZ NutriFit',
      creatorRole: 'visiteur',
      clubId: c0?.id || 'club-centre',
      title: 'Kit Récupération & Électrolytes',
      category: 'nutrition',
      description:
        'Gourde isotherme PulseClub + 20 sachets d’électrolytes sans sucre pour optimiser vos entraînements intensifs.',
      price: 2800,
      currency: db.settings.currency || 'DZD',
      stock: 25,
      imageUrl: '/assets/aistudio/a0074e15caf482f7d6e662d757faab25_365746ef.jpg',
      isAvailable: true,
      isPublic: true,
      isLocalOnly: true,
    },
    {
      id: 'cat-raquette-padel',
      ownerUid: 'seed-club',
      creatorName: c2?.name || 'Boutique Club',
      creatorRole: 'club',
      clubId: c2?.id || 'club-parc',
      title: 'Location Raquette Padel Pro + Balles',
      category: 'equipement',
      description:
        'Raquette carbone intermédiaire/avancé avec tube de 3 balles neuves pour vos matchs au club.',
      price: 1200,
      currency: db.settings.currency || 'DZD',
      stock: 12,
      imageUrl: '/assets/aistudio/a569668706636fec09dfc6b1c97a7807_8e28eefe.jpg',
      isAvailable: true,
      isPublic: true,
      isLocalOnly: true,
    },
  ];
}

function isSafeImageUrl(url: string): boolean {
  const t = url.trim();
  if (!t) return true;
  if (t.length > 500) return false;
  return t.startsWith('https://') || t.startsWith('http://') || t.startsWith('/');
}

export interface CatalogOrderPayload {
  item: CatalogItem;
  quantity: number;
  paymentMethod: PaymentMethod;
  memberId?: string;
  receiptNumber: string;
  totalPrice: number;
  pointsEarned: number;
  order: CatalogOrder;
  newStock?: number;
  newAvailable: boolean;
}

interface CatalogViewProps {
  db: PulseClubDatabase;
  role: AppRole;
  scopedClubId?: string;
  onSaveLocalItem: (item: CatalogItem) => void;
  onDeleteLocalItem: (itemId: string) => void;
  onCompleteOrder?: (params: CatalogOrderPayload) => { ok: boolean; error?: string };
  onUpdateOrderStatus?: (orderId: string, status: CatalogOrderStatus) => void;
  onRequestAuth?: () => void;
  visitorMode?: boolean;
  onToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function CatalogView({
  db,
  role,
  scopedClubId,
  onSaveLocalItem,
  onDeleteLocalItem,
  onCompleteOrder,
  onUpdateOrderStatus,
  onRequestAuth,
  visitorMode = false,
  onToast,
}: CatalogViewProps) {
  const { user, isAdmin } = useFirebase();
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  const [cloudItems, setCloudItems] = useState<CatalogItem[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [realtimeActive, setRealtimeActive] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [activeTab, setActiveTab] = useState<'catalog' | 'orders'>('catalog');
  const [cloudOrders, setCloudOrders] = useState<CatalogOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CatalogCategory>('all');
  const [clubFilter, setClubFilter] = useState<string>(scopedClubId || 'all');
  const [onlyMine, setOnlyMine] = useState(false);

  // Form modal state
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [saving, setSaving] = useState(false);

  const { clubs: availableClubs } = useMergedClubs(db.clubs);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CatalogCategory>('pack');
  const [clubId, setClubId] = useState<string>(scopedClubId || availableClubs[0]?.id || '');
  useSyncClubId(availableClubs, clubId, setClubId, scopedClubId);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<string>('2500');
  const [currency, setCurrency] = useState<CurrencyCode>(db.settings.currency || 'DZD');
  const [stock, setStock] = useState<string>('20');
  const [imageUrl, setImageUrl] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Detail, delete & checkout modals
  const [viewingItem, setViewingItem] = useState<CatalogItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CatalogItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [checkoutItem, setCheckoutItem] = useState<CatalogItem | null>(null);
  const [checkoutQty, setCheckoutQty] = useState(1);
  const [checkoutMethod, setCheckoutMethod] = useState<PaymentMethod>('carte_prepayee');
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<CatalogOrder | null>(null);

  const activeMember = useMemo(() => {
    const selectedId = db.settings.activeClientMemberId;
    if (selectedId) {
      const matched = db.members.find((m) => m.id === selectedId);
      if (matched) {
        if (role === 'admin' && isAdmin) return matched;
        const normalizedEmail = user?.email?.trim().toLowerCase();
        const ownsByUid = Boolean(user?.uid && matched.ownerUid === user.uid);
        const ownsByEmail = Boolean(
          normalizedEmail && matched.email?.trim().toLowerCase() === normalizedEmail
        );
        if (ownsByUid || ownsByEmail) return matched;
      }
    }
    if (role === 'admin' && isAdmin) return db.members[0];
    return undefined;
  }, [db.members, db.settings.activeClientMemberId, role, isAdmin, user?.uid, user?.email]);
  const activeCard = useMemo(
    () =>
      activeMember
        ? db.prepaidCards.find(
            (c) => c.id === activeMember.prepaidCardId || c.memberId === activeMember.id
          )
        : undefined,
    [db.prepaidCards, activeMember]
  );

  const localCreatorId = `local-${role}`;
  const currentOwnerId = user?.uid || localCreatorId;

  const canManageItem = useCallback(
    (item: CatalogItem): boolean => {
      if (visitorMode) return false;
      if (user && isAdmin) return true;
      if (user && item.ownerUid === user.uid) return true;
      if (!user && item.isLocalOnly && (item.ownerUid === localCreatorId || item.ownerUid === `seed-${role}`)) {
        return true;
      }
      if (role === 'admin' && item.isLocalOnly) return true;
      return false;
    },
    [visitorMode, user, isAdmin, localCreatorId, role]
  );

  useEffect(() => {
    if (db.settings.isClearedEmpty) {
      setCloudItems([]);
      setCloudLoaded(false);
      setRealtimeActive(false);
      setLoadingCloud(false);
      return;
    }
    setLoadingCloud(true);
    const unsub = subscribeCatalogItems(
      user,
      isAdmin,
      (remote) => {
        setCloudItems(remote);
        setCloudLoaded(true);
        setRealtimeActive(true);
        setLoadingCloud(false);
      },
      (err) => {
        if (isQuotaExceededError(err)) {
          onToastRef.current('Quota Cloud atteint — affichage du catalogue local.', 'error');
        }
        setCloudLoaded(false);
        setRealtimeActive(false);
        setLoadingCloud(false);
      },
      60
    );
    return () => {
      unsub();
    };
  }, [user, isAdmin, refreshNonce, db.settings.isClearedEmpty]);

  const isSellerRole = role === 'admin' || role === 'club' || role === 'coach' || Boolean(user);

  useEffect(() => {
    if (activeTab !== 'orders' || !user) return;
    let alive = true;
    setLoadingOrders(true);
    Promise.all([
      fetchMyCatalogOrders(user, 40).catch(() => []),
      isSellerRole ? fetchSellerCatalogOrders(user, isAdmin, 40).catch(() => []) : Promise.resolve([]),
    ])
      .then(([mine, sold]) => {
        if (!alive) return;
        const byId = new Map<string, CatalogOrder>();
        mine.forEach((o) => byId.set(o.id, o));
        sold.forEach((o) => byId.set(o.id, o));
        setCloudOrders(Array.from(byId.values()));
      })
      .finally(() => {
        if (alive) setLoadingOrders(false);
      });
    return () => {
      alive = false;
    };
  }, [activeTab, user, isAdmin, isSellerRole, refreshNonce]);

  const mergedOrders = useMemo(() => {
    const byId = new Map<string, CatalogOrder>();
    (db.catalogOrders || []).forEach((o) => byId.set(o.id, o));
    cloudOrders.forEach((o) => byId.set(o.id, o));
    return Array.from(byId.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.catalogOrders, cloudOrders]);

  const handleOrderStatusChange = async (order: CatalogOrder, nextStatus: CatalogOrderStatus) => {
    setUpdatingOrderId(order.id);
    try {
      if (user && user.emailVerified && !order.id.startsWith('ord-local')) {
        await updateCatalogOrderStatusCloud(order.id, nextStatus).catch(() => {
          // Local update still proceeds when offline or non-cloud receipt
        });
      }
      setCloudOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      if (onUpdateOrderStatus) {
        onUpdateOrderStatus(order.id, nextStatus);
      }
      onToast(
        nextStatus === 'remise'
          ? `Commande ${order.receiptNumber} marquée encaissée / remise.`
          : `Commande ${order.receiptNumber} annulée.`,
        'success'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const mergedItems = useMemo(() => {
    if (db.settings.isClearedEmpty) {
      return db.catalog || [];
    }
    const localBase = Array.isArray(db.catalog)
      ? db.catalog
      : getStarterCatalogItems(db);
    const byId = new Map<string, CatalogItem>();

    // Show local items first, let Cloud versions win on same id
    localBase.forEach((it) => byId.set(it.id, it));
    cloudItems.forEach((it) => byId.set(it.id, it));

    return Array.from(byId.values());
  }, [db, cloudItems]);

  const clubMap = useMemo(() => {
    const map = new Map<string, string>();
    db.clubs.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [db.clubs]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedItems
      .filter((item) => {
        if (!item.isPublic && !canManageItem(item)) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (clubFilter !== 'all' && item.clubId !== clubFilter) return false;
        if (onlyMine && !canManageItem(item)) return false;
        if (q) {
          const hay = `${item.title} ${item.description} ${item.creatorName} ${
            clubMap.get(item.clubId) || ''
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable));
  }, [mergedItems, categoryFilter, clubFilter, onlyMine, searchQuery, canManageItem, clubMap]);

  const myCount = useMemo(
    () => mergedItems.filter((it) => canManageItem(it)).length,
    [mergedItems, canManageItem]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setCategory(role === 'coach' ? 'coaching' : 'pack');
    setClubId(scopedClubId || availableClubs[0]?.id || '');
    setDescription('');
    setPrice('2500');
    setCurrency(db.settings.currency || 'DZD');
    setStock('20');
    setImageUrl('');
    setIsAvailable(true);
    setIsPublic(true);
    setFormError(null);
    setShowForm(true);
  };

  const openEditModal = (item: CatalogItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setClubId(item.clubId);
    setDescription(item.description);
    setPrice(String(item.price));
    setCurrency(item.currency);
    setStock(typeof item.stock === 'number' ? String(item.stock) : '');
    setImageUrl(item.imageUrl || '');
    setIsAvailable(item.isAvailable);
    setIsPublic(item.isPublic);
    setFormError(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Le titre doit contenir au moins 2 caractères.');
      return;
    }
    if (description.trim().length < 2) {
      setFormError('Ajoutez une courte description pour présenter votre offre.');
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Indiquez un prix valide (0 ou plus).');
      return;
    }
    if (imageUrl.trim() && !isSafeImageUrl(imageUrl)) {
      setFormError('L’URL d’image doit commencer par https://, http:// ou / (pas de base64).');
      return;
    }

    const parsedStock =
      stock.trim() === '' ? undefined : Math.max(0, Math.round(Number(stock) || 0));

    const itemId = editingItem?.id || `cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const creatorName =
      editingItem?.creatorName ||
      user?.displayName ||
      user?.email?.split('@')[0] ||
      `${ROLE_LABELS[role]} PulseClub`;

    const payload: CatalogItem = {
      id: itemId,
      ownerUid: editingItem?.ownerUid || currentOwnerId,
      creatorName,
      creatorRole: editingItem?.creatorRole || role,
      clubId:
        role === 'club' && scopedClubId
          ? scopedClubId
          : clubId || db.clubs[0]?.id || 'club-centre',
      title: title.trim(),
      category,
      description: description.trim(),
      price: parsedPrice,
      currency,
      stock: parsedStock,
      imageUrl: imageUrl.trim() || undefined,
      isAvailable,
      isPublic,
      isLocalOnly: !user || !user.emailVerified,
      updatedAt: new Date().toISOString(),
      createdAt: editingItem?.createdAt || new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (user && user.emailVerified && !editingItem?.isLocalOnly) {
        await saveCatalogItemToCloud(user, payload, !editingItem);
        const cloudSaved = { ...payload, isLocalOnly: false };
        setCloudItems((prev) => {
          const exists = prev.some((x) => x.id === cloudSaved.id);
          return exists
            ? prev.map((x) => (x.id === cloudSaved.id ? cloudSaved : x))
            : [cloudSaved, ...prev];
        });
        onSaveLocalItem(cloudSaved);
        onToast(
          editingItem
            ? 'Offre du catalogue mise à jour dans le Cloud.'
            : 'Nouvelle offre publiée dans le catalogue Cloud.',
          'success'
        );
      } else if (user && user.emailVerified && editingItem?.isLocalOnly) {
        // Publish local draft to cloud with the current verified user as owner
        const promoted: CatalogItem = {
          ...payload,
          ownerUid: user.uid,
          creatorName: user.displayName || user.email?.split('@')[0] || creatorName,
          creatorRole: role,
          isLocalOnly: false,
        };
        await saveCatalogItemToCloud(user, promoted, true);
        setCloudItems((prev) => [promoted, ...prev.filter((x) => x.id !== promoted.id)]);
        onSaveLocalItem(promoted);
        onToast('Offre publiée et synchronisée dans le Cloud.', 'success');
      } else {
        onSaveLocalItem(payload);
        onToast(
          user && !user.emailVerified
            ? 'Offre sauvegardée en local. Vérifiez votre e-mail pour la publier dans le Cloud.'
            : 'Offre sauvegardée en local (hors-ligne).',
          'info'
        );
      }
      setShowForm(false);
      setEditingItem(null);
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Cloud atteint. Offre enregistrée uniquement en local.'
          : 'Impossible d’enregistrer cette offre dans le Cloud.',
        'error'
      );
      onSaveLocalItem({ ...payload, isLocalOnly: true });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      if (user && user.emailVerified && !deletingItem.isLocalOnly) {
        await deleteCatalogItemFromCloud(deletingItem.id);
        setCloudItems((prev) => prev.filter((x) => x.id !== deletingItem.id));
      }
      onDeleteLocalItem(deletingItem.id);
      onToast('Offre supprimée du catalogue.', 'success');
      setDeletingItem(null);
    } catch (err) {
      onToast(
        isQuotaExceededError(err)
          ? 'Quota Cloud atteint. Suppression impossible pour le moment.'
          : 'Suppression refusée (seul le créateur ou un administrateur peut supprimer).',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const openCheckoutModal = (item: CatalogItem) => {
    if (visitorMode) {
      if (!user) {
        onRequestAuth?.();
      } else {
        onToast?.(
          'En tant que visiteur, vous pouvez voter et envoyer un feedback. Demandez le rôle Adhérent pour commander.',
          'info'
        );
      }
      return;
    }
    setCheckoutItem(item);
    setCheckoutQty(1);
    const hasFunds = Boolean(activeCard && activeCard.status === 'active' && activeCard.balance >= item.price);
    setCheckoutMethod(hasFunds ? 'carte_prepayee' : 'cash');
    setCheckoutError(null);
  };

  const handleConfirmOrder = async () => {
    if (!checkoutItem) return;
    setCheckoutError(null);
    const qty = Math.max(1, Math.min(20, checkoutQty));
    const maxStock = typeof checkoutItem.stock === 'number' ? checkoutItem.stock : 20;
    if (typeof checkoutItem.stock === 'number' && qty > checkoutItem.stock) {
      setCheckoutError(`Stock insuffisant (${checkoutItem.stock} disponible(s)).`);
      return;
    }
    const totalPrice = checkoutItem.price * qty;
    const pointsEarned = Math.max(10, Math.round(totalPrice / 100));

    if (checkoutMethod === 'carte_prepayee') {
      if (!activeCard || activeCard.status !== 'active') {
        setCheckoutError('Aucune carte prépayée active associée. Choisissez le paiement espèces.');
        return;
      }
      if (activeCard.balance < totalPrice) {
        setCheckoutError(
          `Solde insuffisant (${formatCurrency(activeCard.balance, db.settings.currency)} disponible pour ${formatCurrency(totalPrice, checkoutItem.currency)}).`
        );
        return;
      }
    }

    const receiptNumber = `CMD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const buyerName =
      activeMember?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Adhérent PulseClub';

    setCheckoutSubmitting(true);
    try {
      let order: CatalogOrder;
      let newStock: number | undefined =
        typeof checkoutItem.stock === 'number' ? Math.max(0, checkoutItem.stock - qty) : undefined;
      let newAvailable = typeof newStock === 'number' ? newStock > 0 : checkoutItem.isAvailable;

      if (user && user.emailVerified && !checkoutItem.isLocalOnly) {
        const txResult = await placeCatalogOrderTransaction(user, {
          item: checkoutItem,
          quantity: qty,
          paymentMethod: checkoutMethod,
          buyerName,
          receiptNumber,
          pointsEarned,
        });
        order = {
          ...txResult.order,
          memberId: activeMember?.id,
        };
        newStock = txResult.newStock;
        newAvailable = txResult.newAvailable;
      } else {
        order = {
          id: `ord-${Date.now().toString(36)}`,
          buyerUid: user?.uid || `local-${role}`,
          buyerName,
          memberId: activeMember?.id,
          itemId: checkoutItem.id,
          itemTitle: checkoutItem.title,
          sellerUid: checkoutItem.ownerUid,
          clubId: checkoutItem.clubId,
          quantity: qty,
          unitPrice: checkoutItem.price,
          totalPrice,
          currency: checkoutItem.currency,
          paymentMethod: checkoutMethod,
          receiptNumber,
          status: checkoutMethod === 'carte_prepayee' ? 'confirmee' : 'en_attente_cash',
          pointsEarned,
          createdAt: new Date().toISOString(),
        };
      }

      if (onCompleteOrder) {
        const res = onCompleteOrder({
          item: checkoutItem,
          quantity: qty,
          paymentMethod: checkoutMethod,
          memberId: activeMember?.id,
          receiptNumber,
          totalPrice,
          pointsEarned,
          order,
          newStock,
          newAvailable,
        });
        if (!res.ok) {
          setCheckoutError(res.error || 'Impossible de finaliser la commande.');
          return;
        }
      } else if (typeof newStock === 'number') {
        onSaveLocalItem({
          ...checkoutItem,
          stock: newStock,
          isAvailable: newAvailable,
          updatedAt: new Date().toISOString(),
        });
      }

      setCheckoutItem(null);
      setReceiptOrder(order);
      onToast(
        `Commande ${receiptNumber} confirmée (+${pointsEarned} pts fidélité) !`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la transaction.';
      setCheckoutError(
        isQuotaExceededError(err)
          ? 'Quota Cloud atteint. Réessayez plus tard.'
          : msg.includes('Stock insuffisant')
          ? msg
          : maxStock < qty
          ? `Stock insuffisant (${maxStock} restant).`
          : 'Impossible de finaliser la commande dans le Cloud.'
      );
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  if (viewingItem) {
    const viewingMeta = CATEGORY_META[viewingItem.category] || CATEGORY_META.pack;
    const related = mergedItems
      .filter((it) => it.id !== viewingItem.id && (it.category === viewingItem.category || it.clubId === viewingItem.clubId))
      .slice(0, 3);
    return (
      <>
        <CatalogDetailPage
          item={viewingItem}
          relatedItems={related}
          clubName={clubMap.get(viewingItem.clubId) || 'Réseau PulseClub'}
          clubMap={clubMap}
          categoryLabel={viewingMeta.label}
          categoryIcon={viewingMeta.icon}
          roleLabel={ROLE_LABELS[viewingItem.creatorRole]}
          canEdit={canManageItem(viewingItem)}
          activeCardBalance={activeCard?.balance || 0}
          hasActiveCard={Boolean(activeCard && activeCard.status === 'active')}
          onBack={() => setViewingItem(null)}
          onSelectRelated={(rel) => {
            setViewingItem(rel);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOrder={(it, qty, method) => {
            if (visitorMode) {
              if (!user) {
                onRequestAuth?.();
              } else {
                onToast?.(
                  'En tant que visiteur, vous pouvez voter et envoyer un feedback. Demandez le rôle Adhérent pour commander.',
                  'info'
                );
              }
              return;
            }
            setCheckoutItem(it);
            setCheckoutQty(qty);
            setCheckoutMethod(method);
            setCheckoutError(null);
          }}
          onEdit={(it) => {
            setViewingItem(null);
            openEditModal(it);
          }}
          onDelete={(it) => {
            setViewingItem(null);
            setDeletingItem(it);
          }}
          onNotify={onToast}
        />

        {/* Checkout Modal */}
        <Modal
          open={Boolean(checkoutItem)}
          onClose={() => {
            if (!checkoutSubmitting) setCheckoutItem(null);
          }}
          title="Finaliser la commande"
          subtitle={checkoutItem ? `${checkoutItem.title} · Reçu QR instantané` : undefined}
          maxWidth="max-w-lg"
        >
          {checkoutItem && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-petrol-50/80 p-4 dark:bg-white/5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display font-bold text-petrol-900 dark:text-white truncate">{checkoutItem.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {checkoutQty} × {formatCurrency(checkoutItem.price, checkoutItem.currency)}
                  </p>
                </div>
                <span className="font-mono text-lg font-extrabold text-petrol-900 dark:text-apricot-300 tabular-nums shrink-0">
                  {formatCurrency(checkoutItem.price * checkoutQty, checkoutItem.currency)}
                </span>
              </div>
              {checkoutError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                  {checkoutError}
                </div>
              )}
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Mode de paiement :{' '}
                <strong>{checkoutMethod === 'carte_prepayee' ? 'Carte prépayée PulseClub' : 'Espèces au comptoir'}</strong>
              </p>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  disabled={checkoutSubmitting}
                  onClick={() => setCheckoutItem(null)}
                  className="min-h-[44px] rounded-full border border-petrol-200 px-5 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={checkoutSubmitting}
                  onClick={() => void handleConfirmOrder()}
                  className="btn-amber min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-apricot-500 px-6 text-xs font-extrabold text-petrol-950 cursor-pointer"
                >
                  {checkoutSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>Confirmer la commande</span>
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Receipt Modal */}
        <Modal
          open={Boolean(receiptOrder)}
          onClose={() => setReceiptOrder(null)}
          title="Commande confirmée"
          subtitle={receiptOrder ? `Reçu ${receiptOrder.receiptNumber}` : undefined}
          maxWidth="max-w-md"
        >
          {receiptOrder && (
            <div className="space-y-4 text-center">
              <div className="flex justify-center">
                <QrBadge code={receiptOrder.receiptNumber} size={156} />
              </div>
              <p className="text-sm font-bold text-petrol-900 dark:text-white">{receiptOrder.itemTitle}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {receiptOrder.quantity} × · Total {formatCurrency(receiptOrder.totalPrice, receiptOrder.currency)} · +{receiptOrder.pointsEarned} pts
              </p>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="min-h-[44px] w-full rounded-full bg-petrol-800 text-xs font-bold text-white cursor-pointer"
              >
                Fermer le reçu
              </button>
            </div>
          )}
        </Modal>
      </>
    );
  }

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header Banner */}
      <div className="card-petrol rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-apricot-400">
                Catalogue multi-clubs · {mergedItems.length} offre{mergedItems.length > 1 ? 's' : ''}{' '}
                {cloudLoaded ? '· Cloud synchronisé' : '· Mode local'}
              </p>
              {realtimeActive && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Temps réel
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Catalogue d’offres &amp; services
            </h1>
            <p className="text-sm text-white/80 max-w-2xl">
              Commandez packs séances, coachings et équipements avec reçu QR instantané et points fidélité. Chaque créateur gère librement ses propres offres.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              disabled={loadingCloud}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${loadingCloud ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
            {!visitorMode && (
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-amber inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-apricot-500 px-5 text-sm font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Créer une offre</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Info strip when signed out */}
      {!user && onRequestAuth && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-petrol-200 bg-petrol-50/70 px-4 py-3 text-xs text-petrol-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
          <span className="inline-flex items-center gap-2">
            <Cloud className="h-4 w-4 shrink-0 text-apricot-600" />
            Connectez-vous pour synchroniser vos créations dans le Cloud et verrouiller l’édition à votre compte.
          </span>
          <button
            type="button"
            onClick={onRequestAuth}
            className="self-start sm:self-auto shrink-0 rounded-full bg-petrol-800 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-petrol-700 cursor-pointer"
          >
            Se connecter
          </button>
        </div>
      )}

      {/* Mode Switch Tabs: Catalogue / Commandes (hidden for visitors) */}
      {!visitorMode && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-full px-5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-petrol-800 text-white shadow-sm'
                : 'bg-white text-petrol-800 border border-petrol-200 hover:bg-petrol-50 dark:bg-white/5 dark:text-slate-200 dark:border-white/10'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Catalogue ({mergedItems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-full px-5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-petrol-800 text-white shadow-sm'
                : 'bg-white text-petrol-800 border border-petrol-200 hover:bg-petrol-50 dark:bg-white/5 dark:text-slate-200 dark:border-white/10'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Commandes ({mergedOrders.length})</span>
          </button>
        </div>
      )}

      {activeTab === 'orders' ? (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="card-porcelain rounded-[24px] p-8 text-center text-sm text-slate-500">
              Chargement des commandes…
            </div>
          ) : mergedOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Aucune commande enregistrée"
              description="Vos achats et les réservations reçues par vos offres apparaîtront ici avec leur reçu QR."
              actionLabel="Voir le catalogue"
              onAction={() => setActiveTab('catalog')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mergedOrders.map((ord) => {
                const statusMeta: Record<
                  CatalogOrderStatus,
                  { label: string; badge: string }
                > = {
                  confirmee: {
                    label: 'Confirmée (prépayé)',
                    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
                  },
                  en_attente_cash: {
                    label: 'En attente cash',
                    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
                  },
                  remise: {
                    label: 'Encaissée / Remise',
                    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
                  },
                  annulee: {
                    label: 'Annulée',
                    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
                  },
                };
                const sm = statusMeta[ord.status] || statusMeta.confirmee;
                const canUpdate =
                  isSellerRole &&
                  ord.status !== 'remise' &&
                  ord.status !== 'annulee' &&
                  (isAdmin || role === 'admin' || role === 'club' || ord.sellerUid === user?.uid);
                return (
                  <article
                    key={ord.id}
                    className="card-porcelain rounded-[24px] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold text-slate-500">
                          {ord.receiptNumber} · {formatDateShort(ord.createdAt.slice(0, 10))}
                        </p>
                        <h3 className="font-display text-base font-bold text-petrol-900 dark:text-white truncate">
                          {ord.itemTitle}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Client : <strong>{ord.buyerName}</strong> · Qté {ord.quantity}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${sm.badge}`}
                      >
                        {sm.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-petrol-900/8 dark:border-white/10 pt-3">
                      <span className="font-display text-lg font-extrabold font-mono text-petrol-900 dark:text-apricot-300">
                        {formatCurrency(ord.totalPrice, ord.currency)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(ord)}
                          className="min-h-[36px] inline-flex items-center gap-1 rounded-full border border-petrol-200 px-3 text-[11px] font-bold text-petrol-900 hover:border-petrol-800 dark:border-white/15 dark:text-white cursor-pointer"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Reçu QR
                        </button>
                        {canUpdate && (
                          <>
                            <button
                              type="button"
                              disabled={updatingOrderId === ord.id}
                              onClick={() => void handleOrderStatusChange(ord, 'remise')}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Remise
                            </button>
                            <button
                              type="button"
                              disabled={updatingOrderId === ord.id}
                              onClick={() => void handleOrderStatusChange(ord, 'annulee')}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Annuler
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
      {/* Filters */}
      <div className="card-porcelain rounded-[24px] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6 min-w-0">
            <label htmlFor="cat-search" className="field-label">
              Rechercher dans le catalogue
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="cat-search"
                type="search"
                inputMode="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Titre, description, créateur, club…"
                className="field-input pl-10"
              />
            </div>
          </div>
          <div className="md:col-span-3 min-w-0">
            <label htmlFor="cat-club" className="field-label">
              Club
            </label>
            <select
              id="cat-club"
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              className="field-select"
            >
              <option value="all">Tous les clubs</option>
              {db.clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {!visitorMode && (
            <div className="md:col-span-3 min-w-0">
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  onlyMine
                    ? 'border-petrol-800 bg-petrol-800 text-white'
                    : 'border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Mes créations ({myCount})</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-petrol-800 text-white'
                : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
            }`}
          >
            Toutes ({mergedItems.length})
          </button>
          {(Object.keys(CATEGORY_META) as CatalogCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-petrol-800 text-white'
                    : 'bg-petrol-50 text-petrol-800 hover:bg-petrol-100 dark:bg-white/10 dark:text-slate-200'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Catalog Grid */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Store}
          title={onlyMine ? 'Vous n’avez pas encore publié d’offre' : 'Aucune offre trouvée'}
          description={
            onlyMine
              ? 'Créez votre première fiche catalogue (pack, coaching, équipement ou événement).'
              : visitorMode
              ? 'Essayez de modifier vos filtres pour parcourir les offres disponibles.'
              : 'Essayez de modifier vos filtres ou ajoutez une nouvelle offre au catalogue.'
          }
          actionLabel={visitorMode ? undefined : 'Créer une offre'}
          onAction={visitorMode ? undefined : openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 min-w-0">
          {filteredItems.map((item) => {
            const meta = CATEGORY_META[item.category] || CATEGORY_META.pack;
            const CatIcon = meta.icon;
            const canEdit = canManageItem(item);
            const clubName = clubMap.get(item.clubId) || 'Réseau PulseClub';
            return (
              <article
                key={item.id}
                className="card-porcelain rounded-[24px] overflow-hidden flex flex-col min-w-0 transition-shadow hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => {
                    setViewingItem(item);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group relative h-44 w-full bg-petrol-900/5 dark:bg-slate-800 text-left overflow-hidden cursor-pointer block"
                  aria-label={`Ouvrir la fiche complète de ${item.title}`}
                >
                  <SafeImage
                    src={item.imageUrl || THEME_ASSETS.catalogDefault}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${meta.badgeClass}`}
                    >
                      <CatIcon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    {!item.isPublic && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Lock className="h-3 w-3" />
                        Privé
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 right-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
                        item.isAvailable
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-700 text-slate-100'
                      }`}
                    >
                      {item.isAvailable ? 'Disponible' : 'Indisponible'}
                    </span>
                  </div>
                </button>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingItem(item);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-left font-display text-base sm:text-lg font-bold text-petrol-900 hover:text-petrol-700 dark:text-white dark:hover:text-apricot-300 leading-snug line-clamp-2 cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-petrol-700 dark:text-slate-400 pt-1">
                      <span className="inline-flex items-center gap-1 truncate max-w-full">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-apricot-600" />
                        <span className="truncate">{clubName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 truncate max-w-full">
                        <User className="h-3.5 w-3.5 shrink-0 text-petrol-500" />
                        <span className="truncate">
                          {item.creatorName} ({ROLE_LABELS[item.creatorRole]})
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-petrol-900/8 dark:border-white/10">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-extrabold text-petrol-900 dark:text-apricot-300 font-mono tabular-nums">
                        {formatCurrency(item.price, item.currency)}
                      </span>
                      {typeof item.stock === 'number' && (
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-mono">
                          Stock : {item.stock}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.isAvailable && (typeof item.stock !== 'number' || item.stock > 0) && (
                        <button
                          type="button"
                          onClick={() => openCheckoutModal(item)}
                          className="btn-amber flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-3.5 text-xs font-bold text-petrol-950 hover:bg-apricot-400 cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>Commander</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewingItem(item)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full border border-petrol-200 bg-petrol-50/70 px-3.5 text-xs font-bold text-petrol-900 hover:border-petrol-800 dark:border-white/15 dark:bg-white/5 dark:text-white cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Détails</span>
                      </button>

                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Modifier ${item.title}`}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-petrol-800 px-3.5 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5 text-apricot-400" />
                            <span className="hidden sm:inline">Éditer</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            aria-label={`Supprimer ${item.title}`}
                            className="min-h-[40px] w-[40px] shrink-0 inline-flex items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Product detail is now rendered as full CatalogDetailPage above */}

      {/* Create / Edit Modal */}
      <Modal
        open={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingItem(null);
        }}
        title={editingItem ? 'Modifier mon offre catalogue' : 'Publier une nouvelle offre'}
        subtitle="Visible par tous les rôles si publique. Seul le créateur (ou admin) peut la modifier ou la supprimer."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
              {formError}
            </p>
          )}

          <div>
            <label htmlFor="cat-title" className="field-label">
              Titre de l’offre *
            </label>
            <input
              id="cat-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Pack 10 séances CrossFit ou Coaching perso"
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-category" className="field-label">
                Catégorie *
              </label>
              <select
                id="cat-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CatalogCategory)}
                className="field-select"
              >
                {(Object.keys(CATEGORY_META) as CatalogCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cat-club-id" className="field-label">
                Club rattaché *
              </label>
              <select
                id="cat-club-id"
                value={role === 'club' && scopedClubId ? scopedClubId : clubId}
                disabled={role === 'club' && Boolean(scopedClubId)}
                onChange={(e) => setClubId(e.target.value)}
                className="field-select disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {(role === 'club' && scopedClubId
                  ? availableClubs.filter((c) => c.id === scopedClubId)
                  : availableClubs
                ).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cat-price" className="field-label">
                Prix *
              </label>
              <input
                id="cat-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label htmlFor="cat-currency" className="field-label">
                Devise
              </label>
              <select
                id="cat-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="field-select"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cat-stock" className="field-label">
                Stock (optionnel)
              </label>
              <input
                id="cat-stock"
                type="number"
                inputMode="numeric"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="Illimité"
                className="field-input font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cat-desc" className="field-label">
              Description *
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              required
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Détaillez le contenu, la validité, les conditions d’accès…"
              className="field-input resize-y"
            />
          </div>

          <MediaImagePicker
            label="Photo du produit / offre (optionnel)"
            helperText="Envoyée dans le bucket Supabase (laisser vide pour l’icône par défaut)."
            value={imageUrl}
            onChange={setImageUrl}
            folder="ads"
            ownerId={user?.uid || clubId || 'catalog'}
            shape="landscape"
            uploadLabel="Importer photo"
            onUploadingChange={setImageUploading}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsAvailable((v) => !v)}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold cursor-pointer transition-colors ${
                isAvailable
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              {isAvailable ? 'Statut : Disponible ✓' : 'Statut : Indisponible'}
            </button>
            <button
              type="button"
              onClick={() => setIsPublic((v) => !v)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer transition-colors ${
                isPublic
                  ? 'border-petrol-800 bg-petrol-50 text-petrol-900 dark:bg-petrol-800/40 dark:text-petrol-100'
                  : 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
              }`}
            >
              {isPublic ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{isPublic ? 'Catalogue public' : 'Brouillon privé'}</span>
            </button>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-petrol-900/8 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingItem(null);
              }}
              className="min-h-[44px] rounded-full border border-petrol-200 px-5 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving || imageUploading}
              className="btn-amber min-h-[44px] rounded-full bg-apricot-500 px-6 text-sm font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? 'Enregistrement…'
                : editingItem
                ? 'Mettre à jour l’offre'
                : 'Publier l’offre'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Supprimer cette offre ?"
        subtitle={deletingItem?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Cette offre sera retirée définitivement du catalogue visible par les clubs et adhérents.
          </p>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingItem(null)}
              className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="min-h-[42px] rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Suppression…' : 'Confirmer la suppression'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Checkout Modal */}
      <Modal
        open={Boolean(checkoutItem)}
        onClose={() => setCheckoutItem(null)}
        title="Finaliser la commande"
        subtitle={checkoutItem?.title}
        maxWidth="max-w-md"
      >
        {checkoutItem && (() => {
          const maxQty = Math.min(20, typeof checkoutItem.stock === 'number' ? Math.max(1, checkoutItem.stock) : 20);
          const totalPrice = checkoutItem.price * checkoutQty;
          const pointsPreview = Math.max(10, Math.round(totalPrice / 100));
          const cardOk = Boolean(activeCard && activeCard.status === 'active' && activeCard.balance >= totalPrice);
          return (
            <div className="space-y-4">
              {checkoutError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
                  {checkoutError}
                </p>
              )}

              <div className="rounded-2xl bg-petrol-50/80 dark:bg-white/5 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-petrol-900 dark:text-white truncate">
                    {checkoutItem.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatCurrency(checkoutItem.price, checkoutItem.currency)} / unité
                    {typeof checkoutItem.stock === 'number' ? ` · ${checkoutItem.stock} en stock` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Réduire la quantité"
                    onClick={() => setCheckoutQty((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-full border border-petrol-200 bg-white flex items-center justify-center text-petrol-900 dark:bg-petrol-900 dark:text-white dark:border-white/15 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono text-sm font-bold w-6 text-center">{checkoutQty}</span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setCheckoutQty((q) => Math.min(maxQty, q + 1))}
                    className="h-8 w-8 rounded-full border border-petrol-200 bg-white flex items-center justify-center text-petrol-900 dark:bg-petrol-900 dark:text-white dark:border-white/15 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="field-label">Mode de règlement</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCheckoutMethod('carte_prepayee')}
                    className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      checkoutMethod === 'carte_prepayee'
                        ? 'border-petrol-800 bg-petrol-50 dark:border-apricot-400 dark:bg-petrol-800/50'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-petrol-800 dark:text-apricot-300 mb-1" />
                    <p className="text-xs font-bold text-petrol-900 dark:text-white">Carte prépayée</p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {activeCard
                        ? `Solde : ${formatCurrency(activeCard.balance, db.settings.currency)}`
                        : 'Aucune carte'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutMethod('cash')}
                    className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      checkoutMethod === 'cash'
                        ? 'border-petrol-800 bg-petrol-50 dark:border-apricot-400 dark:bg-petrol-800/50'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <Wallet className="h-4 w-4 text-emerald-700 dark:text-emerald-300 mb-1" />
                    <p className="text-xs font-bold text-petrol-900 dark:text-white">Espèces à l’accueil</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Réservation + reçu QR
                    </p>
                  </button>
                </div>
                {checkoutMethod === 'carte_prepayee' && !cardOk && (
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Solde insuffisant ou carte inactive — choisissez « Espèces à l’accueil » ou rechargez votre carte.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-petrol-900/10 dark:border-white/10 p-3.5 space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Total à régler</span>
                  <span className="font-display text-lg font-extrabold font-mono text-petrol-900 dark:text-apricot-300">
                    {formatCurrency(totalPrice, checkoutItem.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    Bonus fidélité
                  </span>
                  <span className="font-mono">+{pointsPreview} pts</span>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutItem(null)}
                  className="min-h-[42px] rounded-full border border-petrol-200 px-4 text-xs font-bold text-petrol-800 dark:border-white/15 dark:text-slate-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={checkoutSubmitting}
                  onClick={() => void handleConfirmOrder()}
                  className="btn-amber min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-apricot-500 px-6 text-xs font-bold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>
                    {checkoutSubmitting
                      ? 'Validation…'
                      : checkoutMethod === 'carte_prepayee'
                      ? 'Confirmer et payer'
                      : 'Réserver (reçu QR)'}
                  </span>
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Instant QR Receipt Modal */}
      <Modal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title="Reçu de commande instantané"
        subtitle={receiptOrder ? `Réf. ${receiptOrder.receiptNumber}` : undefined}
        maxWidth="max-w-sm"
      >
        {receiptOrder && (
          <div className="space-y-4 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              {receiptOrder.status === 'remise'
                ? 'Encaissée et remise'
                : receiptOrder.status === 'annulee'
                ? 'Commande annulée'
                : receiptOrder.status === 'confirmee'
                ? 'Payée par carte prépayée'
                : 'Réservée — règlement espèces'}
            </div>
            <div className="flex justify-center">
              <QrBadge code={receiptOrder.receiptNumber} size={136} />
            </div>
            <div className="rounded-2xl bg-petrol-50/80 dark:bg-white/5 p-3.5 text-left text-xs space-y-1.5 text-petrol-900 dark:text-slate-200">
              <p className="font-display text-sm font-bold">{receiptOrder.itemTitle}</p>
              <p>
                Quantité : <strong className="font-mono">{receiptOrder.quantity}</strong> · Total :{' '}
                <strong className="font-mono">
                  {formatCurrency(receiptOrder.totalPrice, receiptOrder.currency)}
                </strong>
              </p>
              <p>
                Bénéficiaire : <strong>{receiptOrder.buyerName}</strong>
              </p>
              <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                +{receiptOrder.pointsEarned} points fidélité crédités !
              </p>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Présentez ce QR code à l’accueil du club pour retirer votre pack ou valider votre séance.
            </p>
            <button
              type="button"
              onClick={() => setReceiptOrder(null)}
              className="w-full min-h-[42px] rounded-full bg-petrol-800 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
            >
              Fermer le reçu
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
