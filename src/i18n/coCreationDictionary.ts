import type { Locale } from './types';

export interface CoCreationTrack {
  id: string;
  num: string;
  title: string;
  roleLine: string;
  description: string;
}

export interface CoCreationSeedIdea {
  id: string;
  category: string;
  title: string;
  summary: string;
  baseVotes: number;
}

export interface CoCreationContent {
  banner: {
    kicker: string;
    title: string;
    subtitle: string;
    cta: string;
    ariaLabel: string;
  };
  nav: {
    back: string;
    share: string;
    copied: string;
    scrollToForm: string;
  };
  hero: {
    kicker: string;
    title: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
    principlesLine: string;
  };
  manifesto: {
    chapter: string;
    title: string;
    paragraphs: string[];
    quote: string;
    quoteAuthor: string;
  };
  who: {
    chapter: string;
    title: string;
    intro: string;
    pillars: Array<{ title: string; text: string }>;
  };
  tracks: {
    chapter: string;
    title: string;
    intro: string;
    items: CoCreationTrack[];
  };
  spark: {
    chapter: string;
    title: string;
    intro: string;
    generateBtn: string;
    useIdeaBtn: string;
    domains: string[];
    audiences: string[];
    outcomes: string[];
    template: string;
  };
  impact: {
    chapter: string;
    title: string;
    intro: string;
    metrics: Array<{ value: string; label: string }>;
  };
  ideasWall: {
    chapter: string;
    title: string;
    intro: string;
    voteLabel: string;
    votedLabel: string;
    communityLabel: string;
    seeds: CoCreationSeedIdea[];
  };
  form: {
    chapter: string;
    title: string;
    intro: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    trackLabel: string;
    modeLabel: string;
    modes: string[];
    ageLabel: string;
    ageOptions: string[];
    ideaTitleLabel: string;
    ideaTitlePlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitBtn: string;
    successTitle: string;
    successText: string;
    errorMissing: string;
    recentTitle: string;
  };
  closing: {
    title: string;
    text: string;
    button: string;
  };
}

