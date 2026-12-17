import type {
  AmbienceChannelId,
  CoopMissionState,
  ExtraVoiceSlotId,
  InteractiveCharacterId,
  LocalizedText,
  TunisianDialectId,
  TunisianRandomEvent,
} from '../types/game';

export const WELCOME_GREETING: {
  slotId: ExtraVoiceSlotId;
  text: LocalizedText;
  actorCue: string;
} = {
  slotId: 'welcome_host',
  text: {
    ar: 'عسلامة! مرحبا بيك في Monopoly Tunisia! 🇹🇳 حضّر روحك للمغامرة! تونس تستنّاك، ويلا نشوفو شكون باش يولي ملك اللعبة اليوم!',
    fr: 'Asslema ! Bienvenue dans Monopoly Tunisia ! Prépare-toi pour l’aventure : la Tunisie t’attend, voyons qui deviendra le roi du jeu aujourd’hui !',
    en: 'Asslema! Welcome to Monopoly Tunisia! Get ready for the adventure — Tunisia awaits you, let’s see who becomes the champion today!',
  },
  actorCue:
    '[صوت رجل تونسي دافئ وحيوي مع بسمة واضحة] عسلامة! مرحبا بيك في Monopoly Tunisia! حضّر روحك للمغامرة! تونس تستنّاك، ويلا نشوفو شكون باش يولي ملك اللعبة اليوم!',
};

export interface TunisianDialectProfile {
  id: TunisianDialectId;
  cityName: LocalizedText;
  dialectName: LocalizedText;
  sampleLine: LocalizedText;
  ambienceChannel: AmbienceChannelId;
  squareIds: number[];
}

export const TUNISIAN_DIALECTS: Record<TunisianDialectId, TunisianDialectProfile> = {
  tunis: {
    id: 'tunis',
    cityName: { ar: 'تونس العاصمة', fr: 'Tunis Capitale', en: 'Tunis Capital' },
    dialectName: { ar: 'لهجة عاصمية', fr: 'Accent Tunisois', en: 'Tunisois Dialect' },
    sampleLine: {
      ar: 'يا خويا الدنيا زحمة في شارع الحبيب بورقيبة، ازرب خوذ تاكسي ودور بالمدينة!',
      fr: 'Quelle effervescence sur l’Avenue Habib Bourguiba ! Saute vite dans un taxi !',
      en: 'Avenue Habib Bourguiba is buzzing today — hop in a yellow taxi and explore!',
    },
    ambienceChannel: 'tunis_streets',
    squareIds: [0, 4, 5, 10, 12, 15, 20, 22, 25, 28, 30, 31, 32, 33, 34, 36, 37, 38, 39],
  },
  sfax: {
    id: 'sfax',
    cityName: { ar: 'صفاقس', fr: 'Sfax', en: 'Sfax' },
    dialectName: { ar: 'لهجة صفاقسية', fr: 'Accent Sfaxien', en: 'Sfaxian Dialect' },
    sampleLine: {
      ar: 'يا مرحبا بناس التجارة في باب الديوان! شدّوا الهمّة في الميناء وزيت الزيتون!',
      fr: 'Bienvenue aux commerçants de Bab Diwan ! Plein cap sur le port et l’huile d’olive !',
      en: 'Welcome to Bab Diwan trade hub! Let’s load up Sfax olive oil at the harbor!',
    },
    ambienceChannel: 'port_harbor',
    squareIds: [21],
  },
  sousse: {
    id: 'sousse',
    cityName: { ar: 'سوسة', fr: 'Sousse', en: 'Sousse' },
    dialectName: { ar: 'لهجة ساحلية', fr: 'Accent Sahélien', en: 'Sahel Dialect' },
    sampleLine: {
      ar: 'جوهرة الساحل منوّرة بيك! القعدة في القنطاوي وكاس تاي بالنعناع تردّ الروح!',
      fr: 'La Perle du Sahel rayonne ! Un thé à la menthe à El Kantaoui te redonne le sourire !',
      en: 'Pearl of the Sahel shines bright! Mint tea by Port El Kantaoui lifts the spirit!',
    },
    ambienceChannel: 'sea_waves',
    squareIds: [16, 18, 26, 27],
  },
  djerba: {
    id: 'djerba',
    cityName: { ar: 'جربة', fr: 'Djerba', en: 'Djerba' },
    dialectName: { ar: 'لهجة جربية', fr: 'Accent Djerbien', en: 'Djerbian Dialect' },
    sampleLine: {
      ar: 'يا سيدي مرحباً بيك في جربة جزيرة الأحلام! البحر الفيروزي والهدوء يستنّاو فيك!',
      fr: 'Bienvenue à Djerba l’île des rêves ! Mer turquoise et sérénité t’attendent !',
      en: 'Welcome to Djerba, island of dreams! Turquoise waters and calm vibes await!',
    },
    ambienceChannel: 'sea_waves',
    squareIds: [29, 35],
  },
  gafsa: {
    id: 'gafsa',
    cityName: { ar: 'قفصة', fr: 'Gafsa', en: 'Gafsa' },
    dialectName: { ar: 'لهجة قفصية', fr: 'Accent Gafsien', en: 'Gafsa Dialect' },
    sampleLine: {
      ar: 'عسلامة في قفصة وأحواضها الرومانية! الجبال والواحة والناس الكرماء يرحبوا بيك!',
      fr: 'Asslema à Gafsa et ses bassins romains ! Montagnes et oasis t’accueillent !',
      en: 'Asslema in Gafsa and its Roman pools! Mountains and oasis hospitality await!',
    },
    ambienceChannel: 'desert_wind',
    squareIds: [1, 3],
  },
  tozeur: {
    id: 'tozeur',
    cityName: { ar: 'توزر', fr: 'Tozeur', en: 'Tozeur' },
    dialectName: { ar: 'لهجة صحراوية جنوبية', fr: 'Accent du Sud Saharien', en: 'Southern Sahara Dialect' },
    sampleLine: {
      ar: 'أهلاً بيك في واحة توزر ودقلة النور! اركب الجمل تحت النخل وعيش مغامرة الصحراء!',
      fr: 'Bienvenue dans l’oasis de Tozeur ! Monte le dromadaire sous les palmiers !',
      en: 'Welcome to Tozeur palm oasis! Hop on the camel under Deglet Nour palms!',
    },
    ambienceChannel: 'desert_wind',
    squareIds: [19, 23],
  },
  bizerte: {
    id: 'bizerte',
    cityName: { ar: 'بنزرت', fr: 'Bizerte', en: 'Bizerte' },
    dialectName: { ar: 'لهجة بنزرتية', fr: 'Accent Bizertin', en: 'Bizertin Dialect' },
    sampleLine: {
      ar: 'يا غالي، الميناء القديم في بنزرت فايح بالبحر والحوت الطازج، ارمي الشبكة!',
      fr: 'Au Vieux Port de Bizerte, l’air marin sent le poisson frais — lance le filet !',
      en: 'Bizerte Old Harbor smells like fresh sea breeze and catch of the day — cast your line!',
    },
    ambienceChannel: 'port_harbor',
    squareIds: [11, 13, 14, 24],
  },
  kairouan: {
    id: 'kairouan',
    cityName: { ar: 'القيروان', fr: 'Kairouan', en: 'Kairouan' },
    dialectName: { ar: 'لهجة قيروانية', fr: 'Accent Kairouanais', en: 'Kairouan Dialect' },
    sampleLine: {
      ar: 'يا مرحبا في عاصمة الأغالبة! الزربية القيروانية والمقروض بالسمن العربي ينادوك!',
      fr: 'Bienvenue dans la capitale aghlabide ! Tapis tissés et makroudh tout chaud t’attendent !',
      en: 'Welcome to Kairouan! Handwoven carpets and warm honey makroudh await you!',
    },
    ambienceChannel: 'medina_markets',
    squareIds: [2, 6, 7, 8, 9, 17],
  },
};

