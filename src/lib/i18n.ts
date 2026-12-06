import { Language } from '@/types/qt';

export const LANGUAGES: { id: Language; label: string; shortLabel: string }[] = [
  { id: 'ko', label: '한국어', shortLabel: 'KO' },
  { id: 'en', label: 'English', shortLabel: 'EN' },
  { id: 'fr', label: 'Français', shortLabel: 'FR' },
];

export function normalizeLanguage(value: string | null | undefined): Language {
  if (value === 'en' || value === 'fr' || value === 'ko') return value;
  return 'ko';
}

export const UI_TEXT: Record<
  Language,
  {
    brandSub: string;
    brandTitle: string;
    prevDay: string;
    nextDay: string;
    todayBadge: string;
    backToToday: string;
    printBtn: string;
    printHeader: string;
    printWeekTitle: string;
    printMonthTitle: string;
    printMonthSub: string;
    noWeekData: (start: string, end: string) => string;
    noMonthData: (ym: string) => string;
    meditationLabel: string;
    identityTagline: string;
    todaysPraise: string;
    listenPraise: string;
    tabs: {
      prayer: string;
      scripture: string;
      meditation: string;
      note: string;
      plan: string;
    };
    tabNavAria: string;
    noMeditationForDate: (date: string) => string;
    openPlanBtn: string;
    goTodayBtn: string;
    todaysWord: string;
    bibleVersionAria: string;
    loadingScripture: string;
    retryBtn: string;
    loadErrorFallback: string;
    nextToMeditationBtn: string;
    intoTheWord: string;
    todaysPrayerTitle: string;
    prayerPauseNote: string;
    nextToNoteBtn: string;
    fontNormal: string;
    fontLarge: string;
    fontXLarge: string;
    printBookletTitle: string;
    printScriptureHeading: string;
    printGuideHeading: string;
    printQ1: string;
    printQ2: string;
    printPrayerHeading: string;
    printNoteHeading: string;
    printVerseNoteLabel: string;
    printActionNoteLabel: string;
    printPrayerNoteLabel: string;
    seasonAdvent: string;
    seasonLent: string;
    opening: {
      badge: string;
      quote: string;
      prayersHeading: string;
      prayers: { label: string; text: string }[];
      declarationsHeading: string;
      nameInputAria: string;
      namePlaceholder: string;
      defaultName: string;
      declarations: {
        a: string;
        b: (name: string) => string;
        c: string;
      };
      guidesHeading: string;
      stepPrefix: string;
      guides: { label: string; text: string }[];
      nextBtn: string;
    };
    guide: {
      heading: string;
      hint: string;
      q1: string;
      q2: string;
    };
    note: {
      heading: string;
      description: string;
      verseLabel: string;
      versePlaceholder: string;
      actionLabel: string;
      actionPlaceholder: string;
      prayerLabel: string;
      prayerPlaceholder: string;
      completionHeading: string;
      completionDone: string;
      completionHint: string;
      completionButton: string;
      completionUndo: string;
      completionPlan: string;
      storageError: string;
      saveBtn: string;
      savedBtn: string;
      copyBtn: string;
      copiedBtn: string;
      shareHeader: (date: string) => string;
      shareVerseLabel: string;
      shareActionLabel: string;
      sharePrayerLabel: string;
      emptyNote: string;
    };
    plan: {
      heading: string;
      loading: string;
      prevMonth: string;
      nextMonth: string;
      monthFormat: (year: number, month: number) => string;
      weekdays: string[];
      todayBadge: string;
      footerHint: string;
      goTodayBtn: string;
      legendLabel: string;
      openMeditationBtn: string;
      noPlanForDay: string;
      cellAria: (month: number, day: number, hasPlan: boolean) => string;
      cellTitle: (date: string, book?: string, range?: string) => string;
    };
  }
