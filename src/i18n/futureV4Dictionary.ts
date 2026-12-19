import type { TranslationTriplet } from './types';

/**
 * 5-language dictionary (FR source → AR DZ RTL, EN, ES, ZH) for all four
 * World-First Lab v4 modules and their interactive tutorials.
 */
export const FUTURE_V4_DICT: Record<string, TranslationTriplet> = {
  // --- Tabs & Hero ---
  'Silence Social': { ar: 'الصمت الاجتماعي', en: 'Silent Beacon', es: 'Silencio Social', zh: '静默社交信标' },
  'Coffre Confiance': { ar: 'خزنة الثقة', en: 'Trust Vault', es: 'Cofre de Confianza', zh: '信任共享柜' },
  'Fenêtre d’Or': { ar: 'النافذة الذهبية', en: 'Golden Window', es: 'Ventana Dorada', zh: '黄金生物窗' },
  Transmission: { ar: 'سلسلة الإرشاد', en: 'Legacy Chain', es: 'Cadena de Legado', zh: '传帮带传承链' },
  '34 expériences inédites & concepts futuristes': {
    ar: '34 تجربة مبتكرة ومفاهيم مستقبلية',
    en: '34 unprecedented experiments & future concepts',
    es: '34 experiencias inéditas y conceptos futuristas',
    zh: '34 项全球首创体验与未来概念',
  },
  'Première mondiale · v4': {
    ar: 'أول ابتكار عالمي · v4',
    en: 'World First · v4',
    es: 'Primicia mundial · v4',
    zh: '全球首创 · v4',
  },

  // --- SilentBeaconPanel ---
  'Balise Silence Social': { ar: 'منارة الصمت الاجتماعي', en: 'Silent Social Beacon', es: 'Baliza Silencio Social', zh: '静默社交信标' },
  'Bulle Zen': { ar: 'فقاعة هدوء', en: 'Zen Bubble', es: 'Burbuja Zen', zh: '专注勿扰' },
  'Concentré — ne pas déranger': { ar: 'تركيز تام — عدم الإزعاج', en: 'Focused — do not disturb', es: 'Concentrado — no molestar', zh: '专注训练 — 请勿打扰' },
  'Cherche spotter': { ar: 'أبحث عن مساعد', en: 'Need a spotter', es: 'Busco spotter', zh: '寻求保护搭档' },
  'Besoin d’un coup de main sécurité': { ar: 'أحتاج مساعدة للأمان', en: 'Need a safety hand', es: 'Necesito ayuda de seguridad', zh: '需要安全保护协助' },
  'Ouvert au duo': { ar: 'متاح لثنائي', en: 'Open to duo', es: 'Abierto a dúo', zh: '欢迎组队' },
  'Partant pour un match ou WOD à deux': { ar: 'مستعد لمباراة أو تمرين ثنائي', en: 'Up for a match or duo WOD', es: 'Listo para partido o WOD en dúo', zh: '乐意双人对打或组队训练' },
  'Prêt à guider': { ar: 'مستعد للإرشاد', en: 'Ready to guide', es: 'Listo para guiar', zh: '乐意指导新手' },
  'Disponible pour conseiller un débutant': { ar: 'متاح لتوجيه مبتدئ', en: 'Available to mentor a beginner', es: 'Disponible para aconsejar a principiantes', zh: '可为初学者提供建议' },
  'Activer ma balise silencieuse': { ar: 'تفعيل منارتي الصامتة', en: 'Activate my silent beacon', es: 'Activar mi baliza silenciosa', zh: '开启我的静默信标' },
  'Radar des balises actives en salle': { ar: 'رادار المنارات النشطة في القاعة', en: 'Active in-club beacon radar', es: 'Radar de balizas activas en sala', zh: '场馆活跃信标雷达' },
  'Bulle protégée': { ar: 'فقاعة محمية', en: 'Protected bubble', es: 'Burbuja protegida', zh: '勿扰保护中' },
  'Signe muet': { ar: 'إشارة صامتة', en: 'Silent ping', es: 'Señal muda', zh: '轻声示意' },
  'Signe envoyé': { ar: 'تم إرسال الإشارة', en: 'Ping sent', es: 'Señal enviada', zh: '已发送示意' },
  'Salle / Zone': { ar: 'القاعة / المنطقة', en: 'Room / Zone', es: 'Sala / Zona', zh: '场地 / 区域' },

  // --- TrustVaultPanel ---
  'Coffre de Prêt Mutuel': { ar: 'خزنة الإعارة المتبادلة', en: 'Mutual Trust Vault', es: 'Cofre de Préstamo Mutuo', zh: '互助信任共享柜' },
  'Indice de confiance': { ar: 'مؤشر الثقة', en: 'Trust score', es: 'Índice de confianza', zh: '信任指数' },
  'Objet à prêter': { ar: 'غرض للإعارة', en: 'Item to lend', es: 'Objeto a prestar', zh: '出借物品' },
  'Déposer dans le coffre': { ar: 'إيداع في الخزنة', en: 'Deposit in vault', es: 'Depositar en el cofre', zh: '存入共享柜' },
  'Équipements disponibles au prêt': { ar: 'معدات متاحة للإعارة', en: 'Gear available to borrow', es: 'Equipamiento disponible para préstamo', zh: '可借用器材' },
  Emprunter: { ar: 'استعارة', en: 'Borrow', es: 'Tomar prestado', zh: '借用' },
  'Marquer rendu': { ar: 'تأكيد الإرجاع', en: 'Mark returned', es: 'Marcar devuelto', zh: '标记归还' },
  Rendu: { ar: 'مُرجَع', en: 'Returned', es: 'Devuelto', zh: '已归还' },
  'Force / Grip': { ar: 'قوة / قبضة', en: 'Strength / Grip', es: 'Fuerza / Agarre', zh: '力量 / 防滑' },
  'Raquette / Balles': { ar: 'مضرب / كرات', en: 'Racket / Balls', es: 'Raqueta / Pelotas', zh: '球拍 / 球' },
  Récupération: { ar: 'استشفاء', en: 'Recovery', es: 'Recuperación', zh: '恢复器材' },
  Accessoire: { ar: 'ملحقات', en: 'Accessory', es: 'Accesorio', zh: '配件' },

  // --- GoldenWindowPanel ---
  'Fenêtre d’Or Circadienne': { ar: 'النافذة الذهبية البيولوجية', en: 'Circadian Golden Window', es: 'Ventana Dorada Circadiana', zh: '昼夜节律黄金窗' },
  Alouette: { ar: 'صباحي', en: 'Morning lark', es: 'Alondra', zh: '早起型' },
  Équilibré: { ar: 'متوازن', en: 'Balanced', es: 'Equilibrado', zh: '均衡型' },
  Hibou: { ar: 'مسائي', en: 'Night owl', es: 'Búho', zh: '夜猫型' },
  'Heure de réveil': { ar: 'وقت الاستيقاظ', en: 'Wake time', es: 'Hora de despertar', zh: '起床时间' },
  'Heure de coucher': { ar: 'وقت النوم', en: 'Bedtime', es: 'Hora de dormir', zh: '入睡时间' },
  'Verrouiller ma fenêtre d’or': { ar: 'تثبيت نافذتي الذهبية', en: 'Lock my golden window', es: 'Fijar mi ventana dorada', zh: '锁定我的黄金时段' },
  'Fenêtre optimale': { ar: 'الفترة المثالية', en: 'Optimal window', es: 'Ventana óptima', zh: '最佳窗口' },
  'Score bio-affluence': { ar: 'توازن الطاقة والازدحام', en: 'Bio-crowd score', es: 'Índice bio-aforo', zh: '能量-客流评分' },
  'Créneau mobilité': { ar: 'وقت المرونة', en: 'Mobility slot', es: 'Franja de movilidad', zh: '柔韧恢复时段' },
  'Courbe biologique 06h–23h': { ar: 'المنحنى البيولوجي 06:00–23:00', en: 'Bio curve 06:00–23:00', es: 'Curva biológica 06h–23h', zh: '06:00–23:00 生物曲线' },
  Énergie: { ar: 'الطاقة', en: 'Energy', es: 'Energía', zh: '能量' },
  Affluence: { ar: 'الازدحام', en: 'Crowd', es: 'Aforo', zh: '客流' },

  // --- LegacyChainPanel ---
  'Chaîne de Transmission': { ar: 'سلسلة نقل الخبرة', en: 'Legacy Mentorship Chain', es: 'Cadena de Transmisión', zh: '传帮带传承链' },
  'Liens créés': { ar: 'روابط منشأة', en: 'Links created', es: 'Vínculos creados', zh: '已建立链接' },
  'Parrains certifiés': { ar: 'مرشدون معتمدون', en: 'Certified mentors', es: 'Padrinos certificados', zh: '认证导师' },
  'Nouveau membre accompagné': { ar: 'العضو الجديد المرافَق', en: 'New member welcomed', es: 'Nuevo miembro acompañado', zh: '新成员姓名' },
  Étape: { ar: 'المرحلة', en: 'Milestone', es: 'Etapa', zh: '里程碑' },
  '1re visite guidée': { ar: 'أول جولة تعريفية', en: '1st guided tour', es: '1.ª visita guiada', zh: '首次参观导览' },
  'Séance duo validée': { ar: 'حصة ثنائية مؤكدة', en: 'Duo session completed', es: 'Sesión dúo validada', zh: '完成双人合练' },
  'Badge transmis': { ar: 'تم نقل الشارة', en: 'Badge passed on', es: 'Insignia transmitida', zh: '徽章已传承' },
  'Souvenir / conseil partagé': { ar: 'نصيحة أو ذكرى مشتركة', en: 'Shared memory / tip', es: 'Consejo / recuerdo compartido', zh: '分享的经验/寄语' },
  'Ajouter à la chaîne': { ar: 'إضافة إلى السلسلة', en: 'Add to the chain', es: 'Añadir a la cadena', zh: '加入传承链' },
  'Arbre des parrainages actifs': { ar: 'شجرة الإرشاد النشطة', en: 'Active mentorship tree', es: 'Árbol de padrinazgos activos', zh: '活跃传帮带关系树' },

  // --- Tutorial Titles v4 ---
  'Balise Silence Social (Nouveau v4)': {
    ar: 'منارة الصمت الاجتماعي (جديد v4)',
    en: 'Silent Social Beacon (New v4)',
    es: 'Baliza Silencio Social (Nuevo v4)',
    zh: '静默社交信标（全新 v4）',
  },
  'Coffre de Prêt Mutuel (Nouveau v4)': {
    ar: 'خزنة الإعارة المتبادلة (جديد v4)',
    en: 'Mutual Trust Vault (New v4)',
    es: 'Cofre de Préstamo Mutuo (Nuevo v4)',
    zh: '互助信任共享柜（全新 v4）',
  },
  'Fenêtre d’Or Circadienne (Nouveau v4)': {
    ar: 'النافذة الذهبية البيولوجية (جديد v4)',
    en: 'Circadian Golden Window (New v4)',
    es: 'Ventana Dorada Circadiana (Nuevo v4)',
    zh: '昼夜节律黄金窗（全新 v4）',
  },
  'Chaîne de Transmission Parrain–Recrue (Nouveau v4)': {
    ar: 'سلسلة نقل الخبرة والإرشاد (جديد v4)',
    en: 'Mentor–Rookie Legacy Chain (New v4)',
    es: 'Cadena Padrino–Novato (Nuevo v4)',
    zh: '老带新传帮带传承链（全新 v4）',
  },
};