export function getDialectForSquare(squareId: number): TunisianDialectProfile {
  for (const profile of Object.values(TUNISIAN_DIALECTS)) {
    if (profile.squareIds.includes(squareId)) return profile;
  }
  return TUNISIAN_DIALECTS.tunis;
}

export interface InteractiveCharacterDef {
  id: InteractiveCharacterId;
  voiceSlot: ExtraVoiceSlotId;
  name: LocalizedText;
  role: LocalizedText;
  accentColor: string;
  phrases: LocalizedText[];
}

export const INTERACTIVE_CHARACTERS: Record<InteractiveCharacterId, InteractiveCharacterDef> = {
  police: {
    id: 'police',
    voiceSlot: 'char_police',
    name: { ar: 'الشرطي سامي', fr: 'Officier Sami', en: 'Officer Sami' },
    role: { ar: 'الشرطة التونسية', fr: 'Police Tunisienne', en: 'Tunisian Police' },
    accentColor: '#164E9F',
    phrases: [
      {
        ar: 'آهااا! شدّيتك! وين ماشي؟',
        fr: 'Ahaaa ! Je t’ai attrapé ! Où vas-tu comme ça ?',
        en: 'Ahaaa! Got you! Where do you think you’re going?',
      },
      {
        ar: 'قف على اليمين يا بطل! ورّيني أوراق الكرهبة ورخصة السياقة!',
        fr: 'Range-toi à droite champion ! Montre-moi tes papiers s’il te plaît !',
        en: 'Pull over champion! Let’s see your driver’s papers right here!',
      },
      {
        ar: 'الدورية تراقب الطريق الوطنية، سوّق بعقل وبلا سرعة زايدة!',
        fr: 'La patrouille veille sur la route nationale, conduis prudemment !',
        en: 'Highway patrol is watching the national road — drive safe!',
      },
    ],
  },
  merchant: {
    id: 'merchant',
    voiceSlot: 'char_merchant',
    name: { ar: 'عمّ بوبكر التاجر', fr: 'Oncle Boubaker', en: 'Uncle Boubaker' },
    role: { ar: 'تاجر السوق العتيق', fr: 'Marchand du Souk', en: 'Souk Merchant' },
    accentColor: '#C58B2A',
    phrases: [
      {
        ar: 'تفضّل يا خويا، آش تحب تشري؟',
        fr: 'Entre mon frère, qu’est-ce que tu veux acheter ?',
        en: 'Step right in, my friend — what would you like to buy?',
      },
      {
        ar: 'عندي هريسة عربي وزيت زيتون صفاقسي ومشموم ياسمين، سوم خاص ليك!',
        fr: 'Harissa maison, huile de Sfax et jasmin frais — prix spécial pour toi !',
        en: 'Fresh homemade harissa, Sfax olive oil, and jasmine — special price for you!',
      },
      {
        ar: 'في سوقنا الصّحّة والبركة! ساومني بالسّياسة وما تخرج كان فرحان!',
        fr: 'Dans notre souk règne la baraka ! Négocie avec le sourire !',
        en: 'Bargain kindly in our souk and you’ll never leave empty-handed!',
      },
    ],
  },
  cafe: {
    id: 'cafe',
    voiceSlot: 'char_cafe',
    name: { ar: 'العم صالح القهواجي', fr: 'Patron Slah', en: 'Chef Slah' },
    role: { ar: 'صاحب القهوة التونسية', fr: 'Maître du Café', en: 'Café Owner' },
    accentColor: '#0EA5E9',
    phrases: [
      {
        ar: 'قهوة ولا كابوسان؟',
        fr: 'Un café ou un capucin ?',
        en: 'Coffee or Tunisian capucin?',
      },
      {
        ar: 'عنا كاس تاي بالنعناع والبندق سخون، وبريك بالتن يقرمش ع الفطور!',
        fr: 'Thé aux pignons tout chaud et brik au thon croustillant prêts pour toi !',
        en: 'Hot mint tea with pine nuts and crispy tuna brik fresh off the pan!',
      },
      {
        ar: 'اقعد تحت الياسمين، خوذ نفس وتفرّج ع البحر، الدنيا مازالت بخير!',
        fr: 'Installe-toi sous le jasmin face à la mer, savoure l’instant !',
        en: 'Sit under the jasmine facing the sea and take a peaceful breath!',
      },
    ],
  },
  desert: {
    id: 'desert',
    voiceSlot: 'char_desert',
    name: { ar: 'عمّار دليل الصحراء', fr: 'Ammar du Sahara', en: 'Ammar the Guide' },
    role: { ar: 'دليل الصحراء', fr: 'Guide du Désert', en: 'Desert Guide' },
    accentColor: '#D97706',
    phrases: [
      {
        ar: 'اركب الجمل يا صاحبي، عنا مغامرة!',
        fr: 'Monte sur le dromadaire mon ami, une aventure nous attend !',
        en: 'Hop on the camel my friend, adventure awaits!',
      },
      {
        ar: 'الرمل الذهبي في دوز وتوزر يلمع تحت الشمس، حضّر قربة الماء!',
        fr: 'Le sable doré de Douz brille au soleil, prépare ta gourde d’eau !',
        en: 'Golden dunes of Douz shimmer in the sun — grab your water flask!',
      },
      {
        ar: 'النجم القطبي يدلّنا في الليل، والواحة موش بعيدة على القافلة!',
        fr: 'L’étoile polaire guide notre caravane, l’oasis n’est plus très loin !',
        en: 'The desert stars guide our caravan — the oasis is right ahead!',
      },
    ],
  },
  warden: {
    id: 'warden',
    voiceSlot: 'char_warden',
    name: { ar: 'الحارس مراد', fr: 'Gardien Mourad', en: 'Warden Mourad' },
    role: { ar: 'حارس سجن باردو', fr: 'Gardien de Bardo', en: 'Bardo Warden' },
    accentColor: '#C8102E',
    phrases: [
      {
        ar: 'اليوم ما فماش خروج!',
        fr: 'Aujourd’hui, aucune sortie !',
        en: 'No getting out today!',
      },
      {
        ar: 'المفاتيح في جيبي والزنزانة مسكّرة، استنّى دبل في النرد ولا خلّص الكفالة!',
        fr: 'Les clés sont dans ma poche ! Fais un double aux dés ou paie 50 TND !',
        en: 'Keys are in my pocket! Roll doubles or pay the 50 TND bail!',
      },
      {
        ar: 'عندك بطاقة حرية من المهرجان؟ ورّيهالي وإلا اقعد ارتاح في باردو!',
        fr: 'As-tu une carte liberté ? Sinon profite du séjour au Bardo !',
        en: 'Got a freedom pass? Show it or enjoy the Bardo stay!',
      },
    ],
  },
  robot: {
    id: 'robot',
    voiceSlot: 'char_robot',
    name: { ar: 'قرطاج بوت', fr: 'Carthage-Bot', en: 'Carthage-Bot' },
    role: { ar: 'الروبوت التونسي المرح', fr: 'Robot Compagnon Tunisien', en: 'Playful Tunisian Robot' },
    accentColor: '#10B981',
    phrases: [
      {
        ar: 'عسلامة يا بطل! أنا قرطاج بوت، جبتلك قهوة بالنعناع وضحكة تونسية م القاع!',
        fr: 'Asslema champion ! Carthage-Bot est chaud bouillant pour rigoler et gagner !',
        en: 'Asslema champ! Carthage-Bot is booted up with Tunisian jokes and good luck!',
      },
      {
        ar: 'يا سيدي اسمع ها الفدلكة: النّرد اليوم يحب الشّاشية والتّاي، ارمي وتشوف الزّهر!',
        fr: 'Petite blague : aujourd’hui les dés adorent le thé à la menthe, lance-les !',
        en: 'Fun fact: the dice love mint tea today — roll them and watch the magic!',
      },
      {
        ar: 'كان جارتك غلّات الكراء في سيدي بوسعيد، قوللها قرطاج بوت قالك باللطف برك!',
        fr: 'Si le loyer à Sidi Bou Saïd pique un peu, dis que Carthage-Bot t’a envoyé !',
        en: 'If Sidi Bou Said rent stings, tell them Carthage-Bot vouches for a discount!',
      },
      {
        ar: 'الزّهر متاعك ينوّر كيف الفانوس في ساحة النافورة، كمل يا معلم!',
        fr: 'Ta chance brille autant que les lanternes autour de la fontaine !',
        en: 'Your luck is shining bright like the plaza fountain lanterns — keep going!',
      },
    ],
  },
};

