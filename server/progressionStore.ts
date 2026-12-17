import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AccessoryId,
  AchievementId,
  AchievementState,
  CharacterSkinId,
  CountryCode,
  DailyMissionProgress,
  DiceSkinId,
  LeaderboardEntry,
  MissionId,
  MysteryBoxReward,
  MysteryBoxTier,
  OutfitStyleId,
  PetCompanionId,
  PlayerProgression,
  PlayerTitleId,
  SocialDirectoryEntry,
  TokenId,
  WeeklyMissionId,
  WeeklyMissionProgress,
  WheelSpinResult,
} from '../src/types/game.ts';
import {
  DAILY_LOGIN_REWARDS,
  MYSTERY_BOX_COSTS,
  SEASONAL_TIERS,
  WHEEL_SLICES,
} from '../src/data/rewardsData.ts';

const DATA_DIR = path.resolve('.data');
const STORE_PATH = path.join(DATA_DIR, 'progression.json');
const SEASON_ID = 'carthage_oasis_s1';
const SEASON_ENDS_AT = Date.now() + 21 * 24 * 60 * 60 * 1000;

interface StoredPlayerRecord {
  progression: PlayerProgression;
  ownerTokenHash?: string;
}

interface PersistedFileShape {
  players: Record<string, StoredPlayerRecord>;
}

const VALID_CHAR_SKINS: ReadonlySet<CharacterSkinId> = new Set([
  'classic',
  'golden_emperor',
  'obsidian_commander',
  'royal_purple',
]);

const VALID_DICE_SKINS: ReadonlySet<DiceSkinId> = new Set([
  'ivory',
  'golden_carthage',
  'lapis_sidi',
  'emerald_oasis',
]);

const VALID_TOKENS: ReadonlySet<TokenId> = new Set([
  'carthage',
  'chechia',
  'fennec',
  'falcon',
  'nomad',
  'artist',
]);

const VALID_OUTFITS: ReadonlySet<OutfitStyleId> = new Set(['classic', 'jebba', 'chechia_suit', 'modern']);
const VALID_PETS: ReadonlySet<PetCompanionId> = new Set(['none', 'fennec_pet', 'falcon_pet', 'camel_pet']);
const VALID_ACCESSORIES: ReadonlySet<AccessoryId> = new Set(['none', 'sunglasses', 'lantern', 'chechia']);
const VALID_COUNTRIES: ReadonlySet<CountryCode> = new Set([
  'TN',
  'FR',
  'DZ',
  'MA',
  'EG',
  'LY',
  'SA',
  'DE',
  'IT',
  'GLOBAL',
]);
const VALID_TITLES: ReadonlySet<PlayerTitleId> = new Set([
  'rookie',
  'bey',
  'tycoon',
  'carthage_legend',
  'generous_host',
  'property_king',
  'tourney_champ',
]);

function deriveFriendCode(playerId: string): string {
  const hash = crypto.createHash('sha1').update(playerId).digest('hex').toUpperCase();
  return `TN-${hash.slice(0, 5)}`;
}

function getUtcDateKey(ts = Date.now()): string {
  return new Date(ts).toISOString().slice(0, 10);
}

function getIsoWeekKey(ts = Date.now()): string {
  const d = new Date(ts);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getWeekEndAt(ts = Date.now()): number {
  const d = new Date(ts);
  const day = d.getUTCDay() || 7;
  const daysToEnd = 7 - day;
  d.setUTCDate(d.getUTCDate() + daysToEnd);
  d.setUTCHours(23, 59, 59, 999);
  return d.getTime();
}

function createDailyMissions(): DailyMissionProgress[] {
  return [
    { id: 'roll_dice_5', progress: 0, target: 5, completed: false, claimed: false, rewardCoins: 120, rewardDiamonds: 2 },
    { id: 'buy_props_3', progress: 0, target: 3, completed: false, claimed: false, rewardCoins: 200, rewardDiamonds: 4 },
    { id: 'build_shops_2', progress: 0, target: 2, completed: false, claimed: false, rewardCoins: 180, rewardDiamonds: 3 },
    { id: 'collect_rent_2', progress: 0, target: 2, completed: false, claimed: false, rewardCoins: 150, rewardDiamonds: 3 },
    { id: 'roll_doubles_1', progress: 0, target: 1, completed: false, claimed: false, rewardCoins: 130, rewardDiamonds: 2 },
    { id: 'finish_match_1', progress: 0, target: 1, completed: false, claimed: false, rewardCoins: 280, rewardDiamonds: 6 },
  ];
}

function createWeeklyMissions(): WeeklyMissionProgress[] {
  return [
    { id: 'weekly_matches_3', progress: 0, target: 3, completed: false, claimed: false, rewardCoins: 550, rewardDiamonds: 12 },
    { id: 'weekly_wins_2', progress: 0, target: 2, completed: false, claimed: false, rewardCoins: 750, rewardDiamonds: 18 },
    { id: 'weekly_minigames_4', progress: 0, target: 4, completed: false, claimed: false, rewardCoins: 420, rewardDiamonds: 9 },
    { id: 'weekly_businesses_2', progress: 0, target: 2, completed: false, claimed: false, rewardCoins: 480, rewardDiamonds: 10 },
  ];
}

function createAchievements(): AchievementState[] {
  return [
    { id: 'first_win', unlockedAt: null, claimed: false, rewardCoins: 350, rewardDiamonds: 10 },
    { id: 'property_baron', unlockedAt: null, claimed: false, rewardCoins: 300, rewardDiamonds: 8 },
    { id: 'medina_builder', unlockedAt: null, claimed: false, rewardCoins: 250, rewardDiamonds: 7 },
    { id: 'carthage_tycoon', unlockedAt: null, claimed: false, rewardCoins: 450, rewardDiamonds: 12 },
    { id: 'lucky_roller', unlockedAt: null, claimed: false, rewardCoins: 200, rewardDiamonds: 5 },
    { id: 'voice_diplomat', unlockedAt: null, claimed: false, rewardCoins: 240, rewardDiamonds: 6 },
    { id: 'champion_5', unlockedAt: null, claimed: false, rewardCoins: 600, rewardDiamonds: 20 },
    { id: 'gift_giver', unlockedAt: null, claimed: false, rewardCoins: 220, rewardDiamonds: 6 },
  ];
}

export function sanitizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 4 ? cleaned : '';
}

