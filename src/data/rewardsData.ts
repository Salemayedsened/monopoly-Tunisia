import {
  AccessoryId,
  AchievementId,
  CharacterSkinId,
  CountryCode,
  DiceSkinId,
  LocalizedText,
  MissionId,
  MysteryBoxTier,
  OutfitStyleId,
  PetCompanionId,
  PlayerTitleId,
  WeeklyMissionId,
  WheelSliceConfig,
} from '../types/game';

export interface SkinCatalogItem<T extends string> {
  id: T;
  name: LocalizedText;
  description: LocalizedText;
  costCoins: number;
  costDiamonds: number;
  swatchA: string;
  swatchB: string;
}

export const CHARACTER_SKINS: SkinCatalogItem<CharacterSkinId>[] = [
  {
    id: 'classic',
    name: { en: 'Carthaginian Bronze', fr: 'Bronze Carthaginois', ar: 'البرونز القرطاجي' },
    description: {
      en: 'Traditional armor & heritage fabrics.',
      fr: 'Armure traditionnelle et étoffes d’époque.',
      ar: 'الدرع التقليدي والأزياء التونسية الأصيلة.',
    },
    costCoins: 0,
    costDiamonds: 0,
    swatchA: '#D99B26',
    swatchB: '#C8102E',
  },
  {
    id: 'golden_emperor',
    name: { en: 'Golden Emperor', fr: 'Empereur Doré', ar: 'الإمبراطور الذهبي' },
    description: {
      en: 'Polished 24k gold trim with royal crimson plume.',
      fr: 'Or 24 carats et panache pourpre impérial.',
      ar: 'زخارف ذهبية لامعة وريش ملكي قرمزي.',
    },
    costCoins: 650,
    costDiamonds: 0,
    swatchA: '#FACC15',
    swatchB: '#991B1B',
  },
  {
    id: 'obsidian_commander',
    name: { en: 'Obsidian & Turquoise', fr: 'Obsidienne & Turquoise', ar: 'الأوبسيديان والفيروز' },
    description: {
      en: 'Matte obsidian armor with Mediterranean turquoise.',
      fr: 'Armure obsidienne et turquoise méditerranéen.',
      ar: 'درع أسود فخم بلمسات فيروزية متوسطية.',
    },
    costCoins: 0,
    costDiamonds: 25,
    swatchA: '#0F172A',
    swatchB: '#06B6D4',
  },
  {
    id: 'royal_purple',
    name: { en: 'Tyrian Purple Legend', fr: 'Pourpre de Tyr', ar: 'الأرجواني الملكي' },
    description: {
      en: 'Phoenician royal purple & silver filigree.',
      fr: 'Pourpre phénicien royal et filigrane d’argent.',
      ar: 'الأرجواني الفينيقي النادر مع الفضة.',
    },
    costCoins: 1100,
    costDiamonds: 40,
    swatchA: '#7E22CE',
    swatchB: '#E2E8F0',
  },
];

export const DICE_SKINS: SkinCatalogItem<DiceSkinId>[] = [
  {
    id: 'ivory',
    name: { en: 'Medina Ivory', fr: 'Ivoire de la Médina', ar: 'عاج المدينة' },
    description: {
      en: 'Warm polished ivory with crimson ace pip.',
      fr: 'Ivoire poli avec as rouge grenat.',
      ar: 'عاج مصقول مع نقطة واحد حمراء.',
    },
    costCoins: 0,
    costDiamonds: 0,
    swatchA: '#FAF7F0',
    swatchB: '#C8102E',
  },
  {
    id: 'golden_carthage',
    name: { en: 'Carthage Bullion', fr: 'Lingot de Carthage', ar: 'ذهب قرطاج' },
    description: {
      en: 'Solid gold metallic dice with obsidian pips.',
      fr: 'Dés en or massif aux points d’obsidienne.',
      ar: 'نرد ذهبي لامع بنقاط سوداء فاخرة.',
    },
    costCoins: 450,
    costDiamonds: 0,
    swatchA: '#F59E0B',
    swatchB: '#1E293B',
  },
  {
    id: 'lapis_sidi',
    name: { en: 'Sidi Bou Sapphire', fr: 'Saphir Sidi Bou', ar: 'ياقوت سيدي بوسعيد' },
    description: {
      en: 'Deep Mediterranean cobalt with white pips.',
      fr: 'Bleu cobalt de Sidi Bou Saïd à points blancs.',
      ar: 'أزرق سيدي بوسعيد بنقاط بيضاء نقية.',
    },
    costCoins: 0,
    costDiamonds: 18,
    swatchA: '#164E9F',
    swatchB: '#FFFFFF',
  },
  {
    id: 'emerald_oasis',
    name: { en: 'Tozeur Emerald', fr: 'Émeraude de Tozeur', ar: 'زمرد واحة توزر' },
    description: {
      en: 'Translucent palm oasis emerald with gold pips.',
      fr: 'Émeraude des oasis à points dorés.',
      ar: 'أخضر زمردي بنقاط ذهبية متألقة.',
    },
    costCoins: 750,
    costDiamonds: 25,
    swatchA: '#047857',
    swatchB: '#FDE047',
  },
];

