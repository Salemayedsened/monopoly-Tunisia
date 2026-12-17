import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Gift,
  Lock,
  PackageOpen,
  RotateCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACCESSORY_ITEMS,
  ACHIEVEMENT_META,
  CHARACTER_SKINS,
  COUNTRY_OPTIONS,
  DAILY_LOGIN_REWARDS,
  DICE_SKINS,
  MISSION_LABELS,
  MYSTERY_BOX_COSTS,
  OUTFIT_ITEMS,
  PET_ITEMS,
  PLAYER_TITLES,
  SEASONAL_TIERS,
  WEEKLY_MISSION_LABELS,
  WHEEL_SLICES,
} from '../data/rewardsData';
import {
  AchievementId,
  CharacterSkinId,
  DiceSkinId,
  Language,
  LeaderboardEntry,
  MissionId,
  MysteryBoxReward,
  MysteryBoxTier,
  PlayerProgression,
  PlayerTitleId,
  WeeklyMissionId,
  WheelSpinResult,
} from '../types/game';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

export type RewardsTabId = 'daily' | 'wheel' | 'boxes' | 'skins' | 'leaderboard';

interface RewardsHubModalProps {
  open: boolean;
  initialTab?: RewardsTabId;
  language: Language;
  progression: PlayerProgression | null;
  leaderboard: {
    weekId: string;
    weekEndsAt: number;
    entries: LeaderboardEntry[];
    myEntry: LeaderboardEntry | null;
  } | null;
  onClose: () => void;
  onClaimDailyLogin: () => Promise<{ ok: boolean; error?: string }>;
  onClaimMission: (missionId: MissionId) => Promise<void>;
  onClaimAchievement: (achievementId: AchievementId) => Promise<void>;
  onClaimSeasonTier: (tier: number) => Promise<void>;
  onSpinWheel: (usePaidSpin: boolean) => Promise<{
    ok: boolean;
    result?: WheelSpinResult;
    error?: string;
  }>;
  onOpenMysteryBox: (tier: MysteryBoxTier) => Promise<{
    ok: boolean;
    reward?: MysteryBoxReward;
    error?: string;
  }>;
  onBuyOrEquipSkin: (kind: 'character' | 'dice', skinId: CharacterSkinId | DiceSkinId) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onClaimWeeklyMission?: (missionId: WeeklyMissionId) => Promise<void>;
  onBuyOrEquipCosmetic?: (
    kind: 'outfit' | 'pet' | 'accessory',
    itemId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSelectTitle?: (titleId: PlayerTitleId) => Promise<void>;
}

const COPY: Record<
  Language,
  {
    title: string;
    level: string;
    tabs: Record<RewardsTabId, string>;
    dailyTitle: string;
    streakLabel: string;
    claimToday: string;
    claimedToday: string;
    dayLabel: string;
    seasonTitle: string;
    seasonSubtitle: string;
    missionsTitle: string;
    achievementsTitle: string;
    claim: string;
    claimed: string;
    locked: string;
    wheelTitle: string;
    freeSpinReady: string;
    spinFree: string;
    spinPaid: string;
    spinning: string;
    wheelWon: string;
    boxesTitle: string;
    bronzeBox: string;
    silverBox: string;
    goldBox: string;
    openBox: string;
    boxWon: string;
    skinUnlocked: string;
    skinsTitle: string;
    charSkins: string;
    diceSkins: string;
    equip: string;
    equipped: string;
    buy: string;
    tournamentTitle: string;
    weekEnds: string;
    pts: string;
    wins: string;
    close: string;
  }
> = {
  en: {
    title: 'Rewards, Prizes & Skins',
    level: 'Level',
    tabs: {
      daily: 'Daily & Season',
      wheel: 'Lucky Wheel',
      boxes: 'Mystery Boxes',
      skins: 'Skins Shop',
      leaderboard: 'Rankings',
    },
    dailyTitle: '7-Day Tunisian Login Streak',
    streakLabel: 'Streak',
    claimToday: 'Claim Daily Reward',
    claimedToday: 'Claimed Today',
    dayLabel: 'Day',
    seasonTitle: 'Carthage Heritage Festival',
    seasonSubtitle: 'Earn event points by rolling dice, buying landmarks & finishing matches.',
    missionsTitle: 'Daily Missions',
    achievementsTitle: 'Trophies & Achievements',
    claim: 'Claim',
    claimed: 'Claimed',
    locked: 'In Progress',
    wheelTitle: 'Medina Lucky Wheel',
    freeSpinReady: 'Your free daily spin is ready!',
    spinFree: 'Spin Free',
    spinPaid: 'Extra Spin (150 Coins)',
    spinning: 'Spinning...',
    wheelWon: 'Prize Won!',
    boxesTitle: 'Tunisian Treasure Chests',
    bronzeBox: 'Bronze Souk Chest',
    silverBox: 'Silver Medina Chest',
    goldBox: 'Golden Carthage Vault',
    openBox: 'Open Chest',
    boxWon: 'Treasure Unlocked!',
    skinUnlocked: 'Bonus Skin Unlocked',
    skinsTitle: 'Character & Dice Wardrobe',
    charSkins: 'Character Armor & Outfits',
    diceSkins: '3D Dice Skins',
    equip: 'Equip',
    equipped: 'Equipped',
    buy: 'Unlock',
    tournamentTitle: 'Weekly Tunisia Tournament',
    weekEnds: 'Resets in',
    pts: 'pts',
    wins: 'Wins',
    close: 'Close',
  },
  fr: {
    title: 'Récompenses, Prix & Skins',
    level: 'Niveau',
    tabs: {
      daily: 'Quotidien & Saison',
      wheel: 'Roue Chance',
      boxes: 'Coffres Mystère',
      skins: 'Boutique Skins',
      leaderboard: 'Classement',
    },
    dailyTitle: 'Série de Connexion 7 Jours',
    streakLabel: 'Série',
    claimToday: 'Réclamer Bonus du Jour',
    claimedToday: 'Réclamé Aujourd’hui',
    dayLabel: 'Jour',
    seasonTitle: 'Festival Héritage de Carthage',
    seasonSubtitle: 'Gagnez des points en lançant les dés, achetant des villes et jouant.',
    missionsTitle: 'Missions Quotidiennes',
    achievementsTitle: 'Trophées & Succès',
    claim: 'Réclamer',
    claimed: 'Reçu',
    locked: 'En cours',
    wheelTitle: 'Roue de la Chance',
    freeSpinReady: 'Votre tour gratuit du jour est prêt !',
    spinFree: 'Tour Gratuit',
    spinPaid: 'Tour Extra (150 Pièces)',
    spinning: 'Rotation...',
    wheelWon: 'Prix Gagné !',
    boxesTitle: 'Coffres Mystère Tunisiens',
    bronzeBox: 'Coffre Bronze du Souk',
    silverBox: 'Coffre Argent Médina',
    goldBox: 'Coffre Or de Carthage',
    openBox: 'Ouvrir',
    boxWon: 'Coffre Ouvert !',
    skinUnlocked: 'Skin Débloqué',
    skinsTitle: 'Atelier Skins & Dés 3D',
    charSkins: 'Tenues de Personnages',
    diceSkins: 'Dés 3D Personnalisés',
    equip: 'Équiper',
    equipped: 'Équipé',
    buy: 'Débloquer',
    tournamentTitle: 'Tournoi Hebdomadaire Tunisie',
    weekEnds: 'Fin dans',
    pts: 'pts',
    wins: 'Victoires',
    close: 'Fermer',
  },
  ar: {
    title: 'الجوائز والمكافآت والمظاهر',
    level: 'المستوى',
    tabs: {
      daily: 'اليومية والموسم',
      wheel: 'عجلة الحظ',
      boxes: 'صناديق الحظ',
      skins: 'متجر المظاهر',
      leaderboard: 'الترتيب',
    },
    dailyTitle: 'مكافآت الدخول اليومي (7 أيام)',
    streakLabel: 'التتابع',
    claimToday: 'استلم جائزة اليوم',
    claimedToday: 'تم الاستلام اليوم',
    dayLabel: 'اليوم',
    seasonTitle: 'مهرجان تراث قرطاج الموسمي',
    seasonSubtitle: 'اجمع نقاط الموسم عند رمي النرد، شراء المدن، وإكمال المباريات.',
    missionsTitle: 'المهام اليومية',
    achievementsTitle: 'الأوسمة والإنجازات',
    claim: 'استلام',
    claimed: 'مستلم',
    locked: 'قيد التقدم',
    wheelTitle: 'عجلة الحظ التونسية',
    freeSpinReady: 'دورتك المجانية اليومية جاهزة الآن!',
    spinFree: 'أدر مجاناً',
    spinPaid: 'دورة إضافية (150 عملة)',
    spinning: 'جاري الدوران...',
    wheelWon: 'مبروك الجائزة!',
    boxesTitle: 'صناديق الكنوز الغامضة',
    bronzeBox: 'صندوق السوق البرونزي',
    silverBox: 'صندوق المدينة الفضي',
    goldBox: 'خزنة قرطاج الذهبية',
    openBox: 'افتح الصندوق',
    boxWon: 'تم فتح الصندوق!',
    skinUnlocked: 'تم فتح مظهر نادر',
    skinsTitle: 'خزانة المظاهر والنرد ثلاثي الأبعاد',
    charSkins: 'أزياء ودروع الشخصيات',
    diceSkins: 'مظاهر النرد',
    equip: 'تجهيز',
    equipped: 'مجهّز',
    buy: 'شراء',
    tournamentTitle: 'بطولة تونس الأسبوعية',
    weekEnds: 'تنتهي خلال',
    pts: 'نقطة',
    wins: 'انتصارات',
    close: 'إغلاق',
  },
};

function formatCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / (24 * 3600 * 1000));
  const hours = Math.floor((safe % (24 * 3600 * 1000)) / (3600 * 1000));
  if (days > 0) return `${days}d ${hours}h`;
  const mins = Math.floor((safe % (3600 * 1000)) / 60000);
  return `${hours}h ${mins}m`;
}