function sanitizeName(raw: unknown, fallback = 'Hannibal'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 20);
  return cleaned || fallback;
}

function hashOwnerKey(key: string): string {
  return crypto.createHash('sha256').update(key, 'utf8').digest('hex');
}

function computeLevel(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 80)) + 1);
}

export const SEEDED_RIVALS: Array<{
  playerId: string;
  friendCode: string;
  name: string;
  token: TokenId;
  country: CountryCode;
  equippedTitle: PlayerTitleId;
  level: number;
  coins: number;
  diamonds: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  tournamentPoints: number;
  highestNetWorth: number;
}> = [
  { playerId: 'rival_hannibal_tn', friendCode: 'TN-AMIRA', name: 'Amira Carthage', token: 'carthage', country: 'TN', equippedTitle: 'carthage_legend', level: 8, coins: 3420, diamonds: 64, wins: 14, losses: 8, gamesPlayed: 22, tournamentPoints: 1480, highestNetWorth: 4250 },
  { playerId: 'rival_sidibou_bey', friendCode: 'TN-YOUSF', name: 'Youssef SidiBou', token: 'chechia', country: 'TN', equippedTitle: 'bey', level: 7, coins: 2890, diamonds: 48, wins: 11, losses: 8, gamesPlayed: 19, tournamentPoints: 1240, highestNetWorth: 3890 },
  { playerId: 'rival_djerba_corsair', friendCode: 'DZ-MEHDI', name: 'Mehdi Corsair', token: 'fennec', country: 'DZ', equippedTitle: 'property_king', level: 6, coins: 2410, diamonds: 39, wins: 9, losses: 8, gamesPlayed: 17, tournamentPoints: 1060, highestNetWorth: 3420 },
  { playerId: 'rival_lac_tycoon', friendCode: 'FR-INES2', name: 'Ines Lac2', token: 'falcon', country: 'FR', equippedTitle: 'tycoon', level: 5, coins: 1980, diamonds: 31, wins: 7, losses: 8, gamesPlayed: 15, tournamentPoints: 880, highestNetWorth: 3110 },
  { playerId: 'rival_tozeur_oasis', friendCode: 'MA-SALIM', name: 'Salim Tozeur', token: 'chechia', country: 'MA', equippedTitle: 'tourney_champ', level: 4, coins: 1640, diamonds: 22, wins: 5, losses: 7, gamesPlayed: 12, tournamentPoints: 690, highestNetWorth: 2740 },
];