export const OUTFIT_ITEMS: SkinCatalogItem<OutfitStyleId>[] = [
  {
    id: 'classic',
    name: { en: 'Classic Attire', fr: 'Tenue Classique', ar: 'اللباس الكلاسيكي' },
    description: { en: 'Default hero clothing.', fr: 'Tenue d’origine.', ar: 'الزي الافتراضي للشخصية.' },
    costCoins: 0,
    costDiamonds: 0,
    swatchA: '#D97706',
    swatchB: '#164E9F',
  },
  {
    id: 'jebba',
    name: { en: 'Royal Tunisian Jebba', fr: 'Jebba Tunisienne Royale', ar: 'الجبة التونسية المطرزة' },
    description: { en: 'Ceremonial embroidered Medina robe & cape.', fr: 'Jebba brodée traditionnelle de fête.', ar: 'جبة تقليدية مطرزة بخيوط ذهبية.' },
    costCoins: 350,
    costDiamonds: 0,
    swatchA: '#B45309',
    swatchB: '#FDE047',
  },
  {
    id: 'chechia_suit',
    name: { en: 'El Medina Bey Suit', fr: 'Costume Bey de la Médina', ar: 'بدلة باي المدينة' },
    description: { en: 'Crimson vest and heritage gold sash.', fr: 'Gilet grenat et ceinture dorée.', ar: 'صدرية قرمزية وحزام ذهبي.' },
    costCoins: 0,
    costDiamonds: 14,
    swatchA: '#991B1B',
    swatchB: '#FACC15',
  },
  {
    id: 'modern',
    name: { en: 'La Marsa Coastal Chic', fr: 'Chic Côtier La Marsa', ar: 'أناقة المرسى العصرية' },
    description: { en: 'Crisp Sidi Bou azure jacket.', fr: 'Veste azur de Sidi Bou Saïd.', ar: 'سترة حديثة بألوان سيدي بوسعيد.' },
    costCoins: 480,
    costDiamonds: 0,
    swatchA: '#0284C7',
    swatchB: '#F8FAFC',
  },
];

export const PET_ITEMS: SkinCatalogItem<PetCompanionId>[] = [
  {
    id: 'none',
    name: { en: 'No Companion', fr: 'Aucun Compagnon', ar: 'بدون مرافق' },
    description: { en: 'Travel solo on the board.', fr: 'Voyager seul sur le plateau.', ar: 'التنقل منفرداً على الخريطة.' },
    costCoins: 0,
    costDiamonds: 0,
    swatchA: '#94A3B8',
    swatchB: '#475569',
  },
  {
    id: 'fennec_pet',
    name: { en: 'Sahara Fennec Pup', fr: 'Bébé Fennec du Sahara', ar: 'فنك الصحراء الأليف' },
    description: { en: 'Bouncy desert fox companion beside you in 3D.', fr: 'Petit renard des sables animé en 3D.', ar: 'رفيق صحراوي لطيف يتحرك بجانبك.' },
    costCoins: 420,
    costDiamonds: 0,
    swatchA: '#F59E0B',
    swatchB: '#FEF3C7',
  },
  {
    id: 'falcon_pet',
    name: { en: 'Carthage Golden Falcon', fr: 'Faucon Doré de Carthage', ar: 'صقر قرطاج الذهبي' },
    description: { en: 'Perched noble falcon cheering your rolls.', fr: 'Faucon noble perché à vos côtés.', ar: 'صقر نبيل يرافقك في كل جولة.' },
    costCoins: 0,
    costDiamonds: 18,
    swatchA: '#78350F',
    swatchB: '#FDE68A',
  },
  {
    id: 'camel_pet',
    name: { en: 'Mini Oasis Dromedary', fr: 'Mini Dromadaire d’Oasis', ar: 'جمل الواحة الصغير' },
    description: { en: 'Cheerful Tozeur camel companion.', fr: 'Compagnon chameau de Tozeur.', ar: 'جمل صغير مرح من واحات توزر.' },
    costCoins: 650,
    costDiamonds: 10,
    swatchA: '#D97706',
    swatchB: '#B45309',
  },
];

