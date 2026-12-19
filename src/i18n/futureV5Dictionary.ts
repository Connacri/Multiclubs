import type { TranslationTriplet } from './types';

/**
 * 5-language dictionary (FR source → AR DZ RTL, EN, ES, ZH) for all four
 * World-First Lab v5 modules and their interactive tutorials.
 */
export const FUTURE_V5_DICT: Record<string, TranslationTriplet> = {
  // --- Tabs & Hero ---
  'Vie du Matériel': { ar: 'عمر المعدات', en: 'Gear Life', es: 'Vida del Equipo', zh: '装备寿命追踪' },
  'Sas Sensoriel': { ar: 'وقفة الاسترخاء الحسي', en: 'Sensory Reset', es: 'Pausa Sensorial', zh: '感官放松驿站' },
  'Radar Frictions': { ar: 'رادار التحسينات', en: 'Friction Radar', es: 'Radar de Fricciones', zh: '场地痛点雷达' },
  'Série avec Grâce': { ar: 'سلسلة مرنة', en: 'Grace Streak', es: 'Racha con Gracia', zh: '宽容连续纪录' },
  '38 expériences inédites & concepts futuristes': {
    ar: '38 تجربة مبتكرة ومفاهيم مستقبلية',
    en: '38 unprecedented experiments & future concepts',
    es: '38 experiencias inéditas y conceptos futuristas',
    zh: '38 项全球首创体验与未来概念',
  },
  'Première mondiale · v5': {
    ar: 'أول ابتكار عالمي · v5',
    en: 'World First · v5',
    es: 'Primicia mundial · v5',
    zh: '全球首创 · v5',
  },

  // --- GearLifePanel ---
  'Vie du Matériel & Re-Sport': { ar: 'عمر المعدات وإعادة التدوير', en: 'Gear Life & Re-Sport', es: 'Vida del Equipo y Re-Sport', zh: '装备寿命与二次循环' },
  'Déchets évités': { ar: 'نفايات تم تفاديها', en: 'Waste saved', es: 'Residuos evitados', zh: '减少废弃' },
  'Équipement à suivre': { ar: 'المعدات المراد متابعتها', en: 'Gear to track', es: 'Equipo a seguir', zh: '追踪装备名称' },
  'Durée cible': { ar: 'العمر المستهدف', en: 'Target sessions', es: 'Sesiones objetivo', zh: '目标使用次数' },
  'Suivre cet équipement': { ar: 'متابعة هذه المعدات', en: 'Track this gear', es: 'Seguir este equipo', zh: '开始追踪' },
  'Jauges d’usure actives': { ar: 'مؤشرات التآكل النشطة', en: 'Active wear gauges', es: 'Indicadores de desgaste activos', zh: '活跃磨损进度' },
  Chaussures: { ar: 'أحذية رياضية', en: 'Shoes', es: 'Zapatillas', zh: '运动鞋' },
  Raquette: { ar: 'مضرب', en: 'Racket', es: 'Raqueta', zh: '球拍' },
  Gants: { ar: 'قفازات', en: 'Gloves', es: 'Guantes', zh: '拳击手套' },
  Balles: { ar: 'كرات', en: 'Balls', es: 'Pelotas', zh: '用球' },
  '+1 séance': { ar: '+1 حصة', en: '+1 session', es: '+1 sesión', zh: '+1 次训练' },
  'Offrir seconde vie': { ar: 'منح حياة ثانية', en: 'Give second life', es: 'Dar segunda vida', zh: '捐赠二次利用' },
  'Seconde vie offerte': { ar: 'تم منح حياة ثانية', en: 'Second life gifted', es: 'Segunda vida donada', zh: '已捐赠循环' },
  'Prêt pour Re-Sport': { ar: 'جاهز لإعادة الاستخدام', en: 'Ready for Re-Sport', es: 'Listo para Re-Sport', zh: '可进入循环计划' },
  Optimal: { ar: 'مثالي', en: 'Optimal', es: 'Óptimo', zh: '状态极佳' },

  // --- SensoryResetPanel ---
  'Sas Sensoriel Post-Séance': { ar: 'وقفة الاسترخاء بعد التمرين', en: 'Post-Workout Sensory Reset', es: 'Pausa Sensorial Post-Entreno', zh: '训后感官放松驿站' },
  Douce: { ar: 'خفيفة', en: 'Light', es: 'Suave', zh: '轻度' },
  Intense: { ar: 'قوية', en: 'Intense', es: 'Intensa', zh: '高强度' },
  Compétition: { ar: 'منافسة', en: 'Competition', es: 'Competición', zh: '竞赛级' },
  Tardive: { ar: 'مسائية متأخرة', en: 'Late night', es: 'Nocturna', zh: '夜间训练' },
  'Durée d’effort': { ar: 'مدة التمرين', en: 'Workout duration', es: 'Duración del esfuerzo', zh: '训练时长' },
  'Hydratation cible': { ar: 'الترطيب المستهدف', en: 'Target hydration', es: 'Hidratación objetivo', zh: '目标补水量' },
  'Sas complétés': { ar: 'الوقفات المكتملة', en: 'Completed resets', es: 'Pausas completadas', zh: '已完成放松' },
  'Chronomètre de décompression': { ar: 'مؤقت الاسترخاء', en: 'Decompression timer', es: 'Temporizador de descompresión', zh: '放松倒计时' },
  'Démarrer 3 min': { ar: 'بدء 3 دقائق', en: 'Start 3 min', es: 'Iniciar 3 min', zh: '开始 3 分钟' },
  'Valider mon retour au calme': { ar: 'تأكيد عودة الهدوء', en: 'Confirm cool-down', es: 'Confirmar vuelta a la calma', zh: '完成放松流程' },

  // --- FrictionRadarPanel ---
  'Radar des Frictions Terrain': { ar: 'رادار تحسينات الميدان', en: 'Floor Friction Radar', es: 'Radar de Fricciones en Sala', zh: '场馆痛点改进雷达' },
  'Micro-amélioration suggérée': { ar: 'اقتراح تحسين بسيط', en: 'Suggested micro-fix', es: 'Micro-mejora sugerida', zh: '改进建议' },
  'Poser une épingle': { ar: 'تثبيت ملاحظة', en: 'Drop a pin', es: 'Poner chincheta', zh: '标记痛点' },
  'Suivi des zones signalées': { ar: 'متابعة المناطق المبلّغ عنها', en: 'Reported zones tracker', es: 'Seguimiento de zonas reportadas', zh: '已标记区域跟进' },
  Signalé: { ar: 'مبلّغ عنه', en: 'Reported', es: 'Reportado', zh: '已反馈' },
  'Pris en charge': { ar: 'قيد المعالجة', en: 'In progress', es: 'En proceso', zh: '处理中' },
  Corrigé: { ar: 'تم الإصلاح', en: 'Fixed', es: 'Corregido', zh: '已修复' },
  'Avancer statut': { ar: 'ترقية الحالة', en: 'Advance status', es: 'Avanzar estado', zh: '推进状态' },
  Tourniquet: { ar: 'بوابة الدخول', en: 'Turnstile', es: 'Torno', zh: '闸机' },
  Vestiaires: { ar: 'غرف تبديل الملابس', en: 'Locker rooms', es: 'Vestuarios', zh: '更衣室' },
  Douches: { ar: 'المرشات', en: 'Showers', es: 'Duchas', zh: '淋浴区' },
  'Rack Haltères': { ar: 'رف الأثقال', en: 'Dumbbell rack', es: 'Rack de mancuernas', zh: '哑铃架' },
  Ventilation: { ar: 'التهوية', en: 'Ventilation', es: 'Ventilación', zh: '通风' },
  'Courts Padel': { ar: 'ملاعب البادل', en: 'Padel courts', es: 'Pistas de pádel', zh: '板网球场' },
  'Fontaine eau': { ar: 'براد المياه', en: 'Water fountain', es: 'Fuente de agua', zh: '饮水机' },
  Parking: { ar: 'موقف السيارات', en: 'Parking', es: 'Aparcamiento', zh: '停车场' },

  // --- GraceStreakPanel ---
  'Série avec Jours de Grâce': { ar: 'سلسلة المواظبة بأيام مرنة', en: 'Grace-Day Consistency Streak', es: 'Racha con Días de Gracia', zh: '宽容日连续纪录' },
  'Série protégée': { ar: 'السلسلة المحمية', en: 'Protected streak', es: 'Racha protegida', zh: '受保护纪录' },
  'Jokers restants': { ar: 'البطاقات المرنة المتبقية', en: 'Grace tokens left', es: 'Comodines restantes', zh: '剩余宽容卡' },
  'Motif d’un jour de grâce': { ar: 'سبب اليوم المرن', en: 'Grace day reason', es: 'Motivo del día de gracia', zh: '使用宽容日原因' },
  'Repos actif': { ar: 'راحة نشطة', en: 'Active rest', es: 'Descanso activo', zh: '积极恢复' },
  Famille: { ar: 'عائلة', en: 'Family', es: 'Familia', zh: '家庭事务' },
  'Séance faite': { ar: 'تم التمرين', en: 'Trained today', es: 'Sesión hecha', zh: '今日已练' },
  'Activer grâce': { ar: 'تفعيل اليوم المرن', en: 'Use grace day', es: 'Activar gracia', zh: '使用宽容卡' },
  'Rythme bienveillant sur 14 jours': { ar: 'إيقاع متوازن خلال 14 يوماً', en: '14-day guilt-free rhythm', es: 'Ritmo amable de 14 días', zh: '14天无焦虑运动节奏' },
  'Séance réalisée': { ar: 'حصة منجزة', en: 'Workout completed', es: 'Sesión realizada', zh: '已完成训练' },
  'Jour de grâce (série préservée)': { ar: 'يوم مرن (السلسلة محفوظة)', en: 'Grace day (streak saved)', es: 'Día de gracia (racha intacta)', zh: '宽容日（纪录保留）' },
  'Repos libre': { ar: 'راحة حرة', en: 'Free rest', es: 'Descanso libre', zh: '自由休息' },

  // --- Tutorial Titles v5 ---
  'Vie du Matériel & Re-Sport (Nouveau v5)': {
    ar: 'عمر المعدات وإعادة التدوير (جديد v5)',
    en: 'Gear Life & Re-Sport (New v5)',
    es: 'Vida del Equipo y Re-Sport (Nuevo v5)',
    zh: '装备寿命与二次循环（全新 v5）',
  },
  'Sas Sensoriel Post-Séance (Nouveau v5)': {
    ar: 'وقفة الاسترخاء بعد التمرين (جديد v5)',
    en: 'Post-Workout Sensory Reset (New v5)',
    es: 'Pausa Sensorial Post-Entreno (Nuevo v5)',
    zh: '训后感官放松驿站（全新 v5）',
  },
  'Radar des Frictions Terrain (Nouveau v5)': {
    ar: 'رادار تحسينات الميدان (جديد v5)',
    en: 'Floor Friction Radar (New v5)',
    es: 'Radar de Fricciones (Nuevo v5)',
    zh: '场馆痛点改进雷达（全新 v5）',
  },
  'Série avec Jours de Grâce (Nouveau v5)': {
    ar: 'سلسلة المواظبة بأيام مرنة (جديد v5)',
    en: 'Grace-Day Streak (New v5)',
    es: 'Racha con Días de Gracia (Nuevo v5)',
    zh: '宽容日连续纪录（全新 v5）',
  },
};