export class ProgressionStore {
  private data: PersistedFileShape = { players: {} };

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as PersistedFileShape;
        if (parsed && typeof parsed.players === 'object' && parsed.players) {
          this.data = parsed;
        }
      }
    } catch {
      this.data = { players: {} };
    }
  }

  private saveToDisk() {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpPath, STORE_PATH);
    } catch {
      // non-fatal if filesystem is temporarily busy
    }
  }

  private refreshPeriodicFields(prog: PlayerProgression): PlayerProgression {
    const today = getUtcDateKey();
    const weekId = getIsoWeekKey();
    let changed = false;

    if (prog.missionsDate !== today || !Array.isArray(prog.missions) || prog.missions.length === 0) {
      prog.missionsDate = today;
      prog.missions = createDailyMissions();
      changed = true;
    }

    if (prog.weeklyMissionsWeek !== weekId || !Array.isArray(prog.weeklyMissions) || prog.weeklyMissions.length === 0) {
      prog.weeklyMissionsWeek = weekId;
      prog.weeklyMissions = createWeeklyMissions();
      changed = true;
    }

    if (!Array.isArray(prog.unlockedOutfits)) {
      prog.unlockedOutfits = ['classic'];
      prog.equippedOutfit = 'classic';
      changed = true;
    }
    if (!Array.isArray(prog.unlockedPets)) {
      prog.unlockedPets = ['none'];
      prog.equippedPet = 'none';
      changed = true;
    }
    if (!Array.isArray(prog.unlockedAccessories)) {
      prog.unlockedAccessories = ['none'];
      prog.equippedAccessory = 'none';
      changed = true;
    }
    if (typeof prog.tournamentsWon !== 'number') {
      prog.tournamentsWon = 0;
      changed = true;
    }
    if (typeof prog.duelWins !== 'number') {
      prog.duelWins = 0;
      changed = true;
    }
    if (!prog.country || !VALID_COUNTRIES.has(prog.country)) {
      prog.country = 'TN';
      changed = true;
    }
    if (!prog.friendCode) {
      prog.friendCode = deriveFriendCode(prog.playerId);
      changed = true;
    }
    if (typeof prog.losses !== 'number') {
      prog.losses = Math.max(0, (prog.gamesPlayed || 0) - (prog.wins || 0));
      changed = true;
    }
    if (typeof prog.totalMoneyEarned !== 'number') {
      prog.totalMoneyEarned = Math.max(0, prog.highestNetWorth || 0);
      changed = true;
    }
    if (!Array.isArray(prog.unlockedTitles) || prog.unlockedTitles.length === 0) {
      prog.unlockedTitles = ['rookie'];
      prog.equippedTitle = 'rookie';
      changed = true;
    }
    if (!prog.equippedTitle || !VALID_TITLES.has(prog.equippedTitle)) {
      prog.equippedTitle = 'rookie';
      changed = true;
    }

    // Ensure any newly introduced achievements exist in legacy records
    for (const def of createAchievements()) {
      if (!prog.achievements.some((a) => a.id === def.id)) {
        prog.achievements.push(def);
        changed = true;
      }
    }

    if (prog.tournamentWeekId !== weekId) {
      prog.tournamentWeekId = weekId;
      prog.tournamentPoints = 0;
      changed = true;
    }

    if (!prog.seasonalEvent || prog.seasonalEvent.seasonId !== SEASON_ID) {
      prog.seasonalEvent = {
        seasonId: SEASON_ID,
        points: 0,
        claimedTiers: [],
        endsAt: SEASON_ENDS_AT,
      };
      changed = true;
    }

    if (changed) {
      prog.updatedAt = Date.now();
    }
    return prog;
  }

  private unlockTitle(prog: PlayerProgression, title: PlayerTitleId) {
    if (!Array.isArray(prog.unlockedTitles)) prog.unlockedTitles = ['rookie'];
    if (!prog.unlockedTitles.includes(title)) {
      prog.unlockedTitles.push(title);
    }
  }

  private checkAchievements(prog: PlayerProgression) {
    const now = Date.now();
    const unlock = (id: AchievementId, condition: boolean) => {
      if (!condition) return;
      const ach = prog.achievements.find((a) => a.id === id);
      if (ach && !ach.unlockedAt) {
        ach.unlockedAt = now;
      }
    };
    unlock('first_win', prog.wins >= 1);
    unlock('property_baron', prog.totalPropertiesBought >= 10);
    unlock('medina_builder', prog.totalShopsBuilt >= 5);
    unlock('carthage_tycoon', prog.highestNetWorth >= 2500);
    unlock('lucky_roller', prog.totalRolls >= 25);
    unlock('voice_diplomat', prog.totalRentCollected >= 8);
    unlock('champion_5', prog.wins >= 5);

    if (prog.wins >= 1) this.unlockTitle(prog, 'bey');
    if (prog.totalPropertiesBought >= 10) this.unlockTitle(prog, 'property_king');
    if (prog.highestNetWorth >= 2500) this.unlockTitle(prog, 'tycoon');
    if (prog.wins >= 5) this.unlockTitle(prog, 'carthage_legend');
    if ((prog.tournamentsWon || 0) + (prog.duelWins || 0) >= 1) {
      this.unlockTitle(prog, 'tourney_champ');
    }
  }

  private getOrCreateRecord(
    playerId: string,
    ownerKey?: string,
    nameHint?: string,
    tokenHint?: TokenId
  ): { record: StoredPlayerRecord; forbidden: boolean } {
    const existing = this.data.players[playerId];
    if (existing) {
      if (existing.ownerTokenHash && ownerKey) {
        if (hashOwnerKey(ownerKey) !== existing.ownerTokenHash) {
          return { record: existing, forbidden: true };
        }
      } else if (!existing.ownerTokenHash && ownerKey) {
        existing.ownerTokenHash = hashOwnerKey(ownerKey);
      }
      this.refreshPeriodicFields(existing.progression);
      return { record: existing, forbidden: false };
    }

    const today = getUtcDateKey();
    const fresh: PlayerProgression = {
      playerId,
      name: sanitizeName(nameHint, 'Hannibal'),
      token: tokenHint && VALID_TOKENS.has(tokenHint) ? tokenHint : 'carthage',
      country: 'TN',
      friendCode: deriveFriendCode(playerId),
      coins: 350,
      diamonds: 10,
      xp: 0,
      level: 1,
      wins: 0,
      losses: 0,
      gamesPlayed: 0,
      highestNetWorth: 1500,
      totalMoneyEarned: 0,
      totalRolls: 0,
      totalPropertiesBought: 0,
      totalRentCollected: 0,
      totalShopsBuilt: 0,
      loginStreak: 0,
      lastDailyClaimDate: null,
      lastWheelSpinAt: 0,
      missionsDate: today,
      missions: createDailyMissions(),
      weeklyMissionsWeek: getIsoWeekKey(),
      weeklyMissions: createWeeklyMissions(),
      achievements: createAchievements(),
      unlockedTitles: ['rookie'],
      equippedTitle: 'rookie',
      unlockedCharacterSkins: ['classic'],
      unlockedDiceSkins: ['ivory'],
      unlockedOutfits: ['classic'],
      unlockedPets: ['none'],
      unlockedAccessories: ['none'],
      equippedCharacterSkin: 'classic',
      equippedDiceSkin: 'ivory',
      equippedOutfit: 'classic',
      equippedPet: 'none',
      equippedAccessory: 'none',
      tournamentWeekId: getIsoWeekKey(),
      tournamentPoints: 0,
      tournamentsWon: 0,
      duelWins: 0,
      seasonalEvent: {
        seasonId: SEASON_ID,
        points: 0,
        claimedTiers: [],
        endsAt: SEASON_ENDS_AT,
      },
      updatedAt: Date.now(),
    };

    const record: StoredPlayerRecord = {
      progression: fresh,
      ...(ownerKey ? { ownerTokenHash: hashOwnerKey(ownerKey) } : {}),
    };
    this.data.players[playerId] = record;
    this.saveToDisk();
    return { record, forbidden: false };
  }

  public getProgression(playerId: string, ownerKey?: string, nameHint?: string, tokenHint?: TokenId): PlayerProgression | null {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return null;
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey, nameHint, tokenHint);
    if (forbidden) return null;
    this.saveToDisk();
    return record.progression;
  }

  public updateProfileAndSkins(
    playerId: string,
    ownerKey: string | undefined,
    patch: {
      name?: string;
      token?: TokenId;
      country?: CountryCode;
      equippedTitle?: PlayerTitleId;
      equippedCharacterSkin?: CharacterSkinId;
      equippedDiceSkin?: DiceSkinId;
      equippedOutfit?: OutfitStyleId;
      equippedPet?: PetCompanionId;
      equippedAccessory?: AccessoryId;
    }
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey, patch.name, patch.token);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    if (patch.name !== undefined) p.name = sanitizeName(patch.name, p.name);
    if (patch.token && VALID_TOKENS.has(patch.token)) p.token = patch.token;
    if (patch.country && VALID_COUNTRIES.has(patch.country)) p.country = patch.country;
    if (patch.equippedTitle && VALID_TITLES.has(patch.equippedTitle)) {
      if (p.unlockedTitles?.includes(patch.equippedTitle)) {
        p.equippedTitle = patch.equippedTitle;
      }
    }
    if (patch.equippedCharacterSkin && VALID_CHAR_SKINS.has(patch.equippedCharacterSkin)) {
      if (p.unlockedCharacterSkins.includes(patch.equippedCharacterSkin)) {
        p.equippedCharacterSkin = patch.equippedCharacterSkin;
      }
    }
    if (patch.equippedDiceSkin && VALID_DICE_SKINS.has(patch.equippedDiceSkin)) {
      if (p.unlockedDiceSkins.includes(patch.equippedDiceSkin)) {
        p.equippedDiceSkin = patch.equippedDiceSkin;
      }
    }
    if (patch.equippedOutfit && VALID_OUTFITS.has(patch.equippedOutfit)) {
      if (p.unlockedOutfits?.includes(patch.equippedOutfit)) {
        p.equippedOutfit = patch.equippedOutfit;
      }
    }
    if (patch.equippedPet && VALID_PETS.has(patch.equippedPet)) {
      if (p.unlockedPets?.includes(patch.equippedPet)) {
        p.equippedPet = patch.equippedPet;
      }
    }
    if (patch.equippedAccessory && VALID_ACCESSORIES.has(patch.equippedAccessory)) {
      if (p.unlockedAccessories?.includes(patch.equippedAccessory)) {
        p.equippedAccessory = patch.equippedAccessory;
      }
    }
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public claimDailyLogin(playerId: string, ownerKey?: string): {
    ok: boolean;
    status: number;
    reward?: { day: number; coins: number; diamonds: number };
    progression?: PlayerProgression;
    error?: string;
  } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const today = getUtcDateKey();
    if (p.lastDailyClaimDate === today) {
      return { ok: false, status: 409, error: 'Daily reward already claimed today', progression: p };
    }

    const yesterday = getUtcDateKey(Date.now() - 86400000);
    const nextStreak = p.lastDailyClaimDate === yesterday ? (p.loginStreak % 7) + 1 : 1;
    const tier = DAILY_LOGIN_REWARDS[nextStreak - 1] ?? DAILY_LOGIN_REWARDS[0];

    p.loginStreak = nextStreak;
    p.lastDailyClaimDate = today;
    p.coins += tier.coins;
    p.diamonds += tier.diamonds;
    p.xp += 35;
    p.level = computeLevel(p.xp);
    p.seasonalEvent.points += 20;
    p.updatedAt = Date.now();
    this.saveToDisk();

    return { ok: true, status: 200, reward: tier, progression: p };
  }

  private bumpMission(p: PlayerProgression, id: MissionId, delta = 1) {
    const m = p.missions.find((item) => item.id === id);
    if (!m || m.completed) return;
    m.progress = Math.min(m.target, m.progress + delta);
    if (m.progress >= m.target) {
      m.completed = true;
    }
  }

  private bumpWeeklyMission(p: PlayerProgression, id: WeeklyMissionId, delta = 1) {
    const m = p.weeklyMissions?.find((item) => item.id === id);
    if (!m || m.completed) return;
    m.progress = Math.min(m.target, m.progress + delta);
    if (m.progress >= m.target) {
      m.completed = true;
    }
  }

  public recordMissionEvent(
    playerId: string,
    ownerKey: string | undefined,
    event:
      | 'roll'
      | 'doubles'
      | 'buy_property'
      | 'build_shop'
      | 'collect_rent'
      | 'pass_go'
      | 'finish_match'
      | 'minigame_win'
      | 'business_upgrade'
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    switch (event) {
      case 'roll':
        p.totalRolls += 1;
        p.coins += 10;
        p.xp += 5;
        p.seasonalEvent.points += 4;
        this.bumpMission(p, 'roll_dice_5', 1);
        break;
      case 'doubles':
        p.coins += 20;
        p.xp += 10;
        p.seasonalEvent.points += 8;
        this.bumpMission(p, 'roll_doubles_1', 1);
        break;
      case 'buy_property':
        p.totalPropertiesBought += 1;
        p.coins += 25;
        p.xp += 15;
        p.tournamentPoints += 15;
        p.seasonalEvent.points += 10;
        this.bumpMission(p, 'buy_props_3', 1);
        break;
      case 'build_shop':
        p.totalShopsBuilt += 1;
        p.coins += 30;
        p.xp += 18;
        p.tournamentPoints += 20;
        p.seasonalEvent.points += 12;
        this.bumpMission(p, 'build_shops_2', 1);
        break;
      case 'collect_rent':
        p.totalRentCollected += 1;
        p.coins += 20;
        p.xp += 10;
        p.seasonalEvent.points += 8;
        this.bumpMission(p, 'collect_rent_2', 1);
        break;
      case 'pass_go':
        p.coins += 25;
        p.xp += 10;
        p.seasonalEvent.points += 6;
        break;
      case 'finish_match':
        this.bumpMission(p, 'finish_match_1', 1);
        break;
      case 'minigame_win':
        p.coins += 30;
        p.xp += 18;
        p.tournamentPoints += 25;
        p.seasonalEvent.points += 14;
        this.bumpWeeklyMission(p, 'weekly_minigames_4', 1);
        break;
      case 'business_upgrade':
        p.coins += 35;
        p.xp += 22;
        p.tournamentPoints += 30;
        p.seasonalEvent.points += 16;
        this.bumpWeeklyMission(p, 'weekly_businesses_2', 1);
        break;
    }
    p.level = computeLevel(p.xp);
    this.checkAchievements(p);
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public claimMission(
    playerId: string,
    ownerKey: string | undefined,
    missionId: MissionId
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const m = p.missions.find((item) => item.id === missionId);
    if (!m) return { ok: false, status: 404, error: 'Mission not found' };
    if (!m.completed) return { ok: false, status: 400, error: 'Mission not completed yet' };
    if (m.claimed) return { ok: false, status: 409, error: 'Mission already claimed' };

    m.claimed = true;
    p.coins += m.rewardCoins;
    p.diamonds += m.rewardDiamonds;
    p.xp += 40;
    p.level = computeLevel(p.xp);
    p.seasonalEvent.points += 25;
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public claimWeeklyMission(
    playerId: string,
    ownerKey: string | undefined,
    missionId: WeeklyMissionId
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const m = p.weeklyMissions?.find((item) => item.id === missionId);
    if (!m) return { ok: false, status: 404, error: 'Weekly mission not found' };
    if (!m.completed) return { ok: false, status: 400, error: 'Weekly mission not completed yet' };
    if (m.claimed) return { ok: false, status: 409, error: 'Weekly mission already claimed' };

    m.claimed = true;
    p.coins += m.rewardCoins;
    p.diamonds += m.rewardDiamonds;
    p.xp += 95;
    p.level = computeLevel(p.xp);
    p.seasonalEvent.points += 50;
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public claimAchievement(
    playerId: string,
    ownerKey: string | undefined,
    achievementId: AchievementId
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const a = p.achievements.find((item) => item.id === achievementId);
    if (!a) return { ok: false, status: 404, error: 'Achievement not found' };
    if (!a.unlockedAt) return { ok: false, status: 400, error: 'Achievement locked' };
    if (a.claimed) return { ok: false, status: 409, error: 'Achievement already claimed' };

    a.claimed = true;
    p.coins += a.rewardCoins;
    p.diamonds += a.rewardDiamonds;
    p.xp += 60;
    p.level = computeLevel(p.xp);
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public spinWheel(
    playerId: string,
    ownerKey: string | undefined,
    usePaidSpin: boolean
  ): { ok: boolean; status: number; result?: WheelSpinResult; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const now = Date.now();
    const freeAvailable = now - p.lastWheelSpinAt >= 20 * 60 * 60 * 1000;
    const spinCost = 150;

    if (!freeAvailable) {
      if (!usePaidSpin) {
        return { ok: false, status: 429, error: 'Daily free spin cooldown active', progression: p };
      }
      if (p.coins < spinCost) {
        return { ok: false, status: 400, error: 'Not enough coins for spin', progression: p };
      }
      p.coins -= spinCost;
    } else {
      p.lastWheelSpinAt = now;
    }

    const weights = [20, 14, 18, 16, 12, 8, 9, 3];
    const totalWeight = weights.reduce((s, w) => s + w, 0);
    let roll = Math.random() * totalWeight;
    let sliceIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        sliceIdx = i;
        break;
      }
    }

    const slice = WHEEL_SLICES[sliceIdx];
    p.coins += slice.coins;
    p.diamonds += slice.diamonds;
    p.xp += 25;
    p.level = computeLevel(p.xp);
    p.seasonalEvent.points += 15;
    p.updatedAt = now;
    this.saveToDisk();

    return {
      ok: true,
      status: 200,
      result: {
        sliceIndex: slice.index,
        coins: slice.coins,
        diamonds: slice.diamonds,
      },
      progression: p,
    };
  }

  public openMysteryBox(
    playerId: string,
    ownerKey: string | undefined,
    tier: MysteryBoxTier
  ): { ok: boolean; status: number; reward?: MysteryBoxReward; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    if (tier !== 'bronze' && tier !== 'silver' && tier !== 'gold') {
      return { ok: false, status: 400, error: 'Invalid box tier' };
    }
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const cost = MYSTERY_BOX_COSTS[tier];
    if (p.coins < cost.coins || p.diamonds < cost.diamonds) {
      return { ok: false, status: 400, error: 'Insufficient coins or diamonds', progression: p };
    }

    p.coins -= cost.coins;
    p.diamonds -= cost.diamonds;

    let coins = 0;
    let diamonds = 0;
    let unlockedSkinKind: 'character' | 'dice' | undefined;
    let unlockedSkinId: string | undefined;

    if (tier === 'bronze') {
      coins = 140 + Math.floor(Math.random() * 220);
      diamonds = Math.random() < 0.45 ? 3 + Math.floor(Math.random() * 5) : 1;
    } else if (tier === 'silver') {
      coins = 380 + Math.floor(Math.random() * 440);
      diamonds = 6 + Math.floor(Math.random() * 10);
      if (Math.random() < 0.25) {
        const lockedDice = (['golden_carthage', 'lapis_sidi', 'emerald_oasis'] as DiceSkinId[]).filter(
          (id) => !p.unlockedDiceSkins.includes(id)
        );
        if (lockedDice.length > 0) {
          const picked = lockedDice[Math.floor(Math.random() * lockedDice.length)];
          p.unlockedDiceSkins.push(picked);
          unlockedSkinKind = 'dice';
          unlockedSkinId = picked;
        }
      }
    } else {
      coins = 700 + Math.floor(Math.random() * 650);
      diamonds = 18 + Math.floor(Math.random() * 22);
      if (Math.random() < 0.55) {
        const lockedChar = (['golden_emperor', 'obsidian_commander', 'royal_purple'] as CharacterSkinId[]).filter(
          (id) => !p.unlockedCharacterSkins.includes(id)
        );
        if (lockedChar.length > 0) {
          const picked = lockedChar[Math.floor(Math.random() * lockedChar.length)];
          p.unlockedCharacterSkins.push(picked);
          unlockedSkinKind = 'character';
          unlockedSkinId = picked;
        }
      }
    }

    p.coins += coins;
    p.diamonds += diamonds;
    p.xp += tier === 'gold' ? 80 : tier === 'silver' ? 45 : 25;
    p.level = computeLevel(p.xp);
    p.seasonalEvent.points += tier === 'gold' ? 40 : tier === 'silver' ? 22 : 12;
    p.updatedAt = Date.now();
    this.saveToDisk();

    return {
      ok: true,
      status: 200,
      reward: { tier, coins, diamonds, unlockedSkinKind, unlockedSkinId },
      progression: p,
    };
  }

  public buyOrEquipSkin(
    playerId: string,
    ownerKey: string | undefined,
    kind: 'character' | 'dice',
    skinId: string,
    costCoins: number,
    costDiamonds: number
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    if (kind === 'character') {
      if (!VALID_CHAR_SKINS.has(skinId as CharacterSkinId)) {
        return { ok: false, status: 400, error: 'Invalid character skin' };
      }
      const cid = skinId as CharacterSkinId;
      if (!p.unlockedCharacterSkins.includes(cid)) {
        if (p.coins < costCoins || p.diamonds < costDiamonds) {
          return { ok: false, status: 400, error: 'Insufficient funds', progression: p };
        }
        p.coins -= costCoins;
        p.diamonds -= costDiamonds;
        p.unlockedCharacterSkins.push(cid);
      }
      p.equippedCharacterSkin = cid;
    } else {
      if (!VALID_DICE_SKINS.has(skinId as DiceSkinId)) {
        return { ok: false, status: 400, error: 'Invalid dice skin' };
      }
      const did = skinId as DiceSkinId;
      if (!p.unlockedDiceSkins.includes(did)) {
        if (p.coins < costCoins || p.diamonds < costDiamonds) {
          return { ok: false, status: 400, error: 'Insufficient funds', progression: p };
        }
        p.coins -= costCoins;
        p.diamonds -= costDiamonds;
        p.unlockedDiceSkins.push(did);
      }
      p.equippedDiceSkin = did;
    }

    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public buyOrEquipCosmetic(
    playerId: string,
    ownerKey: string | undefined,
    kind: 'outfit' | 'pet' | 'accessory',
    itemId: string,
    costCoins: number,
    costDiamonds: number
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    if (kind === 'outfit') {
      if (!VALID_OUTFITS.has(itemId as OutfitStyleId)) {
        return { ok: false, status: 400, error: 'Invalid outfit' };
      }
      const id = itemId as OutfitStyleId;
      p.unlockedOutfits = p.unlockedOutfits || ['classic'];
      if (!p.unlockedOutfits.includes(id)) {
        if (p.coins < costCoins || p.diamonds < costDiamonds) {
          return { ok: false, status: 400, error: 'Insufficient funds', progression: p };
        }
        p.coins -= costCoins;
        p.diamonds -= costDiamonds;
        p.unlockedOutfits.push(id);
      }
      p.equippedOutfit = id;
    } else if (kind === 'pet') {
      if (!VALID_PETS.has(itemId as PetCompanionId)) {
        return { ok: false, status: 400, error: 'Invalid pet' };
      }
      const id = itemId as PetCompanionId;
      p.unlockedPets = p.unlockedPets || ['none'];
      if (!p.unlockedPets.includes(id)) {
        if (p.coins < costCoins || p.diamonds < costDiamonds) {
          return { ok: false, status: 400, error: 'Insufficient funds', progression: p };
        }
        p.coins -= costCoins;
        p.diamonds -= costDiamonds;
        p.unlockedPets.push(id);
      }
      p.equippedPet = id;
    } else {
      if (!VALID_ACCESSORIES.has(itemId as AccessoryId)) {
        return { ok: false, status: 400, error: 'Invalid accessory' };
      }
      const id = itemId as AccessoryId;
      p.unlockedAccessories = p.unlockedAccessories || ['none'];
      if (!p.unlockedAccessories.includes(id)) {
        if (p.coins < costCoins || p.diamonds < costDiamonds) {
          return { ok: false, status: 400, error: 'Insufficient funds', progression: p };
        }
        p.coins -= costCoins;
        p.diamonds -= costDiamonds;
        p.unlockedAccessories.push(id);
      }
      p.equippedAccessory = id;
    }

    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public recordTournamentProgress(
    playerId: string,
    ownerKey: string | undefined,
    kind: 'duelWin' | 'cupWin'
  ): {
    ok: boolean;
    status: number;
    earned?: { coins: number; diamonds: number; tournamentPoints: number };
    progression?: PlayerProgression;
    error?: string;
  } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const isCup = kind === 'cupWin';
    const coins = isCup ? 650 : 260;
    const diamonds = isCup ? 16 : 5;
    const tournamentPoints = isCup ? 400 : 140;

    p.coins += coins;
    p.diamonds += diamonds;
    p.xp += isCup ? 150 : 70;
    p.level = computeLevel(p.xp);
    p.tournamentPoints += tournamentPoints;
    p.seasonalEvent.points += isCup ? 90 : 35;
    if (isCup) p.tournamentsWon = (p.tournamentsWon || 0) + 1;
    else p.duelWins = (p.duelWins || 0) + 1;

    this.bumpWeeklyMission(p, 'weekly_wins_2', 1);
    p.updatedAt = Date.now();
    this.saveToDisk();

    return {
      ok: true,
      status: 200,
      earned: { coins, diamonds, tournamentPoints },
      progression: p,
    };
  }

  public claimSeasonTier(
    playerId: string,
    ownerKey: string | undefined,
    tierNumber: number
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const tier = SEASONAL_TIERS.find((t) => t.tier === tierNumber);
    if (!tier) return { ok: false, status: 404, error: 'Season tier not found' };
    if (p.seasonalEvent.points < tier.pointsRequired) {
      return { ok: false, status: 400, error: 'Not enough seasonal points' };
    }
    if (p.seasonalEvent.claimedTiers.includes(tierNumber)) {
      return { ok: false, status: 409, error: 'Tier already claimed' };
    }

    p.seasonalEvent.claimedTiers.push(tierNumber);
    p.coins += tier.coins;
    p.diamonds += tier.diamonds;
    p.xp += 50;
    p.level = computeLevel(p.xp);
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public recordMatchResult(
    playerId: string,
    ownerKey: string | undefined,
    payload: {
      won: boolean;
      netWorth: number;
      propertiesOwned: number;
      isOnline: boolean;
    }
  ): {
    ok: boolean;
    status: number;
    earned?: { coins: number; diamonds: number; xp: number; tournamentPoints: number };
    progression?: PlayerProgression;
    error?: string;
  } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    const won = Boolean(payload.won);
    const netWorth = Math.max(0, Math.min(100_000, Math.round(Number(payload.netWorth) || 0)));
    const propsCount = Math.max(0, Math.min(28, Math.round(Number(payload.propertiesOwned) || 0)));
    const mult = payload.isOnline ? 1.4 : 1.0;

    const coins = Math.round((won ? 350 : 120) * mult + propsCount * 15);
    const diamonds = Math.round((won ? 12 : 3) * mult);
    const xp = Math.round((won ? 140 : 60) * mult);
    const tournamentPoints = Math.round((won ? 240 : 75) * mult + Math.floor(netWorth / 100));

    p.gamesPlayed += 1;
    if (won) p.wins += 1;
    else p.losses = (p.losses || 0) + 1;
    p.highestNetWorth = Math.max(p.highestNetWorth, netWorth);
    p.totalMoneyEarned = (p.totalMoneyEarned || 0) + netWorth;
    p.coins += coins;
    p.diamonds += diamonds;
    p.xp += xp;
    p.level = computeLevel(p.xp);
    p.tournamentPoints += tournamentPoints;
    p.seasonalEvent.points += won ? 85 : 35;
    this.bumpMission(p, 'finish_match_1', 1);
    this.bumpWeeklyMission(p, 'weekly_matches_3', 1);
    if (won) this.bumpWeeklyMission(p, 'weekly_wins_2', 1);
    this.checkAchievements(p);
    p.updatedAt = Date.now();
    this.saveToDisk();

    return {
      ok: true,
      status: 200,
      earned: { coins, diamonds, xp, tournamentPoints },
      progression: p,
    };
  }

  public verifyOwnership(
    playerId: string,
    ownerKey: string | undefined
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };
    return { ok: true, status: 200, progression: record.progression };
  }

  public spendForGift(
    senderId: string,
    ownerKey: string | undefined,
    coins: number,
    diamonds: number
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(senderId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    if (p.coins < coins || p.diamonds < diamonds) {
      return { ok: false, status: 400, error: 'Insufficient coins or diamonds', progression: p };
    }
    p.coins -= coins;
    p.diamonds -= diamonds;
    p.xp += 20;
    p.level = computeLevel(p.xp);
    const giftAch = p.achievements.find((a) => a.id === 'gift_giver');
    if (giftAch && !giftAch.unlockedAt) giftAch.unlockedAt = Date.now();
    this.unlockTitle(p, 'generous_host');
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public creditClaimedGift(
    playerId: string,
    ownerKey: string | undefined,
    coins: number,
    diamonds: number
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const cleanId = sanitizePlayerId(playerId);
    if (!cleanId) return { ok: false, status: 400, error: 'Invalid player ID' };
    const { record, forbidden } = this.getOrCreateRecord(cleanId, ownerKey);
    if (forbidden) return { ok: false, status: 403, error: 'Player key mismatch' };

    const p = record.progression;
    p.coins += coins;
    p.diamonds += diamonds;
    p.xp += 15;
    p.level = computeLevel(p.xp);
    p.updatedAt = Date.now();
    this.saveToDisk();
    return { ok: true, status: 200, progression: p };
  }

  public listDirectory(excludePlayerId?: string): SocialDirectoryEntry[] {
    const realEntries: SocialDirectoryEntry[] = Object.values(this.data.players)
      .filter((r) => r.progression.playerId !== excludePlayerId)
      .map((r) => {
        const p = this.refreshPeriodicFields(r.progression);
        return {
          playerId: p.playerId,
          friendCode: p.friendCode || deriveFriendCode(p.playerId),
          name: p.name,
          token: p.token,
          country: p.country || 'TN',
          wins: p.wins,
          level: p.level,
          equippedTitle: p.equippedTitle || 'rookie',
          online: Date.now() - p.updatedAt < 10 * 60 * 1000,
        };
      });

    const rivalEntries: SocialDirectoryEntry[] = SEEDED_RIVALS.map((r) => ({
      playerId: r.playerId,
      friendCode: r.friendCode,
      name: r.name,
      token: r.token,
      country: r.country,
      wins: r.wins,
      level: r.level,
      equippedTitle: r.equippedTitle,
      online: true,
    }));

    return [...realEntries, ...rivalEntries].slice(0, 30);
  }

  public findPlayerByQuery(query: string): SocialDirectoryEntry | null {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const all = this.listDirectory();
    return (
      all.find(
        (e) =>
          e.friendCode.toLowerCase() === q ||
          e.playerId.toLowerCase() === q ||
          e.name.toLowerCase() === q
      ) || null
    );
  }

  public getLeaderboard(focusPlayerId?: string): {
    weekId: string;
    weekEndsAt: number;
    entries: LeaderboardEntry[];
    myEntry: LeaderboardEntry | null;
  } {
    const weekId = getIsoWeekKey();
    const realPlayers = Object.values(this.data.players).map((r) => {
      const p = this.refreshPeriodicFields(r.progression);
      return {
        playerId: p.playerId,
        name: p.name,
        token: p.token,
        country: p.country || 'TN',
        equippedTitle: p.equippedTitle || 'rookie',
        coins: p.coins,
        diamonds: p.diamonds,
        wins: p.wins,
        losses: p.losses ?? Math.max(0, p.gamesPlayed - p.wins),
        gamesPlayed: p.gamesPlayed,
        tournamentPoints: p.tournamentPoints,
        highestNetWorth: p.highestNetWorth,
        rank: 0,
        isRival: false,
      };
    });

    const merged = [
      ...realPlayers,
      ...SEEDED_RIVALS.map((r) => ({ ...r, rank: 0, isRival: true })),
    ].sort((a, b) => b.tournamentPoints - a.tournamentPoints || b.highestNetWorth - a.highestNetWorth);

    merged.forEach((entry, idx) => {
      entry.rank = idx + 1;
    });

    const cleanFocus = sanitizePlayerId(focusPlayerId);
    const myEntry = cleanFocus ? merged.find((e) => e.playerId === cleanFocus) ?? null : null;

    return {
      weekId,
      weekEndsAt: getWeekEndAt(),
      entries: merged.slice(0, 25),
      myEntry,
    };
  }
}