export const ACCESSORY_ITEMS: SkinCatalogItem<AccessoryId>[] = [
  {
    id: 'none',
    name: { en: 'None', fr: 'Aucun', ar: 'بدون إكسسوار' },
    description: { en: 'Clean look.', fr: 'Style épuré.', ar: 'مظهر بسيط.' },
    costCoins: 0,
    costDiamonds: 0,
    swatchA: '#CBD5E1',
    swatchB: '#64748B',
  },
  {
    id: 'sunglasses',
    name: { en: 'Djerba Sun Shades', fr: 'Lunettes Soleil Djerba', ar: 'نظارات شمس جربة' },
    description: { en: 'Cool dark Riviera sunglasses in 3D.', fr: 'Lunettes de soleil stylées en 3D.', ar: 'نظارات شمسية أنيقة ثلاثية الأبعاد.' },
    costCoins: 240,
    costDiamonds: 0,
    swatchA: '#0F172A',
    swatchB: '#38BDF8',
  },
  {
    id: 'lantern',
    name: { en: 'Ramadan Glowing Lantern', fr: 'Lanterne Lumineuse', ar: 'فانوس السهرية المضيء' },
    description: { en: 'Warm golden handheld lantern.', fr: 'Lanterne dorée portée à la main.', ar: 'فانوس ذهبي متوهج في يدك.' },
    costCoins: 0,
    costDiamonds: 12,
    swatchA: '#FEF08A',
    swatchB: '#F59E0B',
  },
  {
    id: 'chechia',
    name: { en: 'Festive Red Chechia', fr: 'Chéchia Rouge Festive', ar: 'شاشية حمراء تقليدية' },
    description: { en: 'Signature Tunisian crimson chechia.', fr: 'Chéchia tunisienne rouge écarlate.', ar: 'الشاشية التونسية الحمراء الأصيلة.' },
    costCoins: 300,
    costDiamonds: 0,
    swatchA: '#C8102E',
    swatchB: '#991B1B',
  },
];

export const DAILY_LOGIN_REWARDS: Array<{ day: number; coins: number; diamonds: number }> = [
  { day: 1, coins: 120, diamonds: 2 },
  { day: 2, coins: 180, diamonds: 3 },
  { day: 3, coins: 250, diamonds: 5 },
  { day: 4, coins: 320, diamonds: 6 },
  { day: 5, coins: 420, diamonds: 8 },
  { day: 6, coins: 550, diamonds: 10 },
  { day: 7, coins: 850, diamonds: 20 },
];

export const WHEEL_SLICES: WheelSliceConfig[] = [
  { index: 0, coins: 100, diamonds: 0, color: '#164E9F', labelKey: 'coins' },
  { index: 1, coins: 0, diamonds: 5, color: '#0F766E', labelKey: 'diamonds' },
  { index: 2, coins: 250, diamonds: 0, color: '#C58B2A', labelKey: 'coins' },
  { index: 3, coins: 50, diamonds: 2, color: '#7C3AED', labelKey: 'diamonds' },
  { index: 4, coins: 450, diamonds: 0, color: '#C8102E', labelKey: 'coins' },
  { index: 5, coins: 0, diamonds: 12, color: '#0284C7', labelKey: 'diamonds' },
  { index: 6, coins: 160, diamonds: 0, color: '#B45309', labelKey: 'coins' },
  { index: 7, coins: 800, diamonds: 18, color: '#047857', labelKey: 'jackpot' },
];

export const MYSTERY_BOX_COSTS: Record<MysteryBoxTier, { coins: number; diamonds: number }> = {
  bronze: { coins: 200, diamonds: 0 },
  silver: { coins: 500, diamonds: 0 },
  gold: { coins: 0, diamonds: 35 },
};

