export type Language = 'en' | 'fr' | 'ar';

export type TokenId = 'carthage' | 'chechia' | 'fennec' | 'falcon' | 'nomad' | 'artist';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'victory'
  | 'react'
  | 'phone'
  | 'dance'
  | 'laugh'
  | 'wave'
  | 'slap_loss'
  | 'bankrupt_shock'
  | 'tunisian_dance';

export type EmoteId =
  | 'dance'
  | 'laugh'
  | 'wave'
  | 'victory'
  | 'slap_loss'
  | 'bankrupt_shock'
  | 'tunisian_dance';

export type StickerReactionKind = 'emoji' | 'sticker';

export interface OnlineReactionPayload {
  id: string;
  fromClientId: string;
  seatPlayerId: string;
  senderName: string;
  senderToken: TokenId;
  kind: StickerReactionKind;
  value: string;
  label?: string;
  targetPlayerId?: string;
  targetName?: string;
  animState?: CharacterAnimState;
  createdAt: number;
}

export type MiniGameType = 'ludo' | 'mancala' | 'challenge';

export interface MiniGameSyncEnvelope {
  minigameType: MiniGameType;
  roomCode?: string;
  senderClientId?: string;
  senderName?: string;
  state: unknown;
  updatedAt: number;
}
export type OutfitStyleId = 'classic' | 'jebba' | 'chechia_suit' | 'modern';
export type PetCompanionId = 'none' | 'fennec_pet' | 'falcon_pet' | 'camel_pet';
export type AccessoryId = 'none' | 'sunglasses' | 'lantern' | 'chechia';
export type BusinessType = 'standard' | 'cafe' | 'restaurant' | 'artisan' | 'resort';

export type WeatherMode = 'auto' | 'clear' | 'sandstorm' | 'rain' | 'fog';
export type ResolvedWeather = 'clear' | 'sandstorm' | 'rain' | 'fog';
export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';
export type ResolvedTimeOfDay = 'day' | 'sunset' | 'night';
export type GraphicsQuality = 'high' | 'medium' | 'battery';
export type RegionId = 'desert' | 'coast' | 'historic' | 'urban';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  coverColorA: string;
  coverColorB: string;
  coverUrl?: string | null;
  region: RegionId;
  spotifyUri?: string;
  spotifyContextUri?: string;
  spotifyEmbedUrl?: string;
  previewUrl?: string | null;
  isFullTrack?: boolean;
}

export interface SpotifyPlaylistSummary {
  id: string;
  name: string;
  description: string;
  trackCount: number;
  coverUrl: string | null;
  uri: string;
}

export interface SpotifyProfile {
  id: string;
  displayName: string;
  product: string;
  avatarUrl: string | null;
}

export interface ReactionBubble {
  id: number;
  playerId: string;
  text: string;
  mood: 'happy' | 'grumpy' | 'excited';
}

export type AIDifficulty = 'casual' | 'strategist' | 'tycoon';

export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'transport'
  | 'utility';

export type SquareType =
  | 'go'
  | 'property'
  | 'transport'
  | 'utility'
  | 'chance'
  | 'community'
  | 'tax'
  | 'jail'
  | 'lottery'
  | 'gotojail';

export interface LocalizedText {
  en: string;
  fr: string;
  ar: string;
}

export interface BoardSquare {
  id: number;
  type: SquareType;
  name: LocalizedText;
  subtitle: LocalizedText;
  group?: ColorGroup;
  price?: number;
  houseCost?: number;
  mortgage?: number;
  rent?: number[]; // [base, 1 shop, 2 shops, 3 shops, 4 shops, hotel]
  taxAmount?: number;
}

export interface PropertyState {
  ownerId: string | null;
  buildings: number; // 0-4 = shops, 5 = hotel
  mortgaged: boolean;
  businessType?: BusinessType;
}

export type CharacterSkinId = 'classic' | 'golden_emperor' | 'obsidian_commander' | 'royal_purple';
export type DiceSkinId = 'ivory' | 'golden_carthage' | 'lapis_sidi' | 'emerald_oasis';

export interface Player {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  isAI: boolean;
  aiDifficulty: AIDifficulty;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  bankrupt: boolean;
  profileId?: string;
  characterSkin?: CharacterSkinId;
  diceSkin?: DiceSkinId;
  outfit?: OutfitStyleId;
  pet?: PetCompanionId;
  accessory?: AccessoryId;
}

export type CardEffect =
  | { kind: 'money'; amount: number }
  | { kind: 'move'; target: number; collectGo?: boolean }
  | { kind: 'moveBack'; steps: number }
  | { kind: 'nearestTransport' }
  | { kind: 'jail' }
  | { kind: 'jailFree' }
  | { kind: 'repairs'; shopCost: number; hotelCost: number }
  | { kind: 'collectFromPlayers'; amount: number };

