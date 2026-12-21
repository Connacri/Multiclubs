import type { Locale } from './types';

export type IdeaLifecycleStage = 'received' | 'review' | 'pilot' | 'launched';

export type CoCreationTrackKey = 'strategy' | 'culture' | 'product' | 'story' | 'partners';

export interface QuizQuestion {
  prompt: string;
  options: Array<{
    label: string;
    track: CoCreationTrackKey;
  }>;
}

export interface CoCreationBadgeDef {
  id: 'curious' | 'builder' | 'voice' | 'cloud';
  title: string;
  description: string;
  ruleLabel: string;
}

export interface CoCreationExtrasContent {
  challenge: {
    kicker: string;
    title: string;
    subtitle: string;
    countdownLabel: string;
    daysUnit: string;
    hoursUnit: string;
    cta: string;
    stageLabel: string;
    stages: Record<IdeaLifecycleStage, string>;
    seedStages: Record<string, IdeaLifecycleStage>;
  };
  quiz: {
    chapter: string;
    title: string;
    intro: string;
    stepLabel: string;
    resultKicker: string;
    resultIntro: string;
    chooseTrackBtn: string;
    restartBtn: string;
    questions: QuizQuestion[];
  };
  badges: {
    chapter: string;
    title: string;
    intro: string;
    unlocked: string;
    locked: string;
    progressLabel: string;
    items: CoCreationBadgeDef[];
  };
  charter: {
    chapter: string;
    title: string;
    intro: string;
    items: Array<{ num: string; title: string; text: string }>;
  };
  cloud: {
    liveLabel: string;
    localLabel: string;
    signInHint: string;
    syncedCount: string;
    verifyToVote: string;
    syncError: string;
    syncSuccess: string;
    cloudTag: string;
  };
}