export const MISSION_LABELS: Record<MissionId, LocalizedText> = {
  roll_dice_5: { en: 'Roll the 3D dice 5 times', fr: 'Lancer les dés 5 fois', ar: 'ارمِ النرد 5 مرات' },
  buy_props_3: { en: 'Buy 3 Tunisian properties', fr: 'Acheter 3 propriétés', ar: 'اشترِ 3 عقارات تونسية' },
  build_shops_2: { en: 'Build 2 shops or hotels', fr: 'Bâtir 2 boutiques ou hôtels', ar: 'ابنِ محلين أو نزل' },
  collect_rent_2: { en: 'Collect rent twice', fr: 'Encaisser 2 loyers', ar: 'اجمع الإيجار مرتين' },
  roll_doubles_1: { en: 'Roll doubles once', fr: 'Faire un double aux dés', ar: 'احصل على رقمين متشابهين' },
  finish_match_1: { en: 'Complete 1 match', fr: 'Terminer 1 partie', ar: 'أكمل مباراة واحدة' },
};

export const WEEKLY_MISSION_LABELS: Record<WeeklyMissionId, LocalizedText> = {
  weekly_matches_3: {
    en: 'Play 3 full matches this week',
    fr: 'Jouer 3 parties complètes cette semaine',
    ar: 'العب 3 مباريات كاملة هذا الأسبوع',
  },
  weekly_wins_2: {
    en: 'Win 2 matches or tournaments',
    fr: 'Gagner 2 parties ou tournois',
    ar: 'اربح مباراتين أو بطولة هذا الأسبوع',
  },
  weekly_minigames_4: {
    en: 'Complete 4 Tunisian mini-games',
    fr: 'Compléter 4 mini-jeux tunisiens',
    ar: 'أكمل 4 ألعاب مصغرة تونسية',
  },
  weekly_businesses_2: {
    en: 'Open 2 Tunisian property businesses',
    fr: 'Ouvrir 2 commerces tunisiens sur vos terrains',
    ar: 'افتح مشروعين تجاريين على عقاراتك',
  },
};

export const ACHIEVEMENT_META: Record<
  AchievementId,
  { title: LocalizedText; desc: LocalizedText }
> = {
  first_win: {
    title: { en: 'Conqueror of Carthage', fr: 'Conquérant de Carthage', ar: 'فاتح قرطاج' },
    desc: { en: 'Win your first Monopoly Tunisia match.', fr: 'Remportez votre première partie.', ar: 'فُز بأول مباراة في مونوبولي تونس.' },
  },
  property_baron: {
    title: { en: 'Mediterranean Mogul', fr: 'Baron de Méditerranée', ar: 'بارون المتوسط' },
    desc: { en: 'Acquire 10 properties across matches.', fr: 'Achetez 10 propriétés au total.', ar: 'اشترِ 10 عقارات عبر المباريات.' },
  },
  medina_builder: {
    title: { en: 'Master Architect', fr: 'Maître Architecte', ar: 'المعماري الماهر' },
    desc: { en: 'Build 5 shops or hotels.', fr: 'Construisez 5 boutiques ou hôtels.', ar: 'ابنِ 5 محلات أو فنادق.' },
  },
  carthage_tycoon: {
    title: { en: '2,500 TND Tycoon', fr: 'Magnat 2 500 TND', ar: 'مليونير 2500 دينار' },
    desc: { en: 'Reach 2,500 TND net worth in a match.', fr: 'Atteignez 2 500 TND de patrimoine.', ar: 'حقق ثروة 2500 د.ت في مباراة.' },
  },
  lucky_roller: {
    title: { en: 'Dice Master', fr: 'As des Dés', ar: 'سيد النرد' },
    desc: { en: 'Roll the 3D dice 25 times.', fr: 'Lancez les dés 25 fois.', ar: 'ارمِ النرد 25 مرة.' },
  },
  voice_diplomat: {
    title: { en: 'Rent Collector', fr: 'Roi du Loyer', ar: 'جابي الإيجارات' },
    desc: { en: 'Collect rent 8 times.', fr: 'Encaissez 8 loyers.', ar: 'اجمع الإيجار 8 مرات.' },
  },
  champion_5: {
    title: { en: 'Grand Champion', fr: 'Grand Champion', ar: 'بطل الأبطال' },
    desc: { en: 'Win 5 Monopoly Tunisia matches.', fr: 'Remportez 5 parties.', ar: 'فُز بـ 5 مباريات في مونوبولي تونس.' },
  },
  gift_giver: {
    title: { en: 'Tunisian Hospitality', fr: 'Hospitalité Tunisienne', ar: 'كرم الضيافة' },
    desc: { en: 'Send a gift to a friend.', fr: 'Envoyez un cadeau à un ami.', ar: 'أرسل هدية إلى صديق.' },
  },
};

