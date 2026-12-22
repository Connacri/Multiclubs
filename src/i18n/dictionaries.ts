import type { Locale, TranslationTriplet } from './types';
import { EXTRA_PHRASE_DICT } from './extraDictionaries';
import { DEEP_PHRASE_DICT } from './deepDictionaries';
import { ZH_PHRASE_DICT } from './zhDictionary';
import { ZH_EXTENDED_DICT } from './zhExtendedDictionary';
import { CARDS_AND_DATA_DICT } from './cardsAndDataDictionary';
import { PLATFORM_DICT } from './platformDictionary';
import { FUTURE_V4_DICT } from './futureV4Dictionary';
import { FUTURE_V5_DICT } from './futureV5Dictionary';
import { COMPLETE_COVERAGE_DICT } from './completeCoverageDictionary';
import { COMPLETE_CORE_DICT } from './completeCoreDictionary';
import { COMPLETE_WORKSPACE_DICT } from './completeWorkspaceDictionary';
import { COMPLETE_FEATURES_DICT } from './completeFeaturesDictionary';
import { COMPLETE_TUTORIAL_PART1_DICT } from './completeTutorialPart1Dict';
import { COMPLETE_TUTORIAL_PART2_DICT } from './completeTutorialPart2Dict';
import { COMPLETE_LAB_AND_PANELS_DICT } from './completeLabAndPanelsDict';
import { COMPLETE_UTILS_PART1_DICT } from './completeUtilsPart1Dict';
import { COMPLETE_UTILS_PART2_DICT } from './completeUtilsPart2Dict';
import { COMPLETE_ALL_APP_DICT } from './completeAllAppDict';
import { COMPLETE_ALL_ADMIN_DICT } from './completeAllAdminDict';
import { COMPLETE_ALL_PANELS_DICT } from './completeAllPanelsAndClientDict';
import { COMPLETE_ALL_SHARED_DICT } from './completeAllSharedDict';
import { COMPLETE_ALL_TAIL_DICT } from './completeAllTailDict';

/**
 * Exhaustive exact phrase dictionary mapping PulseClub French source copy
 * to Arabic (ar), English (en), Spanish (es), and Simplified Chinese (zh).
 * French is the default lossless source language.
 */