export interface CardData {
  id: string;
  deck: 'chance' | 'community';
  title: LocalizedText;
  description: LocalizedText;
  effect: CardEffect;
}

export interface AuctionState {
  squareId: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
}

export interface PendingDebt {
  playerId: string;
  amount: number;
  creditorId: string | null; // null = bank / lottery pot
  reason: string;
}

export interface ActiveCardModal {
  deck: 'chance' | 'community' | 'lottery';
  title: string;
  description: string;
  amountDelta?: number;
  card?: CardData;
  lotteryOptions?: number[];
  lotteryChosenIndex?: number;
}

export type GamePhase =
  | 'MENU'
  | 'WAITING_ROLL'
  | 'ROLLING'
  | 'MOVING'
  | 'BUY_DECISION'
  | 'AUCTION'
  | 'CARD_REVEAL'
  | 'DEBT_RESOLUTION'
  | 'TURN_END'
  | 'GAME_OVER';

export interface LogEntry {
  id: string;
  text: string;
  type: 'info' | 'money' | 'property' | 'alert' | 'lottery';
  timestamp: number;
}

export interface GameState {
  id: string;
  phase: GamePhase;
  players: Player[];
  currentPlayerIndex: number;
  properties: Record<number, PropertyState>;
  dice: [number, number];
  doublesCount: number;
  hasRolledThisTurn: boolean;
  lotteryPot: number;
  turnNumber: number;
  activeCard: ActiveCardModal | null;
  auction: AuctionState | null;
  pendingDebt: PendingDebt | null;
  winnerId: string | null;
  logs: LogEntry[];
  updatedAt: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  preferredToken: TokenId;
  gamesPlayed: number;
  wins: number;
  highestNetWorth: number;
  propertiesBought: number;
  createdAt: number;
  characterSkin?: CharacterSkinId;
  diceSkin?: DiceSkinId;
  outfit?: OutfitStyleId;
  pet?: PetCompanionId;
  accessory?: AccessoryId;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  token: TokenId;
  text: string;
  timestamp: number;
  isPrivate?: boolean;
  recipientId?: string;
  recipientName?: string;
}

export type CountryCode =
  | 'TN'
  | 'FR'
  | 'DZ'
  | 'MA'
  | 'EG'
  | 'LY'
  | 'SA'
  | 'DE'
  | 'IT'
  | 'GLOBAL';

export type PlayerTitleId =
  | 'rookie'
  | 'bey'
  | 'tycoon'
  | 'carthage_legend'
  | 'generous_host'
  | 'property_king'
  | 'tourney_champ';

export interface PublicRoomSummary {
  code: string;
  title: string;
  hostName: string;
  hostCountry?: CountryCode;
  playerCount: number;
  maxPlayers: 2 | 3 | 4 | 5 | 6;
  fillWithAI: boolean;
  createdAt: number;
}

export interface RoomPeer {
  clientId: string;
  seatPlayerId: string;
  playerId?: string;
  name: string;
  token: TokenId;
  country?: CountryCode;
  equippedTitle?: PlayerTitleId;
  isHost: boolean;
  micEnabled: boolean;
  muted: boolean;
  speaking: boolean;
  connected: boolean;
  characterSkin?: CharacterSkinId;
  outfit?: OutfitStyleId;
  pet?: PetCompanionId;
  accessory?: AccessoryId;
}

export interface RoomState {
  code: string;
  title: string;
  isPublic: boolean;
  hostClientId: string;
  maxPlayers: 2 | 3 | 4 | 5 | 6;
  fillWithAI: boolean;
  aiDifficulty: AIDifficulty;
  started: boolean;
  stateVersion: number;
  peers: RoomPeer[];
  chatMessages: ChatMessage[];
  coopMission?: CoopMissionState;
}

export type MissionId =
  | 'roll_dice_5'
  | 'buy_props_3'
  | 'build_shops_2'
  | 'collect_rent_2'
  | 'roll_doubles_1'
  | 'finish_match_1';

export interface DailyMissionProgress {
  id: MissionId;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardCoins: number;
  rewardDiamonds: number;
}

export type AchievementId =
  | 'first_win'
  | 'property_baron'
  | 'medina_builder'
  | 'carthage_tycoon'
  | 'lucky_roller'
  | 'voice_diplomat'
  | 'champion_5'
  | 'gift_giver';

export interface AchievementState {
  id: AchievementId;
  unlockedAt: number | null;
  claimed: boolean;
  rewardCoins: number;
  rewardDiamonds: number;
}

export type MysteryBoxTier = 'bronze' | 'silver' | 'gold';

export interface MysteryBoxReward {
  tier: MysteryBoxTier;
  coins: number;
  diamonds: number;
  unlockedSkinKind?: 'character' | 'dice';
  unlockedSkinId?: string;
}