> = {
  ko: {
    brandSub: 'Sarang Church Daily',
    brandTitle: '사랑교회 매일 말씀 묵상',
    prevDay: '이전 날',
    nextDay: '다음 날',
    todayBadge: '오늘',
    backToToday: '오늘로 돌아가기',
    printBtn: '인쇄',
    printHeader: '책자 미리 인쇄 (Letter 가로 2단)',
    printWeekTitle: '이번 주 묵상 인쇄 (7일치)',
    printMonthTitle: '이번 달 전체 인쇄 (한 달치)',
    printMonthSub: '전체 등록 본문',
    noWeekData: (s, e) => `해당 주간(${s} ~ ${e})에 등록된 묵상 본문이 없습니다.`,
    noMonthData: (ym) => `해당 월(${ym})에 등록된 묵상 본문이 없습니다.`,
    meditationLabel: '묵상',
    identityTagline: '내가 말씀을, 말씀이 나를 읽어가는 시간',
    todaysPraise: '오늘의 찬양',
    listenPraise: '듣기',
    tabs: {
      prayer: '기도',
      scripture: '본문',
      meditation: '묵상',
      note: '기록',
      plan: '읽기표',
    },
    tabNavAria: '묵상 순서 메뉴',
    noMeditationForDate: (d) => `선택하신 날짜(${d})에 등록된 묵상 본문이 없습니다.`,
    openPlanBtn: '읽기표 달력 열기',
    goTodayBtn: '오늘의 묵상으로 이동',
    todaysWord: '오늘의 말씀',
    bibleVersionAria: '성경 번역본',
    loadingScripture: '본문을 불러오는 중...',
    retryBtn: '다시 시도',
    loadErrorFallback: '본문 조회 실패',
    nextToMeditationBtn: '말씀 묵상 이어서 읽기 →',
    intoTheWord: '말씀 속으로',
    todaysPrayerTitle: '오늘의 기도 & 머무름',
    prayerPauseNote: '(잠시 기도로 주님의 임재 앞에 조용히 머무릅니다.)',
    nextToNoteBtn: '나의 묵상 기록 남기기 →',
    fontNormal: '기본 글씨',
    fontLarge: '큰 글씨',
    fontXLarge: '아주 큰 글씨',
    printBookletTitle: '사랑교회 매일 말씀 묵상',
    printScriptureHeading: '성경 본문',
    printGuideHeading: '묵상과 나눔 가이드',
    printQ1: 'Q1. 하나님은 어떤 분이신가요?',
    printQ2: 'Q2. 나에게 주시는 교훈과 적용은 무엇인가요?',
    printPrayerHeading: '오늘의 기도',
    printNoteHeading: '나의 묵상 기록 & 결단',
    printVerseNoteLabel: '마음에 남는 구절/깨달음:',
    printActionNoteLabel: '순종 결단:',
    printPrayerNoteLabel: '오늘의 기도:',
    seasonAdvent: '대림절',
    seasonLent: '사순절',
    opening: {
      badge: '묵상을 위한 기도',
      quote: '“주님 말씀해 주세요. 제가 듣고 따르기 원합니다.”',
      prayersHeading: '1. 마음 열기 기도',
      prayers: [
        {
          label: 'A',
          text: '예수님, 제 안에 가득 차 있는 죄와 잘못된 생각들을 십자가의 은혜로 용서해 주세요.',
        },
        {
          label: 'B',
          text: '성령님만이 하나님의 말씀을 알려주실 수 있는 분임을 믿습니다. 저에게 말씀의 의미를 가르쳐주세요.',
        },
        {
          label: 'C',
          text: '주님, 내가 듣고 싶은 말이 아니라, 주님이 말씀하기 원하시는 것을 듣게 해주세요. 나의 마음이 주님을 앞서가지 않기 원합니다.',
        },
      ],
      declarationsHeading: '2. 영적 선포 (믿음의 약 먹기)',
      nameInputAria: '내 이름',
      namePlaceholder: '내 이름 입력 (예: 에녹)',
      defaultName: '000',
      declarations: {
        a: '하나님, 나는 하나님의 존귀한 자녀입니다.',
        b: (name) => `${name}아(야), 나는 하나님의 존귀한 자녀야.`,
        c: '사단아, 나는 하나님의 존귀한 자녀다.',
      },
      guidesHeading: '3. 말씀 읽기 가이드',
      stepPrefix: 'Step',
      guides: [
        { label: 'A', text: '눈으로 본문의 흐름을 파악하며 읽기' },
        { label: 'B', text: '가장 마음에 와닿는 단어나 구절에 밑줄 그으며 읽기' },
        { label: 'C', text: '한 번 더 소리 내어 크게 읽기' },
      ],
      nextBtn: '기도를 마쳤습니다. 오늘의 본문 읽기 →',
    },
    guide: {
      heading: '묵상과 나눔 가이드',
      hint: '질문을 눌러 묵상 포인트 보기',
      q1: 'Q1. 하나님은 어떤 분이신가요?',
      q2: 'Q2. 나에게 주시는 교훈과 적용은 무엇인가요?',
    },
    note: {
      heading: '나의 묵상 기록 & 결단',
      description:
        '작성하신 내용은 현재 기기에 안전하게 저장되며, 복사해 소그룹에 나눌 수 있습니다.',
      verseLabel: '마음에 남는 한 구절 & 깨달음',
      versePlaceholder: '오늘 본문 중 가장 마음에 와닿은 구절과 주신 마음을 적어보세요.',
      actionLabel: '오늘 나의 구체적 순종 결단',
      actionPlaceholder: '가정과 일터에서 오늘 바로 실천할 한 가지 순종을 적어보세요.',
      prayerLabel: '오늘의 기도',
      prayerPlaceholder: '오늘 말씀을 통해 깨달은 것을 마음에 담아 하나님께 드리는 기도를 적어보세요.',
      completionHeading: "오늘의 묵상을 마무리하며",
      completionDone: "묵상을 마쳤습니다",
      completionHint: "마음에 새긴 말씀을 삶 속에서 실천하세요.",
      completionButton: "묵상 완료하기",
      completionUndo: "묵상 완료됨 · 완료 취소",
      completionPlan: "읽기표 확인하기",
      storageError: "기기에 저장하지 못했습니다. 다시 시도해 주세요.",
      saveBtn: '내 기기에 저장',
      savedBtn: '저장 완료',
      copyBtn: '나눔용 복사',
      copiedBtn: '복사됨',
      shareHeader: (date) => `[사랑교회 매일묵상 나눔 - ${date}]`,
      shareVerseLabel: '마음에 남는 구절 & 깨달음:',
      shareActionLabel: '오늘 나의 순종 결단:',
      sharePrayerLabel: '오늘의 기도:',
      emptyNote: '(기록 없음)',
    },
    plan: {
      heading: '말씀 읽기표',
      loading: '불러오는 중...',
      prevMonth: '이전 달',
      nextMonth: '다음 달',
      monthFormat: (y, m) => `${y}년 ${m}월`,
      weekdays: ['주일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
      todayBadge: '오늘',
      footerHint: '날짜 칸을 누르면 해당 날의 묵상으로 이동합니다.',
      goTodayBtn: '오늘 본문으로 →',
      legendLabel: '말씀 읽기 일정',
      openMeditationBtn: '말씀 묵상하기 →',
      noPlanForDay: '등록된 말씀 일정이 없습니다.',
      cellAria: (m, d, hasPlan) =>
        `${m}월 ${d}일${hasPlan ? ' 말씀 일정 있음' : ''}`,
      cellTitle: (date, book, range) =>
        book && range ? `${date} ${book} ${range}` : date,
    },
  },
  en: {
    brandSub: 'Sarang Church Daily',
    brandTitle: 'Sarang Church Daily QT',
    prevDay: 'Previous day',
    nextDay: 'Next day',
    todayBadge: 'Today',
    backToToday: 'Back to Today',
    printBtn: 'Print',
    printHeader: 'Booklet Print (Letter Landscape 2-Col)',
    printWeekTitle: 'Print This Week (7 Days)',
    printMonthTitle: 'Print This Month (Full Month)',
    printMonthSub: 'All published meditations',
    noWeekData: (s, e) => `No meditations found for ${s} ~ ${e}.`,
    noMonthData: (ym) => `No meditations found for ${ym}.`,
    meditationLabel: 'QT',
    identityTagline: 'A time when I read the Word, and the Word reads me',
    todaysPraise: "Today's Praise",
    listenPraise: 'Listen',
    tabs: {
      prayer: 'Prayer',
      scripture: 'Scripture',
      meditation: 'Reflect',
      note: 'Journal',
      plan: 'Plan',
    },
    tabNavAria: 'Meditation steps',
    noMeditationForDate: (d) => `No meditation registered for ${d}.`,
    openPlanBtn: 'Open Reading Plan',
    goTodayBtn: "Go to Today's QT",
    todaysWord: "Today's Scripture",
    bibleVersionAria: 'Bible translation',
    loadingScripture: 'Loading scripture...',
    retryBtn: 'Retry',
    loadErrorFallback: 'Failed to load scripture',
    nextToMeditationBtn: 'Continue to Reflection →',
    intoTheWord: 'Into the Word',
    todaysPrayerTitle: "Today's Prayer & Stillness",
    prayerPauseNote: '(Pause quietly in prayer before the presence of the Lord.)',
    nextToNoteBtn: 'Write My Reflection Note →',
    fontNormal: 'Default font size',
    fontLarge: 'Large font size',
    fontXLarge: 'Extra large font size',
    printBookletTitle: 'Sarang Church Daily QT',
    printScriptureHeading: 'Scripture',
    printGuideHeading: 'Reflection & Sharing Guide',
    printQ1: 'Q1. Who is God in this passage?',
    printQ2: 'Q2. What lesson and application is God giving me?',
    printPrayerHeading: "Today's Prayer",
    printNoteHeading: 'My Reflection & Commitment',
    printVerseNoteLabel: 'Verse / Insight:',
    printActionNoteLabel: 'Obedience Step:',
    printPrayerNoteLabel: 'My Prayer Today:',
    seasonAdvent: 'Advent',
    seasonLent: 'Lent',
    opening: {
      badge: 'Prayer for Meditation',
      quote: '“Speak, Lord, for I am listening and desire to follow.”',
      prayersHeading: '1. Prayer to Open the Heart',
      prayers: [
        {
          label: 'A',
          text: 'Jesus, forgive the sins and wrong thoughts filling my heart by the grace of Your cross.',
        },
        {
          label: 'B',
          text: 'I trust that only the Holy Spirit can make God’s Word known. Teach me the meaning of Your Word.',
        },
        {
          label: 'C',
          text: 'Lord, help me hear not merely what I want to hear, but what You desire to speak. Keep my heart from running ahead of You.',
        },
      ],
      declarationsHeading: '2. Spiritual Declaration (Medicine of Faith)',
      nameInputAria: 'My name',
      namePlaceholder: 'Your name (e.g., Enoch)',
      defaultName: '000',
      declarations: {
        a: 'God, I am a precious child of God.',
        b: (name) => `${name}, I am a precious child of God.`,
        c: 'Satan, I am a precious child of God.',
      },
      guidesHeading: '3. Guide for Reading Scripture',
      stepPrefix: 'Step',
      guides: [
        { label: 'A', text: 'Read with your eyes to trace the flow of the passage' },
        { label: 'B', text: 'Underline the words or verses that stand out most to your heart' },
        { label: 'C', text: 'Read the passage aloud once more' },
      ],
      nextBtn: 'I have prayed. Read Today’s Scripture →',
    },
    guide: {
      heading: 'Reflection & Sharing Guide',
      hint: 'Tap a question to reveal reflection prompts',
      q1: 'Q1. Who is God in this passage?',
      q2: 'Q2. What lesson and application is God giving me?',
    },
    note: {
      heading: 'My Reflection & Commitment',
      description:
        'Your notes are saved safely on this device and can be copied to share with your small group.',
      verseLabel: 'Meaningful Verse & Insight',
      versePlaceholder: 'Write down the verse that touched you most today and what the Lord spoke to your heart.',
      actionLabel: 'Concrete Step of Obedience Today',
      actionPlaceholder: 'Write one step of obedience you will practice at home or work today.',
      prayerLabel: 'My Prayer Today',
      prayerPlaceholder: 'Write your prayer to God in response to what you learned from today’s Scripture.',
      completionHeading: "Closing your meditation",
      completionDone: "Meditation completed",
      completionHint: "Live out the Word you have received.",
      completionButton: "Complete meditation",
      completionUndo: "Completed · Undo",
      completionPlan: "View reading plan",
      storageError: "Unable to save on this device. Please try again.",
      saveBtn: 'Save on Device',
      savedBtn: 'Saved',
      copyBtn: 'Copy to Share',
      copiedBtn: 'Copied',
      shareHeader: (date) => `[Sarang Church Daily QT Sharing - ${date}]`,
      shareVerseLabel: 'Meaningful Verse & Insight:',
      shareActionLabel: 'Concrete Step of Obedience Today:',
      sharePrayerLabel: 'My Prayer Today:',
      emptyNote: '(No entry)',
    },
    plan: {
      heading: 'Bible Reading Plan',
      loading: 'Loading...',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      monthFormat: (y, m) =>
        new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        }),
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      todayBadge: 'Today',
      footerHint: 'Tap a date to open that day’s meditation.',
      goTodayBtn: 'Go to Today →',
      legendLabel: 'Reading schedule',
      openMeditationBtn: 'Open Meditation →',
      noPlanForDay: 'No reading schedule for this date.',
      cellAria: (m, d, hasPlan) =>
        `${m}/${d}${hasPlan ? ', reading scheduled' : ''}`,
      cellTitle: (date, book, range) =>
        book && range ? `${date} · ${book} ${range}` : date,
    },
  },
  fr: {
    brandSub: 'Église Sarang Quotidien',
    brandTitle: 'Méditation Quotidienne (QT)',
    prevDay: 'Jour précédent',
    nextDay: 'Jour suivant',
    todayBadge: 'Aujourd’hui',
    backToToday: 'Retour à aujourd’hui',
    printBtn: 'Imprimer',
    printHeader: 'Impression livret (Lettre paysage 2 col.)',
    printWeekTitle: 'Imprimer cette semaine (7 jours)',
    printMonthTitle: 'Imprimer ce mois (Mois complet)',
    printMonthSub: 'Toutes les méditations publiées',
    noWeekData: (s, e) => `Aucune méditation trouvée pour ${s} ~ ${e}.`,
    noMonthData: (ym) => `Aucune méditation trouvée pour ${ym}.`,
    meditationLabel: 'QT',
    identityTagline: 'Un temps où je lis la Parole, et où la Parole me lit',
    todaysPraise: 'Louange du jour',
    listenPraise: 'Écouter',
    tabs: {
      prayer: 'Prière',
      scripture: 'Texte',
      meditation: 'Méditer',
      note: 'Journal',
      plan: 'Plan',
    },
    tabNavAria: 'Étapes de méditation',
    noMeditationForDate: (d) => `Aucune méditation enregistrée pour le ${d}.`,
    openPlanBtn: 'Ouvrir le calendrier de lecture',
    goTodayBtn: 'Aller au QT du jour',
    todaysWord: 'Parole du jour',
    bibleVersionAria: 'Version biblique',
    loadingScripture: 'Chargement du texte biblique...',
    retryBtn: 'Réessayer',
    loadErrorFallback: 'Échec du chargement du texte',
    nextToMeditationBtn: 'Continuer vers la méditation →',
    intoTheWord: 'Au cœur de la Parole',
    todaysPrayerTitle: 'Prière du jour & recueillement',
    prayerPauseNote: '(Demeurez un instant en silence dans la prière devant le Seigneur.)',
    nextToNoteBtn: 'Écrire mes notes de méditation →',
    fontNormal: 'Taille normale',
    fontLarge: 'Grande taille',
    fontXLarge: 'Très grande taille',
    printBookletTitle: 'Église Sarang — Méditation Quotidienne',
    printScriptureHeading: 'Texte biblique',
    printGuideHeading: 'Guide de méditation et de partage',
    printQ1: 'Q1. Qui est Dieu dans ce passage ?',
    printQ2: 'Q2. Quel enseignement et quelle application Dieu me donne-t-il ?',
    printPrayerHeading: 'Prière du jour',
    printNoteHeading: 'Mes notes & engagements',
    printVerseNoteLabel: 'Verset / Réflexion :',
    printActionNoteLabel: 'Engagement :',
    printPrayerNoteLabel: 'Ma prière du jour :',
    seasonAdvent: 'Avent',
    seasonLent: 'Carême',
    opening: {
      badge: 'Prière pour méditer',
      quote: '« Parle, Seigneur, j’écoute et je désire t’obéir. »',
      prayersHeading: '1. Prière pour ouvrir le cœur',
      prayers: [
        {
          label: 'A',
          text: 'Jésus, pardonne les péchés et les pensées mauvaises qui remplissent mon cœur par la grâce de ta croix.',
        },
        {
          label: 'B',
          text: 'Je crois que seul le Saint-Esprit peut faire connaître la Parole de Dieu. Enseigne-moi le sens de ta Parole.',
        },
        {
          label: 'C',
          text: 'Seigneur, aide-moi à entendre non seulement ce que je veux entendre, mais ce que tu désires dire. Garde mon cœur de devancer ta voix.',
        },
      ],
      declarationsHeading: '2. Déclaration spirituelle (Remède de foi)',
      nameInputAria: 'Mon prénom',
      namePlaceholder: 'Votre prénom (ex. : Énoch)',
      defaultName: '000',
      declarations: {
        a: 'Dieu, je suis un enfant précieux de Dieu.',
        b: (name) => `${name}, je suis un enfant précieux de Dieu.`,
        c: 'Satan, je suis un enfant précieux de Dieu.',
      },
      guidesHeading: '3. Guide pour lire l’Écriture',
      stepPrefix: 'Étape',
      guides: [
        { label: 'A', text: 'Lire des yeux pour saisir le fil du passage' },
        { label: 'B', text: 'Souligner les mots ou versets qui touchent le plus votre cœur' },
        { label: 'C', text: 'Relire le passage à voix haute une fois de plus' },
      ],
      nextBtn: 'J’ai prié. Lire le texte du jour →',
    },
    guide: {
      heading: 'Guide de méditation et de partage',
      hint: 'Appuyez sur une question pour voir les pistes',
      q1: 'Q1. Qui est Dieu dans ce passage ?',
      q2: 'Q2. Quel enseignement et quelle application Dieu me donne-t-il ?',
    },
    note: {
      heading: 'Mes notes & engagements',
      description:
        'Vos notes sont enregistrées sur cet appareil et peuvent être copiées pour votre petit groupe.',
      verseLabel: 'Verset marquant & réflexion',
      versePlaceholder: 'Notez le verset qui vous a touché aujourd’hui et ce que le Seigneur place sur votre cœur.',
      actionLabel: 'Engagement concret d’obéissance aujourd’hui',
      actionPlaceholder: 'Écrivez un geste concret d’obéissance à vivre aujourd’hui à la maison ou au travail.',
      prayerLabel: 'Ma prière du jour',
      prayerPlaceholder: 'Écrivez votre prière à Dieu en réponse à ce que vous avez découvert dans la Parole du jour.',
      completionHeading: "Pour conclure la méditation",
      completionDone: "Méditation terminée",
      completionHint: "Mettez en pratique la Parole reçue.",
      completionButton: "Terminer la méditation",
      completionUndo: "Terminée · Annuler",
      completionPlan: "Voir le plan de lecture",
      storageError: "Impossible d’enregistrer sur cet appareil. Réessayez.",
      saveBtn: 'Enregistrer',
      savedBtn: 'Enregistré',
      copyBtn: 'Copier pour partager',
      copiedBtn: 'Copié',
      shareHeader: (date) => `[Partage QT Église Sarang - ${date}]`,
      shareVerseLabel: 'Verset marquant & réflexion :',
      shareActionLabel: 'Engagement concret d’obéissance aujourd’hui :',
      sharePrayerLabel: 'Ma prière du jour :',
      emptyNote: '(Aucune note)',
    },
    plan: {
      heading: 'Calendrier de lecture biblique',
      loading: 'Chargement...',
      prevMonth: 'Mois précédent',
      nextMonth: 'Mois suivant',
      monthFormat: (y, m) =>
        new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('fr-CA', {
          year: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        }),
      weekdays: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
      todayBadge: 'Aujourd’hui',
      footerHint: 'Appuyez sur une date pour ouvrir la méditation du jour.',
      goTodayBtn: 'Aujourd’hui →',
      legendLabel: 'Lecture prévue',
      openMeditationBtn: 'Lire la méditation →',
      noPlanForDay: 'Aucune lecture prévue à cette date.',
      cellAria: (m, d, hasPlan) =>
        `${d}/${m}${hasPlan ? ', lecture prévue' : ''}`,
      cellTitle: (date, book, range) =>
        book && range ? `${date} · ${book} ${range}` : date,
    },
  },
};