export const PHRASE_DICT: Record<string, TranslationTriplet> = {
  // --- Sidebar sections & Navigation ---
  'Pilotage & Accueil': { ar: 'القيادة والرئيسية', en: 'Control & Home', es: 'Control e Inicio' },
  'Planning & Communauté': { ar: 'الجدول والمجتمع', en: 'Schedule & Community', es: 'Agenda y Comunidad' },
  'Boutique & Finance': { ar: 'المتجر والمالية', en: 'Shop & Finance', es: 'Tienda y Finanzas' },
  'Suivi & Config': { ar: 'المتابعة والإعدادات', en: 'Tracking & Settings', es: 'Seguimiento y Ajustes' },
  'Tableau de bord': { ar: 'لوحة القيادة', en: 'Dashboard', es: 'Panel principal' },
  'Horaires & Coachs': { ar: 'المواعيد والمدربون', en: 'Schedules & Coaches', es: 'Horarios y Entrenadores' },
  'Horaires du club': { ar: 'مواعيد النادي', en: 'Club Schedule', es: 'Horarios del club' },
  'Mes horaires': { ar: 'مواعيدي', en: 'My Schedule', es: 'Mis horarios' },
  'Inscriptions & Assur.': { ar: 'التسجيلات والتأمين', en: 'Enrollments & Insurance', es: 'Inscripciones y Seguros' },
  'Inscription & Assur.': { ar: 'التسجيل والتأمين', en: 'Enrollment & Insurance', es: 'Inscripción y Seguro' },
  'Groupes & Cercles': { ar: 'المجموعات والنوادي', en: 'Groups & Circles', es: 'Grupos y Círculos' },
  'Badges & Niveaux': { ar: 'الشارات والمستويات', en: 'Badges & Levels', es: 'Insignias y Niveles' },
  'Tournois & Brackets': { ar: 'البطولات والأدوار', en: 'Tournaments & Brackets', es: 'Torneos y Cuadros' },
  'Tournois': { ar: 'البطولات', en: 'Tournaments', es: 'Torneos' },
  'Adhérents': { ar: 'الأعضاء', en: 'Members', es: 'Socios' },
  'Listes imprimables': { ar: 'قوائم للطباعة', en: 'Printable Lists', es: 'Listas imprimibles' },
  'Extras & Séances': { ar: 'إضافات وحصص', en: 'Extras & Sessions', es: 'Extras y Sesiones' },
  'Catalogue': { ar: 'الكتالوج', en: 'Catalog', es: 'Catálogo' },
  'Publicités & Ads': { ar: 'الإعلانات', en: 'Ads & Sponsors', es: 'Anuncios y Patrocinio' },
  'Publicités': { ar: 'الإعلانات', en: 'Ads', es: 'Anuncios' },
  'Planning & Tournois': { ar: 'الجدول والبطولات', en: 'Schedule & Tournaments', es: 'Agenda y Torneos' },
  'Planning & Places': { ar: 'الجدول والأماكن', en: 'Schedule & Spots', es: 'Agenda y Plazas' },
  'Planning': { ar: 'الجدول', en: 'Schedule', es: 'Agenda' },
  'Présences & Perf.': { ar: 'الحضور والأداء', en: 'Attendance & Perf.', es: 'Asistencia y Rend.' },
  'Paiements & Cartes': { ar: 'المدفوعات والبطاقات', en: 'Payments & Cards', es: 'Pagos y Tarjetas' },
  'Caisse & Z du jour': { ar: 'الصندوق وتقرير اليوم', en: 'Cash Register & Daily Z', es: 'Caja y Cierre Z' },
  'Carnet entraînement': { ar: 'دفتر التدريب', en: 'Training Log', es: 'Diario de entrenamiento' },
  'Entraînement': { ar: 'التدريب', en: 'Training', es: 'Entrenamiento' },
  'Carnet': { ar: 'الدفتر', en: 'Log', es: 'Diario' },
  'Défis inter-clubs': { ar: 'تحديات بين النوادي', en: 'Inter-Club Challenges', es: 'Retos interclubes' },
  'Défis': { ar: 'التحديات', en: 'Challenges', es: 'Retos' },
  'Labo Innovation': { ar: 'مختبر الابتكار', en: 'Innovation Lab', es: 'Lab de Innovación' },
  'Labo': { ar: 'المختبر', en: 'Lab', es: 'Lab' },
  'Tutoriel complet': { ar: 'الدليل الكامل', en: 'Full Tutorial', es: 'Tutorial completo' },
  'Tutoriel': { ar: 'الدليل', en: 'Tutorial', es: 'Tutorial' },
  'Tuto': { ar: 'دليل', en: 'Guide', es: 'Guía' },
  'Clubs & Salles': { ar: 'النوادي والقاعات', en: 'Clubs & Gyms', es: 'Clubes y Salas' },
  'Mon club & Carte': { ar: 'ناديي والخريطة', en: 'My Club & Map', es: 'Mi club y Mapa' },
  'Carte Clubs': { ar: 'خريطة النوادي', en: 'Clubs Map', es: 'Mapa de clubes' },
  'Carte': { ar: 'الخريطة', en: 'Map', es: 'Mapa' },
  'Découverte Carte': { ar: 'اكتشاف الخريطة', en: 'Map Discovery', es: 'Descubrir mapa' },
  'Mode Kiosque': { ar: 'وضع الكشك', en: 'Kiosk Mode', es: 'Modo Quiosco' },
  'Jours fériés DZ': { ar: 'العطل الرسمية', en: 'DZ Holidays', es: 'Festivos DZ' },
  'Fériés': { ar: 'العطل', en: 'Holidays', es: 'Festivos' },
  'Feedbacks & Avis': { ar: 'الآراء والملاحظات', en: 'Feedback & Reviews', es: 'Opiniones y Avisos' },
  'Feedbacks': { ar: 'الملاحظات', en: 'Feedback', es: 'Opiniones' },
  'Avis': { ar: 'الآراء', en: 'Reviews', es: 'Reseñas' },
  'Notifications': { ar: 'الإشعارات', en: 'Notifications', es: 'Notificaciones' },
  'Alertes': { ar: 'التنبيهات', en: 'Alerts', es: 'Alertas' },
  'Profil & Rôles': { ar: 'الملف والأدوار', en: 'Profile & Roles', es: 'Perfil y Roles' },
  'Profil': { ar: 'الملف', en: 'Profile', es: 'Perfil' },
  'Paramètres & Offline': { ar: 'الإعدادات وعدم الاتصال', en: 'Settings & Offline', es: 'Ajustes y Offline' },
  'Accueil': { ar: 'الرئيسية', en: 'Home', es: 'Inicio' },
  'Horaires': { ar: 'المواعيد', en: 'Schedule', es: 'Horarios' },
  'Groupes': { ar: 'المجموعات', en: 'Groups', es: 'Grupos' },
  'Dossier': { ar: 'الملف', en: 'File', es: 'Expediente' },
  'Badges': { ar: 'الشارات', en: 'Badges', es: 'Insignias' },
  'Ma Carte': { ar: 'بطاقتي', en: 'My Card', es: 'Mi Tarjeta' },
  'Suivi': { ar: 'المتابعة', en: 'Tracking', es: 'Seguimiento' },
  'Menu': { ar: 'القائمة', en: 'Menu', es: 'Menú' },
  'Pass': { ar: 'بطاقة', en: 'Pass', es: 'Pase' },
  'Extras': { ar: 'إضافات', en: 'Extras', es: 'Extras' },
  'Ads': { ar: 'إعلانات', en: 'Ads', es: 'Anuncios' },
  'Tous les clubs': { ar: 'جميع النوادي', en: 'All clubs', es: 'Todos los clubes' },
  'En ligne': { ar: 'متصل', en: 'Online', es: 'En línea' },
  'Hors-ligne': { ar: 'غير متصل', en: 'Offline', es: 'Sin conexión' },
  'Cloud': { ar: 'السحابة', en: 'Cloud', es: 'Nube' },
  'Rôle : Administrateur': { ar: 'الدور: مدير', en: 'Role: Admin', es: 'Rol: Administrador' },
  'Rôle : Club': { ar: 'الدور: نادي', en: 'Role: Club', es: 'Rol: Club' },
  'Rôle : Coach': { ar: 'الدور: مدرب', en: 'Role: Coach', es: 'Rol: Entrenador' },
  'Rôle : Client': { ar: 'الدور: عضو', en: 'Role: Member', es: 'Rol: Cliente' },
  'Rôle : Extra / Partenaire': { ar: 'الدور: شريك / زائر', en: 'Role: Extra / Partner', es: 'Rol: Extra / Socio' },
  'Administrateur': { ar: 'مدير', en: 'Administrator', es: 'Administrador' },
  'Gestionnaire Club': { ar: 'مدير النادي', en: 'Club Manager', es: 'Gestor del club' },
  'Coach': { ar: 'مدرب', en: 'Coach', es: 'Entrenador' },
  'Adhérent': { ar: 'عضو', en: 'Member', es: 'Socio' },
  'Extra / Partenaire': { ar: 'شريك / زائر', en: 'Extra / Partner', es: 'Extra / Socio' },
  'Membre': { ar: 'عضو', en: 'Member', es: 'Miembro' },

  // --- Common Actions & Statuses ---
  'Ajouter': { ar: 'إضافة', en: 'Add', es: 'Añadir' },
  'Modifier': { ar: 'تعديل', en: 'Edit', es: 'Editar' },
  'Éditer': { ar: 'تحرير', en: 'Edit', es: 'Editar' },
  'Supprimer': { ar: 'حذف', en: 'Delete', es: 'Eliminar' },
  'Annuler': { ar: 'إلغاء', en: 'Cancel', es: 'Cancelar' },
  'Enregistrer': { ar: 'حفظ', en: 'Save', es: 'Guardar' },
  'Sauvegarder': { ar: 'حفظ', en: 'Save', es: 'Guardar' },
  'Sauvegarder la signature': { ar: 'حفظ التوقيع الصوتي', en: 'Save signature', es: 'Guardar firma' },
  'Fermer': { ar: 'إغلاق', en: 'Close', es: 'Cerrar' },
  'Confirmer': { ar: 'تأكيد', en: 'Confirm', es: 'Confirmar' },
  'Confirmer la commande': { ar: 'تأكيد الطلب', en: 'Confirm order', es: 'Confirmar pedido' },
  'Commander': { ar: 'اطلب', en: 'Order', es: 'Pedir' },
  'Commander maintenant': { ar: 'اطلب الآن', en: 'Order now', es: 'Pedir ahora' },
  'Commander / Réserver': { ar: 'طلب / حجز', en: 'Order / Book', es: 'Pedir / Reservar' },
  'Détails': { ar: 'التفاصيل', en: 'Details', es: 'Detalles' },
  'Tout voir': { ar: 'عرض الكل', en: 'View all', es: 'Ver todo' },
  'Retour': { ar: 'رجوع', en: 'Back', es: 'Volver' },
  'Retour au catalogue': { ar: 'العودة إلى الكتالوج', en: 'Back to catalog', es: 'Volver al catálogo' },
  'Partager': { ar: 'مشاركة', en: 'Share', es: 'Compartir' },
  'Précédent': { ar: 'السابق', en: 'Previous', es: 'Anterior' },
  'Suivant': { ar: 'التالي', en: 'Next', es: 'Siguiente' },
  'Terminer': { ar: 'إنهاء', en: 'Finish', es: 'Finalizar' },
  'Ouvrir ce module': { ar: 'فتح هذه الوحدة', en: 'Open module', es: 'Abrir módulo' },
  'Voir l’écran': { ar: 'عرض الشاشة', en: 'View screen', es: 'Ver pantalla' },
  'Tout cocher': { ar: 'تحديد الكل', en: 'Check all', es: 'Marcar todo' },
  'Réinitialiser ma progression': { ar: 'إعادة تعيين تقدمي', en: 'Reset my progress', es: 'Reiniciar mi progreso' },
  'Réinitialiser': { ar: 'إعادة تعيين', en: 'Reset', es: 'Reiniciar' },
  'Imprimer': { ar: 'طباعة', en: 'Print', es: 'Imprimir' },
  'Exporter': { ar: 'تصدير', en: 'Export', es: 'Exportar' },
  'Importer': { ar: 'استيراد', en: 'Import', es: 'Importar' },
  'Rechercher': { ar: 'بحث', en: 'Search', es: 'Buscar' },
  'Filtrer': { ar: 'تصفية', en: 'Filter', es: 'Filtrar' },
  'Valider': { ar: 'اعتماد', en: 'Validate', es: 'Validar' },
  'Envoyer': { ar: 'إرسال', en: 'Send', es: 'Enviar' },
  'Soumettre': { ar: 'إرسال', en: 'Submit', es: 'Enviar' },
  'Créer': { ar: 'إنشاء', en: 'Create', es: 'Crear' },
  'Nouveau': { ar: 'جديد', en: 'New', es: 'Nuevo' },
  'Tous': { ar: 'الكل', en: 'All', es: 'Todos' },
  'Toutes': { ar: 'الكل', en: 'All', es: 'Todas' },
  'Disponible': { ar: 'متوفر', en: 'Available', es: 'Disponible' },
  'Indisponible': { ar: 'غير متوفر', en: 'Unavailable', es: 'No disponible' },
  'En stock': { ar: 'متوفر في المخزون', en: 'In stock', es: 'En stock' },
  'Rupture de stock': { ar: 'نفد المخزون', en: 'Out of stock', es: 'Agotado' },
  'Privé': { ar: 'خاص', en: 'Private', es: 'Privado' },
  'Brouillon privé': { ar: 'مسودة خاصة', en: 'Private draft', es: 'Borrador privado' },
  'Actif': { ar: 'نشط', en: 'Active', es: 'Activo' },
  'Expiré': { ar: 'منتهي', en: 'Expired', es: 'Caducado' },
  'En attente': { ar: 'قيد الانتظار', en: 'Pending', es: 'Pendiente' },
  'Validé': { ar: 'معتمد', en: 'Approved', es: 'Validado' },
  'Validée': { ar: 'معتمدة', en: 'Approved', es: 'Validada' },
  'Présent': { ar: 'حاضر', en: 'Present', es: 'Presente' },
  'Absent': { ar: 'غائب', en: 'Absent', es: 'Ausente' },
  'Retard': { ar: 'متأخر', en: 'Late', es: 'Retraso' },
  'Espèces': { ar: 'نقداً', en: 'Cash', es: 'Efectivo' },
  'Prépayée': { ar: 'مسبقة الدفع', en: 'Prepaid', es: 'Prepago' },
  'Carte prépayée': { ar: 'بطاقة مسبقة الدفع', en: 'Prepaid card', es: 'Tarjeta prepago' },
  'Espèces au comptoir': { ar: 'نقداً عند الاستقبال', en: 'Cash at desk', es: 'Efectivo en recepción' },
  'Carte prépayée PulseClub': { ar: 'بطاقة PulseClub مسبقة الدفع', en: 'PulseClub prepaid card', es: 'Tarjeta prepago PulseClub' },
  'Quantité': { ar: 'الكمية', en: 'Quantity', es: 'Cantidad' },
  'Paiement': { ar: 'الدفع', en: 'Payment', es: 'Pago' },
  'Total estimé': { ar: 'الإجمالي التقديري', en: 'Estimated total', es: 'Total estimado' },
  'Club': { ar: 'النادي', en: 'Club', es: 'Club' },
  'Discipline': { ar: 'الرياضة', en: 'Discipline', es: 'Disciplina' },
  'Motif': { ar: 'السبب', en: 'Reason', es: 'Motivo' },
  'Durée': { ar: 'المدة', en: 'Duration', es: 'Duración' },
  'Temps réel': { ar: 'الوقت الفعلي', en: 'Live', es: 'Tiempo real' },
  'Prêt': { ar: 'جاهز', en: 'Ready', es: 'Listo' },
  'Pause': { ar: 'إيقاف مؤقت', en: 'Pause', es: 'Pausa' },
  'Langue': { ar: 'اللغة', en: 'Language', es: 'Idioma' },
  'Changer de langue': { ar: 'تغيير اللغة', en: 'Change language', es: 'Cambiar idioma' },

  // --- Catalog & Detail Page ---
  'Catalogue d’offres & services': { ar: 'كتالوج العروض والخدمات', en: 'Offers & Services Catalog', es: 'Catálogo de ofertas y servicios' },
  'Commandez packs séances, coachings et équipements avec reçu QR instantané et points fidélité. Chaque créateur gère librement ses propres offres.': {
    ar: 'اطلب باقات الحصص والتدريب والمعدات مع إيصال QR فوري ونقاط ولاء. يدير كل منشئ عروضه بحرية.',
    en: 'Order session packs, coaching, and gear with instant QR receipts and loyalty points. Creators freely manage their own listings.',
    es: 'Pide packs de sesiones, entrenamiento y equipamiento con recibo QR al instante y puntos de fidelidad.',
  },
  'Finaliser la commande': { ar: 'إتمام الطلب', en: 'Complete Order', es: 'Finalizar pedido' },
  'Commande confirmée': { ar: 'تم تأكيد الطلب', en: 'Order Confirmed', es: 'Pedido confirmado' },
  'Fermer le reçu': { ar: 'إغلاق الإيصال', en: 'Close receipt', es: 'Cerrar recibo' },
  'Reçu QR immédiat': { ar: 'إيصال QR فوري', en: 'Instant QR receipt', es: 'Recibo QR inmediato' },
  'Validation au comptoir': { ar: 'التحقق في الاستقبال', en: 'Verify at front desk', es: 'Validación en recepción' },
  'Retrait rapide': { ar: 'استلام سريع', en: 'Quick pickup', es: 'Recogida rápida' },
  'Bonus fidélité': { ar: 'مكافأة الولاء', en: 'Loyalty bonus', es: 'Bonus de fidelidad' },
  'Caractéristiques & informations': { ar: 'المواصفات والمعلومات', en: 'Specifications & details', es: 'Características e información' },
  'Club rattaché': { ar: 'النادي التابع', en: 'Club location', es: 'Club asociado' },
  'Responsable / Créateur': { ar: 'المسؤول / المنشئ', en: 'Owner / Creator', es: 'Responsable / Creador' },
  'Disponibilité & Stock': { ar: 'التوفر والمخزون', en: 'Availability & Stock', es: 'Disponibilidad y Stock' },
  'Visibilité': { ar: 'الظهور', en: 'Visibility', es: 'Visibilidad' },
  'Catalogue public': { ar: 'كتالوج عام', en: 'Public catalog', es: 'Catálogo público' },
  'Privé (équipe)': { ar: 'خاص (الفريق)', en: 'Private (staff)', es: 'Privado (equipo)' },
  'Illimité': { ar: 'غير محدود', en: 'Unlimited', es: 'Ilimitado' },
  'Autres offres qui pourraient vous plaire': { ar: 'عروض أخرى قد تعجبك', en: 'You may also like', es: 'Otras ofertas que pueden interesarte' },
  'Abonnement': { ar: 'اشتراك', en: 'Membership', es: 'Suscripción' },
  'Pack séances': { ar: 'باقة حصص', en: 'Session pack', es: 'Pack de sesiones' },
  'Coaching': { ar: 'تدريب خاص', en: 'Coaching', es: 'Entrenamiento' },
  'Équipement': { ar: 'معدات', en: 'Equipment', es: 'Equipamiento' },
  'Nutrition': { ar: 'تغذية', en: 'Nutrition', es: 'Nutrición' },
  'Événement': { ar: 'فعالية', en: 'Event', es: 'Evento' },

  // --- Innovation Hub (all 30 experiences!) ---
  'Labo Innovation PulseClub · Édition Mondiale': {
    ar: 'مختبر ابتكار PulseClub · الإصدار العالمي',
    en: 'PulseClub Innovation Lab · World Edition',
    es: 'Lab de Innovación PulseClub · Edición Mundial',
  },
  '30 expériences inédites & concepts futuristes': {
    ar: '30 تجربة مبتكرة ومفاهيم مستقبلية',
    en: '30 breakthrough & futuristic experiences',
    es: '30 experiencias inéditas y conceptos futuristas',
  },
  'Souffle Collectif': { ar: 'التنفس الجماعي', en: 'Breath Bank', es: 'Respiro Colectivo' },
  'Tarif Équitable': { ar: 'التسعيرة العادلة', en: 'Fair Pricing', es: 'Tarifa Equitativa' },
  'Symphonie Club': { ar: 'سيمفونية النادي', en: 'Club Symphony', es: 'Sinfonía del Club' },
  'Karma Fair-Play': { ar: 'كارما الروح الرياضية', en: 'Fair-Play Karma', es: 'Karma Fair-Play' },
  'Bourse du Temps': { ar: 'بورصة الوقت', en: 'Time Exchange', es: 'Bolsa del Tiempo' },
  'Météo Biométrique': { ar: 'طقس الطاقة', en: 'Mood Weather', es: 'Clima Biométrico' },
  'Troc A→B→C': { ar: 'مقايضة المهارات A→B→C', en: 'Skill Barter A→B→C', es: 'Trueque A→B→C' },
  'Relais Fantôme': { ar: 'سباق الظل', en: 'Ghost Relay', es: 'Relevo Fantasma' },
  'Vote Moonshots (6)': { ar: 'تصويت الأفكار (6)', en: 'Moonshot Votes (6)', es: 'Vota Ideas (6)' },
  'Éco-Watts & Pactes': { ar: 'إيكو-وات والمواثيق', en: 'Eco-Watts & Pacts', es: 'Eco-Vatios y Pactos' },
  'Chimie & Récup.': { ar: 'كيمياء الثنائي والتعافي', en: 'Chemistry & Recovery', es: 'Química y Recuperación' },
  'Capsules & Mutants': { ar: 'الكبسولات والقواعد', en: 'Capsules & Mutants', es: 'Cápsulas y Mutantes' },
  'Flash & Audio 3D': { ar: 'عروض فلاش وصوت 3D', en: 'Flash & 3D Audio', es: 'Flash y Audio 3D' },
  'Heatmap & Happy Hour': { ar: 'خريطة الكثافة وساعة السعادة', en: 'Heatmap & Happy Hour', es: 'Mapa de calor y Happy Hour' },
  'Radar Rétention': { ar: 'رادار الاحتفاظ', en: 'Retention Radar', es: 'Radar de retención' },
  'Matchmaking': { ar: 'مطابقة اللاعبين', en: 'Matchmaking', es: 'Emparejamiento' },
  'Plan des terrains': { ar: 'مخطط الملاعب', en: 'Court Map', es: 'Plano de pistas' },
  'Chrono Live': { ar: 'المؤقت المباشر', en: 'Live Timer', es: 'Cronómetro Live' },
  'PR Wrapped': { ar: 'ملخص الأرقام', en: 'PR Wrapped', es: 'Resumen PR' },
  'Passeport Clubs': { ar: 'جواز النوادي', en: 'Club Passport', es: 'Pasaporte Clubes' },

  // --- Labo Futur v2 & v3 Panel Titles & Controls ---
  'Banque de Souffle Collective': { ar: 'بنك التنفس الجماعي', en: 'Collective Breath Bank', es: 'Banco de Respiro Colectivo' },
  'Démarrer la respiration': { ar: 'بدء التنفس', en: 'Start breathing', es: 'Iniciar respiración' },
  'Derniers souffles offerts': { ar: 'آخر المساهمات', en: 'Recent breath gifts', es: 'Últimos respiros aportados' },
  'Réservoir calme': { ar: 'خزان الهدوء', en: 'Calm reservoir', es: 'Depósito de calma' },
  'Inspire': { ar: 'شهيق', en: 'Inhale', es: 'Inhala' },
  'Retiens': { ar: 'احتفاظ', en: 'Hold', es: 'Mantén' },
  'Expire': { ar: 'زفير', en: 'Exhale', es: 'Exhala' },
  'Tarif Équitable Dynamique': { ar: 'التسعيرة العادلة الديناميكية', en: 'Dynamic Fair Pricing', es: 'Tarifa Equitativa Dinámica' },
  'Simulateur transparent de remise équitable': { ar: 'محاكي الخصم العادل الشفاف', en: 'Transparent fair discount simulator', es: 'Simulador transparente de descuento' },
  'Valider ce créneau solidaire': { ar: 'تأكيد هذه الحصة التضامنية', en: 'Confirm fair-price slot', es: 'Validar turno solidario' },
  'Sessions équitables récentes': { ar: 'الحصص العادلة الأخيرة', en: 'Recent fair-price sessions', es: 'Sesiones equitativas recientes' },
  'Symphonie Sonore du Club': { ar: 'سيمفونية النادي الصوتية', en: 'Club Sound Symphony', es: 'Sinfonía Sonora del Club' },
  'Console harmonique': { ar: 'وحدة التحكم الصوتية', en: 'Harmonic console', es: 'Consola armónica' },
  'Volume ambiant': { ar: 'مستوى الصوت المحيط', en: 'Ambient volume', es: 'Volumen ambiente' },
  'Écouter la symphonie': { ar: 'استمع إلى السيمفونية', en: 'Play symphony', es: 'Escuchar sinfonía' },
  'Arrêter l’audio': { ar: 'إيقاف الصوت', en: 'Stop audio', es: 'Detener audio' },
  'Signatures sonores archivées': { ar: 'التوقيعات الصوتية المحفوظة', en: 'Archived sound signatures', es: 'Firmas sonoras archivadas' },
  'Registre Karma & Fair-Play': { ar: 'سجل الكارما والروح الرياضية', en: 'Karma & Fair-Play Ledger', es: 'Registro Karma y Fair-Play' },
  'Offrir un jeton Karma': { ar: 'إهداء عملة كارما', en: 'Gift a Karma token', es: 'Regalar ficha Karma' },
  'Envoyer le jeton Karma': { ar: 'إرسال عملة الكارما', en: 'Send Karma token', es: 'Enviar ficha Karma' },
  'Ambassadeurs Fair-Play': { ar: 'سفراء الروح الرياضية', en: 'Fair-Play Ambassadors', es: 'Embajadores Fair-Play' },
  'Mur des beaux gestes': { ar: 'جدار اللفتات الجميلة', en: 'Wall of great gestures', es: 'Muro de buenos gestos' },
  'Bourse des Minutes Dormantes': { ar: 'بورصة الدقائق غير المستغلة', en: 'Dormant Minutes Exchange', es: 'Bolsa de Minutos Inactivos' },
  'Céder un créneau dormant': { ar: 'التنازل عن حصة', en: 'List unused slot', es: 'Ceder turno inactivo' },
  'Publier sur la bourse': { ar: 'نشر في البورصة', en: 'Publish listing', es: 'Publicar en la bolsa' },
  'Simuler +1h (baisse hollandaise -10%)': { ar: 'محاكاة +1 ساعة (خصم -10%)', en: 'Simulate +1h (Dutch drop -10%)', es: 'Simular +1h (bajada -10%)' },
  'Sauver': { ar: 'حجز وإنقاذ', en: 'Claim', es: 'Rescatar' },
  'Météo Biométrique Collective': { ar: 'طقس الطاقة الجماعية', en: 'Collective Mood Weather', es: 'Clima Biométrico Colectivo' },
  'Diffuser mon énergie': { ar: 'مشاركة طاقتي', en: 'Broadcast my energy', es: 'Compartir mi energía' },
  'Niveau d’énergie': { ar: 'مستوى الطاقة', en: 'Energy level', es: 'Nivel de energía' },
  'Troc de Compétences Inter-Disciplines': { ar: 'مقايضة المهارات بين الرياضات', en: 'Cross-Discipline Skill Barter', es: 'Trueque de Habilidades' },
  'Proposer un talent': { ar: 'عرض مهارة', en: 'Offer a skill', es: 'Ofrecer un talento' },
  'Publier mon troc': { ar: 'نشر المقايضة', en: 'Publish barter', es: 'Publicar trueque' },
  'Verrouiller le troc': { ar: 'تأكيد المقايضة', en: 'Lock swap', es: 'Bloquear trueque' },
  'Arène Fantôme & Relais d’Ombre': { ar: 'حلبة الظل والتتابع الافتراضي', en: 'Ghost Arena & Shadow Relay', es: 'Arena Fantasma y Relevo' },
  'Lancer la course': { ar: 'بدء السباق', en: 'Start race', es: 'Iniciar carrera' },
  'Relancer': { ar: 'إعادة السباق', en: 'Restart', es: 'Reiniciar' },
  'Enregistrer mon ombre': { ar: 'حفظ ظلي', en: 'Save my shadow', es: 'Guardar mi sombra' },
  '6 Concepts Moonshot à Voter': { ar: '6 أفكار مستقبلية للتصويت', en: '6 Moonshot Concepts to Vote', es: '6 Conceptos Moonshot para Votar' },
  'Tous horizons': { ar: 'كل الآفاق', en: 'All horizons', es: 'Todos los horizontes' },
  'Voter': { ar: 'تصويت', en: 'Vote', es: 'Votar' },
  'Voté': { ar: 'تم التصويت', en: 'Voted', es: 'Votado' },
  'Proposer une nouvelle idée inédite au monde': { ar: 'اقترح فكرة عالمية جديدة', en: 'Propose a new world-first idea', es: 'Proponer una nueva idea inédita' },
  'Mode Feu': { ar: 'طاقة عالية', en: 'Fire Mode', es: 'Modo Fuego' },
  'Calme / Flow': { ar: 'هدوء وانسيابية', en: 'Calm / Flow', es: 'Calma / Flow' },
  'Batterie basse': { ar: 'طاقة منخفضة', en: 'Low Battery', es: 'Batería baja' },
  'Curieux': { ar: 'فضولي', en: 'Curious', es: 'Curioso' },
  'Esprit d’équipe': { ar: 'روح الفريق', en: 'Team Spirit', es: 'Espíritu de equipo' },

  // --- Tutorial Hub ---
  'Académie PulseClub · Guide complet': { ar: 'أكاديمية PulseClub · الدليل الشامل', en: 'PulseClub Academy · Complete Guide', es: 'Academia PulseClub · Guía completa' },
  'Tutoriel interactif de toutes les fonctionnalités': { ar: 'دليل تفاعلي لجميع الميزات', en: 'Interactive tutorial of every feature', es: 'Tutorial interactivo de todas las funciones' },
  'Lancer le tour guidé express': { ar: 'بدء الجولة السريعة', en: 'Launch express guided tour', es: 'Iniciar tour guiado exprés' },
  'Progression globale': { ar: 'التقدم العام', en: 'Overall progress', es: 'Progreso global' },
  'Toutes catégories': { ar: 'كل الفئات', en: 'All categories', es: 'Todas las categorías' },
  'Opérations & Accès': { ar: 'العمليات والدخول', en: 'Operations & Access', es: 'Operaciones y Acceso' },
  'Terrain & Planning': { ar: 'الملاعب والجدول', en: 'Courts & Planning', es: 'Pistas y Agenda' },
  'Communauté & Perf.': { ar: 'المجتمع والأداء', en: 'Community & Perf.', es: 'Comunidad y Rend.' },
  'Finance & Boutique': { ar: 'المالية والمتجر', en: 'Finance & Store', es: 'Finanzas y Tienda' },
  'Labo Innovation & Futur': { ar: 'مختبر الابتكار والمستقبل', en: 'Innovation & Future Lab', es: 'Lab de Innovación y Futuro' },
  'Tous les rôles': { ar: 'كل الأدوار', en: 'All roles', es: 'Todos los roles' },
  'Extra / Visiteur': { ar: 'زائر / شريك', en: 'Extra / Visitor', es: 'Extra / Visitante' },
  'Étapes pas-à-pas': { ar: 'خطوات متسلسلة', en: 'Step-by-step guide', es: 'Pasos detallados' },
  'Astuce pro': { ar: 'نصيحة احترافية', en: 'Pro tip', es: 'Consejo pro' },
  'À éviter': { ar: 'تجنب ذلك', en: 'Watch out', es: 'Evitar' },
  'Bienvenue dans PulseClub': { ar: 'مرحباً بك في PulseClub', en: 'Welcome to PulseClub', es: 'Bienvenido a PulseClub' },
  'Pilotez planning, membres & entrées': { ar: 'أدر الجدول والأعضاء والدخول', en: 'Manage schedule, members & check-ins', es: 'Gestiona agenda, socios y accesos' },
  'Encaissez sans erreur (Cash & Prépayé)': { ar: 'التحصيل بدون أخطاء', en: 'Error-free cash & prepaid checkout', es: 'Cobros sin errores (Efectivo y Prepago)' },
  'Explorez 20+ inventions mondiales': { ar: 'اكتشف أكثر من 20 ابتكاراً عالمياً', en: 'Explore 20+ world-first inventions', es: 'Explora 20+ invenciones inéditas' },
  'Gardez ce centre de tutoriels sous la main': { ar: 'احتفظ بهذا الدليل دائماً معك', en: 'Keep this tutorial center handy', es: 'Ten este centro de tutoriales a mano' },
  'Aucun tutoriel ne correspond à cette recherche. Essayez un autre mot-clé.': {
    ar: 'لا يوجد دليل يطابق بحثك. جرّب كلمة أخرى.',
    en: 'No tutorial matches your search. Try another keyword.',
    es: 'Ningún tutorial coincide con tu búsqueda. Prueba otra palabra.',
  },
  // Tutorial titles
  'Tableau de bord KPI & Alertes': { ar: 'لوحة القيادة والمؤشرات والتنبيهات', en: 'KPI Dashboard & Alerts', es: 'Panel KPI y Alertas' },
  'Horaires & Coachs (Organisateur)': { ar: 'المواعيد والمدربون (المنظم)', en: 'Schedules & Coaches (Organizer)', es: 'Horarios y Entrenadores' },
  'Planning Mensuel & Réservations': { ar: 'الجدول الشهري والحجوزات', en: 'Monthly Schedule & Bookings', es: 'Agenda mensual y Reservas' },
  'Adhérents & Pass QR Dynamique': { ar: 'الأعضاء وبطاقة QR الديناميكية', en: 'Members & Dynamic QR Pass', es: 'Socios y Pase QR dinámico' },
  'Inscriptions, Dossiers & Assurances': { ar: 'التسجيلات والملفات والتأمين', en: 'Enrollments, Files & Insurance', es: 'Inscripciones, Expedientes y Seguros' },
  'Mode Kiosque (Entrée rapide)': { ar: 'وضع الكشك (دخول سريع)', en: 'Kiosk Mode (Fast Check-In)', es: 'Modo Quiosco (Entrada rápida)' },
  'Présences, Absences & Performances': { ar: 'الحضور والغياب والأداء', en: 'Attendance, Absences & Performance', es: 'Asistencia, Ausencias y Rendimiento' },
  'Carnet d’Entraînement & Records (PR)': { ar: 'دفتر التدريب والأرقام القياسية', en: 'Training Log & Personal Records', es: 'Diario y Récords Personales (PR)' },
  'Tournois & Brackets Automatiques': { ar: 'البطولات والجداول التلقائية', en: 'Tournaments & Auto Brackets', es: 'Torneos y Cuadros automáticos' },
  'Groupes & Cercles d’Intérêt': { ar: 'المجموعات والاهتمامات', en: 'Groups & Interest Circles', es: 'Grupos y Círculos' },
  'Défis Inter-Clubs': { ar: 'تحديات بين النوادي', en: 'Inter-Club Challenges', es: 'Retos interclubes' },
  'Paiements Cash & Cartes Prépayées': { ar: 'الدفع النقدي والبطاقات المسبقة', en: 'Cash Payments & Prepaid Cards', es: 'Pagos en efectivo y Tarjetas prepago' },
  'Catalogue & Commandes Boutique': { ar: 'الكتالوج وطلبات المتجر', en: 'Catalog & Store Orders', es: 'Catálogo y Pedidos de tienda' },
  'Publicités, Sponsors & Guide Formats': { ar: 'الإعلانات والرعاة ودليل المقاسات', en: 'Ads, Sponsors & Format Guide', es: 'Anuncios, Patrocinio y Guía de formatos' },
  'Listes Imprimables': { ar: 'القوائم القابلة للطباعة', en: 'Printable Lists', es: 'Listas imprimibles' },
  'Clubs, Salles & Carte Interactive': { ar: 'النوادي والقاعات والخريطة', en: 'Clubs, Gyms & Interactive Map', es: 'Clubes, Salas y Mapa interactivo' },
  'Découverte Carte & Lieux': { ar: 'اكتشاف الخريطة والأماكن', en: 'Map Discovery & Places', es: 'Descubrimiento de mapa y lugares' },
  'Jours Fériés DZ & Calendrier': { ar: 'العطل الرسمية والتقويم', en: 'DZ Holidays & Calendar', es: 'Festivos DZ y Calendario' },
  'Feedbacks & Avis Membres': { ar: 'الآراء وملاحظات الأعضاء', en: 'Member Feedback & Reviews', es: 'Opiniones y Reseñas' },
  'Notifications & Rappels Intelligents': { ar: 'الإشعارات والتذكيرات الذكية', en: 'Notifications & Smart Reminders', es: 'Notificaciones y Recordatorios' },
  'Profil, Rôles & Connexion Cloud': { ar: 'الملف والأدوار والاتصال السحابي', en: 'Profile, Roles & Cloud Sign-In', es: 'Perfil, Roles y Conexión Nube' },
  'Paramètres, Hors-Ligne & Sauvegardes': { ar: 'الإعدادات والنسخ الاحتياطي', en: 'Settings, Offline & Backups', es: 'Ajustes, Offline y Copias' },
  'Labo Innovation (16 expériences v1)': { ar: 'مختبر الابتكار (16 تجربة)', en: 'Innovation Lab (16 v1 experiences)', es: 'Lab de Innovación (16 experiencias v1)' },
  'Labo Futur v2 (4 premières mondiales)': { ar: 'مختبر المستقبل v2 (4 ابتكارات عالمية)', en: 'Future Lab v2 (4 world-firsts)', es: 'Lab Futuro v2 (4 primicias mundiales)' },
  'Tarif Équitable Dynamique (Anti-surge)': { ar: 'التسعيرة العادلة الديناميكية', en: 'Dynamic Fair Pricing', es: 'Tarifa Equitativa Dinámica' },
  'Symphonie Sonore du Club (Audio Live)': { ar: 'سيمفونية النادي الصوتية', en: 'Club Sound Symphony (Live Audio)', es: 'Sinfonía Sonora del Club' },
  'Raccourcis, Palette Ctrl+K & Kibo 3D': { ar: 'الاختصارات والبحث السريع وKibo', en: 'Shortcuts, Ctrl+K & Kibo 3D', es: 'Atajos, Paleta Ctrl+K y Kibo 3D' },

  // --- Titles / Placeholders / Aria ---
  'Recherche rapide (Ctrl+K)': { ar: 'بحث سريع (Ctrl+K)', en: 'Quick search (Ctrl+K)', es: 'Búsqueda rápida (Ctrl+K)' },
  'Tutoriel complet de toutes les fonctionnalités': { ar: 'الدليل الكامل لجميع الميزات', en: 'Full tutorial of all features', es: 'Tutorial completo de todas las funciones' },
  'Pass QR tourniquet plein écran': { ar: 'رمز QR بملء الشاشة', en: 'Fullscreen turnstile QR pass', es: 'Pase QR pantalla completa' },
  'Confidentialité & Loi 18-07': { ar: 'الخصوصية وحماية البيانات', en: 'Privacy & Data Protection', es: 'Privacidad y Protección de datos' },
  'Fermer la fenêtre': { ar: 'إغلاق النافذة', en: 'Close dialog', es: 'Cerrar ventana' },
  'Ouvrir le menu': { ar: 'فتح القائمة', en: 'Open menu', es: 'Abrir menú' },
  'Rechercher un tutoriel (ex: caisse, QR, troc, fantôme, tournoi…)': {
    ar: 'ابحث عن دليل (مثل: الصندوق، QR، المقايضة، البطولة...)',
    en: 'Search a tutorial (e.g. cash, QR, barter, ghost, tournament…)',
    es: 'Buscar un tutorial (ej: caja, QR, trueque, fantasma, torneo…)',
  },
  'Rechercher une offre, un coach, un club...': {
    ar: 'ابحث عن عرض أو مدرب أو نادي...',
    en: 'Search an offer, coach, or club…',
    es: 'Buscar una oferta, entrenador o club…',
  },
  'Actions rapides': { ar: 'إجراءات سريعة', en: 'Quick actions', es: 'Acciones rápidas' },
  'Démarrage rapide': { ar: 'بداية سريعة', en: 'Quick start', es: 'Inicio rápido' },
};