export const CO_CREATION_CONTENT: Record<Locale, CoCreationContent> = {
  fr: {
    banner: {
      kicker: 'Appel à co-création · Ouvert à tous',
      title: 'Vous avez des idées brillantes ? Laissez votre empreinte avec nous',
      subtitle:
        'Nous cherchons des esprits vifs, partenaires et créateurs de tous âges et tous genres pour façonner l’avenir du sport, des clubs, des associations et de la culture.',
      cta: 'Rejoindre le collectif',
      ariaLabel: 'Ouvrir la page de co-création et partenariat',
    },
    nav: {
      back: 'Retour',
      share: 'Partager l’appel',
      copied: 'Lien et message copiés',
      scrollToForm: 'Proposer mon idée',
    },
    hero: {
      kicker: 'Initiative ouverte · Associations, Clubs & Culture',
      title: 'Bâtissons ensemble la plateforme qui marque une génération',
      lead:
        'Les grandes idées n’ont ni âge, ni genre, ni frontière. Nous réunissons des esprits curieux, exigeants et audacieux — penseurs, créatifs, bâtisseurs, mentors et partenaires — pour imaginer, tester et faire grandir un écosystème associatif, sportif et culturel hors norme.',
      primaryCta: 'Soumettre mon idée & rejoindre',
      secondaryCta: 'Explorer les pistes',
      principlesLine: 'Tous âges · Tous genres · Intelligence collective · Impact réel',
    },
    manifesto: {
      chapter: '01. Le Manifeste',
      title: 'Une ambition simple : donner une maison aux idées qui élèvent la communauté',
      paragraphs: [
        'Trop de talents brillants restent spectateurs parce que les associations, les clubs et les projets culturels manquent d’outils modernes et de lieux ouverts à l’innovation.',
        'Nous construisons l’inverse : une plateforme vivante pensée comme un laboratoire citoyen où chaque concept utile, chaque format culturel inédit et chaque alliance intelligente peut prendre vie rapidement et laisser une trace durable.',
        'Que vous ayez 17 ans ou 72 ans, que vous soyez étudiante, retraité, ingénieur, artiste, dirigeant associatif ou mécène : ici, seule compte la clarté de votre vision et votre envie d’agir ensemble.',
      ],
      quote:
        'Une idée ordinaire reste un souhait ; une idée partagée avec des esprits exigeants devient un héritage.',
      quoteAuthor: 'Collectif PulseClub · Co-Création',
    },
    who: {
      chapter: '02. Qui Nous Cherchons',
      title: 'Des esprits vifs, complémentaires et prêts à s’engager',
      intro:
        'Pas besoin de diplôme figé ni de parcours standardisé. Nous cherchons avant tout une énergie constructive, un sens aigu de la logique et l’envie sincère de faire mieux pour le collectif.',
      pillars: [
        {
          title: 'Esprits analytiques & visionnaires',
          text: 'Vous repérez les frictions invisibles, reliez des domaines différents et transformez un problème complexe en solution limpide.',
        },
        {
          title: 'Intergénérationnel & inclusif',
          text: 'L’audace des plus jeunes alliée à l’expérience des aînés, dans le respect absolu de tous les genres et de tous les horizons.',
        },
        {
          title: 'Passionnés du monde associatif & culturel',
          text: 'Clubs sportifs, théâtres, bibliothèques vivantes, ateliers d’art, sciences, bénévolat : vous croyez au lien humain.',
        },
        {
          title: 'Partenaires & membres bâtisseurs',
          text: 'Vous ne voulez pas seulement donner un avis : vous voulez co-signer un projet concret et voir votre empreinte dans le réel.',
        },
      ],
    },
    tracks: {
      chapter: '03. Domaines de Collaboration',
      title: 'Cinq façons concrètes de laisser votre marque',
      intro:
        'Choisissez le terrain qui résonne le plus avec vos talents — ou inventez un nouveau rôle.',
      items: [
        {
          id: 'strategy',
          num: '01',
          title: 'Stratégie & Architecture du concept',
          roleLine: 'Vision · Modèles durables · Gouvernance',
          description:
            'Co-concevoir l’évolution de la plateforme, ses mécaniques communautaires, son éthique et ses passerelles entre sport, associations et culture.',
        },
        {
          id: 'culture',
          num: '02',
          title: 'Associations, Culture & Événements',
          roleLine: 'Programmation · Ateliers · Lien social',
          description:
            'Imaginer des formats hybrides mémorables : soirées culturelles après le sport, clubs de lecture, festivals de quartier, mentorat jeunesse.',
        },
        {
          id: 'product',
          num: '03',
          title: 'Produit, Tech & Expérience',
          roleLine: 'Code · UX · Accessibilité · Hors-ligne',
          description:
            'Rendre chaque parcours simple, rapide et inclusif pour tous les âges, sur mobile comme sur ordinateur.',
        },
        {
          id: 'story',
          num: '04',
          title: 'Design, Récit & Médias',
          roleLine: 'Illustration · Vidéo · Traduction · Voix',
          description:
            'Donner une identité chaleureuse, claire et multilingue à chaque projet afin d’attirer de nouveaux talents et partenaires.',
        },
        {
          id: 'partners',
          num: '05',
          title: 'Partenariats, Mécénat & Terrain',
          roleLine: 'Clubs pilotes · Sponsors · Collectivités',
          description:
            'Ouvrir des portes, fédérer les acteurs locaux et accompagner le déploiement concret dans de nouvelles villes et associations.',
        },
      ],
    },
    spark: {
      chapter: '04. Générateur d’Idées Intuitif',
      title: 'Faites jaillir une piste en un clic',
      intro:
        'Combinez un univers, un public et un impact pour amorcer un concept original, puis adaptez-le directement dans le formulaire de candidature.',
      generateBtn: 'Générer une nouvelle piste',
      useIdeaBtn: 'Utiliser cette idée',
      domains: [
        'un festival sport & arts vivants',
        'un laboratoire associatif intergénérationnel',
        'une bibliothèque d’objets et d’équipements partagés',
        'un programme de mentorat jeunes & seniors',
        'une académie culturelle itinérante de quartier',
        'un réseau solidaire de clubs ouverts',
      ],
      audiences: [
        'les adolescents curieux et créatifs',
        'les femmes et jeunes filles leaders',
        'les seniors détenteurs de savoir-faire',
        'les familles et bénévoles de quartier',
        'les coachs, artistes et organisateurs locaux',
      ],
      outcomes: [
        'créer un rendez-vous mensuel incontournable',
        'transmettre gratuitement des compétences concrètes',
        'financer des initiatives locales en toute transparence',
        'révéler des talents cachés hors des circuits classiques',
        'tisser des ponts durables entre générations',
      ],
      template: 'Et si nous lancions {domain} pour {audience}, afin de {outcome} ?',
    },
    impact: {
      chapter: '05. L’Empreinte Visée',
      title: 'Des idées qui quittent l’écran pour transformer le terrain',
      intro:
        'Chaque proposition retenue suit un cycle court : cadrage collectif, test pilote dans un club ou une association partenaire, mesure d’impact, puis partage ouvert à toute la communauté.',
      metrics: [
        { value: '100%', label: 'Ouvert à tous âges et genres' },
        { value: '5', label: 'Langues pour dialoguer sans barrière' },
        { value: '∞', label: 'Espace pour les idées originales' },
      ],
    },
    ideasWall: {
      chapter: '06. Graines d’Idées de la Communauté',
      title: 'Soutenez les pistes qui vous inspirent',
      intro:
        'Votez pour les initiatives prioritaires : vos voix orientent nos prochains chantiers pilotes.',
      voteLabel: 'Soutenir',
      votedLabel: 'Soutenu',
      communityLabel: 'Proposition de la communauté',
      seeds: [
        {
          id: 'seed-intergen',
          category: 'Culture & Lien',
          title: 'Cercles de Mentorat Intergénérationnels',
          summary:
            'Associer un senior passionné (artisanat, écriture, échecs, gestion) et un jeune créatif pour monter un mini-projet associatif en 30 jours.',
          baseVotes: 42,
        },
        {
          id: 'seed-culture-sport',
          category: 'Événements',
          title: 'Nuits Sport, Musique & Débats',
          summary:
            'Ouvrir un club un soir par mois pour mêler tournois amicaux, scène ouverte acoustique et table ronde citoyenne.',
          baseVotes: 37,
        },
        {
          id: 'seed-open-lab',
          category: 'Concept',
          title: 'Conseil des Idées Brutes',
          summary:
            'Un comité tournant de membres de tous âges qui sélectionne chaque trimestre une idée audacieuse à prototyper avec les clubs pilotes.',
          baseVotes: 51,
        },
        {
          id: 'seed-kit',
          category: 'Associatif',
          title: 'Boîte à Outils Gratuite des Petites Associations',
          summary:
            'Partager modèles d’organisation, kits d’accueil et bonnes pratiques pour aider les jeunes associations à décoller sans blocage.',
          baseVotes: 29,
        },
      ],
    },
    form: {
      chapter: '07. Passez à l’Action',
      title: 'Proposez votre idée ou rejoignez l’équipe de co-création',
      intro:
        'Quelques lignes claires suffisent. Votre proposition est transmise directement à la fondation et ajoutée au mur des idées.',
      nameLabel: 'Votre nom ou pseudonyme',
      namePlaceholder: 'Ex. Amel Benali, Karim, Maison Culturelle…',
      emailLabel: 'Contact (email ou téléphone)',
      emailPlaceholder: 'vous@exemple.com',
      trackLabel: 'Domaine de contribution',
      modeLabel: 'Comment souhaitez-vous contribuer ?',
      modes: [
        'Co-créateur / Membre actif',
        'Partenaire / Organisation',
        'Collaborateur ponctuel',
        'Mentor / Esprit critique',
        'Ambassadeur local',
      ],
      ageLabel: 'Tranche d’âge (optionnel)',
      ageOptions: ['Non précisé', 'Moins de 20 ans', '20 – 35 ans', '36 – 55 ans', '56 ans et +'],
      ideaTitleLabel: 'Titre de votre idée ou proposition',
      ideaTitlePlaceholder: 'Ex. Atelier théâtre & confiance en soi dans les clubs',
      messageLabel: 'Expliquez votre vision & ce que vous aimeriez bâtir',
      messagePlaceholder:
        'Décrivez l’idée, le public concerné, pourquoi elle compte et l’empreinte que vous voulez créer ensemble…',
      submitBtn: 'Envoyer ma proposition',
      successTitle: 'Merci ! Votre empreinte est lancée.',
      successText:
        'Votre idée a bien été enregistrée et transmise aux responsables pour examen et prise de contact.',
      errorMissing: 'Veuillez indiquer au moins votre nom, un titre d’idée et une courte description.',
      recentTitle: 'Vos dernières propositions ajoutées',
    },
    closing: {
      title: 'Prêt à co-écrire la suite ?',
      text:
        'Partagez cette page avec une personne brillante de votre entourage — un ami, une sœur, un professeur, un parent ou un dirigeant associatif.',
      button: 'Copier le lien d’invitation',
    },
  },

  ar: {
    banner: {
      kicker: 'دعوة للمشاركة في البناء · مفتوحة للجميع',
      title: 'لديك أفكار لامعة؟ اترك بصمتك معنا',
      subtitle:
        'نبحث عن عقول متقدة وشركاء ومبدعين من جميع الأعمار والأجناس لتطوير مستقبل الرياضة والنوادي والجمعيات والثقافة معًا.',
      cta: 'انضم إلى المبادرة',
      ariaLabel: 'فتح صفحة المشاركة في البناء والشراكة',
    },
    nav: {
      back: 'رجوع',
      share: 'مشاركة الدعوة',
      copied: 'تم نسخ الرابط والرسالة',
      scrollToForm: 'اقترح فكرتك',
    },
    hero: {
      kicker: 'مبادرة مفتوحة · الجمعيات والنوادي والثقافة',
      title: 'لنبْنِ معًا منصة تترك أثرًا حقيقيًا للأجيال القادمة',
      lead:
        'الأفكار العظيمة لا تعرف عمرًا ولا جنسًا ولا حدودًا. نجمع عقولًا فضولية ومبدعة وذات تفكير حاد — مفكرين ومصممين ومطورين وموجهين وشركاء — لتصور وتطوير منظومة جمعوية ورياضية وثقافية استثنائية.',
      primaryCta: 'قدّم فكرتك وانضم إلينا',
      secondaryCta: 'استكشف المسارات',
      principlesLine: 'جميع الأعمار · جميع الأجناس · ذكاء جماعي · أثر ملموس',
    },
    manifesto: {
      chapter: '01. الرؤية والبيان',
      title: 'طموح بسيط: منح الأفكار الهادفة بيتًا حيًا يرفع المجتمع',
      paragraphs: [
        'كثير من المواهب اللامعة تبقى في موقع المشاهد لأن الجمعيات والنوادي والمشاريع الثقافية تفتقر إلى أدوات حديثة ومساحات منفتحة على الابتكار.',
        'نحن نبني العكس تمامًا: منصة حية تعمل كمختبر مجتمعي تتحول فيه كل فكرة ذكية وكل صيغة ثقافية جديدة وكل شراكة صادقة إلى واقع ملموس يدوم أثره.',
        'سواء كان عمرك 17 عامًا أو 72 عامًا، طالبًا أو متقاعدًا أو فنانًا أو مهندسًا أو رئيس جمعية أو داعمًا: هنا لا يُقاس الأشخاص إلا بوضوح أفكارهم ورغبتهم في العمل المشترك.',
      ],
      quote: 'الفكرة العادية تبقى أمنية؛ أما الفكرة التي تلتقي بعقول طموحة فتصبح إرثًا.',
      quoteAuthor: 'مجموعة PulseClub · البناء المشترك',
    },
    who: {
      chapter: '02. عمّن نبحث',
      title: 'عقول متقدة ومتكاملة مستعدة لصناعة الفرق',
      intro:
        'لا نطلب شهادة تقليدية ولا مسارًا نمطيًا. نبحث قبل كل شيء عن طاقة بنّاءة ومنطق سليم وشغف حقيقي بتطوير العمل الجماعي.',
      pillars: [
        {
          title: 'عقول تحليلية ورؤيوية',
          text: 'تلاحظ التحديات الخفية، وتربط بين المجالات، وتحوّل المشكلات المعقدة إلى حلول واضحة وفعالة.',
        },
        {
          title: 'تكامل بين الأجيال والأجناس',
          text: 'جرأة الشباب مع حكمة أصحاب الخبرة في مساحة تحترم الجميع دون استثناء.',
        },
        {
          title: 'شغف بالجمعيات والثقافة',
          text: 'نوادي رياضية، مسرح، قراءة، فنون، علوم، وتطوع: تؤمن بقوة الروابط الإنسانية.',
        },
        {
          title: 'شركاء وأعضاء مؤسسون',
          text: 'لا تكتفي بإبداء الرأي، بل ترغب في المشاركة الفعلية وترك بصمتك في المشروع.',
        },
      ],
    },
    tracks: {
      chapter: '03. مجالات التعاون',
      title: 'خمس طرق عملية لترك بصمتك',
      intro: 'اختر المجال الأقرب إلى موهبتك أو ابتكر دورًا جديدًا يناسبك.',
      items: [
        {
          id: 'strategy',
          num: '01',
          title: 'الاستراتيجية وتطوير المفهوم',
          roleLine: 'رؤية · استدامة · حوكمة',
          description: 'المشاركة في رسم تطور المنصة وآلياتها المجتمعية وجسورها بين الرياضة والثقافة والجمعيات.',
        },
        {
          id: 'culture',
          num: '02',
          title: 'الجمعيات والثقافة والفعاليات',
          roleLine: 'برامج · ورشات · تواصل مجتمعي',
          description: 'ابتكار فعاليات هجينة ملهمة: أمسيات ثقافية، نوادي قراءة، مهرجانات أحياء وتوجيه للشباب.',
        },
        {
          id: 'product',
          num: '03',
          title: 'المنتج والتقنية وتجربة المستخدم',
          roleLine: 'تطوير · سهولة · شمولية',
          description: 'جعل المنصة سهلة وسريعة ومتاحة لجميع الأعمار على الهاتف والحاسوب.',
        },
        {
          id: 'story',
          num: '04',
          title: 'التصميم والسرد والترجمة',
          roleLine: 'رسومات · محتوى · تعدد اللغات',
          description: 'منح المشروع هوية دافئة وواضحة بعدة لغات لاستقطاب المواهب والشركاء.',
        },
        {
          id: 'partners',
          num: '05',
          title: 'الشراكات والدعم الميداني',
          roleLine: 'نوادي رائدة · شركاء · دعم محلي',
          description: 'فتح الأبواب وبناء شبكة من الفاعلين المحليين لتوسيع الأثر في مدن وجمعيات جديدة.',
        },
      ],
    },
    spark: {
      chapter: '04. مولّد الأفكار التفاعلي',
      title: 'استلهم فكرة جديدة بنقرة واحدة',
      intro: 'ادمج مجالًا مع فئة مستهدفة وأثر مرجو لتكوين فكرة مبتكرة وتعديلها في الاستمارة.',
      generateBtn: 'توليد فكرة جديدة',
      useIdeaBtn: 'استخدام هذه الفكرة',
      domains: [
        'مهرجان للرياضة والفنون الحية',
        'مختبر جمعوي يجمع الأجيال',
        'مكتبة تشاركية للأدوات والتجهيزات',
        'برنامج توجيه بين الشباب وذوي الخبرة',
        'أكاديمية ثقافية متنقلة للأحياء',
        'شبكة تضامنية من النوادي المفتوحة',
      ],
      audiences: [
        'المراهقين والشباب الفضوليين',
        'النساء والفتيات القياديات',
        'كبار السن أصحاب الخبرة',
        'العائلات والمتطوعين المحليين',
        'المدربين والفنانين ومنظمي المبادرات',
      ],
      outcomes: [
        'تنظيم لقاء شهري ملهم ومستدام',
        'نقل المهارات العملية مجانًا',
        'دعم المبادرات المحلية بشفافية',
        'اكتشاف المواهب خارج الأطر التقليدية',
        'بناء جسور متينة بين الأجيال',
      ],
      template: 'ماذا لو أطلقنا {domain} من أجل {audience} بهدف {outcome}؟',
    },
    impact: {
      chapter: '05. الأثر المنشود',
      title: 'أفكار تتجاوز الشاشة لتُحدث تغييرًا ملموسًا',
      intro: 'كل مقترح متميز يمر بدورة سريعة: تأطير جماعي، تجربة ميدانية مع نادٍ أو جمعية شريكة، قياس الأثر، ثم مشاركة مفتوحة.',
      metrics: [
        { value: '100%', label: 'مفتوح لجميع الأعمار والأجناس' },
        { value: '5', label: 'لغات للتواصل بلا حواجز' },
        { value: '∞', label: 'مساحة لا محدودة للأفكار الجريئة' },
      ],
    },
    ideasWall: {
      chapter: '06. بذور أفكار المجتمع',
      title: 'ادعم الأفكار التي تلهمك',
      intro: 'صوّت للمبادرات ذات الأولوية للمساعدة في اختيار التجارب الرائدة القادمة.',
      voteLabel: 'دعم',
      votedLabel: 'مدعومة',
      communityLabel: 'مقترح من المجتمع',
      seeds: [
        {
          id: 'seed-intergen',
          category: 'ثقافة وتواصل',
          title: 'حلقات التوجيه بين الأجيال',
          summary: 'جمع صاحب خبرة مع شاب مبدع لإنجاز مشروع جمعوي مشترك خلال 30 يومًا.',
          baseVotes: 42,
        },
        {
          id: 'seed-culture-sport',
          category: 'فعاليات',
          title: 'ليالي الرياضة والموسيقى والحوار',
          summary: 'فتح النادي مساءً مرة شهريًا لدمج المنافسات الودية بالموسيقى والحوار المجتمعي.',
          baseVotes: 37,
        },
        {
          id: 'seed-open-lab',
          category: 'مفهوم',
          title: 'مجلس الأفكار الجريئة',
          summary: 'لجنة دورية من مختلف الأعمار تختار كل ربع سنة فكرة رائدة لتطويرها ميدانيًا.',
          baseVotes: 51,
        },
        {
          id: 'seed-kit',
          category: 'جمعيات',
          title: 'حقيبة مجانية للجمعيات الناشئة',
          summary: 'مشاركة نماذج التنظيم والخطط العملية لمساعدة الجمعيات الصغيرة على الانطلاق بقوة.',
          baseVotes: 29,
        },
      ],
    },
    form: {
      chapter: '07. بادر الآن',
      title: 'اقترح فكرتك أو انضم إلى فريق التطوير',
      intro: 'بضعة أسطر واضحة تكفي. يصل مقترحك مباشرة إلى الإدارة ويظهر في جدار الأفكار.',
      nameLabel: 'الاسم أو اللقب',
      namePlaceholder: 'مثال: أمل، كريم، جمعية ثقافية…',
      emailLabel: 'وسيلة التواصل (بريد إلكتروني أو هاتف)',
      emailPlaceholder: 'you@example.com',
      trackLabel: 'مجال المساهمة',
      modeLabel: 'كيف ترغب في المشاركة؟',
      modes: ['مشارك مؤسس / عضو فاعل', 'شريك / مؤسسة', 'متعاون في مشاريع محددة', 'موجه / ناقد بنّاء', 'سفير محلي'],
      ageLabel: 'الفئة العمرية (اختياري)',
      ageOptions: ['غير محدد', 'أقل من 20 سنة', '20 – 35 سنة', '36 – 55 سنة', '56 سنة فأكثر'],
      ideaTitleLabel: 'عنوان الفكرة أو المقترح',
      ideaTitlePlaceholder: 'مثال: ورشات مسرح وثقة بالنفس داخل النوادي',
      messageLabel: 'اشرح رؤيتك وما ترغب في بنائه',
      messagePlaceholder: 'صف الفكرة والجمهور المستهدف والأثر الذي تطمح إلى تحقيقه معنا…',
      submitBtn: 'إرسال المقترح',
      successTitle: 'شكرًا لك! بدأت بصمتك الآن.',
      successText: 'تم تسجيل فكرتك وإرسالها للمراجعة والتواصل معك.',
      errorMissing: 'يرجى إدخال الاسم وعنوان الفكرة ووصف مختصر.',
      recentTitle: 'أحدث مقترحاتك المضافة',
    },
    closing: {
      title: 'هل أنت مستعد لكتابة الفصل القادم؟',
      text: 'شارك هذه الصفحة مع شخص ذكي ومبدع في محيطك — صديق، أخت، أستاذ، قريب أو مسؤول جمعوي.',
      button: 'نسخ رابط الدعوة',
    },
  },

  en: {
    banner: {
      kicker: 'Open Co-Creation Call · All Welcome',
      title: 'Got sharp ideas? Leave your mark with us',
      subtitle:
        'We are looking for bright minds, partners, and builders of all ages and genders to shape the future of sports clubs, associations, and culture.',
      cta: 'Join the collective',
      ariaLabel: 'Open the co-creation and partnership page',
    },
    nav: {
      back: 'Back',
      share: 'Share call',
      copied: 'Link and invite copied',
      scrollToForm: 'Pitch an idea',
    },
    hero: {
      kicker: 'Open Initiative · Associations, Clubs & Culture',
      title: 'Let’s build a platform that leaves a lasting mark on a generation',
      lead:
        'Great ideas have no age, no gender, and no borders. We are gathering sharp, curious, ambitious minds — thinkers, creators, mentors, builders, and partners — to imagine and grow an extraordinary ecosystem for clubs, associations, and culture.',
      primaryCta: 'Pitch your idea & join',
      secondaryCta: 'Explore tracks',
      principlesLine: 'All ages · All genders · Collective intelligence · Real impact',
    },
    manifesto: {
      chapter: '01. The Manifesto',
      title: 'A simple ambition: give meaningful ideas a living home',
      paragraphs: [
        'Too many brilliant people stay on the sidelines because clubs, nonprofits, and cultural spaces lack modern tools and rooms open to bold experimentation.',
        'We are building the opposite: a living civic laboratory where every practical concept, fresh cultural format, and smart alliance can move quickly from spark to real-world impact.',
        'Whether you are 17 or 72, a student, retiree, engineer, artist, community leader, or sponsor — only the clarity of your vision and your desire to build together matter here.',
      ],
      quote: 'An ordinary idea stays a wish; an idea shared with demanding minds becomes a legacy.',
      quoteAuthor: 'PulseClub Collective · Co-Creation',
    },
    who: {
      chapter: '02. Who We Are Looking For',
      title: 'Sharp, complementary minds ready to build',
      intro:
        'No rigid degree or standard path required. We value clear logic, creative courage, and a genuine desire to elevate the community.',
      pillars: [
        {
          title: 'Analytical & visionary thinkers',
          text: 'You spot hidden friction, connect distant fields, and turn complex challenges into crisp, workable solutions.',
        },
        {
          title: 'Intergenerational & inclusive',
          text: 'The boldness of youth paired with the wisdom of elders, welcoming every gender and background equally.',
        },
        {
          title: 'Passionate about clubs & culture',
          text: 'Sports clubs, theater, living libraries, art workshops, science, volunteering — you believe in human connection.',
        },
        {
          title: 'Partners & co-builders',
          text: 'You don’t just want to comment from afar; you want to co-sign something real and leave a visible footprint.',
        },
      ],
    },
    tracks: {
      chapter: '03. Collaboration Tracks',
      title: 'Five concrete ways to leave your mark',
      intro: 'Pick the track that matches your strengths — or propose a brand-new role.',
      items: [
        {
          id: 'strategy',
          num: '01',
          title: 'Strategy & Concept Architecture',
          roleLine: 'Vision · Sustainability · Governance',
          description: 'Co-design how the platform evolves, its community mechanics, ethics, and bridges across sports and culture.',
        },
        {
          id: 'culture',
          num: '02',
          title: 'Associations, Culture & Events',
          roleLine: 'Programming · Workshops · Social bond',
          description: 'Craft memorable hybrid formats: cultural nights after training, reading clubs, neighborhood festivals, youth mentoring.',
        },
        {
          id: 'product',
          num: '03',
          title: 'Product, Tech & Experience',
          roleLine: 'Code · UX · Accessibility · Offline-first',
          description: 'Make every journey effortless, fast, and inclusive for every age group on mobile and desktop.',
        },
        {
          id: 'story',
          num: '04',
          title: 'Design, Storytelling & Languages',
          roleLine: 'Illustration · Media · Translation',
          description: 'Give every initiative a warm, unmistakable multilingual voice that attracts new minds and partners.',
        },
        {
          id: 'partners',
          num: '05',
          title: 'Partnerships & Field Growth',
          roleLine: 'Pilot clubs · Sponsors · Local networks',
          description: 'Open doors, connect local leaders, and help roll out ideas across new cities and associations.',
        },
      ],
    },
    spark: {
      chapter: '04. Intuitive Idea Generator',
      title: 'Spark a fresh concept in one click',
      intro: 'Blend a universe, an audience, and an outcome to jumpstart an idea, then tailor it right inside the form.',
      generateBtn: 'Generate a new spark',
      useIdeaBtn: 'Use this idea',
      domains: [
        'a sports & performing arts festival',
        'an intergenerational civic lab',
        'a shared equipment & craft library',
        'a youth-and-senior mentorship program',
        'a mobile neighborhood cultural academy',
        'a solidarity network of open clubs',
      ],
      audiences: [
        'curious, creative teenagers',
        'emerging women and girl leaders',
        'seniors carrying rare know-how',
        'families and local volunteers',
        'coaches, artists, and organizers',
      ],
      outcomes: [
        'create a beloved monthly gathering',
        'pass on practical skills for free',
        'fund local initiatives transparently',
        'spot hidden talent outside usual paths',
        'build lasting bridges across generations',
      ],
      template: 'What if we launched {domain} for {audience}, designed to {outcome}?',
    },
    impact: {
      chapter: '05. Intended Footprint',
      title: 'Ideas that leave the screen to transform real places',
      intro: 'Each selected proposal follows a tight cycle: collective framing, live pilot in a partner club or association, impact review, and open sharing.',
      metrics: [
        { value: '100%', label: 'Open to all ages and genders' },
        { value: '5', label: 'Languages with zero barriers' },
        { value: '∞', label: 'Room for original concepts' },
      ],
    },
    ideasWall: {
      chapter: '06. Community Idea Seeds',
      title: 'Back the ideas that inspire you',
      intro: 'Upvote priority tracks to help shape our next pilot launches.',
      voteLabel: 'Support',
      votedLabel: 'Supported',
      communityLabel: 'Community proposal',
      seeds: [
        {
          id: 'seed-intergen',
          category: 'Culture & Bond',
          title: 'Intergenerational Mentorship Circles',
          summary: 'Pair an experienced mentor (crafts, writing, chess, ops) with a young creator to launch a 30-day community project.',
          baseVotes: 42,
        },
        {
          id: 'seed-culture-sport',
          category: 'Events',
          title: 'Sports, Music & Dialogue Nights',
          summary: 'Open clubs one evening a month to blend friendly matches, open-mic music, and civic talks.',
          baseVotes: 37,
        },
        {
          id: 'seed-open-lab',
          category: 'Concept',
          title: 'Board of Bold Ideas',
          summary: 'A rotating council spanning all ages selecting one daring idea each quarter to prototype in pilot clubs.',
          baseVotes: 51,
        },
        {
          id: 'seed-kit',
          category: 'Associations',
          title: 'Open Starter Kit for Small Nonprofits',
          summary: 'Share onboarding kits, templates, and playbooks so grassroots associations take off smoothly.',
          baseVotes: 29,
        },
      ],
    },
    form: {
      chapter: '07. Take Action',
      title: 'Share your idea or join the co-creation team',
      intro: 'A few clear lines are enough. Your submission goes directly to leadership and joins the idea wall.',
      nameLabel: 'Your name or handle',
      namePlaceholder: 'e.g. Maya, Karim, Cultural Collective…',
      emailLabel: 'Contact (email or phone)',
      emailPlaceholder: 'you@example.com',
      trackLabel: 'Contribution track',
      modeLabel: 'How would you like to join?',
      modes: ['Co-creator / Active member', 'Partner / Organization', 'Project collaborator', 'Mentor / Critical thinker', 'Local ambassador'],
      ageLabel: 'Age group (optional)',
      ageOptions: ['Prefer not to say', 'Under 20', '20 – 35', '36 – 55', '56+'],
      ideaTitleLabel: 'Title of your idea or proposal',
      ideaTitlePlaceholder: 'e.g. Youth theater & confidence labs inside clubs',
      messageLabel: 'Describe your vision & what you want to build',
      messagePlaceholder: 'Outline the concept, who it serves, why it matters, and the mark you want to make together…',
      submitBtn: 'Submit proposal',
      successTitle: 'Thank you! Your mark has begun.',
      successText: 'Your idea has been recorded and sent to the team for review and follow-up.',
      errorMissing: 'Please provide at least your name, an idea title, and a short description.',
      recentTitle: 'Your recently submitted proposals',
    },
    closing: {
      title: 'Ready to co-author what comes next?',
      text: 'Share this page with someone brilliant in your circle — a friend, sister, teacher, parent, or association leader.',
      button: 'Copy invite link',
    },
  },

  es: {
    banner: {
      kicker: 'Llamada a la co-creación · Abierta a todos',
      title: '¿Tienes ideas brillantes? Deja tu huella con nosotros',
      subtitle:
        'Buscamos mentes inquietas, socios y creadores de todas las edades y géneros para dar forma al futuro de los clubes, asociaciones y cultura.',
      cta: 'Unirme al colectivo',
      ariaLabel: 'Abrir la página de co-creación y colaboración',
    },
    nav: {
      back: 'Volver',
      share: 'Compartir llamada',
      copied: 'Enlace y mensaje copiados',
      scrollToForm: 'Proponer mi idea',
    },
    hero: {
      kicker: 'Iniciativa abierta · Asociaciones, Clubes y Cultura',
      title: 'Construyamos juntos una plataforma que marque a toda una generación',
      lead:
        'Las grandes ideas no tienen edad, género ni fronteras. Reunimos mentes brillantes, curiosas y exigentes — pensadores, creativos, mentores y socios — para desarrollar un ecosistema asociativo, deportivo y cultural único.',
      primaryCta: 'Proponer idea y unirme',
      secondaryCta: 'Explorar áreas',
      principlesLine: 'Todas las edades · Todos los géneros · Inteligencia colectiva · Impacto real',
    },
    manifesto: {
      chapter: '01. El Manifiesto',
      title: 'Una ambición sencilla: dar un hogar vivo a las ideas que elevan a la comunidad',
      paragraphs: [
        'Demasiado talento se queda observando porque las asociaciones, clubes y proyectos culturales carecen de herramientas modernas y espacios abiertos a la innovación.',
        'Construimos lo contrario: un laboratorio ciudadano donde cada concepto útil, formato cultural y alianza inteligente puede cobrar vida y dejar huella.',
        'Tengas 17 o 72 años: aquí solo cuentan la claridad de tu visión y las ganas de construir juntos.',
      ],
      quote: 'Una idea común sigue siendo un deseo; compartida con mentes exigentes se convierte en legado.',
      quoteAuthor: 'Colectivo PulseClub · Co-Creación',
    },
    who: {
      chapter: '02. A Quién Buscamos',
      title: 'Mentes despiertas y complementarias listas para actuar',
      intro: 'No exigimos títulos rígidos. Valoramos el pensamiento lógico, la valentía creativa y el compromiso con el bien común.',
      pillars: [
        { title: 'Pensadores analíticos y visionarios', text: 'Detectas fricciones invisibles, conectas mundos distintos y conviertes problemas complejos en soluciones claras.' },
        { title: 'Intergeneracional e inclusivo', text: 'La audacia joven unida a la experiencia mayor, respetando plenamente todos los géneros y orígenes.' },
        { title: 'Pasión por lo asociativo y cultural', text: 'Clubes deportivos, teatro, lectura, arte, ciencia y voluntariado: crees en el vínculo humano.' },
        { title: 'Socios y co-creadores', text: 'Quieres ir más allá de opinar: deseas firmar un proyecto real y ver tu impacto.' },
      ],
    },
    tracks: {
      chapter: '03. Áreas de Colaboración',
      title: 'Cinco formas concretas de dejar tu marca',
      intro: 'Elige el camino que mejor encaja contigo o inventa un nuevo rol.',
      items: [
        { id: 'strategy', num: '01', title: 'Estrategia y Concepto', roleLine: 'Visión · Sostenibilidad · Gobernanza', description: 'Co-diseñar la evolución de la plataforma y los puentes entre deporte, asociaciones y cultura.' },
        { id: 'culture', num: '02', title: 'Asociaciones, Cultura y Eventos', roleLine: 'Programación · Talleres · Comunidad', description: 'Crear formatos híbridos memorables: noches culturales, clubes de lectura, festivales y mentoría.' },
        { id: 'product', num: '03', title: 'Producto y Tecnología', roleLine: 'Código · UX · Accesibilidad', description: 'Hacer cada experiencia simple, rápida e inclusiva para todas las edades.' },
        { id: 'story', num: '04', title: 'Diseño, Relato e Idiomas', roleLine: 'Ilustración · Medios · Traducción', description: 'Dar una voz cálida y multilingüe que inspire a nuevos talentos y aliados.' },
        { id: 'partners', num: '05', title: 'Alianzas y Desarrollo Local', roleLine: 'Clubes piloto · Mecenazgo · Redes', description: 'Abrir puertas y acompañar la expansión real hacia nuevas ciudades y asociaciones.' },
      ],
    },
    spark: {
      chapter: '04. Generador Intuitivo de Ideas',
      title: 'Enciende una nueva propuesta en un clic',
      intro: 'Combina un ámbito, un público y un impacto para iniciar un concepto y personalizarlo en el formulario.',
      generateBtn: 'Generar nueva pista',
      useIdeaBtn: 'Usar esta idea',
      domains: ['un festival de deporte y artes vivas', 'un laboratorio cívico intergeneracional', 'una biblioteca compartida de recursos', 'un programa de mentoría jóvenes y mayores', 'una academia cultural itinerante', 'una red solidaria de clubes abiertos'],
      audiences: ['adolescentes curiosos y creativos', 'mujeres y jóvenes líderes', 'mayores con gran experiencia', 'familias y voluntarios locales', 'entrenadores, artistas y organizadores'],
      outcomes: ['crear un encuentro mensual inolvidable', 'compartir habilidades prácticas gratis', 'financiar iniciativas locales con transparencia', 'descubrir talento fuera de lo común', 'construir puentes duraderos entre generaciones'],
      template: '¿Y si lanzamos {domain} para {audience}, con el objetivo de {outcome}?',
    },
    impact: {
      chapter: '05. La Huella Buscada',
      title: 'Ideas que salen de la pantalla para transformar la realidad',
      intro: 'Cada propuesta elegida sigue un ciclo corto: diseño colectivo, piloto en un club o asociación, evaluación y expansión abierta.',
      metrics: [
        { value: '100%', label: 'Abierto a todas las edades y géneros' },
        { value: '5', label: 'Idiomas sin barreras' },
        { value: '∞', label: 'Espacio para ideas originales' },
      ],
    },
    ideasWall: {
      chapter: '06. Semillas de la Comunidad',
      title: 'Apoya las ideas que te inspiran',
      intro: 'Vota las propuestas prioritarias para guiar nuestros próximos proyectos piloto.',
      voteLabel: 'Apoyar',
      votedLabel: 'Apoyado',
      communityLabel: 'Propuesta comunitaria',
      seeds: [
        { id: 'seed-intergen', category: 'Cultura y Vínculo', title: 'Círculos de Mentoría Intergeneracional', summary: 'Unir a un mentor con experiencia y a una persona joven para crear un proyecto en 30 días.', baseVotes: 42 },
        { id: 'seed-culture-sport', category: 'Eventos', title: 'Noches de Deporte, Música y Diálogo', summary: 'Abrir los clubes una noche al mes mezclando torneos, música en vivo y conversación ciudadana.', baseVotes: 37 },
        { id: 'seed-open-lab', category: 'Concepto', title: 'Consejo de Ideas Audaces', summary: 'Un comité rotativo de todas las edades que elige una idea cada trimestre para prototipar.', baseVotes: 51 },
        { id: 'seed-kit', category: 'Asociaciones', title: 'Kit Abierto para Pequeñas Asociaciones', summary: 'Compartir guías y plantillas gratuitas para ayudar a las nuevas asociaciones a despegar.', baseVotes: 29 },
      ],
    },
    form: {
      chapter: '07. Pasa a la Acción',
      title: 'Propón tu idea o únete al equipo',
      intro: 'Unas pocas líneas claras bastan. Tu propuesta llega directamente al equipo y al muro de ideas.',
      nameLabel: 'Tu nombre o seudónimo',
      namePlaceholder: 'Ej. Elena, Karim, Colectivo Cultural…',
      emailLabel: 'Contacto (correo o teléfono)',
      emailPlaceholder: 'tu@ejemplo.com',
      trackLabel: 'Área de contribución',
      modeLabel: '¿Cómo deseas participar?',
      modes: ['Co-creador / Miembro activo', 'Socio / Organización', 'Colaborador puntual', 'Mentor / Pensador crítico', 'Embajador local'],
      ageLabel: 'Rango de edad (opcional)',
      ageOptions: ['Sin especificar', 'Menos de 20', '20 – 35', '36 – 55', '56+'],
      ideaTitleLabel: 'Título de tu idea o propuesta',
      ideaTitlePlaceholder: 'Ej. Talleres de teatro y confianza en los clubes',
      messageLabel: 'Cuenta tu visión y qué te gustaría construir',
      messagePlaceholder: 'Describe la idea, el público y el impacto que imaginas junto a nosotros…',
      submitBtn: 'Enviar propuesta',
      successTitle: '¡Gracias! Tu huella ya empezó.',
      successText: 'Tu idea fue registrada y enviada para revisión y contacto.',
      errorMissing: 'Por favor indica tu nombre, un título de idea y una breve descripción.',
      recentTitle: 'Tus últimas propuestas',
    },
    closing: {
      title: '¿Listo para co-escribir el siguiente capítulo?',
      text: 'Comparte esta página con alguien brillante de tu entorno.',
      button: 'Copiar enlace de invitación',
    },
  },

  zh: {
    banner: {
      kicker: '开放共创计划 · 面向所有人',
      title: '拥有闪亮的想法？与我们一起留下你的印记',
      subtitle: '我们正在寻找不限年龄与性别的敏锐头脑、合作伙伴与创造者，共同塑造体育俱乐部、协会与文化的未来。',
      cta: '加入共创',
      ariaLabel: '打开共创与合作页面',
    },
    nav: {
      back: '返回',
      share: '分享倡议',
      copied: '已复制链接与邀请语',
      scrollToForm: '提交我的想法',
    },
    hero: {
      kicker: '开放倡议 · 协会、俱乐部与文化',
      title: '携手打造一个为世代留下印记的平台',
      lead: '伟大的想法无关年龄、性别与边界。我们汇聚好奇、敏锐、敢于突破的思考者、创作者、导师与伙伴，共同构想并落地非凡的体育、协会与文化生态。',
      primaryCta: '提交想法并加入',
      secondaryCta: '探索方向',
      principlesLine: '不限年龄 · 不限性别 · 集体智慧 · 真实影响',
    },
    manifesto: {
      chapter: '01. 宣言',
      title: '一个简单的初心：让有价值的想法拥有生长的家园',
      paragraphs: [
        '许多优秀的人才停留在观望，因为俱乐部、公益协会与文化项目缺乏现代工具和真正开放的创新空间。',
        '我们正在打造一个充满活力的共创实验室，让每一个务实构想、文化新形式与真诚合作都能迅速落地并长久留存。',
        '无论你 17 岁还是 72 岁，只看思想的清晰度与共同行动的热情。',
      ],
      quote: '普通的想法止步于愿望；与敏锐头脑碰撞的想法会成为传承。',
      quoteAuthor: 'PulseClub 共创社群',
    },
    who: {
      chapter: '02. 我们在寻找谁',
      title: '敏锐、互补、愿意付诸行动的伙伴',
      intro: '不设刻板的学历门槛，我们更看重清晰的逻辑、创造的勇气与服务社群的真诚。',
      pillars: [
        { title: '分析型与远见型思考者', text: '能发现隐藏痛点，跨界连接思路，将复杂问题转化为清晰方案。' },
        { title: '跨代际与全面包容', text: '让年轻人的锐气与长辈的智慧相遇，平等欢迎每一种性别与背景。' },
        { title: '热爱协会与文化事业', text: '体育俱乐部、戏剧、阅读、艺术、公益志愿——你相信人与人的联结。' },
        { title: '合作伙伴与共建成员', text: '不仅提出建议，更希望亲自署名并看到自己的印记落地现实。' },
      ],
    },
    tracks: {
      chapter: '03. 合作方向',
      title: '五种切实可行的方式留下你的印记',
      intro: '选择最契合你特长的轨道，或提出一个全新的角色。',
      items: [
        { id: 'strategy', num: '01', title: '战略与概念架构', roleLine: '愿景 · 可持续 · 治理', description: '共同设计平台演进路径，连接体育、协会与文化生态。' },
        { id: 'culture', num: '02', title: '协会、文化与活动', roleLine: '策划 · 工作坊 · 社群连结', description: '打造令人难忘的跨界活动：运动后文化夜、读书会、社区节与青年导师计划。' },
        { id: 'product', num: '03', title: '产品与技术体验', roleLine: '开发 · 交互 · 无障碍', description: '让每个年龄段在手机和电脑上都能轻松、流畅地使用。' },
        { id: 'story', num: '04', title: '设计、叙事与多语言', roleLine: '插画 · 内容 · 翻译', description: '为每个项目赋予温暖清晰的多语言表达，吸引更多伙伴加入。' },
        { id: 'partners', num: '05', title: '合作拓展与实地推进', roleLine: '试点俱乐部 · 资助方 · 本地网络', description: '连接本地资源，推动优秀创意走进更多城市与协会。' },
      ],
    },
    spark: {
      chapter: '04. 灵感生成器',
      title: '一键触发新的创意火花',
      intro: '组合一个领域、一类人群与一种影响，快速生成构想并一键填入申请表。',
      generateBtn: '生成新灵感',
      useIdeaBtn: '采用此创意',
      domains: ['体育与现场艺术节', '跨代际社区共创实验室', '共享装备与工具图书馆', '青年与长辈互助导师计划', '社区流动文化学院', '开放式公益俱乐部联盟'],
      audiences: ['充满好奇的青少年', '女性与青年领袖', '拥有丰富经验的长辈', '社区家庭与志愿者', '教练、艺术家与组织者'],
      outcomes: ['打造每月一次的温暖聚会', '免费传承实用技能', '透明资助本地公益项目', '发掘传统渠道外的隐藏人才', '架起跨代际的持久桥梁'],
      template: '如果我们为{audience}发起{domain}，以实现{outcome}呢？',
    },
    impact: {
      chapter: '05. 目标印记',
      title: '走出屏幕，真正改变社区现场',
      intro: '每个入选构想都将经历短周期验证：集体打磨、在合作俱乐部或协会试点、评估影响、再开放共享。',
      metrics: [
        { value: '100%', label: '向所有年龄与性别开放' },
        { value: '5', label: '五种语言无障碍沟通' },
        { value: '∞', label: '拥抱一切原创想法' },
      ],
    },
    ideasWall: {
      chapter: '06. 社群创意种子',
      title: '支持启发你的创意',
      intro: '为优先方向投票，助力决定下一批试点项目。',
      voteLabel: '支持',
      votedLabel: '已支持',
      communityLabel: '社群提案',
      seeds: [
        { id: 'seed-intergen', category: '文化连结', title: '跨代际导师圈', summary: '让资深导师与年轻创作者结对，在 30 天内共创一个公益小项目。', baseVotes: 42 },
        { id: 'seed-culture-sport', category: '活动', title: '运动、音乐与对话之夜', summary: '每月开放一晚，融合友谊赛、不插电演出与社区圆桌讨论。', baseVotes: 37 },
        { id: 'seed-open-lab', category: '理念', title: '大胆想法委员会', summary: '由不同年龄成员轮值组成，每季度评选一个创意进入试点。', baseVotes: 51 },
        { id: 'seed-kit', category: '协会', title: '小型协会开源启动包', summary: '共享免费运营模板与指南，帮助新生公益协会快速起步。', baseVotes: 29 },
      ],
    },
    form: {
      chapter: '07. 立即行动',
      title: '提交你的想法或加入共创团队',
      intro: '几句清晰的话就足够。你的提案会直接送达团队并展示在创意墙上。',
      nameLabel: '你的名字或昵称',
      namePlaceholder: '例如：林晓、Karim、文化协会…',
      emailLabel: '联系方式（邮箱或电话）',
      emailPlaceholder: 'you@example.com',
      trackLabel: '希望参与的方向',
      modeLabel: '希望以何种方式加入？',
      modes: ['共创者 / 核心成员', '合作伙伴 / 机构', '项目协作者', '导师 / 顾问', '本地大使'],
      ageLabel: '年龄段（选填）',
      ageOptions: ['不填写', '20 岁以下', '20 – 35 岁', '36 – 55 岁', '56 岁以上'],
      ideaTitleLabel: '想法或提案标题',
      ideaTitlePlaceholder: '例如：俱乐部内的青年戏剧与自信工作坊',
      messageLabel: '描述你的愿景与想共建的内容',
      messagePlaceholder: '介绍你的想法、服务人群，以及希望共同留下的印记…',
      submitBtn: '提交提案',
      successTitle: '感谢你！你的印记已经启程。',
      successText: '你的想法已保存并发送给团队审核与联系。',
      errorMissing: '请至少填写你的名字、想法标题和简短描述。',
      recentTitle: '你最近提交的提案',
    },
    closing: {
      title: '准备好共同书写下一章了吗？',
      text: '将这个页面分享给你身边闪耀的头脑。',
      button: '复制邀请链接',
    },
  },
};