const charLineCursor: Record<InteractiveCharacterId, number> = {
  police: 0,
  merchant: 0,
  cafe: 0,
  desert: 0,
  warden: 0,
  robot: 0,
};

export function pickCharacterLine(charId: InteractiveCharacterId): LocalizedText {
  const def = INTERACTIVE_CHARACTERS[charId];
  const idx = charLineCursor[charId] % def.phrases.length;
  charLineCursor[charId] = idx + 1;
  return def.phrases[idx];
}

export interface TunisianTriviaQuestion {
  id: string;
  city: LocalizedText;
  question: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2;
}

export const TUNISIAN_TRIVIA_QUESTIONS: TunisianTriviaQuestion[] = [
  {
    id: 'q1',
    city: { ar: 'قفصة', fr: 'Gafsa', en: 'Gafsa' },
    question: {
      ar: 'بماذا تشتهر مدينة قفصة التاريخية في قلب الجنوب الغربي التونسي؟',
      fr: 'Pour quel site historique la ville de Gafsa est-elle célèbre ?',
      en: 'What ancient landmark is Gafsa famous for?',
    },
    options: [
      { ar: 'الأحواض الرومانية وواحة قفصة', fr: 'Les bassins romains & l’oasis', en: 'Roman Pools & Historic Oasis' },
      { ar: 'ميناء طبرقة المرجاني', fr: 'Le port de corail de Tabarka', en: 'Tabarka Coral Port' },
      { ar: 'قنطرة جربة الرومانية', fr: 'La chaussée romaine de Djerba', en: 'Djerba Roman Causeway' },
    ],
    correctIndex: 0,
  },
  {
    id: 'q2',
    city: { ar: 'القيروان', fr: 'Kairouan', en: 'Kairouan' },
    question: {
      ar: 'ما هي الحلوى التقليدية الأشهر في مدينة القيروان؟',
      fr: 'Quelle pâtisserie traditionnelle est la plus célèbre à Kairouan ?',
      en: 'Which traditional Tunisian pastry is Kairouan most famous for?',
    },
    options: [
      { ar: 'البمبلوني', fr: 'Bambalouni', en: 'Bambalouni' },
      { ar: 'المقروض بالتمر والعسل', fr: 'Le Makroudh aux dattes', en: 'Date-filled Makroudh' },
      { ar: 'البريك بالبيض', fr: 'Brik à l’œuf', en: 'Egg Brik' },
    ],
    correctIndex: 1,
  },
  {
    id: 'q3',
    city: { ar: 'سيدي بوسعيد', fr: 'Sidi Bou Said', en: 'Sidi Bou Said' },
    question: {
      ar: 'ما هما اللونان المميزان لأبواب وجدران سيدي بوسعيد؟',
      fr: 'Quelles deux couleurs caractérisent Sidi Bou Saïd ?',
      en: 'Which two iconic colors define Sidi Bou Said?',
    },
    options: [
      { ar: 'الأحمر والأخضر', fr: 'Rouge et Vert', en: 'Red & Green' },
      { ar: 'الأزرق والأبيض', fr: 'Bleu et Blanc', en: 'Blue & White' },
      { ar: 'الأصفر والأسود', fr: 'Jaune et Noir', en: 'Yellow & Black' },
    ],
    correctIndex: 1,
  },
  {
    id: 'q4',
    city: { ar: 'توزر', fr: 'Tozeur', en: 'Tozeur' },
    question: {
      ar: 'ما اسم نوع التمر التونسي الذهبي الذي تشتهر به واحات توزر؟',
      fr: 'Quelle variété dorée de dattes fait la renommée de Tozeur ?',
      en: 'Which golden date variety is Tozeur world-famous for?',
    },
    options: [
      { ar: 'دقلة النور', fr: 'Deglet Nour', en: 'Deglet Nour' },
      { ar: 'البرتقال المالطي', fr: 'Orange Maltaise', en: 'Maltese Orange' },
      { ar: 'التين البربري', fr: 'Figue de Barbarie', en: 'Prickly Pear' },
    ],
    correctIndex: 0,
  },
  {
    id: 'q5',
    city: { ar: 'قرطاج', fr: 'Carthage', en: 'Carthage' },
    question: {
      ar: 'من هو القائد القرطاجي الشهير الذي عبر جبال الألب بالفيلة؟',
      fr: 'Quel célèbre général carthaginois traversa les Alpes avec des éléphants ?',
      en: 'Which Carthaginian general famously crossed the Alps with elephants?',
    },
    options: [
      { ar: 'يوغرطة', fr: 'Jugurtha', en: 'Jugurtha' },
      { ar: 'حنبعل برقة', fr: 'Hannibal Barca', en: 'Hannibal Barca' },
      { ar: 'أوغسطس', fr: 'Auguste', en: 'Augustus' },
    ],
    correctIndex: 1,
  },
  {
    id: 'q6',
    city: { ar: 'تونس العاصمة', fr: 'Tunis', en: 'Tunis' },
    question: {
      ar: 'ما اسم الخط الساحلي الشهير الذي يربط تونس العاصمة بسيدي بوسعيد والمرسى؟',
      fr: 'Quel train emblématique relie Tunis à Sidi Bou Saïd et La Marsa ?',
      en: 'Which iconic rail line links Tunis to Sidi Bou Said and La Marsa?',
    },
    options: [
      { ar: 'TGM (تونس حلق الوادي المرسى)', fr: 'Le train TGM', en: 'The TGM Coastal Train' },
      { ar: 'مترو صفاقس', fr: 'Métro de Sfax', en: 'Sfax Metro' },
      { ar: 'تلفريك زغوان', fr: 'Téléphérique de Zaghouan', en: 'Zaghouan Cable' },
    ],
    correctIndex: 0,
  },
  {
    id: 'q7',
    city: { ar: 'نابل', fr: 'Nabeul', en: 'Nabeul' },
    question: {
      ar: 'بماذا تشتهر مدينة نابل في الوطن القبلي؟',
      fr: 'De quel artisanat Nabeul est-elle la capitale tunisienne ?',
      en: 'What traditional craft is Nabeul the Tunisian capital of?',
    },
    options: [
      { ar: 'السجاد الحريري', fr: 'Tapis en soie', en: 'Silk Carpets' },
      { ar: 'الفخار والخزف التونسي', fr: 'Poterie et céramique', en: 'Hand-painted Pottery' },
      { ar: 'بناء السفن الخشبية', fr: 'Construction navale', en: 'Wooden Shipbuilding' },
    ],
    correctIndex: 1,
  },
  {
    id: 'q8',
    city: { ar: 'الجم', fr: 'El Jem', en: 'El Jem' },
    question: {
      ar: 'ما هو المعلم الأثري العظيم المصنف في التراث العالمي بمدينة الجم؟',
      fr: 'Quel monument inscrit à l’UNESCO se dresse à El Jem ?',
      en: 'Which UNESCO World Heritage monument stands in El Jem?',
    },
    options: [
      { ar: 'المدرج الروماني (كولوسيوم الجم)', fr: 'L’Amphithéâtre romain', en: 'The Roman Amphitheatre' },
      { ar: 'رباط المنستير', fr: 'Le Ribat de Monastir', en: 'Monastir Ribat' },
      { ar: 'السقيفة الكحلة', fr: 'Skifa El Kahla', en: 'Skifa El Kahla' },
    ],
    correctIndex: 0,
  },
  {
    id: 'q9',
    city: { ar: 'صفاقس', fr: 'Sfax', en: 'Sfax' },
    question: {
      ar: 'ما هو الباب التاريخي الأشهر لمدينة صفاقس العتيقة؟',
      fr: 'Quelle est la porte historique la plus célèbre de la médina de Sfax ?',
      en: 'What is the most famous historic gate of Sfax Medina?',
    },
    options: [
      { ar: 'باب بحر', fr: 'Bab Bhar', en: 'Bab Bhar' },
      { ar: 'باب الديوان', fr: 'Bab Diwan', en: 'Bab Diwan' },
      { ar: 'باب سعدون', fr: 'Bab Saadoun', en: 'Bab Saadoun' },
    ],
    correctIndex: 1,
  },
  {
    id: 'q10',
    city: { ar: 'تطاوين', fr: 'Tataouine', en: 'Tataouine' },
    question: {
      ar: 'أي سلسلة أفلام عالمية استلهمت اسم كوكبها الصحراوي من تطاوين؟',
      fr: 'Quelle saga cinématographique s’est inspirée du nom de Tataouine ?',
      en: 'Which famous movie saga named a desert planet after Tataouine?',
    },
    options: [
      { ar: 'حرب النجوم (Star Wars)', fr: 'Star Wars (Tatooine)', en: 'Star Wars (Tatooine)' },
      { ar: 'سيد الخواتم', fr: 'Le Seigneur des Anneaux', en: 'Lord of the Rings' },
      { ar: 'أفاتار', fr: 'Avatar', en: 'Avatar' },
    ],
    correctIndex: 0,
  },
];