export interface WheelSliceConfig {
  index: number;
  coins: number;
  diamonds: number;
  color: string;
  labelKey: 'coins' | 'diamonds' | 'jackpot';
}

export interface WheelSpinResult {
  sliceIndex: number;
  coins: number;
  diamonds: number;
  unlockedSkinKind?: 'character' | 'dice';
  unlockedSkinId?: string;
}

export interface LeaderboardEntry {
  playerId: string;
  name: string;
  token: TokenId;
  country?: CountryCode;
  equippedTitle?: PlayerTitleId;
  coins: number;
  diamonds: number;
  wins: number;
  losses?: number;
  gamesPlayed: number;
  tournamentPoints: number;
  highestNetWorth: number;
  rank: number;
  isRival?: boolean;
}

export interface SeasonalEventState {
  seasonId: string;
  points: number;
  claimedTiers: number[];
  endsAt: number;
}

export type WeeklyMissionId =
  | 'weekly_matches_3'
  | 'weekly_wins_2'
  | 'weekly_minigames_4'
  | 'weekly_businesses_2';

export interface WeeklyMissionProgress {
  id: WeeklyMissionId;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardCoins: number;
  rewardDiamonds: number;
}

export interface FriendRecord {
  id: string;
  name: string;
  token: TokenId;
  country?: CountryCode;
  equippedTitle?: PlayerTitleId;
  friendCode?: string;
  online: boolean;
  status: string;
  blocked?: boolean;
  wins: number;
  level?: number;
}

export interface GiftRecord {
  id: string;
  fromPlayerId: string;
  fromName: string;
  fromToken: TokenId;
  toPlayerId: string;
  coins: number;
  diamonds: number;
  note: string;
  createdAt: number;
  claimed: boolean;
}