export const CO_CREATION_EXTRAS: Record<Locale, CoCreationExtrasContent> = {
  fr: {
    challenge: {
      kicker: 'Défi trimestriel d’idées · Saison en cours',
      title: 'Imaginer un format sport + culture ouvert à trois générations',
      subtitle:
        'Chaque trimestre, une idée phare proposée par la communauté est retenue pour passer en pilote réel dans un club ou une association partenaire.',
      countdownLabel: 'Clôture du défi dans',
      daysUnit: 'j',
      hoursUnit: 'h',
      cta: 'Soumettre pour ce défi',
      stageLabel: 'Statut',
      stages: {
        received: 'Reçue',
        review: 'À l’étude',
        pilot: 'Pilote',
        launched: 'Lancée',
      },
      seedStages: {
        'seed-intergen': 'pilot',
        'seed-culture-sport': 'review',
        'seed-open-lab': 'launched',
        'seed-kit': 'received',
      },
    },
    quiz: {
      chapter: 'Orientation rapide · 3 questions',
      title: 'Quel rôle co-créateur vous correspond le mieux ?',
      intro:
        'Répondez en quelques secondes pour découvrir le parcours où votre intuition et vos idées auront le plus d’impact.',
      stepLabel: 'Question {current} / {total}',
      resultKicker: 'Votre parcours recommandé',
      resultIntro:
        'Nous avons sélectionné ce domaine pour vous — vous pouvez l’adopter en un clic dans le formulaire.',
      chooseTrackBtn: 'Choisir ce parcours',
      restartBtn: 'Refaire le quiz',
      questions: [
        {
          prompt: 'Quand vous arrivez dans un club ou une association, qu’observez-vous en premier ?',
          options: [
            { label: 'Comment mieux organiser la vision et les décisions', track: 'strategy' },
            { label: 'L’ambiance humaine, les rencontres et les événements', track: 'culture' },
            { label: 'Ce qu’un outil simple ou fluide pourrait améliorer', track: 'product' },
            { label: 'Comment mieux raconter l’histoire et accueillir chacun', track: 'story' },
          ],
        },
        {
          prompt: 'Quel type de trace voulez-vous laisser d’ici six mois ?',
          options: [
            { label: 'Un nouveau concept durable utile à plusieurs villes', track: 'strategy' },
            { label: 'Un format culturel ou sportif devenu un rendez-vous aimé', track: 'culture' },
            { label: 'Une fonctionnalité accessible utilisée par tous les âges', track: 'product' },
            { label: 'De nouveaux clubs et partenaires engagés sur le terrain', track: 'partners' },
          ],
        },
        {
          prompt: 'Votre super-pouvoir naturel en équipe ?',
          options: [
            { label: 'Structurer les idées floues en plan clair', track: 'strategy' },
            { label: 'Créer des liens entre des personnes très différentes', track: 'partners' },
            { label: 'Visualiser, écrire ou illustrer pour inspirer', track: 'story' },
            { label: 'Prototyper vite et simplifier les parcours', track: 'product' },
          ],
        },
      ],
    },
    badges: {
      chapter: 'Reconnaissance · Badges Co-Créateur',
      title: 'Votre empreinte progresse à chaque geste',
      intro:
        'Soutenir une idée, proposer la vôtre ou la partager avec la communauté débloque automatiquement des repères de contribution.',
      unlocked: 'Débloqué',
      locked: 'À débloquer',
      progressLabel: '{done} / {total} débloqués',
      items: [
        {
          id: 'curious',
          title: 'Esprit Curieux',
          description: 'Soutenez votre première idée sur le mur communautaire.',
          ruleLabel: '1 vote',
        },
        {
          id: 'voice',
          title: 'Voix Active',
          description: 'Exprimez votre soutien sur au moins trois propositions.',
          ruleLabel: '3 votes',
        },
        {
          id: 'builder',
          title: 'Bâtisseur',
          description: 'Déposez une proposition originale via le formulaire.',
          ruleLabel: '1 idée',
        },
        {
          id: 'cloud',
          title: 'Co-Créateur Cloud',
          description: 'Publiez une idée synchronisée avec votre compte connecté.',
          ruleLabel: 'Idée cloud',
        },
      ],
    },
    charter: {
      chapter: 'Charte de contribution & reconnaissance',
      title: 'Un cadre clair, bienveillant et respectueux',
      intro:
        'Chaque contributeur mérite transparence, crédit juste et liberté d’engagement — quel que soit son âge, son genre ou son parcours.',
      items: [
        {
          num: '01',
          title: 'Crédit officiel visible',
          text: 'Toute idée retenue pour un pilote ou une version publiée mentionne ses co-créateurs et partenaires.',
        },
        {
          num: '02',
          title: 'Équité & inclusion réelle',
          text: 'Dialogue intergénérationnel et parité bienveillante : seule la force des idées et le respect mutuel comptent.',
        },
        {
          num: '03',
          title: 'Engagement libre & progressif',
          text: 'Une intuition ponctuelle, un atelier mensuel ou un partenariat durable : vous choisissez votre rythme sans pression.',
        },
        {
          num: '04',
          title: 'Co-apprentissage & mise en lumière',
          text: 'Les clubs, associations et talents partenaires bénéficient d’un accompagnement partagé et d’une visibilité dédiée.',
        },
      ],
    },
    cloud: {
      liveLabel: 'Synchronisation cloud active',
      localLabel: 'Mode local (connectez-vous pour synchroniser)',
      signInHint: 'Connectez-vous pour publier votre idée en direct et voter sur les propositions partagées.',
      syncedCount: '{count} propositions partagées en direct',
      verifyToVote: 'Connectez-vous avec un e-mail vérifié pour enregistrer un vote cloud.',
      syncError: 'Sauvegardé localement — la synchronisation cloud reprendra dès que possible.',
      syncSuccess: 'Idée publiée et synchronisée en direct avec la communauté.',
      cloudTag: 'Cloud',
    },
  },
  ar: {
    challenge: {
      kicker: 'تحدي الأفكار الفصلي · الموسم الحالي',
      title: 'ابتكار صيغة رياضية وثقافية تجمع ثلاثة أجيال',
      subtitle:
        'في كل فصل، نختار فكرة مميزة يقترحها المجتمع لتحويلها إلى تجربة ميدانية حقيقية مع نادٍ أو جمعية شريكة.',
      countdownLabel: 'ينتهي التحدي خلال',
      daysUnit: 'ي',
      hoursUnit: 'س',
      cta: 'شارك في هذا التحدي',
      stageLabel: 'الحالة',
      stages: {
        received: 'مستلمة',
        review: 'قيد الدراسة',
        pilot: 'تجريبية',
        launched: 'أُطلقت',
      },
      seedStages: {
        'seed-intergen': 'pilot',
        'seed-culture-sport': 'review',
        'seed-open-lab': 'launched',
        'seed-kit': 'received',
      },
    },
    quiz: {
      chapter: 'توجيه سريع · 3 أسئلة',
      title: 'أي دور في الإبداع المشترك يناسبك أكثر؟',
      intro: 'أجب خلال ثوانٍ لتكتشف المسار الذي تترك فيه أفكارك أكبر أثر.',
      stepLabel: 'السؤال {current} / {total}',
      resultKicker: 'المسار المقترح لك',
      resultIntro: 'اخترنا لك هذا المجال بناءً على إجاباتك، ويمكنك اعتماده بنقرة واحدة في النموذج.',
      chooseTrackBtn: 'اختيار هذا المسار',
      restartBtn: 'إعادة الاختبار',
      questions: [
        {
          prompt: 'عندما تزور نادياً أو جمعية، ما أول ما يلفت انتباهك؟',
          options: [
            { label: 'كيف تُنظّم الرؤية والقرارات بوضوح أكبر', track: 'strategy' },
            { label: 'الأجواء الإنسانية والفعاليات التي تجمع الناس', track: 'culture' },
            { label: 'ما يمكن تبسيطه بأداة ذكية وسهلة', track: 'product' },
            { label: 'طريقة سرد القصة والترحيب بالجميع', track: 'story' },
          ],
        },
        {
          prompt: 'أي أثر تتمنى أن تتركه خلال ستة أشهر؟',
          options: [
            { label: 'مفهوم مستدام تستفيد منه عدة مدن', track: 'strategy' },
            { label: 'فعالية ثقافية أو رياضية يصنع الناس منها عادة جميلة', track: 'culture' },
            { label: 'ميزة سهلة الاستخدام لكل الأعمار', track: 'product' },
            { label: 'أندية وشركاء جدد ينضمون للمبادرة', track: 'partners' },
          ],
        },
        {
          prompt: 'ما نقطة قوتك الطبيعية داخل الفريق؟',
          options: [
            { label: 'تحويل الأفكار المتفرقة إلى خطة واضحة', track: 'strategy' },
            { label: 'ربط الأشخاص وبناء شراكات جديدة', track: 'partners' },
            { label: 'الكتابة أو التصميم أو التعبير الملهم', track: 'story' },
            { label: 'التجربة السريعة وتبسيط الحلول', track: 'product' },
          ],
        },
      ],
    },
    badges: {
      chapter: 'التقدير · شارات الشريك المبدع',
      title: 'بصمتك تنمو مع كل مشاركة',
      intro: 'دعم الأفكار أو إرسال مقترحك أو مشاركته مع الحساب المتصل يفتح شارات المساهمة تلقائياً.',
      unlocked: 'مفتوحة',
      locked: 'قيد التحقيق',
      progressLabel: '{done} / {total} مفتوحة',
      items: [
        {
          id: 'curious',
          title: 'عقل فضولي',
          description: 'ادعم أول فكرة على جدار المجتمع.',
          ruleLabel: 'تصويت 1',
        },
        {
          id: 'voice',
          title: 'صوت فاعل',
          description: 'ساهم بالتصويت لثلاث أفكار على الأقل.',
          ruleLabel: '3 أصوات',
        },
        {
          id: 'builder',
          title: 'بانٍ مبدع',
          description: 'أرسل فكرتك الخاصة عبر النموذج.',
          ruleLabel: 'فكرة واحدة',
        },
        {
          id: 'cloud',
          title: 'شريك سحابي',
          description: 'انشر فكرة متزامنة مباشرة عبر حسابك.',
          ruleLabel: 'مزامنة سحابية',
        },
      ],
    },
    charter: {
      chapter: 'ميثاق المساهمة والتقدير',
      title: 'إطار واضح وعادل يحترم الجميع',
      intro: 'لكل مساهم الحق في الشفافية والتقدير العادل وحرية الإيقاع، مهما كان عمره أو جنسه أو خلفيته.',
      items: [
        {
          num: '01',
          title: 'تقدير رسمي ظاهر',
          text: 'كل فكرة تدخل مرحلة التجربة أو الإطلاق تُذكر بأسماء أصحابها والشركاء الداعمين لها.',
        },
        {
          num: '02',
          title: 'إنصاف وشمول حقيقي',
          text: 'حوار مفتوح بين الأجيال ومشاركة عادلة للجميع حيث قيمة الفكرة والاحترام هما المعيار.',
        },
        {
          num: '03',
          title: 'التزام مرن وحر',
          text: 'سواء كانت فكرة واحدة أو ورشة شهرية أو شراكة طويلة، أنت تختار وتيرتك دون أي ضغط.',
        },
        {
          num: '04',
          title: 'تعلّم مشترك وإبراز الأثر',
          text: 'تحصل الأندية والجمعيات والشركاء على مواكبة متبادلة ومساحة إبراز مخصصة.',
        },
      ],
    },
    cloud: {
      liveLabel: 'المزامنة السحابية مفعّلة',
      localLabel: 'وضع محلي (سجّل الدخول للمزامنة)',
      signInHint: 'سجّل الدخول لنشر فكرتك مباشرة والتصويت على المقترحات المشتركة.',
      syncedCount: '{count} مقترحاً متزامناً مباشرة',
      verifyToVote: 'سجّل الدخول ببريد مؤكد لحفظ تصويتك السحابي.',
      syncError: 'تم الحفظ محلياً — ستعود المزامنة السحابية فور توفرها.',
      syncSuccess: 'تم نشر الفكرة ومزامنتها مباشرة مع المجتمع.',
      cloudTag: 'سحابي',
    },
  },
  en: {
    challenge: {
      kicker: 'Quarterly Idea Challenge · Active Season',
      title: 'Design a sports + culture format built for three generations',
      subtitle:
        'Each quarter, one standout community proposal moves into a live pilot with a partner club or local association.',
      countdownLabel: 'Challenge closes in',
      daysUnit: 'd',
      hoursUnit: 'h',
      cta: 'Submit for this challenge',
      stageLabel: 'Status',
      stages: {
        received: 'Received',
        review: 'In review',
        pilot: 'Pilot',
        launched: 'Launched',
      },
      seedStages: {
        'seed-intergen': 'pilot',
        'seed-culture-sport': 'review',
        'seed-open-lab': 'launched',
        'seed-kit': 'received',
      },
    },
    quiz: {
      chapter: 'Quick orientation · 3 questions',
      title: 'Which co-creator role fits you best?',
      intro:
        'Take a few seconds to discover the collaboration track where your ideas will create the biggest spark.',
      stepLabel: 'Question {current} / {total}',
      resultKicker: 'Your recommended track',
      resultIntro: 'We matched you with this track — apply it to the form in one click.',
      chooseTrackBtn: 'Choose this track',
      restartBtn: 'Retake quiz',
      questions: [
        {
          prompt: 'When you walk into a club or association, what do you notice first?',
          options: [
            { label: 'How strategy and decisions could become clearer', track: 'strategy' },
            { label: 'The human energy, gatherings, and cultural moments', track: 'culture' },
            { label: 'Where a simple tool could remove friction', track: 'product' },
            { label: 'How the story is told and newcomers are welcomed', track: 'story' },
          ],
        },
        {
          prompt: 'What kind of mark would you love to leave in six months?',
          options: [
            { label: 'A lasting concept ready to spread across cities', track: 'strategy' },
            { label: 'A cultural-sport ritual people look forward to', track: 'culture' },
            { label: 'An accessible feature loved by every generation', track: 'product' },
            { label: 'New partner clubs and associations joining in', track: 'partners' },
          ],
        },
        {
          prompt: 'Your natural superpower in a team?',
          options: [
            { label: 'Turning messy thoughts into clear plans', track: 'strategy' },
            { label: 'Connecting very different people and networks', track: 'partners' },
            { label: 'Writing, illustrating, or shaping inspiring stories', track: 'story' },
            { label: 'Prototyping fast and simplifying flows', track: 'product' },
          ],
        },
      ],
    },
    badges: {
      chapter: 'Recognition · Co-Creator Badges',
      title: 'Your footprint grows with every gesture',
      intro:
        'Supporting proposals, submitting your own idea, or publishing live unlocks contribution badges automatically.',
      unlocked: 'Unlocked',
      locked: 'Locked',
      progressLabel: '{done} / {total} unlocked',
      items: [
        {
          id: 'curious',
          title: 'Curious Mind',
          description: 'Support your first idea on the community wall.',
          ruleLabel: '1 vote',
        },
        {
          id: 'voice',
          title: 'Active Voice',
          description: 'Back at least three different proposals.',
          ruleLabel: '3 votes',
        },
        {
          id: 'builder',
          title: 'Builder',
          description: 'Submit an original proposal through the form.',
          ruleLabel: '1 idea',
        },
        {
          id: 'cloud',
          title: 'Cloud Co-Creator',
          description: 'Publish an idea synced live with your account.',
          ruleLabel: 'Cloud idea',
        },
      ],
    },
    charter: {
      chapter: 'Contribution & Recognition Charter',
      title: 'A clear, fair, and respectful commitment',
      intro:
        'Every contributor deserves transparency, visible credit, and freedom of pace — regardless of age, gender, or background.',
      items: [
        {
          num: '01',
          title: 'Visible official credit',
          text: 'Every proposal selected for a pilot or release credits its co-creators and partner organizations.',
        },
        {
          num: '02',
          title: 'Real equity & inclusion',
          text: 'Intergenerational dialogue and welcoming parity: the strength of ideas and mutual respect come first.',
        },
        {
          num: '03',
          title: 'Flexible involvement',
          text: 'One spark, a monthly workshop, or a long-term partnership — you choose your rhythm with zero pressure.',
        },
        {
          num: '04',
          title: 'Shared learning & spotlight',
          text: 'Partner clubs, associations, and creators receive mutual mentoring and dedicated visibility.',
        },
      ],
    },
    cloud: {
      liveLabel: 'Live cloud sync active',
      localLabel: 'Local mode (sign in to sync)',
      signInHint: 'Sign in to publish your idea live and vote on shared community proposals.',
      syncedCount: '{count} shared live proposals',
      verifyToVote: 'Sign in with a verified email to save a cloud vote.',
      syncError: 'Saved locally — cloud sync will resume when available.',
      syncSuccess: 'Idea published and synced live with the community.',
      cloudTag: 'Cloud',
    },
  },
  es: {
    challenge: {
      kicker: 'Desafío trimestral de ideas · Temporada activa',
      title: 'Imaginar un formato deporte + cultura para tres generaciones',
      subtitle:
        'Cada trimestre, una propuesta destacada de la comunidad pasa a prueba piloto real con un club o asociación aliada.',
      countdownLabel: 'El desafío cierra en',
      daysUnit: 'd',
      hoursUnit: 'h',
      cta: 'Enviar para este desafío',
      stageLabel: 'Estado',
      stages: {
        received: 'Recibida',
        review: 'En estudio',
        pilot: 'Piloto',
        launched: 'Lanzada',
      },
      seedStages: {
        'seed-intergen': 'pilot',
        'seed-culture-sport': 'review',
        'seed-open-lab': 'launched',
        'seed-kit': 'received',
      },
    },
    quiz: {
      chapter: 'Orientación rápida · 3 preguntas',
      title: '¿Qué rol co-creador encaja mejor contigo?',
      intro: 'Responde en unos segundos para descubrir el recorrido donde tus ideas tendrán más impacto.',
      stepLabel: 'Pregunta {current} / {total}',
      resultKicker: 'Tu recorrido recomendado',
      resultIntro: 'Seleccionamos este ámbito para ti; úsalo en un clic dentro del formulario.',
      chooseTrackBtn: 'Elegir este recorrido',
      restartBtn: 'Repetir test',
      questions: [
        {
          prompt: 'Al llegar a un club o asociación, ¿qué notas primero?',
          options: [
            { label: 'Cómo ordenar mejor la visión y las decisiones', track: 'strategy' },
            { label: 'La energía humana, los encuentros y eventos', track: 'culture' },
            { label: 'Dónde una herramienta simple eliminaría fricción', track: 'product' },
            { label: 'Cómo se cuenta la historia y se acoge a todos', track: 'story' },
          ],
        },
        {
          prompt: '¿Qué huella quieres dejar en seis meses?',
          options: [
            { label: 'Un concepto sostenible útil en varias ciudades', track: 'strategy' },
            { label: 'Un encuentro cultural y deportivo querido', track: 'culture' },
            { label: 'Una función accesible para todas las edades', track: 'product' },
            { label: 'Nuevos clubes y aliados sumándose al proyecto', track: 'partners' },
          ],
        },
        {
          prompt: '¿Tu talento natural trabajando en equipo?',
          options: [
            { label: 'Convertir ideas dispersas en un plan claro', track: 'strategy' },
            { label: 'Conectar personas y redes diversas', track: 'partners' },
            { label: 'Escribir, diseñar o ilustrar para inspirar', track: 'story' },
            { label: 'Prototipar rápido y simplificar experiencias', track: 'product' },
          ],
        },
      ],
    },
    badges: {
      chapter: 'Reconocimiento · Insignias Co-Creador',
      title: 'Tu huella crece con cada gesto',
      intro: 'Apoyar ideas, enviar la tuya o publicarla en la nube desbloquea insignias automáticamente.',
      unlocked: 'Desbloqueada',
      locked: 'Pendiente',
      progressLabel: '{done} / {total} desbloqueadas',
      items: [
        {
          id: 'curious',
          title: 'Mente Curiosa',
          description: 'Apoya tu primera idea en el muro comunitario.',
          ruleLabel: '1 voto',
        },
        {
          id: 'voice',
          title: 'Voz Activa',
          description: 'Respalda al menos tres propuestas diferentes.',
          ruleLabel: '3 votos',
        },
        {
          id: 'builder',
          title: 'Constructor',
          description: 'Envía una propuesta original en el formulario.',
          ruleLabel: '1 idea',
        },
        {
          id: 'cloud',
          title: 'Co-Creador Cloud',
          description: 'Publica una idea sincronizada con tu cuenta.',
          ruleLabel: 'Idea cloud',
        },
      ],
    },
    charter: {
      chapter: 'Carta de contribución y reconocimiento',
      title: 'Un marco claro, justo y respetuoso',
      intro:
        'Cada persona merece transparencia, crédito visible y libertad de ritmo, sin importar edad, género o trayectoria.',
      items: [
        {
          num: '01',
          title: 'Crédito oficial visible',
          text: 'Cada idea que avanza a piloto o lanzamiento reconoce públicamente a sus co-creadores y aliados.',
        },
        {
          num: '02',
          title: 'Equidad e inclusión real',
          text: 'Diálogo intergeneracional y paridad abierta: manda la fuerza de las ideas y el respeto mutuo.',
        },
        {
          num: '03',
          title: 'Participación flexible',
          text: 'Una intuición puntual, un taller mensual o una alianza duradera: tú eliges el ritmo.',
        },
        {
          num: '04',
          title: 'Aprendizaje mutuo y visibilidad',
          text: 'Clubes, asociaciones y talentos aliados reciben acompañamiento y protagonismo dedicado.',
        },
      ],
    },
    cloud: {
      liveLabel: 'Sincronización cloud activa',
      localLabel: 'Modo local (inicia sesión para sincronizar)',
      signInHint: 'Inicia sesión para publicar en directo y votar en propuestas compartidas.',
      syncedCount: '{count} propuestas compartidas en directo',
      verifyToVote: 'Inicia sesión con correo verificado para guardar un voto cloud.',
      syncError: 'Guardado localmente — la sincronización volverá cuando sea posible.',
      syncSuccess: 'Idea publicada y sincronizada en directo con la comunidad.',
      cloudTag: 'Cloud',
    },
  },
  zh: {
    challenge: {
      kicker: '季度创意挑战 · 进行中',
      title: '构想一个适合三代人共同参与的体育与文化新活动',
      subtitle: '每个季度，我们将从社区提案中选出一个亮点想法，与合作俱乐部或协会一起真实试点落地。',
      countdownLabel: '距离本季截止还有',
      daysUnit: '天',
      hoursUnit: '小时',
      cta: '参加本季挑战',
      stageLabel: '阶段',
      stages: {
        received: '已收到',
        review: '评估中',
        pilot: '试点中',
        launched: '已上线',
      },
      seedStages: {
        'seed-intergen': 'pilot',
        'seed-culture-sport': 'review',
        'seed-open-lab': 'launched',
        'seed-kit': 'received',
      },
    },
    quiz: {
      chapter: '快速匹配 · 3 道小题',
      title: '哪种共创角色最适合你？',
      intro: '只需几秒钟，发现最能发挥你创意与影响力的参与方向。',
      stepLabel: '第 {current} / {total} 题',
      resultKicker: '为你推荐的共创方向',
      resultIntro: '已根据你的选择完成匹配，点击按钮即可一键填入表单。',
      chooseTrackBtn: '选择此方向',
      restartBtn: '重新测试',
      questions: [
        {
          prompt: '当你走进一家俱乐部或协会，最先注意到什么？',
          options: [
            { label: '如何让愿景与决策机制更清晰', track: 'strategy' },
            { label: '人与人之间的氛围、聚会与文化活力', track: 'culture' },
            { label: '哪里可以用更简单的工具提升效率', track: 'product' },
            { label: '如何更好地讲述故事并欢迎每一位成员', track: 'story' },
          ],
        },
        {
          prompt: '六个月后，你最希望留下怎样的印记？',
          options: [
            { label: '一套可推广到多座城市的可持续模式', track: 'strategy' },
            { label: '一个大家期待的体育文化特色活动', track: 'culture' },
            { label: '一个老少皆宜的贴心产品功能', track: 'product' },
            { label: '更多新俱乐部与合作伙伴加入生态', track: 'partners' },
          ],
        },
        {
          prompt: '在团队中，你最自然的优势是什么？',
          options: [
            { label: '把零散想法梳理成清晰计划', track: 'strategy' },
            { label: '连接不同背景的人与资源', track: 'partners' },
            { label: '用文字、设计或插画打动他人', track: 'story' },
            { label: '快速原型验证并简化流程', track: 'product' },
          ],
        },
      ],
    },
    badges: {
      chapter: '荣誉认可 · 共创者徽章',
      title: '每一次参与都在点亮你的印记',
      intro: '为创意点赞、提交提案或同步发布至云端，都将自动解锁相应的共创徽章。',
      unlocked: '已解锁',
      locked: '待解锁',
      progressLabel: '已解锁 {done} / {total}',
      items: [
        {
          id: 'curious',
          title: '探索先锋',
          description: '在社区创意墙上为你的第一个想法投票。',
          ruleLabel: '1 次投票',
        },
        {
          id: 'voice',
          title: '活力之声',
          description: '至少支持三个不同的共创提案。',
          ruleLabel: '3 次投票',
        },
        {
          id: 'builder',
          title: '共创筑梦师',
          description: '通过表单提交一个原创想法。',
          ruleLabel: '1 个创意',
        },
        {
          id: 'cloud',
          title: '云端共创者',
          description: '登录账号并发布一条实时同步的云端创意。',
          ruleLabel: '云端创意',
        },
      ],
    },
    charter: {
      chapter: '贡献与认可公约',
      title: '透明、公平且相互尊重的合作准则',
      intro: '无论年龄、性别或背景，每一位贡献者都值得清晰的署名、真诚的尊重与自由的参与节奏。',
      items: [
        {
          num: '01',
          title: '正式可见的署名认可',
          text: '任何进入试点或正式发布的创意，都将公开署名共创者与合作机构。',
        },
        {
          num: '02',
          title: '真正的平等与包容',
          text: '鼓励跨代对话与多元参与，在这里唯独创意的价值与彼此尊重最重要。',
        },
        {
          num: '03',
          title: '自由灵活的投入节奏',
          text: '一次灵感分享、每月一次工作坊或长期合作——完全由你决定节奏。',
        },
        {
          num: '04',
          title: '共同成长与专属展示',
          text: '合作俱乐部、协会与共创伙伴将获得经验共享与专门的展示机会。',
        },
      ],
    },
    cloud: {
      liveLabel: '云端实时同步已开启',
      localLabel: '本地模式（登录后可云端同步）',
      signInHint: '登录后即可将你的想法实时发布至云端，并为其他伙伴的提案投票。',
      syncedCount: '已实时同步 {count} 条共创提案',
      verifyToVote: '请使用已验证邮箱登录后保存云端投票。',
      syncError: '已暂存至本地，网络或权限恢复后可继续云端同步。',
      syncSuccess: '想法已发布并实时同步至社区。',
      cloudTag: '云端',
    },
  },
};