export interface SoukGoodItem {
  id: string;
  name: LocalizedText;
  basePrice: number;
  iconName: 'oil' | 'spice' | 'hat' | 'pottery' | 'dates' | 'flower';
}

export const SOUK_GOODS: SoukGoodItem[] = [
  { id: 'olive_oil', name: { ar: 'زيت زيتون صفاقسي', fr: 'Huile d’Olive de Sfax', en: 'Sfax Olive Oil' }, basePrice: 36, iconName: 'oil' },
  { id: 'harissa', name: { ar: 'هريسة دياري حارة', fr: 'Harissa Traditionnelle', en: 'Homemade Harissa' }, basePrice: 18, iconName: 'spice' },
  { id: 'chechia', name: { ar: 'شاشية تونسية أصيلة', fr: 'Chéchia Artisanale', en: 'Artisan Chechia' }, basePrice: 44, iconName: 'hat' },
  { id: 'pottery', name: { ar: 'فخار نابل المرسوم', fr: 'Poterie de Nabeul', en: 'Nabeul Pottery' }, basePrice: 32, iconName: 'pottery' },
  { id: 'dates', name: { ar: 'دقلة النور (توزر)', fr: 'Dattes Deglet Nour', en: 'Tozeur Dates' }, basePrice: 26, iconName: 'dates' },
  { id: 'jasmine', name: { ar: 'مشموم الياسمين', fr: 'Machmoum Jasmin', en: 'Jasmine Bouquet' }, basePrice: 12, iconName: 'flower' },
];

