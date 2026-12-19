import type { Locale, TranslationTriplet } from './types';
import { EXTRA_PHRASE_DICT } from './extraDictionaries';

/**
 * Exhaustive exact phrase dictionary mapping PulseClub French source copy
 * to Arabic (ar), English (en), and Spanish (es).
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
      : locale === 'en'
      ? `Stock: ${m[1]}`
      : `Stock: ${m[1]}`;
  }

  // "Expire dans 4h · Voyage"
  if ((m = raw.match(/^Expire dans (\d+)h(?:\s*·\s*(.+))?$/i))) {
    const hours = m[1];
    const extra = m[2] ? ` · ${m[2]}` : '';
    return locale === 'ar'
      ? `ينتهي خلال ${hours} س${extra}`
      : locale === 'en'
      ? `Expires in ${hours}h${extra}`
      : `Caduca en ${hours}h${extra}`;
  }

  // "N / M modules maîtrisés"
  if ((m = raw.match(/^(\d+)\s*\/\s*(\d+)\s*modules maîtrisés$/i))) {
    return locale === 'ar'
      ? `${m[1]} / ${m[2]} وحدة مُتقَنة`
      : locale === 'en'
      ? `${m[1]} / ${m[2]} modules mastered`
      : `${m[1]} / ${m[2]} módulos dominados`;
  }

  // "N min · X/Y étapes"
  if ((m = raw.match(/^(\d+)\s*min\s*·\s*(\d+)\/(\d+)\s*étapes$/i))) {
    return locale === 'ar'
      ? `${m[1]} د · ${m[2]}/${m[3]} خطوات`
      : locale === 'en'
      ? `${m[1]} min · ${m[2]}/${m[3]} steps`
      : `${m[1]} min · ${m[2]}/${m[3]} pasos`;
  }

  // "N en attente"
  if ((m = raw.match(/^(\d+)\s*en attente$/i))) {
    return locale === 'ar'
      ? `${m[1]} قيد الانتظار`
      : locale === 'en'
      ? `${m[1]} pending`
      : `${m[1]} pendiente(s)`;
  }

  // "Hors-ligne · N"
  if ((m = raw.match(/^Hors-ligne\s*·\s*(\d+)$/i))) {
    return locale === 'ar'
      ? `غير متصل · ${m[1]}`
      : locale === 'en'
      ? `Offline · ${m[1]}`
      : `Offline · ${m[1]}`;
  }

  // "N votes"
  if ((m = raw.match(/^(\d+)\s*votes?$/i))) {
    return locale === 'ar'
      ? `${m[1]} صوت`
      : locale === 'en'
      ? `${m[1]} votes`
      : `${m[1]} votos`;
  }

  // "Synergie N%"
  if ((m = raw.match(/^Synergie\s*(\d+)%$/i))) {
    return locale === 'ar'
      ? `تآزر ${m[1]}%`
      : locale === 'en'
      ? `Synergy ${m[1]}%`
      : `Sinergia ${m[1]}%`;
  }

  // "N relevés"
  if ((m = raw.match(/^(\d+)\s*relevés?$/i))) {
    return locale === 'ar'
      ? `${m[1]} قياس`
      : locale === 'en'
      ? `${m[1]} check-ins`
      : `${m[1]} registros`;
  }

  // "N × article"
  if ((m = raw.match(/^(\d+)\s*×\s*article$/i))) {
    return locale === 'ar'
      ? `${m[1]} × عنصر`
      : locale === 'en'
      ? `${m[1]} × item`
      : `${m[1]} × artículo`;
  }

  // "Étape N / M"
  if ((m = raw.match(/^Étape\s*(\d+)\s*\/\s*(\d+)$/i))) {
    return locale === 'ar'
      ? `الخطوة ${m[1]} / ${m[2]}`
      : locale === 'en'
      ? `Step ${m[1]} / ${m[2]}`
      : `Paso ${m[1]} / ${m[2]}`;
  }

  // "N unité(s) restante(s)"
  if ((m = raw.match(/^(\d+)\s*unité\(s\)\s*restante\(s\)$/i))) {
    return locale === 'ar'
      ? `${m[1]} وحدة متبقية`
      : locale === 'en'
      ? `${m[1]} unit(s) left`
      : `${m[1]} unidad(es) disponible(s)`;
  }

  // "Verser Ns à la banque"
  if ((m = raw.match(/^Verser\s*(\d+)s\s*à la banque$/i))) {
    return locale === 'ar'
      ? `إيداع ${m[1]} ث في البنك`
      : locale === 'en'
      ? `Bank ${m[1]}s of breath`
      : `Depositar ${m[1]}s`;
  }

  // "Reçu REC-..."
  if ((m = raw.match(/^Reçu\s+(.+)$/))) {
    return locale === 'ar'
      ? `إيصال ${m[1]}`
      : locale === 'en'
      ? `Receipt ${m[1]}`
      : `Recibo ${m[1]}`;
  }

  // "Supprimer <name> ?" or "Supprimer <name>"
  if ((m = raw.match(/^Supprimer\s+(.+?)(\s*\?)?$/))) {
    const q = m[2] ? (locale === 'ar' ? '؟' : ' ?') : '';
    return locale === 'ar'
      ? `حذف ${m[1]}${q}`
      : locale === 'en'
      ? `Delete ${m[1]}${m[2] ? '?' : ''}`
      : `Eliminar ${m[1]}${m[2] ? ' ?' : ''}`;
  }

  // "Modifier <name>"
  if ((m = raw.match(/^Modifier\s+(.+)$/))) {
    return locale === 'ar'
      ? `تعديل ${m[1]}`
      : locale === 'en'
      ? `Edit ${m[1]}`
      : `Editar ${m[1]}`;
  }

  // "Localiser <name>"
  if ((m = raw.match(/^Localiser\s+(.+)$/))) {
    return locale === 'ar'
      ? `تحديد موقع ${m[1]}`
      : locale === 'en'
      ? `Locate ${m[1]}`
      : `Ubicar ${m[1]}`;
  }

  // "Résultat · <round>"
  if ((m = raw.match(/^Résultat\s*·\s*(.+)$/))) {
    return locale === 'ar'
      ? `النتيجة · ${m[1]}`
      : locale === 'en'
      ? `Result · ${m[1]}`
      : `Resultado · ${m[1]}`;
  }

  // "Bravo X, objectif presque atteint"
  if ((m = raw.match(/^Bravo\s+([^,]+),\s*objectif presque atteint$/))) {
    return locale === 'ar'
      ? `أحسنت يا ${m[1]}، اقتربت من هدفك`
      : locale === 'en'
      ? `Great job ${m[1]}, goal almost reached`
      : `¡Bravo ${m[1]}!, objetivo casi cumplido`;
  }

  // "N séance(s) réservée(s) cette semaine · X% d’assiduité"
  if ((m = raw.match(/^(\d+)\s*séances?\s*réservées?\s*cette semaine\s*·\s*(\d+)%\s*d[’']assiduité$/))) {
    return locale === 'ar'
      ? `${m[1]} حصص محجوزة هذا الأسبوع · ${m[2]}% مواظبة`
      : locale === 'en'
      ? `${m[1]} session(s) booked this week · ${m[2]}% attendance`
      : `${m[1]} sesión(es) reservada(s) esta semana · ${m[2]}% asistencia`;
  }

  // "N / M" role breadcrumb "Administrateur / Tableau de bord"
  if ((m = raw.match(/^([^/]+?)\s*\/\s*([^/]+?)$/))) {
    const left = m[1].trim();
    const right = m[2].trim();
    const tL = PHRASE_DICT[left]?.[locale] || EXTRA_PHRASE_DICT[left]?.[locale];
    const tR = PHRASE_DICT[right]?.[locale] || EXTRA_PHRASE_DICT[right]?.[locale];
    if (tL || tR) {
      return `${tL || left} / ${tR || right}`;
    }
  }

  return null;
}

export function translateText(input: string, locale: Locale): string {
  if (locale === 'fr' || !input) return input;
  const trimmed = input.trim();
  if (!trimmed) return input;

  const exact = PHRASE_DICT[trimmed] || EXTRA_PHRASE_DICT[trimmed];
  if (exact) {
    const out = exact[locale];
    return input.replace(trimmed, out);
  }

  const pattern = translatePattern(trimmed, locale);
  if (pattern) {
    return input.replace(trimmed, pattern);
  }

  return input;
}