const BOOK_NAMES_BY_LANG: Record<string, { ko: string; en: string; fr: string }> = {
  이사야: { ko: '이사야', en: 'Isaiah', fr: 'Ésaïe' },
  마태복음: { ko: '마태복음', en: 'Matthew', fr: 'Matthieu' },
  누가복음: { ko: '누가복음', en: 'Luke', fr: 'Luc' },
  빌립보서: { ko: '빌립보서', en: 'Philippians', fr: 'Philippiens' },
  요한복음: { ko: '요한복음', en: 'John', fr: 'Jean' },
  요한일서: { ko: '요한일서', en: '1 John', fr: '1 Jean' },
  요한1서: { ko: '요한1서', en: '1 John', fr: '1 Jean' },
  시편: { ko: '시편', en: 'Psalms', fr: 'Psaumes' },
  전도서: { ko: '전도서', en: 'Ecclesiastes', fr: 'Ecclésiaste' },
  창세기: { ko: '창세기', en: 'Genesis', fr: 'Genèse' },
  출애굽기: { ko: '출애굽기', en: 'Exodus', fr: 'Exode' },
  레위기: { ko: '레위기', en: 'Leviticus', fr: 'Lévitique' },
  민수기: { ko: '민수기', en: 'Numbers', fr: 'Nombres' },
  신명기: { ko: '신명기', en: 'Deuteronomy', fr: 'Deutéronome' },
  여호수아: { ko: '여호수아', en: 'Joshua', fr: 'Josué' },
  사사기: { ko: '사사기', en: 'Judges', fr: 'Juges' },
  룻기: { ko: '룻기', en: 'Ruth', fr: 'Ruth' },
  사무엘상: { ko: '사무엘상', en: '1 Samuel', fr: '1 Samuel' },
  사무엘하: { ko: '사무엘하', en: '2 Samuel', fr: '2 Samuel' },
  열왕기상: { ko: '열왕기상', en: '1 Kings', fr: '1 Rois' },
  열왕기하: { ko: '열왕기하', en: '2 Kings', fr: '2 Rois' },
  마가복음: { ko: '마가복음', en: 'Mark', fr: 'Marc' },
  사도행전: { ko: '사도행전', en: 'Acts', fr: 'Actes' },
  로마서: { ko: '로마서', en: 'Romans', fr: 'Romains' },
  고린도전서: { ko: '고린도전서', en: '1 Corinthians', fr: '1 Corinthiens' },
  고린도후서: { ko: '고린도후서', en: '2 Corinthians', fr: '2 Corinthiens' },
  갈라디아서: { ko: '갈라디아서', en: 'Galatians', fr: 'Galates' },
  에베소서: { ko: '에베소서', en: 'Ephesians', fr: 'Éphésiens' },
  골로새서: { ko: '골로새서', en: 'Colossians', fr: 'Colossiens' },
  히브리서: { ko: '히브리서', en: 'Hebrews', fr: 'Hébreux' },
  야고보서: { ko: '야고보서', en: 'James', fr: 'Jacques' },
  베드로전서: { ko: '베드로전서', en: '1 Peter', fr: '1 Pierre' },
  베드로후서: { ko: '베드로후서', en: '2 Peter', fr: '2 Pierre' },
  요한계시록: { ko: '요한계시록', en: 'Revelation', fr: 'Apocalypse' },
};

export function getLocalizedBookName(book: string, lang: Language): string {
  const entry = BOOK_NAMES_BY_LANG[book.trim()];
  if (!entry) return book;
  return entry[lang] || book;
}