export function drawTunisianRandomEvent(turnNumber: number): TunisianRandomEvent {
  const pool: TunisianRandomEvent[] = [
    {
      id: `evt_wedding_${turnNumber}`,
      kind: 'wedding',
      title: {
        ar: 'عرس تونسي وزغاريد ومزود!',
        fr: 'Mariage Tunisien : Zaghrouta & Mezoued !',
        en: 'Tunisian Wedding: Zaghrouta & Mezoued!',
      },
      description: {
        ar: 'الطبّالة والمزود يضربوا في الحومة والزغاريد عالعلو! أصحاب الفرح عطاوك رشق وكادو مزيان.',
        fr: 'Le mezoued résonne dans tout le quartier avec les youyous de fête ! Vous recevez une étrenne de mariage.',
        en: 'Mezoued drums and festive zaghrouta echo through the street! You receive a generous wedding gift.',
      },
      characterId: 'cafe',
      characterLine: {
        ar: 'يا فرحة يا هناء! شاي باللوز ومزود للصباح، مبروك عليك 120 د.ت!',
        fr: 'Quelle joie ! Thé aux amandes et mezoued jusqu’à l’aube — 120 TND pour toi !',
        en: 'What joy! Almond tea and mezoued all night — enjoy 120 TND!',
      },
      voiceSlot: 'char_cafe',
      tndDelta: 120,
      coinsDelta: 55,
      diamondsDelta: 1,
    },
    {
      id: `evt_police_${turnNumber}`,
      kind: 'police_chase',
      title: {
        ar: 'مطاردة بوليسية في وسط المدينة!',
        fr: 'Poursuite Policière en Centre-Ville !',
        en: 'Downtown Police Chase!',
      },
      description: {
        ar: 'الشرطي سامي يصفّر بالدورية خاطر فتّ السرعة في شارع بورقيبة!',
        fr: 'L’officier Sami lance sa sirène après un excès de vitesse sur Bourguiba !',
        en: 'Officer Sami blows his whistle after a speed dash down Bourguiba!',
      },
      characterId: 'police',
      characterLine: {
        ar: 'آهااا! شدّيتك! وين ماشي؟ خلّص مخالفة 60 د.ت ولا جرّب حظك!',
        fr: 'Ahaaa ! Je t’ai attrapé ! Où vas-tu ? Amende de 60 TND !',
        en: 'Ahaaa! Got you! Where are you going? 60 TND speed fine!',
      },
      voiceSlot: 'char_police',
      tndDelta: -60,
      coinsDelta: 20,
    },
    {
      id: `evt_souk_${turnNumber}`,
      kind: 'market_surge',
      title: {
        ar: 'زيارة مفاجئة لسوق المدينة العتيقة!',
        fr: 'Visite Surprise au Souk de la Médina !',
        en: 'Surprise Medina Souk Boom!',
      },
      description: {
        ar: 'السياح هابطين على السوق والعم بوبكر يفرّق في أرباح التجارة ع الشركاء!',
        fr: 'Les visiteurs affluent au souk ! Oncle Boubaker partage les bénéfices du jour.',
        en: 'Shoppers flood the souk! Uncle Boubaker shares today’s bustling trade profits.',
      },
      characterId: 'merchant',
      characterLine: {
        ar: 'تفضّل يا خويا، آش تحب تشري؟ اليوم البيع ماشي عال العال، هاك 95 د.ت!',
        fr: 'Entre mon frère, qu’est-ce que tu veux acheter ? Tiens 95 TND de bénéfices !',
        en: 'Step right in! Today’s souk sales are booming — take 95 TND profit!',
      },
      voiceSlot: 'char_merchant',
      tndDelta: 95,
      coinsDelta: 45,
    },
    {
      id: `evt_ramadan_${turnNumber}`,
      kind: 'ramadan_feast',
      title: {
        ar: 'أجواء رمضان واللمة التونسية!',
        fr: 'Ambiance Ramadan & Partage Tunisien !',
        en: 'Ramadan Lanterns & Iftar Gathering!',
      },
      description: {
        ar: 'صينية البريك، الشربة بالفرينيك، والسهريات بالعود في المدينة العتيقة تباركلك في رصيدك!',
        fr: 'Brik croustillant, chorba frik et veillée au oud illuminent votre soirée !',
        en: 'Warm brik, chorba, and moonlit oud melodies bring generous Ramadan blessings!',
      },
      characterId: 'cafe',
      characterLine: {
        ar: 'رمضان مبروك يا غالي! قهوة ولا كابوسان بعد الفطور؟ استلم هدية اللمة!',
        fr: 'Ramadan mabrouk ! Café ou capucin après l’iftar ? Reçois ce cadeau de fête !',
        en: 'Ramadan Mabrouk! Coffee or capucin after Iftar? Collect this blessing!',
      },
      voiceSlot: 'char_cafe',
      tndDelta: 110,
      coinsDelta: 60,
      diamondsDelta: 1,
    },
    {
      id: `evt_contest_${turnNumber}`,
      kind: 'player_contest',
      title: {
        ar: 'مسابقة سريعة بين اللاعبين!',
        fr: 'Défi Éclair entre Joueurs !',
        en: 'Quick Player Challenge!',
      },
      description: {
        ar: 'جاوب بسرعة على سؤال الثقافة التونسية واربح مكافأة فورية من صندوق الجوائز!',
        fr: 'Réponds vite à ce défi tunisien pour décrocher une prime immédiate !',
        en: 'Answer this quick Tunisian culture challenge right now for an instant prize!',
      },
      characterId: 'robot',
      characterLine: {
        ar: 'بيب بوب! تحدّي قرطاج بوت حاضر، ركّز واربح الجائزة!',
        fr: 'Bip boop ! Le défi de Carthage-Bot commence, à toi de jouer !',
        en: 'Beep boop! Carthage-Bot challenge is live — claim that prize!',
      },
      voiceSlot: 'char_robot',
      tndDelta: 100,
      coinsDelta: 50,
      isContest: true,
      contestPrompt: {
        ar: 'في أي مدينة تونسية توجد جزيرة الأحلام (حومة السوق)؟',
        fr: 'Dans quelle île tunisienne se situe Houmt Souk ?',
        en: 'Which Tunisian island is home to Houmt Souk?',
      },
      contestOptions: [
        { ar: 'جزيرة جربة', fr: 'Île de Djerba', en: 'Djerba Island' },
        { ar: 'ميناء بنزرت', fr: 'Port de Bizerte', en: 'Bizerte Harbor' },
      ],
      contestCorrectIndex: 0,
    },
    {
      id: `evt_comedy_${turnNumber}`,
      kind: 'character_comedy',
      title: {
        ar: 'موقف مضحك مع الجمل في الطريق!',
        fr: 'Rencontre Drôle avec le Dromadaire !',
        en: 'Funny Camel Traffic Detour!',
      },
      description: {
        ar: 'جمل عمّار هرب من الواحة ووقف وسط طريق قفصة يستنّى في دقلة النور، والمصوّرين خلّصوك على اللقطة!',
        fr: 'Le dromadaire d’Ammar bloque la route de Gafsa pour des dattes — les touristes vous offrent un pourboire !',
        en: 'Ammar’s camel stopped traffic in Gafsa demanding dates — tourists tipped you for the photo!',
      },
      characterId: 'desert',
      characterLine: {
        ar: 'اركب الجمل يا صاحبي، عنا مغامرة! هاها حتى الجمل يحب الفوتوغرافيا!',
        fr: 'Monte sur le dromadaire mon ami ! Haha, même lui adore les photos !',
        en: 'Hop on the camel my friend! Haha, even he loves the spotlight!',
      },
      voiceSlot: 'char_desert',
      tndDelta: 80,
      coinsDelta: 40,
    },
    {
      id: `evt_artisan_${turnNumber}`,
      kind: 'market_surge',
      title: {
        ar: 'مهرجان الحرف اليدوية بسيدي بوسعيد!',
        fr: 'Foire Artisanale de Sidi Bou Saïd !',
        en: 'Sidi Bou Artisan Craft Fair!',
      },
      description: {
        ar: 'إقبال كبير على الفخار والشاشية والأسواق الحرفية! أصحاب الأسواق الحرفية يحصدون أرباحاً مضاعفة.',
        fr: 'Forte demande sur la céramique et les chéchias ! Les ateliers artisanaux empochent une prime.',
        en: 'Huge demand for handwoven crafts and chechias! Artisan business owners collect extra dividends.',
      },
      characterId: 'merchant',
      characterLine: {
        ar: 'اليوم مهرجان الحرفيين — ربح إضافي +60 د.ت وعلاوة لكل سوق حرفي!',
        fr: 'Vive la foire artisanale — +60 TND plus un bonus par atelier souk !',
        en: 'Artisan craft boom — +60 TND plus a bonus for every Artisan business!',
      },
      voiceSlot: 'char_merchant',
      tndDelta: 60,
      coinsDelta: 45,
      bonusPerBusiness: 'artisan',
    },
    {
      id: `evt_tourism_${turnNumber}`,
      kind: 'prize_surprise',
      title: {
        ar: 'موسم السياحة الذهبي في الحمامات وجربة!',
        fr: 'Haute Saison Touristique à Hammamet & Djerba !',
        en: 'Golden Summer Tourism Boom!',
      },
      description: {
        ar: 'الفنادق والمنتجعات كاملة العدد والسياح يستمتعون بالشواطئ! علاوة إضافية لمالكي المنتجعات السياحية.',
        fr: 'Les complexes hôteliers affichent complet ! Bonus spécial pour chaque Resort.',
        en: 'Hotels and coastal beaches are packed! Extra payout for Resort business owners.',
      },
      characterId: 'cafe',
      characterLine: {
        ar: 'مرحباً بالسياح في تونس الخضراء! هاك 90 د.ت وبونيس للمنتجعات!',
        fr: 'Bienvenue en Tunisie ! +90 TND et prime pour chaque complexe !',
        en: 'Coastal boom is here! Enjoy +90 TND and Resort dividends!',
      },
      voiceSlot: 'char_cafe',
      tndDelta: 90,
      coinsDelta: 50,
      diamondsDelta: 1,
      bonusPerBusiness: 'resort',
    },
    {
      id: `evt_sandstorm_${turnNumber}`,
      kind: 'prize_surprise',
      title: {
        ar: 'عاصفة رملية وقافلة توزر!',
        fr: 'Tempête de Sable & Caravane de Tozeur !',
        en: 'Sahara Sandstorm Caravan!',
      },
      description: {
        ar: 'هبوب رياح صحراوية قوية على الجنوب، لكن القافلة وصلت للواحة بسلام مع تمور دقلة النور!',
        fr: 'Une tempête souffle sur le Sahara, mais votre caravane atteint l’oasis avec des dattes dorées !',
        en: 'Desert winds sweep the south, yet your caravan reaches Tozeur oasis safely with golden dates!',
      },
      characterId: 'desert',
      characterLine: {
        ar: 'وصلت القافلة بسلامة للواحة! استلم 75 د.ت ودفّي روحك بتاي الصحراء!',
        fr: 'Caravane saine et sauve ! Empoche 75 TND avec un thé du désert !',
        en: 'Caravan safe in the oasis! Collect 75 TND and warm desert mint tea!',
      },
      voiceSlot: 'char_desert',
      tndDelta: 75,
      coinsDelta: 35,
      bonusPerBusiness: 'cafe',
    },
    {
      id: `evt_brik_tea_${turnNumber}`,
      kind: 'prize_surprise',
      title: {
        ar: 'هدية بريك بالعظمة وتاي بالبندق!',
        fr: 'Pause Brik & Thé aux Pignons !',
        en: 'Crispy Brik & Pine-Nut Tea Gift!',
      },
      description: {
        ar: 'العمّ منجي في قهوة سيدي بوسعيد فرحان بيك وعطاك ضيافة تونسية فاخرة وعلاوة ربح!',
        fr: 'Oncle Mongi au café de Sidi Bou Saïd vous offre le meilleur brik chaud et un bonus !',
        en: 'Uncle Mongi at the Sidi Bou cafe treats you to golden brik, mint tea, and a cheerful cash tip!',
      },
      characterId: 'cafe',
      characterLine: {
        ar: 'صحّة وشفا يا غالي! تاي سخون وبريك مقرمش ومعاهم 85 د.ت كادو!',
        fr: 'Sahha ! Un thé brûlant, un brik doré et 85 TND en cadeau !',
        en: 'Enjoy! Hot pine-nut tea, crispy brik, and an 85 TND treat!',
      },
      voiceSlot: 'char_cafe',
      tndDelta: 85,
      coinsDelta: 50,
    },
    {
      id: `evt_carthage_trophy_${turnNumber}`,
      kind: 'prize_surprise',
      title: {
        ar: 'كأس مهرجان قرطاج الذهبي!',
        fr: 'Trophée du Festival de Carthage !',
        en: 'Carthage Festival Golden Trophy!',
      },
      description: {
        ar: 'الموسيقى والأضواء تعمّ المسرح الأثري بقرطاج وحنبعل يكرّمك بجائزة خاصة من اللؤلؤ والذهب!',
        fr: 'L’amphithéâtre de Carthage s’illumine ! Hannibal vous décerne un trophée festif.',
        en: 'Lights fill the ancient Carthage amphitheater as you win the Golden Festival prize!',
      },
      characterId: 'merchant',
      characterLine: {
        ar: 'مبروك عليك التتويج في قرطاج — 130 د.ت و2 ألماس لعيونك!',
        fr: 'Bravo pour ce trophée à Carthage — 130 TND et 2 diamants pour toi !',
        en: 'Congrats on your Carthage Festival crown — +130 TND and 2 diamonds!',
      },
      voiceSlot: 'char_merchant',
      tndDelta: 130,
      coinsDelta: 70,
      diamondsDelta: 2,
    },
    {
      id: `evt_djerba_pearl_${turnNumber}`,
      kind: 'prize_surprise',
      title: {
        ar: 'لؤلؤة البحر في شاطئ جربة!',
        fr: 'Perle Marine de Djerba la Douce !',
        en: 'Djerba Island Hidden Pearl!',
      },
      description: {
        ar: 'بين الفلّوكة والماء الأزرق في بحر جربة لقيت صدفة نادرة فرحت بيها الصيادة!',
        fr: 'Entre les barques de Djerba et l’eau turquoise, vous découvrez une perle rare !',
        en: 'Gliding near Djerba’s crystal-blue boats, you uncover a shimmering sea pearl!',
      },
      characterId: 'merchant',
      characterLine: {
        ar: 'رزق البحر ديما كريم! خوذ 105 د.ت وبارك الله فيك يا معلم!',
        fr: 'La mer est généreuse aujourd’hui ! Voici 105 TND pour cette perle !',
        en: 'The turquoise sea rewards you! Claim 105 TND for this rare pearl!',
      },
      voiceSlot: 'char_merchant',
      tndDelta: 105,
      coinsDelta: 55,
      diamondsDelta: 1,
    },
  ];

  return pool[Math.floor(Math.random() * pool.length)];
}