export interface ChallengeRecord {
  id: string;
  fromPlayerId: string;
  fromName: string;
  fromToken: TokenId;
  fromCountry?: CountryCode;
  toPlayerId: string;
  toName?: string;
  roomCode: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface SocialDirectoryEntry {
  playerId: string;
  friendCode: string;
  name: string;
  token: TokenId;
  country: CountryCode;
  wins: number;
  level: number;
  equippedTitle: PlayerTitleId;
  online: boolean;
}

export interface SocialStateResponse {
  friendCode: string;
  friends: FriendRecord[];
  incomingGifts: GiftRecord[];
  incomingChallenges: ChallengeRecord[];
  sentChallenges: ChallengeRecord[];
  directory: SocialDirectoryEntry[];
}

export interface PlayerProgression {
  playerId: string;
  name: string;
  token: TokenId;
  country?: CountryCode;
  friendCode?: string;
  coins: number;
  diamonds: number;
  xp: number;
  level: number;
  wins: number;
  losses?: number;
  gamesPlayed: number;
  highestNetWorth: number;
  totalMoneyEarned?: number;
  totalRolls: number;
  totalPropertiesBought: number;
  totalRentCollected: number;
  totalShopsBuilt: number;
  loginStreak: number;
  lastDailyClaimDate: string | null;
  lastWheelSpinAt: number;
  missionsDate: string;
  missions: DailyMissionProgress[];
  weeklyMissionsWeek?: string;
  weeklyMissions?: WeeklyMissionProgress[];
  achievements: AchievementState[];
  unlockedTitles?: PlayerTitleId[];
  equippedTitle?: PlayerTitleId;
  unlockedCharacterSkins: CharacterSkinId[];
  unlockedDiceSkins: DiceSkinId[];
  unlockedOutfits?: OutfitStyleId[];
  unlockedPets?: PetCompanionId[];
  unlockedAccessories?: AccessoryId[];
  equippedCharacterSkin: CharacterSkinId;
  equippedDiceSkin: DiceSkinId;
  equippedOutfit?: OutfitStyleId;
  equippedPet?: PetCompanionId;
  equippedAccessory?: AccessoryId;
  tournamentWeekId: string;
  tournamentPoints: number;
  tournamentsWon?: number;
  duelWins?: number;
  seasonalEvent: SeasonalEventState;
  updatedAt: number;
}

export type NpcVoiceMode = 'regional' | 'match_ui';

export type VoiceRole = 'police' | 'vendor' | 'tourist' | 'driver' | 'local';

export type VoiceEmotion = 'laughing' | 'shouting' | 'surprise' | 'anger' | 'excitement' | 'warm';

export type AmbienceChannelId =
  | 'tunis_streets'
  | 'medina_markets'
  | 'tunisian_cafe'
  | 'city_traffic'
  | 'sea_waves'
  | 'desert_wind'
  | 'port_harbor'
  | 'train_station';

export interface AudioRecordingMeta {
  id: string;
  kind: 'voice' | 'ambience';
  url: string;
  mimeType: string;
  sizeBytes: number;
  actorName?: string;
  durationMs?: number;
  updatedAt: number;
  source: 'uploaded' | 'bundled';
}

export interface AudioManifest {
  voices: Record<string, AudioRecordingMeta>;
  ambience: Record<string, AudioRecordingMeta>;
}

export type WorldSceneTheme =
  | 'desert_camel'
  | 'oasis_tozeur'
  | 'prison_arrest'
  | 'tunis_street'
  | 'sidi_bou'
  | 'djerba_beach'
  | 'kairouan_souk'
  | 'hammamet_resort'
  | 'sfax_port'
  | 'carthage_ruins'
  | 'station_hub'
  | 'medina_loto';

export type NpcOutfitId =
  | 'police'
  | 'bedouin'
  | 'taxi'
  | 'cafe'
  | 'potter'
  | 'sailor'
  | 'tourist'
  | 'merchant'
  | 'historian'
  | 'host'
  | 'inspector'
  | 'engineer';

export type PlayerAttireId = 'default' | 'desert' | 'coastal' | 'jail';

export type EncounterMissionKind =
  | 'collect_water'
  | 'jail_arrest'
  | 'pour_tea'
  | 'catch_taxi'
  | 'load_crates'
  | 'heritage_riddle'
  | 'tourist_greet'
  | 'spin_fortune';

export interface SquareWorldRiddle {
  question: LocalizedText;
  options: [LocalizedText, LocalizedText];
  correctIndex: 0 | 1;
}

export interface SquareWorldConfig {
  squareId: number;
  theme: WorldSceneTheme;
  npcName: LocalizedText;
  npcRole: LocalizedText;
  npcOutfit: NpcOutfitId;
  playerOutfit: PlayerAttireId;
  speechLang: Language;
  voiceRole: VoiceRole;
  emotion: VoiceEmotion;
  ambienceChannel: AmbienceChannelId;
  tunisianScript: string;
  dialogue: LocalizedText;
  missionKind: EncounterMissionKind;
  missionTitle: LocalizedText;
  missionPrompt: LocalizedText;
  missionActionLabel: LocalizedText;
  missionTarget: number;
  missionRewardTnd: number;
  missionRewardCoins: number;
  riddle?: SquareWorldRiddle;
}

export interface ActiveSquareEncounter {
  id: number;
  squareId: number;
  playerId: string;
  mode: 'landing' | 'explore';
  missionStep: number;
  missionTarget: number;
  missionDone: boolean;
  startedAt: number;
  lockedInCell: boolean;
  riddleAnswered: boolean;
  isJailPenalty: boolean;
}

export type ExtraVoiceSlotId =
  | 'welcome_host'
  | 'char_police'
  | 'char_merchant'
  | 'char_cafe'
  | 'char_desert'
  | 'char_warden'
  | 'char_robot';

export type TunisianDialectId =
  | 'tunis'
  | 'sfax'
  | 'sousse'
  | 'djerba'
  | 'gafsa'
  | 'tozeur'
  | 'bizerte'
  | 'kairouan';

export type InteractiveCharacterId =
  | 'police'
  | 'merchant'
  | 'cafe'
  | 'desert'
  | 'warden'
  | 'robot';

export type TunisianActivityId =
  | 'camel'
  | 'drive'
  | 'souk'
  | 'fishing'
  | 'cafe'
  | 'football'
  | 'trivia'
  | 'treasure'
  | 'mancala';

export type TunisianRandomEventKind =
  | 'wedding'
  | 'police_chase'
  | 'market_surge'
  | 'ramadan_feast'
  | 'prize_surprise'
  | 'player_contest'
  | 'character_comedy';

export interface TunisianRandomEvent {
  id: string;
  kind: TunisianRandomEventKind;
  title: LocalizedText;
  description: LocalizedText;
  characterId: InteractiveCharacterId;
  characterLine: LocalizedText;
  voiceSlot: ExtraVoiceSlotId;
  tndDelta: number;
  coinsDelta: number;
  diamondsDelta?: number;
  sendToJail?: boolean;
  isContest?: boolean;
  contestPrompt?: LocalizedText;
  contestOptions?: [LocalizedText, LocalizedText];
  contestCorrectIndex?: 0 | 1;
  bonusPerBusiness?: BusinessType;
}

export interface CoopMissionState {
  id: string;
  title: LocalizedText;
  kind: 'dinars' | 'goals' | 'trivia' | 'activities';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardDiamonds: number;
  completed: boolean;
  contributorNames: string[];
}

export interface ActivityProgressStats {
  activitiesPlayed: number;
  totalActivityDinars: number;
  footballGoals: number;
  fishCaught: number;
  treasuresFound: number;
  triviaCorrect: number;
  bestCamelScore: number;
  bestDriveScore: number;
  mancalaWins?: number;
  ludoWins?: number;
  challengeWins?: number;
  miniGamePoints?: number;
}