/**
 * Pattern-based translator for live dynamic strings (counts, prices, timers, statuses).
 */
export function translatePattern(raw: string, locale: Locale): string | null {
  if (locale === 'fr') return null;

  let m: RegExpMatchArray | null;

  // "Stock : 15"
  if ((m = raw.match(/^Stock\s*:\s*(\d+)$/i))) {
    return locale === 'ar'
      ? `المخزون: ${m[1]}`
      : locale === 'zh'
      ? `库存：${m[1]}`
      : `Stock: ${m[1]}`;
  }

  // "Expire dans 4h · Voyage"
  if ((m = raw.match(/^Expire dans (\d+)h(?:\s*·\s*(.+))?$/i))) {
    const hours = m[1];
    const extra = m[2] ? ` · ${m[2]}` : '';
    return locale === 'ar'
      ? `ينتهي خلال ${hours} س${extra}`
      : locale === 'zh'
      ? `${hours} 小时后过期${extra}`
      : locale === 'en'
      ? `Expires in ${hours}h${extra}`
      : `Caduca en ${hours}h${extra}`;
  }

  // "N / M modules maîtrisés"
  if ((m = raw.match(/^(\d+)\s*\/\s*(\d+)\s*modules maîtrisés$/i))) {
    return locale === 'ar'
      ? `${m[1]} / ${m[2]} وحدة مُتقَنة`
      : locale === 'zh'
      ? `已掌握 ${m[1]} / ${m[2]} 个模块`
      : locale === 'en'
      ? `${m[1]} / ${m[2]} modules mastered`
      : `${m[1]} / ${m[2]} módulos dominados`;
  }

  // "N min · X/Y étapes"
  if ((m = raw.match(/^(\d+)\s*min\s*·\s*(\d+)\/(\d+)\s*étapes$/i))) {
    return locale === 'ar'
      ? `${m[1]} د · ${m[2]}/${m[3]} خطوات`
      : locale === 'zh'
      ? `${m[1]} 分钟 · ${m[2]}/${m[3]} 步`
      : locale === 'en'
      ? `${m[1]} min · ${m[2]}/${m[3]} steps`
      : `${m[1]} min · ${m[2]}/${m[3]} pasos`;
  }

  // "N en attente"
  if ((m = raw.match(/^(\d+)\s*en attente$/i))) {
    return locale === 'ar'
      ? `${m[1]} قيد الانتظار`
      : locale === 'zh'
      ? `${m[1]} 项待处理`
      : locale === 'en'
      ? `${m[1]} pending`
      : `${m[1]} pendiente(s)`;
  }

  // "Hors-ligne · N"
  if ((m = raw.match(/^Hors-ligne\s*·\s*(\d+)$/i))) {
    return locale === 'ar'
      ? `غير متصل · ${m[1]}`
      : locale === 'zh'
      ? `离线 · ${m[1]}`
      : locale === 'en'
      ? `Offline · ${m[1]}`
      : `Offline · ${m[1]}`;
  }

  // "N votes"
  if ((m = raw.match(/^(\d+)\s*votes?$/i))) {
    return locale === 'ar'
      ? `${m[1]} صوت`
      : locale === 'zh'
      ? `${m[1]} 票`
      : locale === 'en'
      ? `${m[1]} votes`
      : `${m[1]} votos`;
  }

  // "Synergie N%"
  if ((m = raw.match(/^Synergie\s*(\d+)%$/i))) {
    return locale === 'ar'
      ? `تآزر ${m[1]}%`
      : locale === 'zh'
      ? `协同度 ${m[1]}%`
      : locale === 'en'
      ? `Synergy ${m[1]}%`
      : `Sinergia ${m[1]}%`;
  }

  // "N relevés"
  if ((m = raw.match(/^(\d+)\s*relevés?$/i))) {
    return locale === 'ar'
      ? `${m[1]} قياس`
      : locale === 'zh'
      ? `${m[1]} 条记录`
      : locale === 'en'
      ? `${m[1]} check-ins`
      : `${m[1]} registros`;
  }

  // "N × article"
  if ((m = raw.match(/^(\d+)\s*×\s*article$/i))) {
    return locale === 'ar'
      ? `${m[1]} × عنصر`
      : locale === 'zh'
      ? `${m[1]} × 商品`
      : locale === 'en'
      ? `${m[1]} × item`
      : `${m[1]} × artículo`;
  }

  // "Étape N / M"
  if ((m = raw.match(/^Étape\s*(\d+)\s*\/\s*(\d+)$/i))) {
    return locale === 'ar'
      ? `الخطوة ${m[1]} / ${m[2]}`
      : locale === 'zh'
      ? `步骤 ${m[1]} / ${m[2]}`
      : locale === 'en'
      ? `Step ${m[1]} / ${m[2]}`
      : `Paso ${m[1]} / ${m[2]}`;
  }

  // "N unité(s) restante(s)"
  if ((m = raw.match(/^(\d+)\s*unité\(s\)\s*restante\(s\)$/i))) {
    return locale === 'ar'
      ? `${m[1]} وحدة متبقية`
      : locale === 'zh'
      ? `剩余 ${m[1]} 件`
      : locale === 'en'
      ? `${m[1]} unit(s) left`
      : `${m[1]} unidad(es) disponible(s)`;
  }

  // "Verser Ns à la banque"
  if ((m = raw.match(/^Verser\s*(\d+)s\s*à la banque$/i))) {
    return locale === 'ar'
      ? `إيداع ${m[1]} ث في البنك`
      : locale === 'zh'
      ? `存入 ${m[1]} 秒呼吸`
      : locale === 'en'
      ? `Bank ${m[1]}s of breath`
      : `Depositar ${m[1]}s`;
  }

  // "Reçu REC-..."
  if ((m = raw.match(/^Reçu\s+(.+)$/))) {
    return locale === 'ar'
      ? `إيصال ${m[1]}`
      : locale === 'zh'
      ? `收据 ${m[1]}`
      : locale === 'en'
      ? `Receipt ${m[1]}`
      : `Recibo ${m[1]}`;
  }

  // "Supprimer <name> ?" or "Supprimer <name>"
  if ((m = raw.match(/^Supprimer\s+(.+?)(\s*\?)?$/))) {
    const q = m[2] ? (locale === 'ar' ? '؟' : locale === 'zh' ? '？' : ' ?') : '';
    return locale === 'ar'
      ? `حذف ${m[1]}${q}`
      : locale === 'zh'
      ? `删除 ${m[1]}${q}`
      : locale === 'en'
      ? `Delete ${m[1]}${m[2] ? '?' : ''}`
      : `Eliminar ${m[1]}${m[2] ? ' ?' : ''}`;
  }

  // "Modifier <name>"
  if ((m = raw.match(/^Modifier\s+(.+)$/))) {
    return locale === 'ar'
      ? `تعديل ${m[1]}`
      : locale === 'zh'
      ? `编辑 ${m[1]}`
      : locale === 'en'
      ? `Edit ${m[1]}`
      : `Editar ${m[1]}`;
  }

  // "Localiser <name>"
  if ((m = raw.match(/^Localiser\s+(.+)$/))) {
    return locale === 'ar'
      ? `تحديد موقع ${m[1]}`
      : locale === 'zh'
      ? `定位 ${m[1]}`
      : locale === 'en'
      ? `Locate ${m[1]}`
      : `Ubicar ${m[1]}`;
  }

  // "Résultat · <round>"
  if ((m = raw.match(/^Résultat\s*·\s*(.+)$/))) {
    return locale === 'ar'
      ? `النتيجة · ${m[1]}`
      : locale === 'zh'
      ? `结果 · ${m[1]}`
      : locale === 'en'
      ? `Result · ${m[1]}`
      : `Resultado · ${m[1]}`;
  }

  // "Bravo X, objectif presque atteint"
  if ((m = raw.match(/^Bravo\s+([^,]+),\s*objectif presque atteint$/))) {
    return locale === 'ar'
      ? `أحسنت يا ${m[1]}، اقتربت من هدفك`
      : locale === 'zh'
      ? `干得好 ${m[1]}，目标即将达成`
      : locale === 'en'
      ? `Great job ${m[1]}, goal almost reached`
      : `¡Bravo ${m[1]}!, objetivo casi cumplido`;
  }

  // "N séance(s) réservée(s) cette semaine · X% d’assiduité"
  if ((m = raw.match(/^(\d+)\s*séances?\s*réservées?\s*cette semaine\s*·\s*(\d+)%\s*d[’']assiduité$/))) {
    return locale === 'ar'
      ? `${m[1]} حصص محجوزة هذا الأسبوع · ${m[2]}% مواظبة`
      : locale === 'zh'
      ? `本周已预约 ${m[1]} 节课 · 出勤率 ${m[2]}%`
      : locale === 'en'
      ? `${m[1]} session(s) booked this week · ${m[2]}% attendance`
      : `${m[1]} sesión(es) reservada(s) esta semana · ${m[2]}% asistencia`;
  }

  // "Catalogue (N)" / "Commandes (N)" / "Toutes (N)" / "Mes créations (N)"
  if ((m = raw.match(/^(Catalogue|Commandes|Toutes|Mes créations|Clubs|Tournois|Membres)\s*\((\d+)\)$/i))) {
    const labelMap: Record<string, TranslationTriplet> = {
      catalogue: { ar: 'الكتالوج', en: 'Catalog', es: 'Catálogo', zh: '目录商城' },
      commandes: { ar: 'الطلبات', en: 'Orders', es: 'Pedidos', zh: '订单' },
      toutes: { ar: 'الكل', en: 'All', es: 'Todas', zh: '全部' },
      'mes créations': { ar: 'عروضي', en: 'My listings', es: 'Mis ofertas', zh: '我发布的' },
      clubs: { ar: 'الأندية', en: 'Clubs', es: 'Clubes', zh: '俱乐部' },
      tournois: { ar: 'البطولات', en: 'Tournaments', es: 'Torneos', zh: '赛事' },
      membres: { ar: 'الأعضاء', en: 'Members', es: 'Miembros', zh: '会员' },
    };
    const hit = labelMap[m[1].toLowerCase()];
    if (hit) {
      const label = locale === 'zh' ? hit.zh || hit.en : hit[locale];
      return `${label} (${m[2]})`;
    }
  }

  // "Active · N j"
  if ((m = raw.match(/^Active\s*·\s*(\d+)\s*j$/i))) {
    return locale === 'ar'
      ? `نشط · ${m[1]} ي`
      : locale === 'zh'
      ? `生效中 · ${m[1]} 天`
      : locale === 'en'
      ? `Active · ${m[1]} d`
      : `Activo · ${m[1]} d`;
  }

  // "Géolocalisation multi-clubs · N salles actives"
  if ((m = raw.match(/^Géolocalisation multi-clubs\s*·\s*(\d+)\s*salles?\s*actives?$/i))) {
    return locale === 'ar'
      ? `تحديد المواقع متعدد الأندية · ${m[1]} قاعات نشطة`
      : locale === 'zh'
      ? `多俱乐部定位 · ${m[1]} 家活跃场馆`
      : locale === 'en'
      ? `Multi-club geolocation · ${m[1]} active clubs`
      : `Geolocalización multiclub · ${m[1]} clubes activos`;
  }

  // "X km de vous" / "X m de vous"
  if ((m = raw.match(/^(.+?)\s*de vous$/i))) {
    return locale === 'ar'
      ? `${m[1]} منك`
      : locale === 'zh'
      ? `距您 ${m[1]}`
      : locale === 'en'
      ? `${m[1]} away`
      : `a ${m[1]} de ti`;
  }

  // "Affluence : N% (Label)"
  if ((m = raw.match(/^Affluence\s*:\s*(\d+)%\s*\((.+)\)$/i))) {
    const lbl = lookupExact(m[2], locale) || m[2];
    return locale === 'ar'
      ? `الازدحام: ${m[1]}% (${lbl})`
      : locale === 'zh'
      ? `拥挤度：${m[1]}% (${lbl})`
      : locale === 'en'
      ? `Occupancy: ${m[1]}% (${lbl})`
      : `Ocupación: ${m[1]}% (${lbl})`;
  }

  // "À pied : X" / "Voiture : X" / "Début : X"
  if ((m = raw.match(/^À pied\s*:\s*(.+)$/i))) {
    return locale === 'ar'
      ? `مشياً: ${m[1]}`
      : locale === 'zh'
      ? `步行：${m[1]}`
      : locale === 'en'
      ? `Walk: ${m[1]}`
      : `A pie: ${m[1]}`;
  }
  if ((m = raw.match(/^Voiture\s*:\s*(.+)$/i))) {
    return locale === 'ar'
      ? `بالسيارة: ${m[1]}`
      : locale === 'zh'
      ? `驾车：${m[1]}`
      : locale === 'en'
      ? `Drive: ${m[1]}`
      : `En coche: ${m[1]}`;
  }
  if ((m = raw.match(/^Début\s*:\s*(.+)$/i))) {
    return locale === 'ar'
      ? `البداية: ${m[1]}`
      : locale === 'zh'
      ? `开始：${m[1]}`
      : locale === 'en'
      ? `Start: ${m[1]}`
      : `Inicio: ${m[1]}`;
  }

  // "N place(s) dispo" / "N place(s) libre(s)" / "N place(s) restante(s)" / "N place(s)"
  if ((m = raw.match(/^(\d+)\s*places?\s*(dispo|libre|restante)?s?$/i))) {
    const qual = (m[2] || '').toLowerCase();
    const isAvail = qual === 'dispo' || qual === 'libre' || qual === 'restante';
    if (locale === 'ar') return isAvail ? `${m[1]} مكان متاح` : `${m[1]} أماكن`;
    if (locale === 'zh') return isAvail ? `剩余 ${m[1]} 个名额` : `${m[1]} 个名额`;
    if (locale === 'en') return isAvail ? `${m[1]} spot(s) left` : `${m[1]} spot(s)`;
    return isAvail ? `${m[1]} plaza(s) libre(s)` : `${m[1]} plaza(s)`;
  }

  // "N inscrit(s) sur M places"
  if ((m = raw.match(/^(\d+)\s*inscrits?\s*sur\s*(\d+)\s*places?$/i))) {
    if (locale === 'ar') return `${m[1]} مسجّل من ${m[2]} أماكن`;
    if (locale === 'zh') return `已报 ${m[1]} / ${m[2]} 人`;
    if (locale === 'en') return `${m[1]} booked of ${m[2]} spots`;
    return `${m[1]} inscritos de ${m[2]} plazas`;
  }

  // "N jour(s) restant(s)"
  if ((m = raw.match(/^(\d+)\s*jour\(s\)\s*restant\(s\)$/i))) {
    if (locale === 'ar') return `${m[1]} يوم متبقٍ`;
    if (locale === 'zh') return `剩余 ${m[1]} 天`;
    if (locale === 'en') return `${m[1]} day(s) left`;
    return `${m[1]} día(s) restante(s)`;
  }

  // "Durée : N jours"
  if ((m = raw.match(/^Durée\s*:\s*(\d+)\s*jours?$/i))) {
    if (locale === 'ar') return `المدة: ${m[1]} يوم`;
    if (locale === 'zh') return `时长：${m[1]} 天`;
    if (locale === 'en') return `Duration: ${m[1]} days`;
    return `Duración: ${m[1]} días`;
  }

  // "Du X au Y"
  if ((m = raw.match(/^Du\s+(.+?)\s+au\s+(.+)$/i))) {
    if (locale === 'ar') return `من ${m[1]} إلى ${m[2]}`;
    if (locale === 'zh') return `${m[1]} 至 ${m[2]}`;
    if (locale === 'en') return `From ${m[1]} to ${m[2]}`;
    return `Del ${m[1]} al ${m[2]}`;
  }

  // "X espèces · Y prépayé"
  if ((m = raw.match(/^(.+?)\s*espèces\s*·\s*(.+?)\s*prépayé$/i))) {
    if (locale === 'ar') return `${m[1]} نقداً · ${m[2]} مسبق الدفع`;
    if (locale === 'zh') return `现金 ${m[1]} · 储值 ${m[2]}`;
    if (locale === 'en') return `${m[1]} cash · ${m[2]} prepaid`;
    return `${m[1]} efectivo · ${m[2]} prepago`;
  }

  // "N expirent bientôt · M expirés"
  if ((m = raw.match(/^(\d+)\s*expirent bientôt\s*·\s*(\d+)\s*expirés$/i))) {
    if (locale === 'ar') return `${m[1]} ينتهي قريباً · ${m[2]} منتهٍ`;
    if (locale === 'zh') return `${m[1]} 即将到期 · ${m[2]} 已过期`;
    if (locale === 'en') return `${m[1]} expiring soon · ${m[2]} expired`;
    return `${m[1]} por vencer · ${m[2]} vencidos`;
  }

  // "N cartes actives · M tournois"
  if ((m = raw.match(/^(\d+)\s*cartes?\s*actives?\s*·\s*(\d+)\s*tournois?$/i))) {
    if (locale === 'ar') return `${m[1]} بطاقة نشطة · ${m[2]} بطولة`;
    if (locale === 'zh') return `${m[1]} 张有效卡 · ${m[2]} 场赛事`;
    if (locale === 'en') return `${m[1]} active cards · ${m[2]} tournaments`;
    return `${m[1]} tarjetas activas · ${m[2]} torneos`;
  }

  // "N pass extras (X)"
  if ((m = raw.match(/^(\d+)\s*pass extras?\s*\((.+)\)$/i))) {
    if (locale === 'ar') return `${m[1]} تذكرة إضافية (${m[2]})`;
    if (locale === 'zh') return `${m[1]} 次单次票 (${m[2]})`;
    if (locale === 'en') return `${m[1]} extra pass(es) (${m[2]})`;
    return `${m[1]} pase(s) extra (${m[2]})`;
  }

  // "X à pied" / "X en voiture"
  if ((m = raw.match(/^(.+?)\s*à pied$/i))) {
    if (locale === 'ar') return `${m[1]} مشياً`;
    if (locale === 'zh') return `步行 ${m[1]}`;
    if (locale === 'en') return `${m[1]} walk`;
    return `${m[1]} a pie`;
  }
  if ((m = raw.match(/^(.+?)\s*en voiture$/i))) {
    if (locale === 'ar') return `${m[1]} بالسيارة`;
    if (locale === 'zh') return `驾车 ${m[1]}`;
    if (locale === 'en') return `${m[1]} drive`;
    return `${m[1]} en coche`;
  }

  // "Jours fériés : ouvert (X)"
  if ((m = raw.match(/^Jours fériés\s*:\s*ouvert\s*\((.+)\)$/i))) {
    if (locale === 'ar') return `أيام العطل: مفتوح (${m[1]})`;
    if (locale === 'zh') return `节假日：营业 (${m[1]})`;
    if (locale === 'en') return `Holidays: open (${m[1]})`;
    return `Festivos: abierto (${m[1]})`;
  }

  // "Places restantes en temps réel, salle, coach et tarif extra en X."
  if ((m = raw.match(/^Places restantes en temps réel, salle, coach et tarif extra en (.+?)\.?$/i))) {
    if (locale === 'ar') return `الأماكن المتبقية مباشرةً مع القاعة والمدرب والتعرفة بـ ${m[1]}.`;
    if (locale === 'zh') return `实时剩余名额、场地、教练及单次价格（${m[1]}）。`;
    if (locale === 'en') return `Live open spots, room, coach, and drop-in fee in ${m[1]}.`;
    return `Plazas libres en directo, sala, entrenador y tarifa extra en ${m[1]}.`;
  }

  // "Solde disponible : X"
  if ((m = raw.match(/^Solde disponible\s*:\s*(.+)$/i))) {
    if (locale === 'ar') return `الرصيد المتاح: ${m[1]}`;
    if (locale === 'zh') return `可用余额：${m[1]}`;
    if (locale === 'en') return `Available balance: ${m[1]}`;
    return `Saldo disponible: ${m[1]}`;
  }

  // "N club(s)" / "N discipline(s)" / "N annonce(s)" / "N séance(s)" / "N membre(s)" / "N adhérent(s)" / "N offre(s)" / "N tournoi(s)"
  if ((m = raw.match(/^(\d+)\s*(clubs?|disciplines?|annonces?|séances?|membres?|adhérents?|offres?|tournois?|coachs?|groupes?)$/i))) {
    const noun = m[2].toLowerCase();
    const map: Record<string, TranslationTriplet> = {
      club: { ar: 'نادٍ', en: 'club', es: 'club', zh: '家俱乐部' },
      clubs: { ar: 'أندية', en: 'clubs', es: 'clubes', zh: '家俱乐部' },
      discipline: { ar: 'رياضة', en: 'discipline', es: 'disciplina', zh: '个项目' },
      disciplines: { ar: 'رياضات', en: 'disciplines', es: 'disciplinas', zh: '个项目' },
      annonce: { ar: 'إعلان', en: 'ad', es: 'anuncio', zh: '条广告' },
      annonces: { ar: 'إعلانات', en: 'ads', es: 'anuncios', zh: '条广告' },
      séance: { ar: 'حصة', en: 'session', es: 'sesión', zh: '节课' },
      séances: { ar: 'حصص', en: 'sessions', es: 'sesiones', zh: '节课' },
      membre: { ar: 'عضو', en: 'member', es: 'miembro', zh: '名会员' },
      membres: { ar: 'أعضاء', en: 'members', es: 'miembros', zh: '名会员' },
      adhérent: { ar: 'مشترك', en: 'member', es: 'socio', zh: '名会员' },
      adhérents: { ar: 'مشتركين', en: 'members', es: 'socios', zh: '名会员' },
      offre: { ar: 'عرض', en: 'offer', es: 'oferta', zh: '个优惠' },
      offres: { ar: 'عروض', en: 'offers', es: 'ofertas', zh: '个优惠' },
      tournoi: { ar: 'بطولة', en: 'tournament', es: 'torneo', zh: '场赛事' },
      tournois: { ar: 'بطولات', en: 'tournaments', es: 'torneos', zh: '场赛事' },
      coach: { ar: 'مدرب', en: 'coach', es: 'entrenador', zh: '名教练' },
      coachs: { ar: 'مدربون', en: 'coaches', es: 'entrenadores', zh: '名教练' },
      groupe: { ar: 'مجموعة', en: 'group', es: 'grupo', zh: '个小组' },
      groupes: { ar: 'مجموعات', en: 'groups', es: 'grupos', zh: '个小组' },
    };
    const hit = map[noun];
    if (hit) {
      const label = locale === 'zh' ? hit.zh || hit.en : hit[locale];
      return `${m[1]} ${label}`;
    }
  }

  // "N / M" role breadcrumb "Administrateur / Tableau de bord"
  if ((m = raw.match(/^([^/]+?)\s*\/\s*([^/]+?)$/))) {
    const left = m[1].trim();
    const right = m[2].trim();
    const tL = lookupExact(left, locale);
    const tR = lookupExact(right, locale);
    if (tL || tR) {
      return `${tL || left} / ${tR || right}`;
    }
  }

  // "Gérer (N)"
  if ((m = raw.match(/^Gérer\s*\((\d+)\)$/i))) {
    if (locale === 'ar') return `إدارة (${m[1]})`;
    if (locale === 'zh') return `管理 (${m[1]})`;
    if (locale === 'en') return `Manage (${m[1]})`;
    return `Gestionar (${m[1]})`;
  }

  // "Coach X"
  if ((m = raw.match(/^Coach\s+(.+)$/i))) {
    if (locale === 'ar') return `المدرب ${m[1]}`;
    if (locale === 'zh') return `教练 ${m[1]}`;
    if (locale === 'en') return `Coach ${m[1]}`;
    return `Entrenador ${m[1]}`;
  }

  // "N% accompli"
  if ((m = raw.match(/^(\d+)%\s*accompli$/i))) {
    if (locale === 'ar') return `مكتمل ${m[1]}%`;
    if (locale === 'zh') return `已完成 ${m[1]}%`;
    if (locale === 'en') return `${m[1]}% complete`;
    return `${m[1]}% completado`;
  }

  // "Équipe Open N"
  if ((m = raw.match(/^Équipe Open\s+(\d+)$/i))) {
    if (locale === 'ar') return `فريق مفتوح ${m[1]}`;
    if (locale === 'zh') return `公开队伍 ${m[1]}`;
    if (locale === 'en') return `Open Team ${m[1]}`;
    return `Equipo Abierto ${m[1]}`;
  }

  // "Résultat · X"
  if ((m = raw.match(/^Résultat\s*·\s*(.+)$/i))) {
    if (locale === 'ar') return `النتيجة · ${m[1]}`;
    if (locale === 'zh') return `赛果 · ${m[1]}`;
    if (locale === 'en') return `Result · ${m[1]}`;
    return `Resultado · ${m[1]}`;
  }

  // "Modifier X"
  if ((m = raw.match(/^Modifier\s+(.+)$/i)) && m[1].length > 1) {
    if (locale === 'ar') return `تعديل ${m[1]}`;
    if (locale === 'zh') return `编辑 ${m[1]}`;
    if (locale === 'en') return `Edit ${m[1]}`;
    return `Editar ${m[1]}`;
  }

  // "Montant reçu (défaut X)"
  if ((m = raw.match(/^Montant reçu\s*\(défaut\s*(.+?)\)$/i))) {
    if (locale === 'ar') return `المبلغ المستلم (الافتراضي ${m[1]})`;
    if (locale === 'zh') return `实收金额（默认 ${m[1]}）`;
    if (locale === 'en') return `Amount received (default ${m[1]})`;
    return `Importe recibido (por defecto ${m[1]})`;
  }

  // "Jours fériés Algérie : ouvert (X)"
  if ((m = raw.match(/^Jours fériés Algérie\s*:\s*ouvert\s*\((.+)\)$/i))) {
    if (locale === 'ar') return `العطل الرسمية (الجزائر): مفتوح (${m[1]})`;
    if (locale === 'zh') return `节假日：营业 (${m[1]})`;
    if (locale === 'en') return `Public holidays: open (${m[1]})`;
    return `Festivos: abierto (${m[1]})`;
  }

  // "N établissements actifs · Localisation GPS, édition, capacités, horaires et disciplines."
  if ((m = raw.match(/^(\d+)\s*établissements actifs\s*·\s*Localisation GPS, édition, capacités, horaires et disciplines\.?$/i))) {
    if (locale === 'ar') return `${m[1]} منشآت نشطة · تحديد GPS، تعديل، السعات، المواعيد والرياضات.`;
    if (locale === 'zh') return `${m[1]} 家营业场馆 · GPS 定位、编辑、容量、营业时间与运动项目。`;
    if (locale === 'en') return `${m[1]} active clubs · GPS location, editing, capacities, hours, and disciplines.`;
    return `${m[1]} clubes activos · GPS, edición, aforos, horarios y disciplinas.`;
  }

  // "N séance(s) réservée(s) cette semaine · M% d’assiduité"
  if ((m = raw.match(/^(\d+)\s*séances?\s*réservées?\s*cette semaine\s*·\s*(\d+)%\s*d[’']assiduité$/i))) {
    if (locale === 'ar') return `${m[1]} حصص محجوزة هذا الأسبوع · التزام ${m[2]}%`;
    if (locale === 'zh') return `本周已约 ${m[1]} 节课 · 出勤率 ${m[2]}%`;
    if (locale === 'en') return `${m[1]} session(s) booked this week · ${m[2]}% attendance`;
    return `${m[1]} sesión(es) reservada(s) esta semana · ${m[2]}% asistencia`;
  }

  // "Encore N séance(s) pour valider votre objectif hebdomadaire."
  if ((m = raw.match(/^Encore\s+(\d+)\s*séance\(s\)\s*pour valider votre objectif hebdomadaire\.?$/i))) {
    if (locale === 'ar') return `تبقت ${m[1]} حصص لتحقيق هدفك الأسبوعي.`;
    if (locale === 'zh') return `还需 ${m[1]} 节课即可完成本周目标。`;
    if (locale === 'en') return `${m[1]} more session(s) to reach your weekly goal.`;
    return `${m[1]} sesión(es) más para completar tu objetivo semanal.`;
  }

  // "Club présélectionné : X. Complétez votre dossier d’inscription."
  if ((m = raw.match(/^Club présélectionné\s*:\s*(.+?)\.\s*Complétez votre dossier d[’']inscription\.?$/i))) {
    if (locale === 'ar') return `تم اختيار النادي: ${m[1]}. أكمل ملف تسجيلك.`;
    if (locale === 'zh') return `已预选俱乐部：${m[1]}。请完善您的报名资料。`;
    if (locale === 'en') return `Preselected club: ${m[1]}. Complete your registration form.`;
    return `Club preseleccionado: ${m[1]}. Completa tu ficha de inscripción.`;
  }

  // "N créneaux"
  if ((m = raw.match(/^(\d+)\s*créneaux?$/i))) {
    if (locale === 'ar') return `${m[1]} حصص`;
    if (locale === 'zh') return `${m[1]} 个时段`;
    if (locale === 'en') return `${m[1]} slot(s)`;
    return `${m[1]} turno(s)`;
  }

  // "Étape X / Y"
  if ((m = raw.match(/^Étape\s+(\d+)\s*\/\s*(\d+)$/i))) {
    if (locale === 'ar') return `الخطوة ${m[1]} / ${m[2]}`;
    if (locale === 'zh') return `第 ${m[1]} / ${m[2]} 步`;
    if (locale === 'en') return `Step ${m[1]} / ${m[2]}`;
    return `Paso ${m[1]} / ${m[2]}`;
  }

  // "Statut : X"
  if ((m = raw.match(/^Statut\s*:\s*(.+)$/i))) {
    const val = lookupExact(m[1].trim(), locale) || m[1].trim();
    if (locale === 'ar') return `الحالة: ${val}`;
    if (locale === 'zh') return `状态：${val}`;
    if (locale === 'en') return `Status: ${val}`;
    return `Estado: ${val}`;
  }

  // "Validé par X"
  if ((m = raw.match(/^Validé par\s+(.+)$/i))) {
    if (locale === 'ar') return `تم التحقق بواسطة ${m[1]}`;
    if (locale === 'zh') return `由 ${m[1]} 验证`;
    if (locale === 'en') return `Validated by ${m[1]}`;
    return `Validado por ${m[1]}`;
  }

  // "Solde carte prépayée faible · X"
  if ((m = raw.match(/^Solde carte prépayée faible\s*·\s*(.+)$/i))) {
    if (locale === 'ar') return `رصيد البطاقة منخفض · ${m[1]}`;
    if (locale === 'zh') return `储值卡余额不足 · ${m[1]}`;
    if (locale === 'en') return `Low prepaid balance · ${m[1]}`;
    return `Saldo prepago bajo · ${m[1]}`;
  }

  // "+N W · Défi collectif"
  if ((m = raw.match(/^\+?(\d+)\s*W\s*·\s*Défi collectif$/i))) {
    if (locale === 'ar') return `+${m[1]} واط · تحدٍ جماعي`;
    if (locale === 'zh') return `+${m[1]} W · 团队挑战`;
    if (locale === 'en') return `+${m[1]} W · Team challenge`;
    return `+${m[1]} W · Reto colectivo`;
  }

  // "Date souhaitée : X"
  if ((m = raw.match(/^Date souhaitée\s*:\s*(.+)$/i))) {
    if (locale === 'ar') return `التاريخ المطلوب: ${m[1]}`;
    if (locale === 'zh') return `期望日期：${m[1]}`;
    if (locale === 'en') return `Preferred date: ${m[1]}`;
    return `Fecha deseada: ${m[1]}`;
  }

  // "Réponse direction : X"
  if ((m = raw.match(/^Réponse direction\s*:\s*(.+)$/i))) {
    if (locale === 'ar') return `رد الإدارة: ${m[1]}`;
    if (locale === 'zh') return `管理层回复：${m[1]}`;
    if (locale === 'en') return `Management reply: ${m[1]}`;
    return `Respuesta dirección: ${m[1]}`;
  }

  // "Départage : X"
  if ((m = raw.match(/^Départage\s*:\s*(.+)$/i))) {
    if (locale === 'ar') return `كسر التعادل: ${m[1]}`;
    if (locale === 'zh') return `平分决胜：${m[1]}`;
    if (locale === 'en') return `Tiebreaker: ${m[1]}`;
    return `Desempate: ${m[1]}`;
  }

  // "Têtes de série : X"
  if ((m = raw.match(/^Têtes de série\s*:\s*(.+)$/i))) {
    if (locale === 'ar') return `المصنّفون الأوائل: ${m[1]}`;
    if (locale === 'zh') return `种子选手：${m[1]}`;
    if (locale === 'en') return `Seeds: ${m[1]}`;
    return `Cabezas de serie: ${m[1]}`;
  }

  // "N résultats trouvés"
  if ((m = raw.match(/^(\d+)\s*résultats?\s*trouvés?$/i))) {
    if (locale === 'ar') return `${m[1]} نتيجة`;
    if (locale === 'zh') return `找到 ${m[1]} 条结果`;
    if (locale === 'en') return `${m[1]} result(s) found`;
    return `${m[1]} resultado(s) encontrado(s)`;
  }

  // "N actives" / "N objets" / "N signe(s)" / "Code casier : #XXXX"
  if ((m = raw.match(/^(\d+)\s*actives?$/i))) {
    if (locale === 'ar') return `${m[1]} نشطة`;
    if (locale === 'zh') return `${m[1]} 个活跃`;
    if (locale === 'en') return `${m[1]} active`;
    return `${m[1]} activas`;
  }
  if ((m = raw.match(/^(\d+)\s*objets?$/i))) {
    if (locale === 'ar') return `${m[1]} أغراض`;
    if (locale === 'zh') return `${m[1]} 件物品`;
    if (locale === 'en') return `${m[1]} items`;
    return `${m[1]} objetos`;
  }
  if ((m = raw.match(/^(\d+)\s*signe\(s\)$/i))) {
    if (locale === 'ar') return `${m[1]} إشارة`;
    if (locale === 'zh') return `${m[1]} 次示意`;
    if (locale === 'en') return `${m[1]} ping(s)`;
    return `${m[1]} señal(es)`;
  }
  if ((m = raw.match(/^Code casier\s*:\s*(#\d+)$/i))) {
    if (locale === 'ar') return `رمز الخزانة: ${m[1]}`;
    if (locale === 'zh') return `储物柜码：${m[1]}`;
    if (locale === 'en') return `Locker code: ${m[1]}`;
    return `Código taquilla: ${m[1]}`;
  }

  // "À jour (N j)"
  if ((m = raw.match(/^À jour\s*\((\d+)\s*j\)$/i))) {
    if (locale === 'ar') return `محدّث (${m[1]} ي)`;
    if (locale === 'zh') return `已更新（${m[1]} 天前）`;
    if (locale === 'en') return `Up to date (${m[1]} d)`;
    return `Al día (${m[1]} d)`;
  }

  // "Retards mensuels (>N j)"
  if ((m = raw.match(/^Retards mensuels\s*\(>\s*(\d+)\s*j\)$/i))) {
    if (locale === 'ar') return `تأخرات شهرية (>${m[1]} ي)`;
    if (locale === 'zh') return `月度逾期（>${m[1]} 天）`;
    if (locale === 'en') return `Monthly overdue (>${m[1]} d)`;
    return `Retrasos mensuales (>${m[1]} d)`;
  }

  // "Tarif/h (X)" or "Tarif (X)"
  if ((m = raw.match(/^Tarif(\/h)?\s*\(([^)]+)\)$/i))) {
    const perH = m[1] ? '/h' : '';
    if (locale === 'ar') return `${perH ? 'السعر/س' : 'السعر'} (${m[2]})`;
    if (locale === 'zh') return `${perH ? '时薪' : '价格'}（${m[2]}）`;
    if (locale === 'en') return `Rate${perH} (${m[2]})`;
    return `Tarifa${perH} (${m[2]})`;
  }

  // "≤ N km"
  if ((m = raw.match(/^≤\s*(\d+)\s*km$/i))) {
    if (locale === 'ar') return `≤ ${m[1]} كم`;
    if (locale === 'zh') return `≤ ${m[1]} 公里`;
    return `≤ ${m[1]} km`;
  }

  // Generic "<Label> (N)" fallback using dictionary lookup on <Label>
  if ((m = raw.match(/^([^()]{2,60}?)\s*\((\d+)\)$/))) {
    const base = m[1].trim();
    const tr = lookupExact(base, locale);
    if (tr) return `${tr} (${m[2]})`;
  }

  // French Month + Year fallback (e.g. "Décembre 2026")
  if ((m = raw.match(/^(Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)\s+(\d{4})$/i))) {
    const cap = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    const tMonth = lookupExact(cap, locale);
    if (tMonth) return `${tMonth} ${m[2]}`;
  }

  return null;
}

function normalizeLookupKey(text: string): string {
  return text
    .replace(/[\u2019\u2018]/g, "'")
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

let normalizedDictCache: Map<string, TranslationTriplet> | null = null;
let normalizedZhCache: Map<string, string> | null = null;

function ensureNormalizedCaches() {
  if (normalizedDictCache && normalizedZhCache) return;
  normalizedDictCache = new Map<string, TranslationTriplet>();
  for (const dict of [
    COMPLETE_ALL_APP_DICT,
    COMPLETE_ALL_ADMIN_DICT,
    COMPLETE_ALL_PANELS_DICT,
    COMPLETE_ALL_SHARED_DICT,
    COMPLETE_ALL_TAIL_DICT,
    COMPLETE_COVERAGE_DICT,
    COMPLETE_CORE_DICT,
    COMPLETE_WORKSPACE_DICT,
    COMPLETE_FEATURES_DICT,
    COMPLETE_TUTORIAL_PART1_DICT,
    COMPLETE_TUTORIAL_PART2_DICT,
    COMPLETE_LAB_AND_PANELS_DICT,
    COMPLETE_UTILS_PART1_DICT,
    COMPLETE_UTILS_PART2_DICT,
    FUTURE_V5_DICT,
    FUTURE_V4_DICT,
    PHRASE_DICT,
    EXTRA_PHRASE_DICT,
    DEEP_PHRASE_DICT,
    CARDS_AND_DATA_DICT,
    PLATFORM_DICT,
  ]) {
    for (const [k, v] of Object.entries(dict)) {
      const nk = normalizeLookupKey(k);
      if (!normalizedDictCache.has(nk)) normalizedDictCache.set(nk, v);
    }
  }
  normalizedZhCache = new Map<string, string>();
  for (const dict of [ZH_PHRASE_DICT, ZH_EXTENDED_DICT]) {
    for (const [k, v] of Object.entries(dict)) {
      const nk = normalizeLookupKey(k);
      if (!normalizedZhCache.has(nk)) normalizedZhCache.set(nk, v);
    }
  }
}

function lookupExact(text: string, locale: Locale): string | null {
  if (locale === 'fr') return null;
  if (locale === 'zh') {
    const zh = ZH_PHRASE_DICT[text] || ZH_EXTENDED_DICT[text];
    if (zh) return zh;
  }
  const hit =
    COMPLETE_ALL_APP_DICT[text] ||
    COMPLETE_ALL_ADMIN_DICT[text] ||
    COMPLETE_ALL_PANELS_DICT[text] ||
    COMPLETE_ALL_SHARED_DICT[text] ||
    COMPLETE_ALL_TAIL_DICT[text] ||
    COMPLETE_COVERAGE_DICT[text] ||
    COMPLETE_CORE_DICT[text] ||
    COMPLETE_WORKSPACE_DICT[text] ||
    COMPLETE_FEATURES_DICT[text] ||
    COMPLETE_TUTORIAL_PART1_DICT[text] ||
    COMPLETE_TUTORIAL_PART2_DICT[text] ||
    COMPLETE_LAB_AND_PANELS_DICT[text] ||
    COMPLETE_UTILS_PART1_DICT[text] ||
    COMPLETE_UTILS_PART2_DICT[text] ||
    FUTURE_V5_DICT[text] ||
    FUTURE_V4_DICT[text] ||
    PLATFORM_DICT[text] ||
    CARDS_AND_DATA_DICT[text] ||
    PHRASE_DICT[text] ||
    EXTRA_PHRASE_DICT[text] ||
    DEEP_PHRASE_DICT[text];
  if (hit) {
    const val = locale === 'zh' ? hit.zh : hit[locale];
    if (val) return val;
  }

  // Fallback: apostrophe/whitespace/case-normalized lookup
  ensureNormalizedCaches();
  const nk = normalizeLookupKey(text);
  if (locale === 'zh') {
    const zhNorm = normalizedZhCache!.get(nk);
    if (zhNorm) return zhNorm;
  }
  const normHit = normalizedDictCache!.get(nk);
  if (!normHit) return null;
  const val = locale === 'zh' ? normHit.zh : normHit[locale];
  if (!val) return null;
  // Preserve ALL-CAPS styling for Latin locales
  if ((locale === 'en' || locale === 'es') && text.length > 2 && text === text.toUpperCase() && /[A-ZÀ-ÖØ-Þ]/.test(text)) {
    return val.toUpperCase();
  }
  return val;
}

export function translateText(input: string, locale: Locale): string {
  if (locale === 'fr' || !input) return input;
  const trimmed = input.trim();
  if (!trimmed) return input;

  const exact = lookupExact(trimmed, locale);
  if (exact) {
    return input.replace(trimmed, exact);
  }

  const pattern = translatePattern(trimmed, locale);
  if (pattern) {
    return input.replace(trimmed, pattern);
  }

  // Composite separator fallback: translate each known segment independently
  for (const sep of [' · ', ' | ', ' — ', ' - ']) {
    if (trimmed.includes(sep)) {
      const parts = trimmed.split(sep);
      let changed = false;
      const translatedParts = parts.map((p) => {
        const tp = p.trim();
        const hit = lookupExact(tp, locale) || translatePattern(tp, locale);
        if (hit) {
          changed = true;
          return hit;
        }
        return p;
      });
      if (changed) {
        return input.replace(trimmed, translatedParts.join(sep));
      }
    }
  }

  return input;
}