export function createInitialCoopMission(index = 0): CoopMissionState {
  const templates: Array<Omit<CoopMissionState, 'progress' | 'completed' | 'contributorNames'>> = [
    {
      id: `coop_dinars_${Date.now()}`,
      title: {
        ar: 'مهمة الأصدقاء: اجمعوا معاً 450 د.ت من الأنشطة والمغامرات',
        fr: 'Mission d’Équipe : Récoltez 450 TND ensemble via les activités',
        en: 'Team Mission: Earn 450 TND together from Tunisia activities',
      },
      kind: 'dinars',
      target: 450,
      rewardCoins: 150,
      rewardDiamonds: 3,
    },
    {
      id: `coop_goals_${Date.now()}`,
      title: {
        ar: 'تحدي الملاعب: سجّلوا معاً 5 أهداف في ضربات الجزاء',
        fr: 'Défi Foot : Marquez 5 buts en équipe aux tirs au but',
        en: 'Stadium Challenge: Score 5 Penalty Goals together',
      },
      kind: 'goals',
      target: 5,
      rewardCoins: 180,
      rewardDiamonds: 4,
    },
    {
      id: `coop_activities_${Date.now()}`,
      title: {
        ar: 'مغامرة الوطن: أكملوا 4 أنشطة تونسية مختلفة كفريق',
        fr: 'Aventure Tunisie : Complétez 4 activités en équipe',
        en: 'Team Tunisia: Complete 4 different activities together',
      },
      kind: 'activities',
      target: 4,
      rewardCoins: 160,
      rewardDiamonds: 3,
    },
  ];

  const picked = templates[index % templates.length];
  return {
    ...picked,
    progress: 0,
    completed: false,
    contributorNames: [],
  };
}

export type RobotEventKind =
  | 'welcome'
  | 'roll'
  | 'buy'
  | 'rent'
  | 'jail'
  | 'win'
  | 'lose'
  | 'activity'
  | 'region_desert'
  | 'region_coast'
  | 'region_historic'
  | 'region_urban'
  | 'idle';

const lastPickedQuipByEvent: Partial<Record<RobotEventKind, number>> = {};