export const PLAYER_TITLES: Record<
  PlayerTitleId,
  { name: LocalizedText; badgeColor: string; hint: LocalizedText }
> = {
  rookie: {
    name: { en: 'Carthage Traveler', fr: 'Voyageur de Carthage', ar: 'مسافر قرطاج' },
    badgeColor: '#475569',
    hint: { en: 'Starter title', fr: 'Titre de départ', ar: 'لقب البداية' },
  },
  bey: {
    name: { en: 'Bey of the Medina', fr: 'Bey de la Médina', ar: 'باي المدينة' },
    badgeColor: '#C8102E',
    hint: { en: 'Win 1 match', fr: 'Gagner 1 partie', ar: 'فُز بمباراة واحدة' },
  },
  property_king: {
    name: { en: 'Medina Landlord', fr: 'Roi de l’Immobilier', ar: 'ملك العقارات' },
    badgeColor: '#164E9F',
    hint: { en: 'Buy 10 properties', fr: 'Acheter 10 propriétés', ar: 'اشترِ 10 عقارات' },
  },
  tycoon: {
    name: { en: 'Tunisian Tycoon', fr: 'Magnat Tunisien', ar: 'مليونير تونس' },
    badgeColor: '#C58B2A',
    hint: { en: 'Reach 2,500 TND worth', fr: 'Atteindre 2 500 TND', ar: 'حقق ثروة 2500 د.ت' },
  },
  carthage_legend: {
    name: { en: 'Legend of Carthage', fr: 'Légende de Carthage', ar: 'أسطورة قرطاج' },
    badgeColor: '#7C3AED',
    hint: { en: 'Win 5 matches', fr: 'Gagner 5 parties', ar: 'فُز بـ 5 مباريات' },
  },
  generous_host: {
    name: { en: 'Generous Companion', fr: 'Compagnon Généreux', ar: 'صديق كريم' },
    badgeColor: '#059669',
    hint: { en: 'Send a gift to a friend', fr: 'Offrir un cadeau', ar: 'أرسل هدية لصديق' },
  },
  tourney_champ: {
    name: { en: 'Arena Champion', fr: 'Champion d’Arène', ar: 'بطل البطولة' },
    badgeColor: '#B45309',
    hint: { en: 'Win a tournament duel or cup', fr: 'Gagner un tournoi', ar: 'اربح مبارزة أو بطولة' },
  },
};

export const COUNTRY_OPTIONS: Array<{ code: CountryCode; flag: string; label: string }> = [
  { code: 'TN', flag: '🇹🇳', label: 'Tunisia' },
  { code: 'DZ', flag: '🇩🇿', label: 'Algeria' },
  { code: 'MA', flag: '🇲🇦', label: 'Morocco' },
  { code: 'FR', flag: '🇫🇷', label: 'France' },
  { code: 'EG', flag: '🇪🇬', label: 'Egypt' },
  { code: 'LY', flag: '🇱🇾', label: 'Libya' },
  { code: 'SA', flag: '🇸🇦', label: 'Saudi Arabia' },
  { code: 'DE', flag: '🇩🇪', label: 'Germany' },
  { code: 'IT', flag: '🇮🇹', label: 'Italy' },
  { code: 'GLOBAL', flag: '🌍', label: 'Global' },
];

export const SEASONAL_TIERS = [
  { tier: 1, pointsRequired: 50, coins: 200, diamonds: 4 },
  { tier: 2, pointsRequired: 150, coins: 350, diamonds: 8 },
  { tier: 3, pointsRequired: 300, coins: 600, diamonds: 15 },
  { tier: 4, pointsRequired: 500, coins: 1000, diamonds: 25 },
];
