import { CharacterAnimState, LocalizedText, TokenId } from '../types/game';

export interface ReactionEmojiItem {
  emoji: string;
  label: LocalizedText;
  isTunisian?: boolean;
  animState?: CharacterAnimState;
}

export interface TunisianStickerItem {
  id: string;
  emoji: string;
  accentColor: string;
  bgClass: string;
  title: LocalizedText;
  phrase: LocalizedText;
  animStyle: 'bounce' | 'shake' | 'spin' | 'pulse-scale';
  characterAnim: CharacterAnimState;
  tokenHint?: TokenId;
  teasing?: boolean;
}

export const MATCH_REACTION_EMOJIS: ReactionEmojiItem[] = [
  { emoji: '😂', label: { en: 'Laugh', fr: 'Rire', ar: 'ضحك' }, animState: 'laugh' },
  { emoji: '🤣', label: { en: 'ROFL', fr: 'MDR', ar: 'موت بالضحك' }, animState: 'laugh' },
  { emoji: '😭', label: { en: 'Cry', fr: 'Pleurer', ar: 'يا حسرة' }, animState: 'bankrupt_shock' },
  { emoji: '😎', label: { en: 'Boss', fr: 'Classe', ar: 'معلم' }, animState: 'tunisian_dance' },
  { emoji: '🔥', label: { en: 'Fire', fr: 'Feu', ar: 'شاعلة' }, animState: 'victory' },
  { emoji: '❤️', label: { en: 'Love', fr: 'Cœur', ar: 'محبة' }, animState: 'wave' },
  { emoji: '🤦‍♂️', label: { en: 'Facepalm', fr: 'Aïe', ar: 'يا ناري' }, animState: 'slap_loss' },
  { emoji: '💸', label: { en: 'Broke', fr: 'Ruiné', ar: 'فلوس طارت' }, animState: 'bankrupt_shock' },
  { emoji: '🇹🇳', label: { en: 'Tunisia', fr: 'Tunisie', ar: 'تونس' }, isTunisian: true, animState: 'tunisian_dance' },
  { emoji: '🍵', label: { en: 'Mint Tea', fr: 'Thé Menthe', ar: 'تاي بالنعناع' }, isTunisian: true, animState: 'wave' },
  { emoji: '🧿', label: { en: 'Khomsa', fr: 'Khomsa', ar: 'خمسة و خميس' }, isTunisian: true, animState: 'dance' },
  { emoji: '🐪', label: { en: 'Sahara', fr: 'Sahara', ar: 'الصحراء' }, isTunisian: true, animState: 'laugh' },
];

export const TUNISIAN_ANIMATED_STICKERS: TunisianStickerItem[] = [
  {
    id: 'ya_hasra',
    emoji: '😭💸',
    accentColor: '#C8102E',
    bgClass: 'from-rose-600 to-red-800',
    title: { en: 'Ya Hasra!', fr: 'Ya Hasra !', ar: 'يا حسرة!' },
    phrase: { en: 'Empty pockets!', fr: 'Plus un sou !', ar: 'طارت الفلوس يا حسرة!' },
    animStyle: 'shake',
    characterAnim: 'bankrupt_shock',
    tokenHint: 'chechia',
    teasing: true,
  },
  {
    id: 'ched_blastek',
    emoji: '🫲😂',
    accentColor: '#EA580C',
    bgClass: 'from-amber-500 to-orange-700',
    title: { en: 'Bonk!', fr: 'Attrape !', ar: 'شِدّ بلاصتك!' },
    phrase: { en: 'Playful head tap!', fr: 'Petite tape amicale !', ar: 'ضربة خفيفة على الراس!' },
    animStyle: 'shake',
    characterAnim: 'slap_loss',
    tokenHint: 'fennec',
    teasing: true,
  },
  {
    id: 'bravo_alik',
    emoji: '👏🇹🇳',
    accentColor: '#164E9F',
    bgClass: 'from-blue-600 to-indigo-800',
    title: { en: 'Yaatik Essaha!', fr: 'Bravo !', ar: 'يعطيك الصحة!' },
    phrase: { en: 'Master move!', fr: 'Coup de maître !', ar: 'خدمة معلمية!' },
    animStyle: 'bounce',
    characterAnim: 'tunisian_dance',
    tokenHint: 'carthage',
  },
  {
    id: 'ya_nari',
    emoji: '🤣🔥',
    accentColor: '#D97706',
    bgClass: 'from-yellow-500 to-amber-700',
    title: { en: 'Ya Nari!', fr: 'Aïe aïe !', ar: 'يا ناري عليك!' },
    phrase: { en: 'Paying that rent hurts!', fr: 'Ce loyer fait mal !', ar: 'الكراء نار يا صاحبي!' },
    animStyle: 'pulse-scale',
    characterAnim: 'laugh',
    tokenHint: 'artist',
    teasing: true,
  },
  {
    id: 'tay_na3na3',
    emoji: '🍵😎',
    accentColor: '#059669',
    bgClass: 'from-emerald-600 to-teal-800',
    title: { en: 'Mint Tea Break', fr: 'Pause Thé', ar: 'تاي بالنعناع' },
    phrase: { en: 'Stay cool in the Medina', fr: 'Tranquille à la Médina', ar: 'رايق في القعدة التونسية' },
    animStyle: 'bounce',
    characterAnim: 'wave',
    tokenHint: 'nomad',
  },
  {
    id: 'mabrouk',
    emoji: '🎉👑',
    accentColor: '#C58B2A',
    bgClass: 'from-amber-400 to-yellow-600',
    title: { en: 'Mabrouk!', fr: 'Mabrouk !', ar: 'مبروك عليك!' },
    phrase: { en: 'Bey of the Board!', fr: 'Bey du plateau !', ar: 'باي الساحة التونسية!' },
    animStyle: 'spin',
    characterAnim: 'victory',
    tokenHint: 'falcon',
  },
];