export const RewardsHubModal: React.FC<RewardsHubModalProps> = ({
  open,
  initialTab = 'daily',
  language,
  progression,
  leaderboard,
  onClose,
  onClaimDailyLogin,
  onClaimMission,
  onClaimAchievement,
  onClaimSeasonTier,
  onSpinWheel,
  onOpenMysteryBox,
  onBuyOrEquipSkin,
  onClaimWeeklyMission,
  onBuyOrEquipCosmetic,
  onSelectTitle,
}) => {
  const [tab, setTab] = useState<RewardsTabId>(initialTab);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState<WheelSpinResult | null>(null);
  const [boxResult, setBoxResult] = useState<MysteryBoxReward | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setStatusMsg(null);
    }
  }, [open, initialTab]);

  const copy = COPY[language];

  const utcToday = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const canClaimDaily = Boolean(progression && progression.lastDailyClaimDate !== utcToday);
  const nextDailyDay = progression
    ? canClaimDaily
      ? (progression.loginStreak % 7) + 1
      : ((progression.loginStreak - 1) % 7) + 1
    : 1;

  const freeWheelReady = Boolean(
    progression && Date.now() - progression.lastWheelSpinAt >= 20 * 60 * 60 * 1000
  );
  const wheelCooldownMs = progression
    ? Math.max(0, progression.lastWheelSpinAt + 20 * 60 * 60 * 1000 - Date.now())
    : 0;

  if (!open || !progression) return null;

  const handleWheelSpinClick = async (usePaid: boolean) => {
    if (wheelSpinning || busy) return;
    setStatusMsg(null);
    setWheelResult(null);
    setBusy(true);
    setWheelSpinning(true);
    sound.dice();

    const res = await onSpinWheel(usePaid);
    if (!res.ok || !res.result) {
      setWheelSpinning(false);
      setBusy(false);
      setStatusMsg(res.error || 'Unable to spin');
      return;
    }

    const sliceAngle = 360 / WHEEL_SLICES.length;
    const centerOfSlice = res.result.sliceIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - centerOfSlice) % 360;
    const currentMod = wheelDeg % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    setWheelDeg((prev) => prev + 360 * 5 + delta);

    window.setTimeout(() => {
      setWheelSpinning(false);
      setBusy(false);
      setWheelResult(res.result ?? null);
      sound.lottery();
    }, 3650);
  };

  const handleBoxClick = async (tier: MysteryBoxTier) => {
    if (busy) return;
    setStatusMsg(null);
    setBoxResult(null);
    setBusy(true);
    sound.card();
    const res = await onOpenMysteryBox(tier);
    setBusy(false);
    if (!res.ok || !res.reward) {
      setStatusMsg(res.error || 'Not enough Coins/Diamonds');
      return;
    }
    sound.lottery();
    setBoxResult(res.reward);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Currency Bar */}
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C58B2A] to-[#C8102E] text-white flex items-center justify-center shadow-sm">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                {copy.title}
              </h3>
              <p className="text-[11px] font-bold text-[#164E9F] tabular-nums">
                {COUNTRY_OPTIONS.find((c) => c.code === progression.country)?.flag || '🇹🇳'}{' '}
                {PLAYER_TITLES[progression.equippedTitle || 'rookie']?.name[language]} · {copy.level} {progression.level} · {progression.xp} XP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#C58B2A]" />
              <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                {progression.coins}
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-[#0284C7]" />
              <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                {progression.diamonds}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {(['daily', 'wheel', 'boxes', 'skins', 'leaderboard'] as RewardsTabId[]).map((tid) => (
            <button
              key={tid}
              type="button"
              onClick={() => {
                sound.click();
                setTab(tid);
                setStatusMsg(null);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors ${
                tab === tid
                  ? 'bg-[#164E9F] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {copy.tabs[tid]}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {statusMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#C8102E]">
              {statusMsg}
            </div>
          )}

          {tab === 'daily' && (
            <>
              {/* 7-Day Daily Login Streak */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-[#C8102E]" />
                    <h4 className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {copy.dailyTitle}
                    </h4>
                  </div>
                  <span className="text-xs font-extrabold text-[#C58B2A] tabular-nums">
                    {copy.streakLabel}: {progression.loginStreak} / 7
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {DAILY_LOGIN_REWARDS.map((item) => {
                    const isDone = canClaimDaily
                      ? item.day <= (progression.loginStreak % 7)
                      : item.day <= ((progression.loginStreak - 1) % 7) + 1;
                    const isNext = canClaimDaily && item.day === nextDailyDay;
                    return (
                      <div
                        key={item.day}
                        className={`p-2 rounded-xl border text-center space-y-1 ${
                          isNext
                            ? 'bg-amber-50 border-[#C58B2A] ring-2 ring-[#C58B2A]/30'
                            : isDone
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                          {copy.dayLabel} {item.day}
                        </p>
                        <p className="text-xs font-black text-slate-900 tabular-nums">
                          +{item.coins}
                        </p>
                        <p className="text-[10px] font-bold text-[#0284C7] tabular-nums">
                          +{item.diamonds} 💎
                        </p>
                        {isDone && <Check className="w-3.5 h-3.5 text-emerald-600 mx-auto" />}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!canClaimDaily || busy}
                  onClick={async () => {
                    setBusy(true);
                    const res = await onClaimDailyLogin();
                    setBusy(false);
                    if (res.ok) sound.lottery();
                    else if (res.error) setStatusMsg(res.error);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs sm:text-sm font-extrabold disabled:opacity-45"
                >
                  {canClaimDaily ? copy.claimToday : copy.claimedToday}
                </button>
              </div>

              {/* Carthage Seasonal Event */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#164E9F]/10 to-amber-50 border border-[#164E9F]/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#C58B2A]" />
                      <span>{copy.seasonTitle}</span>
                    </h4>
                    <p className="text-xs text-slate-600">{copy.seasonSubtitle}</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#164E9F] tabular-nums">
                    {progression.seasonalEvent.points} / 500 {copy.pts}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SEASONAL_TIERS.map((tier) => {
                    const unlocked = progression.seasonalEvent.points >= tier.pointsRequired;
                    const claimed = progression.seasonalEvent.claimedTiers.includes(tier.tier);
                    return (
                      <div
                        key={tier.tier}
                        className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 tabular-nums">
                            {tier.pointsRequired} {copy.pts}
                          </p>
                          <p className="text-xs font-black text-slate-900 tabular-nums">
                            +{tier.coins} 🪙 · +{tier.diamonds} 💎
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked || claimed || busy}
                          onClick={async () => {
                            setBusy(true);
                            await onClaimSeasonTier(tier.tier);
                            sound.coin();
                            setBusy(false);
                          }}
                          className={`min-h-[32px] rounded-lg text-[11px] font-extrabold ${
                            claimed
                              ? 'bg-emerald-100 text-emerald-800'
                              : unlocked
                              ? 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {claimed ? copy.claimed : unlocked ? copy.claim : copy.locked}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Daily Missions */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                <h4 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  {copy.missionsTitle}
                </h4>
                {progression.missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                  return (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-[#FAF7F0] border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-[180px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-900">
                            {MISSION_LABELS[m.id][language]}
                          </span>
                          <span className="font-extrabold text-[#164E9F] tabular-nums">
                            {m.progress}/{m.target}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-[#164E9F] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-extrabold text-slate-700 tabular-nums">
                          +{m.rewardCoins}🪙 +{m.rewardDiamonds}💎
                        </span>
                        <button
                          type="button"
                          disabled={!m.completed || m.claimed || busy}
                          onClick={async () => {
                            setBusy(true);
                            await onClaimMission(m.id);
                            sound.coin();
                            setBusy(false);
                          }}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold ${
                            m.claimed
                              ? 'bg-emerald-100 text-emerald-800'
                              : m.completed
                              ? 'bg-[#C8102E] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {m.claimed ? copy.claimed : m.completed ? copy.claim : copy.locked}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Weekly Missions */}
              {progression.weeklyMissions && progression.weeklyMissions.length > 0 && (
                <div className="p-4 rounded-2xl bg-white border border-amber-200 space-y-2.5">
                  <h4 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#C58B2A]" />
                    <span>
                      {language === 'ar'
                        ? 'المهام الأسبوعية الكبرى'
                        : language === 'fr'
                        ? 'Missions Hebdomadaires'
                        : 'Weekly Missions'}
                    </span>
                  </h4>
                  {progression.weeklyMissions.map((wm) => {
                    const pct = Math.min(100, Math.round((wm.progress / wm.target) * 100));
                    return (
                      <div
                        key={wm.id}
                        className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-[180px] space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-900">
                              {WEEKLY_MISSION_LABELS[wm.id]?.[language] || wm.id}
                            </span>
                            <span className="font-extrabold text-[#C58B2A] tabular-nums">
                              {wm.progress}/{wm.target}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-amber-100 overflow-hidden">
                            <div
                              className="h-full bg-[#C58B2A] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-extrabold text-slate-700 tabular-nums">
                            +{wm.rewardCoins}🪙 +{wm.rewardDiamonds}💎
                          </span>
                          <button
                            type="button"
                            disabled={!wm.completed || wm.claimed || busy || !onClaimWeeklyMission}
                            onClick={async () => {
                              if (!onClaimWeeklyMission) return;
                              setBusy(true);
                              await onClaimWeeklyMission(wm.id);
                              sound.lottery();
                              setBusy(false);
                            }}
                            className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold ${
                              wm.claimed
                                ? 'bg-emerald-100 text-emerald-800'
                                : wm.completed
                                ? 'bg-[#C8102E] text-white'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {wm.claimed ? copy.claimed : wm.completed ? copy.claim : copy.locked}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Equippable Player Titles */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                <h4 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-[#C58B2A]" />
                  <span>
                    {language === 'ar'
                      ? 'الألقاب التونسية'
                      : language === 'fr'
                      ? 'Titres de Joueur'
                      : 'Unlockable Player Titles'}
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(PLAYER_TITLES) as PlayerTitleId[]).map((tid) => {
                    const meta = PLAYER_TITLES[tid];
                    const unlocked = (progression.unlockedTitles || ['rookie']).includes(tid);
                    const equipped = (progression.equippedTitle || 'rookie') === tid;
                    return (
                      <div
                        key={tid}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          equipped
                            ? 'bg-amber-50 border-[#C58B2A]'
                            : unlocked
                            ? 'bg-white border-slate-200'
                            : 'bg-slate-50 border-slate-200 opacity-75'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {meta.name[language]}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{meta.hint[language]}</p>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked || equipped || !onSelectTitle || busy}
                          onClick={async () => {
                            if (!onSelectTitle) return;
                            setBusy(true);
                            await onSelectTitle(tid);
                            sound.coin();
                            setBusy(false);
                          }}
                          className={`min-h-[32px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : unlocked
                              ? 'bg-[#164E9F] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {equipped ? copy.equipped : unlocked ? copy.equip : '🔒'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Achievements & Trophies */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                <h4 className="font-display font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#C58B2A]" />
                  <span>{copy.achievementsTitle}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {progression.achievements.map((a) => {
                    const meta = ACHIEVEMENT_META[a.id];
                    const unlocked = Boolean(a.unlockedAt);
                    return (
                      <div
                        key={a.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                          unlocked ? 'bg-amber-50/60 border-amber-300' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {meta.title[language]}
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2">{meta.desc[language]}</p>
                          <p className="text-[10px] font-bold text-[#C58B2A] mt-1 tabular-nums">
                            +{a.rewardCoins} 🪙 · +{a.rewardDiamonds} 💎
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked || a.claimed || busy}
                          onClick={async () => {
                            setBusy(true);
                            await onClaimAchievement(a.id);
                            sound.lottery();
                            setBusy(false);
                          }}
                          className={`shrink-0 min-h-[34px] px-2.5 rounded-xl text-[11px] font-extrabold ${
                            a.claimed
                              ? 'bg-emerald-100 text-emerald-800'
                              : unlocked
                              ? 'bg-[#164E9F] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {a.claimed ? copy.claimed : unlocked ? copy.claim : copy.locked}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'wheel' && (
            <div className="p-4 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col items-center gap-5 text-center">
              <div>
                <h4 className="font-display text-lg font-extrabold text-slate-900">
                  {copy.wheelTitle}
                </h4>
                <p className="text-xs font-semibold text-slate-600 mt-0.5 tabular-nums">
                  {freeWheelReady
                    ? copy.freeSpinReady
                    : `${copy.weekEnds} ${formatCountdown(wheelCooldownMs)}`}
                </p>
              </div>

              {/* Animated SVG 8-Slice Tunisian Wheel */}
              <div className="relative w-64 h-64 sm:w-72 sm:h-72">
                {/* Top Pointer */}
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#C8102E] drop-shadow" />

                <div
                  className="w-full h-full rounded-full border-[6px] border-[#C58B2A] shadow-xl overflow-hidden transition-transform duration-[3600ms] ease-[cubic-bezier(0.12,0.85,0.22,1)]"
                  style={{ transform: `rotate(${wheelDeg}deg)` }}
                >
                  <svg viewBox="0 0 200 200" className="w-full h-full">
                    {WHEEL_SLICES.map((s, idx) => {
                      const angle = 360 / WHEEL_SLICES.length;
                      const startDeg = idx * angle - 90;
                      const endDeg = startDeg + angle;
                      const rad1 = (startDeg * Math.PI) / 180;
                      const rad2 = (endDeg * Math.PI) / 180;
                      const x1 = 100 + 100 * Math.cos(rad1);
                      const y1 = 100 + 100 * Math.sin(rad1);
                      const x2 = 100 + 100 * Math.cos(rad2);
                      const y2 = 100 + 100 * Math.sin(rad2);
                      const midDeg = idx * angle + angle / 2;
                      const labelText =
                        s.labelKey === 'jackpot'
                          ? `${s.coins}+${s.diamonds}💎`
                          : s.diamonds > 0 && s.coins === 0
                          ? `${s.diamonds} 💎`
                          : s.diamonds > 0
                          ? `${s.coins}+${s.diamonds}💎`
                          : `${s.coins} 🪙`;

                      return (
                        <g key={s.index}>
                          <path
                            d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                            fill={s.color}
                            stroke="#FFFDF9"
                            strokeWidth="1.5"
                          />
                          <text
                            x="100"
                            y="34"
                            fill="#FFFFFF"
                            fontSize="9.5"
                            fontWeight="800"
                            textAnchor="middle"
                            transform={`rotate(${midDeg} 100 100)`}
                          >
                            {labelText}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx="100" cy="100" r="18" fill="#FFFDF9" stroke="#C58B2A" strokeWidth="4" />
                    <circle cx="100" cy="100" r="6" fill="#C8102E" />
                  </svg>
                </div>
              </div>

              {wheelResult && (
                <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-extrabold text-sm tabular-nums">
                  {copy.wheelWon} +{wheelResult.coins} 🪙 · +{wheelResult.diamonds} 💎
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 w-full max-w-sm">
                <button
                  type="button"
                  disabled={!freeWheelReady || wheelSpinning || busy}
                  onClick={() => handleWheelSpinClick(false)}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs sm:text-sm font-extrabold disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCw className={`w-4 h-4 ${wheelSpinning ? 'animate-spin' : ''}`} />
                  <span>{wheelSpinning ? copy.spinning : copy.spinFree}</span>
                </button>
                <button
                  type="button"
                  disabled={progression.coins < 150 || wheelSpinning || busy}
                  onClick={() => handleWheelSpinClick(true)}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-xs sm:text-sm font-extrabold disabled:opacity-40"
                >
                  {copy.spinPaid}
                </button>
              </div>
            </div>
          )}

          {tab === 'boxes' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      tier: 'bronze' as MysteryBoxTier,
                      title: copy.bronzeBox,
                      grad: 'from-amber-700 to-amber-900',
                      costLabel: `${MYSTERY_BOX_COSTS.bronze.coins} 🪙`,
                      canAfford: progression.coins >= MYSTERY_BOX_COSTS.bronze.coins,
                    },
                    {
                      tier: 'silver' as MysteryBoxTier,
                      title: copy.silverBox,
                      grad: 'from-slate-500 to-slate-700',
                      costLabel: `${MYSTERY_BOX_COSTS.silver.coins} 🪙`,
                      canAfford: progression.coins >= MYSTERY_BOX_COSTS.silver.coins,
                    },
                    {
                      tier: 'gold' as MysteryBoxTier,
                      title: copy.goldBox,
                      grad: 'from-[#C58B2A] to-[#C8102E]',
                      costLabel: `${MYSTERY_BOX_COSTS.gold.diamonds} 💎`,
                      canAfford: progression.diamonds >= MYSTERY_BOX_COSTS.gold.diamonds,
                    },
                  ] as const
                ).map((box) => (
                  <div
                    key={box.tier}
                    className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3 text-center"
                  >
                    <div
                      className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${box.grad} text-white flex items-center justify-center shadow-md`}
                    >
                      <PackageOpen className="w-8 h-8" />
                    </div>
                    <div>
                      <h5 className="font-display font-bold text-sm text-slate-900">{box.title}</h5>
                      <p className="text-xs font-extrabold text-[#164E9F] mt-1 tabular-nums">
                        {box.costLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!box.canAfford || busy}
                      onClick={() => handleBoxClick(box.tier)}
                      className="w-full min-h-[42px] rounded-xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-xs font-extrabold disabled:opacity-40"
                    >
                      {copy.openBox}
                    </button>
                  </div>
                ))}
              </div>

              {boxResult && (
                <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-center space-y-1">
                  <p className="font-display font-extrabold text-base text-emerald-900">
                    {copy.boxWon}
                  </p>
                  <p className="text-sm font-black text-emerald-800 tabular-nums">
                    +{boxResult.coins} 🪙 · +{boxResult.diamonds} 💎
                  </p>
                  {boxResult.unlockedSkinId && (
                    <p className="text-xs font-extrabold text-[#C8102E]">
                      {copy.skinUnlocked}: {boxResult.unlockedSkinId}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'skins' && (
            <div className="space-y-5">
              {/* Character Armor & Outfit Skins */}
              <div className="space-y-2.5">
                <h4 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  {copy.charSkins}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CHARACTER_SKINS.map((sk) => {
                    const unlocked = progression.unlockedCharacterSkins.includes(sk.id);
                    const equipped = progression.equippedCharacterSkin === sk.id;
                    const canAfford =
                      progression.coins >= sk.costCoins &&
                      progression.diamonds >= sk.costDiamonds;
                    return (
                      <div
                        key={sk.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          equipped
                            ? 'bg-blue-50/70 border-[#164E9F] ring-1 ring-[#164E9F]'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl border border-slate-300 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${sk.swatchA} 50%, ${sk.swatchB} 50%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              {sk.name[language]}
                            </p>
                            <p className="text-[11px] text-slate-600 line-clamp-2">
                              {sk.description[language]}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canAfford) || busy}
                          onClick={async () => {
                            setBusy(true);
                            const res = await onBuyOrEquipSkin('character', sk.id);
                            setBusy(false);
                            if (res.ok) sound.buy();
                            else if (res.error) setStatusMsg(res.error);
                          }}
                          className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-extrabold tabular-nums ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : unlocked
                              ? 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
                              : canAfford
                              ? 'bg-[#C8102E] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {equipped
                            ? copy.equipped
                            : unlocked
                            ? copy.equip
                            : [
                                sk.costCoins > 0 ? `${sk.costCoins}🪙` : '',
                                sk.costDiamonds > 0 ? `${sk.costDiamonds}💎` : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3D Dice Skins */}
              <div className="space-y-2.5">
                <h4 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  {copy.diceSkins}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DICE_SKINS.map((sk) => {
                    const unlocked = progression.unlockedDiceSkins.includes(sk.id);
                    const equipped = progression.equippedDiceSkin === sk.id;
                    const canAfford =
                      progression.coins >= sk.costCoins &&
                      progression.diamonds >= sk.costDiamonds;
                    return (
                      <div
                        key={sk.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          equipped
                            ? 'bg-blue-50/70 border-[#164E9F] ring-1 ring-[#164E9F]'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl border border-slate-300 shrink-0 flex items-center justify-center shadow-inner"
                            style={{ backgroundColor: sk.swatchA }}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full"
                              style={{ backgroundColor: sk.swatchB }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              {sk.name[language]}
                            </p>
                            <p className="text-[11px] text-slate-600 line-clamp-2">
                              {sk.description[language]}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canAfford) || busy}
                          onClick={async () => {
                            setBusy(true);
                            const res = await onBuyOrEquipSkin('dice', sk.id);
                            setBusy(false);
                            if (res.ok) sound.buy();
                            else if (res.error) setStatusMsg(res.error);
                          }}
                          className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-extrabold tabular-nums ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : unlocked
                              ? 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
                              : canAfford
                              ? 'bg-[#C8102E] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {equipped
                            ? copy.equipped
                            : unlocked
                            ? copy.equip
                            : [
                                sk.costCoins > 0 ? `${sk.costCoins}🪙` : '',
                                sk.costDiamonds > 0 ? `${sk.costDiamonds}💎` : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tunisian Outfits, Companion Pets & Accessories */}
              {onBuyOrEquipCosmetic &&
                (
                  [
                    {
                      kind: 'outfit' as const,
                      title:
                        language === 'ar'
                          ? 'الأزياء التونسية'
                          : language === 'fr'
                          ? 'Tenues Tunisiennes'
                          : 'Tunisian Outfits',
                      items: OUTFIT_ITEMS,
                      unlockedList: progression.unlockedOutfits || ['classic'],
                      equippedId: progression.equippedOutfit || 'classic',
                    },
                    {
                      kind: 'pet' as const,
                      title:
                        language === 'ar'
                          ? 'الحيوانات المرافقة ثلاثية الأبعاد'
                          : language === 'fr'
                          ? 'Compagnons 3D'
                          : '3D Companion Pets',
                      items: PET_ITEMS,
                      unlockedList: progression.unlockedPets || ['none'],
                      equippedId: progression.equippedPet || 'none',
                    },
                    {
                      kind: 'accessory' as const,
                      title:
                        language === 'ar'
                          ? 'الإكسسوارات التراثية'
                          : language === 'fr'
                          ? 'Accessoires'
                          : 'Character Accessories',
                      items: ACCESSORY_ITEMS,
                      unlockedList: progression.unlockedAccessories || ['none'],
                      equippedId: progression.equippedAccessory || 'none',
                    },
                  ] as const
                ).map((section) => (
                  <div key={section.kind} className="space-y-2.5">
                    <h4 className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {section.title}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {section.items.map((item) => {
                        const unlocked = section.unlockedList.includes(item.id as never);
                        const equipped = section.equippedId === item.id;
                        const canAfford =
                          progression.coins >= item.costCoins &&
                          progression.diamonds >= item.costDiamonds;
                        return (
                          <div
                            key={item.id}
                            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                              equipped
                                ? 'bg-blue-50/70 border-[#164E9F] ring-1 ring-[#164E9F]'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-11 h-11 rounded-xl border border-slate-300 shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${item.swatchA} 50%, ${item.swatchB} 50%)`,
                                }}
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 truncate">
                                  {item.name[language]}
                                </p>
                                <p className="text-[11px] text-slate-600 line-clamp-2">
                                  {item.description[language]}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={equipped || (!unlocked && !canAfford) || busy}
                              onClick={async () => {
                                setBusy(true);
                                const res = await onBuyOrEquipCosmetic(section.kind, item.id);
                                setBusy(false);
                                if (res.ok) sound.buy();
                                else if (res.error) setStatusMsg(res.error);
                              }}
                              className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-extrabold tabular-nums whitespace-nowrap ${
                                equipped
                                  ? 'bg-emerald-600 text-white'
                                  : unlocked
                                  ? 'bg-[#164E9F] text-white hover:bg-[#123d7e]'
                                  : canAfford
                                  ? 'bg-[#C8102E] text-white'
                                  : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {equipped
                                ? copy.equipped
                                : unlocked
                                ? copy.equip
                                : [
                                    item.costCoins > 0 ? `${item.costCoins}🪙` : '',
                                    item.costDiamonds > 0 ? `${item.costDiamonds}💎` : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#164E9F] to-[#1E3A8A] text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-6 h-6 text-amber-300" />
                  <div>
                    <h4 className="font-display font-bold text-sm sm:text-base">
                      {copy.tournamentTitle}
                    </h4>
                    <p className="text-[11px] text-blue-100 tabular-nums">
                      {leaderboard ? `${copy.weekEnds} ${formatCountdown(leaderboard.weekEndsAt - Date.now())}` : ''}
                    </p>
                  </div>
                </div>
                {leaderboard?.myEntry && (
                  <span className="px-3 py-1 rounded-xl bg-white/15 text-xs font-extrabold tabular-nums">
                    #{leaderboard.myEntry.rank} · {leaderboard.myEntry.tournamentPoints} {copy.pts}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {(leaderboard?.entries || []).map((entry) => {
                  const isMe = entry.playerId === progression.playerId;
                  return (
                    <div
                      key={entry.playerId}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                        isMe
                          ? 'bg-amber-50 border-[#C58B2A] ring-1 ring-[#C58B2A]'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center tabular-nums shrink-0 ${
                            entry.rank <= 3
                              ? 'bg-[#C58B2A] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <TokenAvatar token={entry.token} size="sm" language={language} />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {COUNTRY_OPTIONS.find((c) => c.code === entry.country)?.flag || '🇹🇳'}{' '}
                            {entry.name}
                          </p>
                          <p className="text-[10px] text-slate-500 tabular-nums">
                            {entry.wins}W / {entry.losses || 0}L · {entry.coins} 🪙
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Trophy className="w-3.5 h-3.5 text-[#C58B2A]" />
                        <span className="text-xs font-black text-[#164E9F] tabular-nums">
                          {entry.tournamentPoints} {copy.pts}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {!leaderboard && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    <Lock className="w-5 h-5 mx-auto mb-1 text-slate-400" />
                    Loading tournament standings...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