export function pickRobotQuip(ctx: {
  event: RobotEventKind;
  squareName?: string;
  playerName?: string;
  cash?: number;
}): LocalizedText {
  const sq = ctx.squareName || '';
  const pName = ctx.playerName || '';

  const bank: Record<RobotEventKind, LocalizedText[]> = {
    welcome: [
      {
        ar: 'عسلامة يا بطل! مرحبا بيك مع قرطاج بوت في تونس المزيانة — حضّر روحك للضحك والربح!',
        fr: 'Asslema ! Bienvenue avec Carthage-Bot en Tunisie — prêt pour le rire et la victoire !',
        en: 'Asslema! Welcome with Carthage-Bot to vibrant Tunisia — get ready to laugh and win!',
      },
      {
        ar: 'أهلاً وسهلاً! حنبعل راكب الفيل متاعو يستنّى فيك في السّاحة — هيّا نورّيوهم اللعب التونسي!',
        fr: 'Bienvenue ! Hannibal sur son éléphant t’attend sur la place — montrons qui est le patron !',
        en: 'Welcome! Hannibal on his mighty elephant is waiting in the plaza — let’s roll!',
      },
      {
        ar: 'يا مرحبا! العلم يرفرف والنافورة تغنّي — اليوم عندنا مغامرة ما تتنساش في تونس!',
        fr: 'Marhaba ! Le drapeau flotte et la fontaine chante — quelle belle partie nous attend !',
        en: 'Marhaba! The flag flies high and the fountain sings — epic Tunisia adventure ahead!',
      },
    ],
    roll: [
      {
        ar: `برّا يا نرد، ورّينا زهر التوانسة!${sq ? ` عيني على ${sq}!` : ''}`,
        fr: `Roule le dé, montre-nous la chance tunisienne !${sq ? ` Cap sur ${sq} !` : ''}`,
        en: `Roll those dice and show that Tunisian luck!${sq ? ` Eyes on ${sq}!` : ''}`,
      },
      {
        ar: 'سخّن يديك يا معلم، الرّمية هذي فيها ريحة دبل ستّات والدينارات!',
        fr: 'Chauffe tes mains chef, ce lancer sent bon le double six et les dinars !',
        en: 'Warm up those hands boss — this roll smells like lucky doubles and dinars!',
      },
      {
        ar: 'النّرد طار في السّما! انشاء الله ما يطيحش في كراء سيدي بوسعيد الغالي هاها!',
        fr: 'Les dés s’envolent ! Pourvu qu’ils évitent un gros loyer à Sidi Bou Saïd haha !',
        en: 'Dice airborne! Just please avoid a spicy rent bill haha!',
      },
      {
        ar: 'هاو النّرد يدور كيف الفلّوكة في بنزرت — شوف فين باش نحطّو السّاق اليوم!',
        fr: 'Les dés tournent comme une barque à Bizerte — voyons où l’on débarque !',
        en: 'Dice spinning like a Bizerte boat — let’s see where we land!',
      },
      {
        ar: 'يا زهر يا زهر! حتّى الجمل في السّاحة وقف يتفرّج في الرّمية متاعك!',
        fr: 'Quelle tension ! Même le dromadaire de la place s’est arrêté pour regarder ton jet !',
        en: 'Even the camel in the plaza stopped walking to watch your roll!',
      },
    ],
    buy: [
      {
        ar: `مبروك يا ${pName || 'زعيم'}! ${sq || 'العقار'} ولى في جيبك — كاس تاي بالنعناع على حسابك اليوم!`,
        fr: `Bravo ${pName || 'chef'} ! ${sq || 'Ce bien'} est à toi — tournée de thé à la menthe !`,
        en: `Congrats ${pName || 'boss'}! ${sq || 'That property'} is yours — mint tea is on you!`,
      },
      {
        ar: `صفقة مذهّبة! كان شريت ${sq || 'البلاصة هذي'}، قريب تولّي باي تونس الكبير!`,
        fr: `Affaire en or ! Avec ${sq || 'ce terrain'}, tu deviens le vrai Bey de la partie !`,
        en: `Golden deal! Owning ${sq || 'that spot'} puts you right on the throne!`,
      },
      {
        ar: `سجّل عندك يا تاريخ! ${sq || 'الملك الجديد'} تكتب باسمك، خلّي المنافسين يعضّو صوابعهم!`,
        fr: `Notez bien ! ${sq || 'Ce bien'} passe sous ton pavillon, les rivaux vont trembler !`,
        en: `Put it in the history books! ${sq || 'This gem'} is officially yours!`,
      },
      {
        ar: 'برافو! استثمار نظيف كيف زيت الزيتون الصفاقسي البكر!',
        fr: 'Bravo ! Un investissement aussi pur que l’huile d’olive de Sfax !',
        en: 'Bravo! An investment smoother than pure Sfax olive oil!',
      },
    ],
    rent: [
      {
        ar: 'أوووف! الكراء هذا يوجّع في الضّرسة! اما ما تخافش، توّ نرجّعوه في التحدّي الجاي!',
        fr: 'Ouff ! Ce loyer pique sévère ! Pas de panique, on se refait au prochain défi !',
        en: 'Ouch! That rent stung hard — don’t worry, we’ll win it right back!',
      },
      {
        ar: 'طارت الدينارات كيف السّردينة م الشّبكة! هيّا العب نشاط تونسي وعمّر الجيب!',
        fr: 'Les dinars filent vite ! Lance vite une activité tunisienne pour recharger !',
        en: 'Dinars flew fast! Jump into a Tunisian Activity to refill your wallet!',
      },
      {
        ar: 'يا ساتر يا ربّي، صاحب الدار ما يرحمش! خلّصتو بالضحكة والقلب صافي هاها!',
        fr: 'Aïe aïe, le propriétaire ne plaisante pas ! Garde le sourire quand même haha !',
        en: 'Whoa, no mercy from the landlord! Pay with a smile haha!',
      },
      {
        ar: 'كراء بالسّوم العالي! اما قرطاج بوت ديما في ظهرك يا صاحبي!',
        fr: 'Loyer salé ! Mais Carthage-Bot reste toujours de ton côté mon ami !',
        en: 'Pricey rent bill! Luckily Carthage-Bot always has your back!',
      },
    ],
    jail: [
      {
        ar: 'هاها! شدّوك في باردو! خذ كرسي في الزنزانة واستمتع بخرير النافورة م الشبّاك!',
        fr: 'Haha ! Coincé au Bardo ! Installe-toi bien et écoute la fontaine par la fenêtre !',
        en: 'Haha! Busted in Bardo! Pull up a chair and listen to the plaza fountain!',
      },
      {
        ar: 'الحارس مراد قالّك ممنوع الهروب — يا تجيب دبل يا تحط خمسين دينار فوق الطاولة!',
        fr: 'Le gardien Mourad veille ! Fais un double ou sors vite tes 50 TND !',
        en: 'Warden Mourad locked the gate! Roll doubles or drop 50 TND bail!',
      },
      {
        ar: 'مش مشكلة يا بطل، حتى أبطال قرطاج يرتاحو نهار في الحبس وبعدها يرجعو أقوى!',
        fr: 'Courage ! Même les stratèges de Carthage prennent parfois une pause au Bardo !',
        en: 'No sweat champ, even Carthage legends take a breather before their comeback!',
      },
    ],
    win: [
      {
        ar: `زغرتولنا يا توانسة! مبروووك يا ${pName || 'بطل'} — اليوم وليت سلطان Monopoly Tunisia عن جدارة!`,
        fr: `Youyou ! Félicitations ${pName || 'champion'} — tu es le grand maître de Tunisie aujourd’hui !`,
        en: `Celebrate! Congrats ${pName || 'champion'} — you conquered Tunisia in style!`,
      },
      {
        ar: 'يا معلم يا عالمي! حنبعل والفيل يصفّقولك في وسط السّاحة — الفوز ليك بالضحكة والذكاء!',
        fr: 'Légendaire ! Même Hannibal et son éléphant t’applaudissent au centre de la place !',
        en: 'Legendary win! Hannibal and his elephant are saluting you in the plaza!',
      },
      {
        ar: 'بيب بوب! قرطاج بوت يرفعلك الشّاشية الحمراء — ملك الدينارات بلا منازع!',
        fr: 'Bip boop ! Carthage-Bot lève sa chéchia devant le roi incontesté des dinars !',
        en: 'Beep boop! Carthage-Bot tips his red chechia to the undisputed dinar champion!',
      },
    ],
    lose: [
      {
        ar: 'أييييا! تغشّش قرطاج بوت عليك خاطر الجيبة تفرّغت! عادي يا خويا، الطّرح الجاي ناخذو الثار!',
        fr: 'Aïe aïe ! Carthage-Bot fait la grimace pour ce revers — mais on prendra notre revanche !',
        en: 'Oh no! Carthage-Bot is comically grumpy about that loss — time for an epic rematch!',
      },
      {
        ar: 'لا لا يا معلم، الإفلاس يوجّع! اشرب كاس تاي بالنعناع وعوّد جولة جديدة توا تغلبهم الكل!',
        fr: 'Oups, la caisse est vide ! Prends un thé à la menthe et relance une nouvelle manche !',
        en: 'Oof, empty pockets! Grab a mint tea and start a fresh round to crush them!',
      },
      {
        ar: 'يا حسرة على الدينارات اللي طارت! قرطاج بوت مقلّق شوية اما واثق فيك ترجع أقوى!',
        fr: 'Quel dommage pour ces dinars envolés ! Carthage-Bot râle un peu mais croit en toi !',
        en: 'Alas for those flying dinars! Carthage-Bot grumbles a bit, then cheers for your comeback!',
      },
    ],
    activity: [
      {
        ar: 'يعطيك الصّحة! الأنشطة التونسية خلّات الجيبة ترنّ بالدينارات والعملات!',
        fr: 'Bien joué ! Les activités tunisiennes font chanter ta caisse !',
        en: 'Awesome job! Tunisian activities keep your wallet jingling!',
      },
      {
        ar: 'برّا كمل هكّا يا وحش — سوق وملاعب وصيد وتريڤيا، ماعادش يوقفك حد!',
        fr: 'Continue comme ça — entre souk, foot et quiz, personne ne peut t’arrêter !',
        en: 'Keep crushing those activities — nobody can catch you now!',
      },
    ],
    region_desert: [
      {
        ar: 'دخلنا للصحراء التونسية الذهبية! حضّر الشّاشية، الرّيح يهبّ والعود يعزف لحن الجنوب!',
        fr: 'Cap sur le Sahara doré ! Mets la chéchia, le vent du sud et le oud nous accompagnent !',
        en: 'Entered the golden Tunisian desert! Desert wind and southern oud fill the air!',
      },
      {
        ar: 'مرحبا بيك في واحات توزر ودوز! الجمل جاهز ودقلة النّور تستنّى فينا!',
        fr: 'Bienvenue dans les oasis de Tozeur ! Le dromadaire et les dattes sont prêts !',
        en: 'Welcome to Tozeur oasis! Camels and golden Deglet Nour await!',
      },
    ],
    region_coast: [
      {
        ar: 'يا سلام ع السّاحل والبحر الفيروزي! اسمع صوت الموج والمالوف التونسي المنعش!',
        fr: 'Quelle brise sur la côte tunisienne ! Écoute les vagues et le malouf doux !',
        en: 'Mediterranean breeze! Hear the turquoise sea waves and coastal Tunisian melody!',
      },
      {
        ar: 'من سيدي بوسعيد لجربة والمنستير — الهوا البحري يردّ الرّوح في اللّعب!',
        fr: 'De Sidi Bou Saïd à Djerba — l’air marin redonne de l’élan à ta partie !',
        en: 'From Sidi Bou Said to Djerba — fresh sea breeze powers your next move!',
      },
    ],
    region_historic: [
      {
        ar: 'وصلنا للمدينة العتيقة والقيروان! اسمع الدربوكة والزربية التونسية مزيّنة الساحة!',
        fr: 'Arrivée dans la Médina historique ! Les rythmes de darbouka animent la place !',
        en: 'Inside the historic Medina! Darbouka rhythms and woven carpets set the mood!',
      },
      {
        ar: 'عاصمة الأغالبة وقرطاج العريقة ترحّب بيك — تاريخ وحضارة وربح انشاء الله!',
        fr: 'Kairouan et Carthage t’accueillent — histoire, prestige et beaux gains en vue !',
        en: 'Ancient Carthage and Kairouan welcome you — history and big wins await!',
      },
    ],
    region_urban: [
      {
        ar: 'وصلنا لتونس العاصمة! التاكسي الأصفر والموسيقى الحية والنافورة ينوّرو وسط المدينة!',
        fr: 'Retour à Tunis Capitale ! Taxis jaunes, musique vive et fontaine animée !',
        en: 'Back in vibrant Tunis! Yellow taxis, lively grooves, and the bustling plaza!',
      },
    ],
    idle: [
      {
        ar: 'تسمع في صوت خرير النافورة والبط يعوم؟ السّاحة اليوم تحفة حقيقية!',
        fr: 'Tu entends la fontaine et vois les canards nager ? Quelle belle place centrale !',
        en: 'Hear the fountain trickle and watch the ducks swim? The central plaza feels alive!',
      },
      {
        ar: 'شوف علم تونس يرفرف مضوّي فوق السّاحة وحنبعل فوق الفيل متاعو يحرس البلاد!',
        fr: 'Regarde le drapeau tunisien illuminé qui flotte et Hannibal sur son éléphant !',
        en: 'Look at the lit Tunisian flag waving high and Hannibal riding his majestic elephant!',
      },
      {
        ar: 'فدلكة تونسية: واحد سأل قرطاج بوت وقتاش نشري المرسى؟ قالو كي تربح التّحدّي ولا تغلّبني في الطاولة هاها!',
        fr: 'Blague de Carthage-Bot : pourquoi le flamant sourit-il ? Parce qu’il a acheté Djerba avant tout le monde !',
        en: 'Carthage-Bot joke: why did the duck swim faster? It heard someone was about to pass GO!',
      },
    ],
  };

  const options = bank[ctx.event] ?? bank.idle;
  const prevIdx = lastPickedQuipByEvent[ctx.event] ?? -1;
  let nextIdx = Math.floor(Math.random() * options.length);
  if (options.length > 1 && nextIdx === prevIdx) {
    nextIdx = (nextIdx + 1) % options.length;
  }
  lastPickedQuipByEvent[ctx.event] = nextIdx;
  return options[nextIdx];
}

export function getRobotComment(ctx: {
  event: RobotEventKind;
  squareName?: string;
  playerName?: string;
  cash?: number;
}): LocalizedText {
  return pickRobotQuip(ctx);
}

