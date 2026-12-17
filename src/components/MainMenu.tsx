import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Coffee,
  Coins,
  Compass,
  Copy,
  Crown,
  Gamepad2,
  Gem,
  Gift,
  Globe,
  Lock,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Music2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { COUNTRY_OPTIONS, PLAYER_TITLES } from '../data/rewardsData';
import { TOKEN_META, TRANSLATIONS } from '../data/translations';
import {
  GlobalOnlineStats,
  MicPermissionStatus,
  VoiceAudioOutputDevice,
  VoiceErrorCode,
} from '../lib/multiplayerClient';
import {
  AIDifficulty,
  ChatMessage,
  CountryCode,
  GameState,
  Language,
  PlayerProfile,
  PlayerProgression,
  PublicRoomSummary,
  RoomState,
  TokenId,
} from '../types/game';
import { CharacterPreview3D } from './CharacterPreview3D';
import { ChatPanel } from './ChatPanel';
import { RewardsTabId } from './RewardsHubModal';
import { TokenAvatar } from './TokenAvatar';
import { VoiceChatBar } from './VoiceChatBar';

export interface PlayerSetupDraft {
  name: string;
  token: TokenId;
  isAI: boolean;
  aiDifficulty: AIDifficulty;
  profileId?: string;
}

interface MainMenuProps {
  language: Language;
  muted: boolean;
  savedGame: GameState | null;
  profiles: PlayerProfile[];
  progression: PlayerProgression | null;
  initialRoomCode: string;
  onlineRoom: RoomState | null;
  publicRooms: PublicRoomSummary[];
  myClientId: string | null;
  wsConnected: boolean;
  roomError: string | null;
  micEnabled: boolean;
  micMuted: boolean;
  speaking: boolean;
  micLevel: number;
  voiceVolume: number;
  speakerMuted: boolean;
  voiceError: string | null;
  voiceErrorCode: VoiceErrorCode | null;
  micPermission: MicPermissionStatus;
  audioPlaybackBlocked: boolean;
  supportsSinkSelection: boolean;
  listAudioOutputs: () => Promise<VoiceAudioOutputDevice[]>;
  onChangeLanguage: (lang: Language) => void;
  onToggleMute: () => void;
  onContinueGame: () => void;
  onStartNewGame: (drafts: PlayerSetupDraft[]) => void;
  onOpenProfiles: () => void;
  onOpenRewards: (tab?: RewardsTabId) => void;
  onlineStats?: GlobalOnlineStats;
  onlineCountry?: CountryCode;
  isSearchingMatch?: boolean;
  pendingSocialCount?: number;
  onChangeCountry?: (country: CountryCode) => void;
  onCreateOnlineRoom: (params: {
    name: string;
    token: TokenId;
    maxPlayers: 2 | 3 | 4 | 5 | 6;
    fillWithAI: boolean;
    aiDifficulty: AIDifficulty;
    isPublic: boolean;
    title: string;
  }) => void;
  onJoinOnlineRoom: (params: { code: string; name: string; token: TokenId }) => void;
  onQuickMatch: (params: {
    name: string;
    token: TokenId;
    maxPlayers?: 2 | 3 | 4 | 5 | 6;
    fillWithAI?: boolean;
  }) => void;
  onRefreshPublicRooms: () => void;
  onUpdateOnlineLobby: (patch: {
    name?: string;
    token?: TokenId;
    maxPlayers?: 2 | 3 | 4 | 5 | 6;
    fillWithAI?: boolean;
    aiDifficulty?: AIDifficulty;
    isPublic?: boolean;
  }) => void;
  onLeaveOnlineRoom: () => void;
  onStartOnlineGame: () => void;
  onSendChat: (text: string) => void;
  onSendPrivateMessage?: (recipientId: string, text: string) => void;
  privateMessages?: ChatMessage[];
  pushToTalk?: boolean;
  pttHeld?: boolean;
  mutedPeerIds?: string[];
  blockedPeerIds?: string[];
  onTogglePushToTalk?: () => void;
  onSetPttHeld?: (held: boolean) => void;
  onTogglePeerMute?: (clientId: string) => void;
  onTogglePeerBlock?: (clientId: string) => void;
  onReportPeer?: (
    peer: { clientId: string; playerId?: string; name: string },
    reason: string
  ) => void;
  onToggleMic: () => void;
  onToggleMuteMic: () => void;
  onChangeVoiceVolume: (vol: number) => void;
  onToggleSpeakerMute: () => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onOpenMicSetup: () => void;
  onUnlockAudio: () => void;
  onOpenActivities?: () => void;
  onOpenMiniGames?: () => void;
  onOpenCafeLounge?: () => void;
  onOpenWelcome?: () => void;
  onOpenTournaments?: () => void;
  onOpenFriendsChat?: () => void;
  onOpenSettings?: () => void;
  musicPlaying?: boolean;
  musicVolume?: number;
  sfxVolume?: number;
  sfxMuted?: boolean;
  onToggleMusic?: () => void;
  onChangeMusicVolume?: (v: number) => void;
  onChangeSfxVolume?: (v: number) => void;
  onToggleSfxMute?: () => void;
}

const ALL_TOKENS: TokenId[] = ['carthage', 'chechia', 'fennec', 'falcon', 'nomad', 'artist'];

const MP_LABELS: Record<
  Language,
  {
    rewards: string;
    skins: string;
    quickMatch: string;
    quickMatchDesc: string;
    publicRooms: string;
    noPublicRooms: string;
    refresh: string;
    publicRoom: string;
    privateRoom: string;
    roomTitlePlaceholder: string;
    joinBtn: string;
  }
> = {
  en: {
    rewards: 'Rewards',
    skins: 'Skins',
    quickMatch: 'Quick Match',
    quickMatchDesc: 'Auto-join an open Tunisian room or host a public match',
    publicRooms: 'Public Rooms',
    noPublicRooms: 'No public rooms open yet — create one or tap Quick Match!',
    refresh: 'Refresh',
    publicRoom: 'Public Room',
    privateRoom: 'Private Room',
    roomTitlePlaceholder: 'Room title (optional)',
    joinBtn: 'Join',
  },
  fr: {
    rewards: 'Récompenses',
    skins: 'Skins',
    quickMatch: 'Partie Rapide',
    quickMatchDesc: 'Rejoindre un salon public ou en créer un automatiquement',
    publicRooms: 'Salons Publics',
    noPublicRooms: 'Aucun salon public ouvert — créez-en un ou lancez Partie Rapide !',
    refresh: 'Actualiser',
    publicRoom: 'Salon Public',
    privateRoom: 'Salon Privé',
    roomTitlePlaceholder: 'Nom du salon (optionnel)',
    joinBtn: 'Rejoindre',
  },
  ar: {
    rewards: 'المكافآت',
    skins: 'المظاهر',
    quickMatch: 'لعب سريع',
    quickMatchDesc: 'انضم تلقائياً لغرفة عامة أو افتح مباراة جديدة',
    publicRooms: 'الغرف العامة',
    noPublicRooms: 'لا توجد غرف عامة حالياً — أنشئ غرفة أو اضغط لعب سريع!',
    refresh: 'تحديث',
    publicRoom: 'غرفة عامة',
    privateRoom: 'غرفة خاصة',
    roomTitlePlaceholder: 'اسم الغرفة (اختياري)',
    joinBtn: 'دخول',
  },
};

export const MainMenu: React.FC<MainMenuProps> = ({
  language,
  muted,
  savedGame,
  profiles,
  progression,
  initialRoomCode,
  onlineRoom,
  publicRooms,
  myClientId,
  wsConnected,
  roomError,
  micEnabled,
  micMuted,
  speaking,
  micLevel,
  voiceVolume,
  speakerMuted,
  voiceError,
  voiceErrorCode,
  micPermission,
  audioPlaybackBlocked,
  supportsSinkSelection,
  listAudioOutputs,
  onChangeLanguage,
  onToggleMute,
  onContinueGame,
  onStartNewGame,
  onOpenProfiles,
  onOpenRewards,
  onlineStats = { onlinePlayersCount: 0, activeRoomsCount: 0, openPublicRoomsCount: 0 },
  onlineCountry = 'TN',
  isSearchingMatch = false,
  pendingSocialCount = 0,
  onChangeCountry,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onQuickMatch,
  onRefreshPublicRooms,
  onUpdateOnlineLobby,
  onLeaveOnlineRoom,
  onStartOnlineGame,
  onSendChat,
  onSendPrivateMessage,
  privateMessages = [],
  pushToTalk = false,
  pttHeld = false,
  mutedPeerIds = [],
  blockedPeerIds = [],
  onTogglePushToTalk,
  onSetPttHeld,
  onTogglePeerMute,
  onTogglePeerBlock,
  onReportPeer,
  onToggleMic,
  onToggleMuteMic,
  onChangeVoiceVolume,
  onToggleSpeakerMute,
  onSelectAudioOutput,
  onOpenMicSetup,
  onUnlockAudio,
  onOpenActivities,
  onOpenMiniGames,
  onOpenCafeLounge,
  onOpenWelcome,
  onOpenTournaments,
  onOpenFriendsChat,
  onOpenSettings,
  musicPlaying = true,
  musicVolume = 0.55,
  sfxVolume = 0.85,
  sfxMuted = false,
  onToggleMusic,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleSfxMute,
}) => {
  const t = TRANSLATIONS[language];
  const mp = MP_LABELS[language];
  const [heroError, setHeroError] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4 | 5 | 6>(2);
  const [previewToken, setPreviewToken] = useState<TokenId>('carthage');
  const [setupMode, setSetupMode] = useState<'local' | 'online'>(
    initialRoomCode || onlineRoom ? 'online' : 'local'
  );
  const [onlineName, setOnlineName] = useState(profiles[0]?.name || 'Hannibal');
  const [onlineToken, setOnlineToken] = useState<TokenId>(profiles[0]?.preferredToken || 'carthage');
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode);
  const [onlineMaxPlayers, setOnlineMaxPlayers] = useState<2 | 3 | 4 | 5 | 6>(4);
  const [onlineFillAI, setOnlineFillAI] = useState(true);
  const [onlineAIDiff, setOnlineAIDiff] = useState<AIDifficulty>('strategist');
  const [onlineIsPublic, setOnlineIsPublic] = useState(true);
  const [onlineRoomTitle, setOnlineRoomTitle] = useState('');
  const [copiedInvite, setCopiedInvite] = useState<'code' | 'link' | null>(null);
  const [quickMatchFillAI, setQuickMatchFillAI] = useState(true);
  const onlineSectionRef = useRef<HTMLElement | null>(null);
  const countryFlag =
    COUNTRY_OPTIONS.find((c) => c.code === onlineCountry)?.flag || '🇹🇳';
  const equippedTitleMeta = progression?.equippedTitle
    ? PLAYER_TITLES[progression.equippedTitle]
    : PLAYER_TITLES.rookie;

  const focusOnlineHub = () => {
    setSetupMode('online');
    window.setTimeout(() => {
      onlineSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  useEffect(() => {
    if (initialRoomCode) {
      setSetupMode('online');
      setJoinCodeInput(initialRoomCode);
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (onlineRoom) {
      setSetupMode('online');
    }
  }, [onlineRoom]);

  useEffect(() => {
    if (setupMode === 'online' && !onlineRoom) {
      onRefreshPublicRooms();
    }
  }, [setupMode, onlineRoom, onRefreshPublicRooms]);

  const [drafts, setDrafts] = useState<PlayerSetupDraft[]>([
    { name: 'Hannibal Barca', token: 'carthage', isAI: false, aiDifficulty: 'strategist', profileId: profiles[0]?.id },
    { name: 'Merchant AI', token: 'chechia', isAI: true, aiDifficulty: 'strategist' },
    { name: 'Corsair AI', token: 'fennec', isAI: true, aiDifficulty: 'tycoon' },
    { name: 'Tycoon AI', token: 'falcon', isAI: true, aiDifficulty: 'casual' },
    { name: 'Nomad AI', token: 'nomad', isAI: true, aiDifficulty: 'strategist' },
    { name: 'Artisan AI', token: 'artist', isAI: true, aiDifficulty: 'tycoon' },
  ]);

  const updateDraft = (idx: number, patch: Partial<PlayerSetupDraft>) => {
    setDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const handleLaunch = () => {
    const activeDrafts = drafts.slice(0, playerCount).map((d, idx) => ({
      ...d,
      name: d.name.trim() || `${t.players} ${idx + 1}`,
    }));
    onStartNewGame(activeDrafts);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-slate-900 flex flex-col">
      {/* Compact Top Utility Strip */}
      <header className="w-full max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200 shadow-xs">
          {(['en', 'fr', 'ar'] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeLanguage(lang)}
              className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                language === lang
                  ? 'bg-[#164E9F] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'en' ? 'EN' : lang === 'fr' ? 'FR' : 'عربي'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {progression && (
            <button
              type="button"
              onClick={() => onOpenRewards('daily')}
              className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white border border-amber-300/80 text-xs font-extrabold text-slate-900 inline-flex items-center gap-2 hover:bg-amber-50/70 shadow-xs"
            >
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Coins className="w-4 h-4 text-[#C58B2A]" />
                {progression.coins}
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#0284C7]">
                <Gem className="w-3.5 h-3.5" />
                {progression.diamonds}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenRewards('daily')}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-[#C8102E] to-[#C58B2A] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Gift className="w-4 h-4" />
            <span className="hidden sm:inline">{mp.rewards}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenRewards('skins')}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 inline-flex items-center gap-1.5 hover:bg-slate-50 shadow-xs whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#164E9F]" />
            <span className="hidden md:inline">{mp.skins}</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfiles}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 inline-flex items-center gap-1.5 hover:bg-slate-50 shadow-xs whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#C58B2A]" />
            <span className="hidden sm:inline">{t.profiles}</span>
          </button>

          {onOpenActivities && (
            <button
              type="button"
              onClick={onOpenActivities}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 text-amber-300" />
              <span>
                {language === 'ar'
                  ? 'أنشطة تونس'
                  : language === 'fr'
                  ? 'Activités'
                  : 'Activities'}
              </span>
            </button>
          )}

          {onOpenWelcome && (
            <button
              type="button"
              onClick={onOpenWelcome}
              title={language === 'ar' ? 'إعادة الترحيب' : language === 'fr' ? 'Accueil' : 'Welcome'}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 inline-flex items-center gap-1.5 hover:bg-slate-50 shadow-xs whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#C58B2A]" />
              <span className="hidden xl:inline">
                {language === 'ar' ? 'الترحيب' : language === 'fr' ? 'Intro' : 'Intro'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 inline-flex items-center gap-1.5 hover:bg-slate-50 shadow-xs whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#164E9F]" />
            <span className="hidden md:inline">{t.howToPlay}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            {muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-[#164E9F]" />}
          </button>
        </div>
      </header>

      {/* Compact Main Menu Music & Sound Effects Volume Controls */}
      {onChangeMusicVolume && onChangeSfxVolume && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          className="w-full max-w-6xl mx-auto px-4 pb-2"
        >
          <div className="bg-white rounded-2xl border border-slate-200 px-3.5 py-2 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
              {onToggleMusic && (
                <button
                  type="button"
                  onClick={onToggleMusic}
                  aria-label={musicPlaying ? 'Pause Music' : 'Play Music'}
                  className={`min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    musicPlaying && !muted
                      ? 'bg-[#164E9F] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {musicPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              )}
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-800">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Music2 className="w-3.5 h-3.5 text-[#164E9F] shrink-0" />
                    <span>{t.musicVolume}</span>
                  </span>
                  <span className="tabular-nums text-[#164E9F]">
                    {!musicPlaying || muted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                  aria-label={t.musicVolume}
                  className="w-full accent-[#164E9F] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div className="hidden sm:block w-px h-7 bg-slate-200" aria-hidden="true" />

            <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
              {onToggleSfxMute && (
                <button
                  type="button"
                  onClick={onToggleSfxMute}
                  aria-label={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                  className={`min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    sfxMuted || muted
                      ? 'bg-slate-100 text-slate-400'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {sfxMuted || muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-800">
                  <span className="inline-flex items-center gap-1 truncate">
                    <Sparkles className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                    <span>{t.sfxVolume}</span>
                  </span>
                  <span className="tabular-nums text-[#C8102E]">
                    {sfxMuted || muted ? '0%' : `${Math.round(sfxVolume * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxMuted ? 0 : Math.round(sfxVolume * 100)}
                  onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                  aria-label={t.sfxVolume}
                  className="w-full accent-[#C58B2A] h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Responsive Layout */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 pb-8 pt-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 10-Destination Unified Command Hub */}
        <nav
          aria-label="Game Hub Navigation"
          className="lg:col-span-12 grid grid-cols-2 sm:grid-cols-5 gap-2"
        >
          {[
            {
              id: 'play-online',
              label:
                language === 'ar'
                  ? 'العب أونلاين'
                  : language === 'fr'
                  ? 'Jouer en Ligne'
                  : 'Play Online',
              icon: Globe,
              accent: 'bg-[#164E9F] text-white border-[#164E9F]',
              onClick: focusOnlineHub,
            },
            {
              id: 'play-friends',
              label:
                language === 'ar'
                  ? 'العب مع الأصدقاء'
                  : language === 'fr'
                  ? 'Avec Amis'
                  : 'Play With Friends',
              icon: Users,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: () => setSetupMode('local'),
            },
            {
              id: 'create-room',
              label:
                language === 'ar'
                  ? 'إنشاء غرفة'
                  : language === 'fr'
                  ? 'Créer Salon'
                  : 'Create Room',
              icon: Sparkles,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: focusOnlineHub,
            },
            {
              id: 'quick-match',
              label:
                language === 'ar'
                  ? 'مباراة سريعة'
                  : language === 'fr'
                  ? 'Partie Rapide'
                  : 'Quick Match',
              icon: Zap,
              accent: 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800',
              onClick: () => {
                focusOnlineHub();
                onQuickMatch({
                  name: onlineName.trim() || 'Hannibal',
                  token: onlineToken,
                  maxPlayers: onlineMaxPlayers,
                  fillWithAI: quickMatchFillAI,
                });
              },
            },
            {
              id: 'mini-games',
              label:
                language === 'ar'
                  ? 'ألعاب مصغرة'
                  : language === 'fr'
                  ? 'Mini-Jeux'
                  : 'Mini Games',
              icon: Gamepad2,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: () => (onOpenMiniGames ? onOpenMiniGames() : onOpenActivities?.()),
            },
            {
              id: 'tournaments',
              label:
                language === 'ar'
                  ? 'البطولات'
                  : language === 'fr'
                  ? 'Tournois'
                  : 'Tournaments',
              icon: Crown,
              accent: 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100',
              onClick: () => onOpenTournaments?.(),
            },
            {
              id: 'friends-chat',
              label:
                pendingSocialCount > 0
                  ? `${
                      language === 'ar'
                        ? 'الأصدقاء'
                        : language === 'fr'
                        ? 'Amis'
                        : 'Friends'
                    } (${pendingSocialCount})`
                  : language === 'ar'
                  ? 'الأصدقاء والدردشة'
                  : language === 'fr'
                  ? 'Amis & Chat'
                  : 'Friends & Chat',
              icon: MessageSquare,
              accent:
                pendingSocialCount > 0
                  ? 'bg-amber-100 text-amber-950 border-amber-300 hover:bg-amber-200'
                  : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: () => onOpenFriendsChat?.(),
            },
            {
              id: 'shop',
              label:
                language === 'ar'
                  ? 'المتجر'
                  : language === 'fr'
                  ? 'Boutique'
                  : 'Shop',
              icon: ShoppingBag,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: () => onOpenRewards('skins'),
            },
            {
              id: 'profile',
              label:
                language === 'ar'
                  ? 'الملف الشخصي'
                  : language === 'fr'
                  ? 'Profil'
                  : 'Profile',
              icon: User,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: onOpenProfiles,
            },
            {
              id: 'settings',
              label:
                language === 'ar'
                  ? 'الإعدادات'
                  : language === 'fr'
                  ? 'Paramètres'
                  : 'Settings',
              icon: Settings,
              accent: 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50',
              onClick: () => onOpenSettings?.(),
            },
          ].map((hub) => {
            const Icon = hub.icon;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={hub.onClick}
                className={`min-h-[44px] px-3 py-2 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.98] whitespace-nowrap ${hub.accent}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{hub.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Hero Card (Sidi Bou Said Illustration) */}
        <section className="lg:col-span-5 space-y-4">
          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-[#C58B2A]/35 aspect-[16/10] lg:aspect-[4/3] bg-[#164E9F]">
            {!heroError ? (
              <img
                src="/src/assets/images/tunisia_menu_hero_1797264572013.jpg"
                alt="Sidi Bou Said Tunisia"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#164E9F] via-[#1E3A8A] to-[#C58B2A]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
                {t.appTitle}
              </h1>
              <p className="text-xs sm:text-sm text-amber-200 font-medium mt-1">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Interactive 3D Tunisian Character Showcase */}
          <CharacterPreview3D
            token={previewToken}
            characterSkin={progression?.equippedCharacterSkin || 'classic'}
            outfit={progression?.equippedOutfit || 'classic'}
            pet={progression?.equippedPet || 'none'}
            accessory={progression?.equippedAccessory || 'none'}
            language={language}
          />

          {/* Tunisia 8 Interactive Activities Launch Card */}
          {onOpenActivities && (
            <button
              type="button"
              onClick={onOpenActivities}
              className="w-full min-h-[64px] p-4 rounded-2xl bg-[#0F172A] text-white border border-amber-400/35 shadow-md hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-between gap-3 text-start"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-600/25 border border-emerald-400/35 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <span className="font-extrabold text-sm block truncate">
                    {language === 'ar'
                      ? 'عالم المغامرات والأنشطة التونسية (9 ألعاب + المنقلة)'
                      : language === 'fr'
                      ? '9 Activités & Mini-Jeux Tunisiens'
                      : '9 Tunisian Interactive Activities'}
                  </span>
                  <span className="text-xs text-slate-300 truncate block">
                    {language === 'ar'
                      ? 'ركوب الجمل · سوق · صيد · مقهى · ضربات جزاء · كنز قرطاج'
                      : language === 'fr'
                      ? 'Dromadaire · Taxi · Souk · Pêche · Café · Tirs au but · Quiz'
                      : 'Camel Ride · Taxi · Souk · Fishing · Café · Penalties · Trivia · Treasure'}
                  </span>
                </div>
              </div>
              <Play className="w-5 h-5 text-amber-300 shrink-0" />
            </button>
          )}

          {/* Ludo & Manqala + Tunisian Café Lounge Cards */}
          {(onOpenMiniGames || onOpenCafeLounge) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {onOpenMiniGames && (
                <button
                  type="button"
                  onClick={onOpenMiniGames}
                  className="min-h-[64px] p-3.5 rounded-2xl bg-gradient-to-br from-[#C8102E] to-[#8F0A20] text-white border border-amber-300/40 shadow-md hover:brightness-110 active:scale-[0.99] transition-all flex items-center gap-3 text-start"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-5 h-5 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-extrabold text-sm block truncate">
                      {language === 'ar'
                        ? 'ليدو والمنقلة التونسية'
                        : language === 'fr'
                        ? 'Ludo & Manqala'
                        : 'Ludo & Manqala'}
                    </span>
                    <span className="text-[11px] text-rose-100 truncate block">
                      {language === 'ar'
                        ? 'ضد الذكاء أو مع الأصدقاء'
                        : language === 'fr'
                        ? 'IA, Local & Salon en Ligne'
                        : 'Solo AI, Local & Online'}
                    </span>
                  </div>
                </button>
              )}
              {onOpenCafeLounge && (
                <button
                  type="button"
                  onClick={onOpenCafeLounge}
                  className="min-h-[64px] p-3.5 rounded-2xl bg-gradient-to-br from-[#164E9F] to-[#0D336B] text-white border border-sky-300/40 shadow-md hover:brightness-110 active:scale-[0.99] transition-all flex items-center gap-3 text-start"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Coffee className="w-5 h-5 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-extrabold text-sm block truncate">
                      {language === 'ar'
                        ? 'القعدة التونسية'
                        : language === 'fr'
                        ? 'Café Tunisien'
                        : 'Tunisian Café'}
                    </span>
                    <span className="text-[11px] text-sky-100 truncate block">
                      {language === 'ar'
                        ? 'تاي بالنعناع · عود · دردشة'
                        : language === 'fr'
                        ? 'Thé Menthe · Oud · Détente'
                        : 'Mint Tea · Oud · Hangout'}
                    </span>
                  </div>
                </button>
              )}
            </div>
          )}

          {/* Continue Saved Game Banner */}
          {savedGame && savedGame.phase !== 'GAME_OVER' && (
            <button
              type="button"
              onClick={onContinueGame}
              className="w-full min-h-[60px] p-4 rounded-2xl bg-[#164E9F] text-white shadow-md hover:bg-[#123d7e] active:scale-[0.99] transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 text-start">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <span className="font-bold text-sm sm:text-base block">{t.continueGame}</span>
                  <span className="text-xs text-blue-100 tabular-nums">
                    {t.turn} {savedGame.turnNumber} · {savedGame.players.filter((p) => !p.bankrupt).length} {t.players}
                  </span>
                </div>
              </div>
              <Play className="w-5 h-5 text-amber-300 shrink-0" />
            </button>
          )}
        </section>

        {/* Match Setup Panel (Local + Online Multiplayer & Live Voice Chat) */}
        <section
          ref={onlineSectionRef}
          className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5"
        >
          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setSetupMode('local')}
              className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                setupMode === 'local'
                  ? 'bg-white text-[#164E9F] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{t.localMatchTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setSetupMode('online')}
              className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                setupMode === 'online'
                  ? 'bg-[#164E9F] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{t.onlineRoomTab}</span>
            </button>
          </div>

          {setupMode === 'local' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {t.newGame}
                </h2>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl flex-wrap">
                  {([2, 3, 4, 5, 6] as const).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setPlayerCount(count)}
                      className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-bold transition-colors tabular-nums whitespace-nowrap ${
                        playerCount === count
                          ? 'bg-white text-[#164E9F] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {count}P
                    </button>
                  ))}
                </div>
              </div>

              {/* Player Slots */}
              <div className="space-y-3">
                {drafts.slice(0, playerCount).map((draft, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-slate-200/90 space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <TokenAvatar token={draft.token} size="md" language={language} />

                      <input
                        type="text"
                        value={draft.name}
                        maxLength={18}
                        onChange={(e) => updateDraft(idx, { name: e.target.value })}
                        placeholder={`${t.players} ${idx + 1}`}
                        className="flex-1 min-w-[130px] min-h-[44px] px-3 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#164E9F]"
                      />

                      {/* Human vs AI Switch */}
                      <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => updateDraft(idx, { isAI: false })}
                          className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            !draft.isAI ? 'bg-[#164E9F] text-white' : 'text-slate-600'
                          }`}
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>{t.human}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateDraft(idx, { isAI: true })}
                          className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            draft.isAI ? 'bg-[#C8102E] text-white' : 'text-slate-600'
                          }`}
                        >
                          <Bot className="w-3.5 h-3.5" />
                          <span>{t.aiBot}</span>
                        </button>
                      </div>
                    </div>

                    {/* Token & AI Difficulty / Profile Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {ALL_TOKENS.map((tk) => {
                          const selected = draft.token === tk;
                          return (
                            <button
                              key={tk}
                              type="button"
                              onClick={() => {
                                updateDraft(idx, { token: tk });
                                setPreviewToken(tk);
                              }}
                              title={TOKEN_META[tk].name[language]}
                              className={`min-h-[40px] px-2 py-1 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-all ${
                                selected
                                  ? 'bg-white border-[#164E9F] ring-1 ring-[#164E9F] text-[#164E9F]'
                                  : 'bg-white/60 border-slate-200 text-slate-600'
                              }`}
                            >
                              <TokenAvatar token={tk} size="xs" language={language} />
                              <span className="hidden sm:inline">{TOKEN_META[tk].name[language]}</span>
                            </button>
                          );
                        })}
                      </div>

                      {draft.isAI ? (
                        <select
                          value={draft.aiDifficulty}
                          onChange={(e) =>
                            updateDraft(idx, { aiDifficulty: e.target.value as AIDifficulty })
                          }
                          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
                        >
                          <option value="casual">{t.casual}</option>
                          <option value="strategist">{t.strategist}</option>
                          <option value="tycoon">{t.tycoon}</option>
                        </select>
                      ) : (
                        profiles.length > 0 && (
                          <select
                            value={draft.profileId ?? ''}
                            onChange={(e) => {
                              const p = profiles.find((pr) => pr.id === e.target.value);
                              if (p) {
                                updateDraft(idx, {
                                  profileId: p.id,
                                  name: p.name,
                                  token: p.preferredToken,
                                });
                              } else {
                                updateDraft(idx, { profileId: undefined });
                              }
                            }}
                            className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
                          >
                            <option value="">{t.profileOptional}: {t.noneGuest}</option>
                            {profiles.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.wins}W)
                              </option>
                            ))}
                          </select>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleLaunch}
                className="w-full min-h-[52px] rounded-2xl bg-[#C8102E] text-white font-extrabold text-base hover:bg-[#a60d26] active:scale-[0.99] transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{t.startGame}</span>
              </button>
            </>
          ) : !onlineRoom ? (
            /* Online Multiplayer Create or Join Panel */
            <div className="space-y-4">
              {/* Live Global Online Telemetry Strip */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-extrabold">
                  <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="tabular-nums">
                    {onlineStats.onlinePlayersCount}{' '}
                    {language === 'ar' ? 'متصل الآن' : language === 'fr' ? 'en ligne' : 'Online'}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="tabular-nums text-amber-300">
                    {onlineStats.activeRoomsCount}{' '}
                    {language === 'ar' ? 'غرفة نشطة' : language === 'fr' ? 'salons' : 'Rooms'}
                  </span>
                </div>
                <span
                  className={`font-bold ${
                    wsConnected ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {wsConnected
                    ? language === 'ar'
                      ? 'متصل بالسيرفر المباشر'
                      : language === 'fr'
                      ? 'Serveur direct prêt'
                      : 'Live Server Ready'
                    : language === 'ar'
                    ? 'استعداد للاتصال...'
                    : 'Ready on launch'}
                </span>
              </div>

              {/* Your Online Identity (Name, Country Flag, Equipped Title & Token) */}
              <div className="p-3.5 rounded-2xl bg-[#FAF7F0] border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <TokenAvatar token={onlineToken} size="md" language={language} />
                  <input
                    type="text"
                    value={onlineName}
                    maxLength={18}
                    onChange={(e) => setOnlineName(e.target.value)}
                    placeholder={t.playerName}
                    className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#164E9F]"
                  />
                  {onChangeCountry && (
                    <select
                      value={onlineCountry}
                      onChange={(e) => onChangeCountry(e.target.value as CountryCode)}
                      aria-label="Country"
                      className="min-h-[44px] px-2.5 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-800"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {progression && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span
                      className="px-2 py-0.5 rounded-md font-extrabold text-white"
                      style={{ backgroundColor: equippedTitleMeta.badgeColor }}
                    >
                      {countryFlag} {equippedTitleMeta.name[language]}
                    </span>
                    <span className="text-slate-600 font-bold tabular-nums">
                      Lv.{progression.level} · {progression.wins}W / {progression.losses || 0}L
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {ALL_TOKENS.map((tk) => {
                    const selected = onlineToken === tk;
                    return (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => {
                          setOnlineToken(tk);
                          setPreviewToken(tk);
                        }}
                        className={`min-h-[40px] px-2.5 py-1 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-all ${
                          selected
                            ? 'bg-white border-[#164E9F] ring-1 ring-[#164E9F] text-[#164E9F]'
                            : 'bg-white/60 border-slate-200 text-slate-600'
                        }`}
                      >
                        <TokenAvatar token={tk} size="xs" language={language} />
                        <span>{TOKEN_META[tk].name[language]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {roomError && (
                <p className="text-xs font-bold text-[#C8102E] bg-red-50 border border-red-200 rounded-xl p-3">
                  {roomError}
                </p>
              )}

              {/* Quick Match Public Matchmaking Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#164E9F] to-[#0F766E] text-white shadow-md space-y-2.5">
                <button
                  type="button"
                  disabled={isSearchingMatch}
                  onClick={() =>
                    onQuickMatch({
                      name: onlineName.trim() || 'Hannibal',
                      token: onlineToken,
                      maxPlayers: onlineMaxPlayers,
                      fillWithAI: quickMatchFillAI,
                    })
                  }
                  className="w-full flex items-center justify-between gap-3 text-start disabled:opacity-75"
                >
                  <div>
                    <p className="font-display font-extrabold text-sm sm:text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>
                        {isSearchingMatch
                          ? language === 'ar'
                            ? 'جاري البحث عن مباراة...'
                            : language === 'fr'
                            ? 'Recherche de partie...'
                            : 'Searching for Match...'
                          : mp.quickMatch}
                      </span>
                    </p>
                    <p className="text-[11px] text-blue-100 mt-0.5">{mp.quickMatchDesc}</p>
                  </div>
                  {isSearchingMatch ? (
                    <RefreshCw className="w-5 h-5 text-amber-300 animate-spin shrink-0" />
                  ) : (
                    <Play className="w-5 h-5 fill-current text-amber-300 shrink-0" />
                  )}
                </button>
                <label className="pt-2 border-t border-white/15 flex items-center gap-2 text-[11px] font-semibold text-blue-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickMatchFillAI}
                    onChange={(e) => setQuickMatchFillAI(e.target.checked)}
                    className="rounded accent-amber-400"
                  />
                  <span>
                    {language === 'ar'
                      ? 'إكمال المقاعد الفارغة بالذكاء الاصطناعي (أو أزل التحديد للانتظار مع لاعبين حقيقيين)'
                      : language === 'fr'
                      ? 'Compléter avec IA si besoin (décocher pour humains uniquement)'
                      : 'Fill open seats with AI (uncheck to wait for real opponents)'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Create Room Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#164E9F]" />
                    <span>{t.createRoom}</span>
                  </h3>
                  <input
                    type="text"
                    value={onlineRoomTitle}
                    maxLength={28}
                    onChange={(e) => setOnlineRoomTitle(e.target.value)}
                    placeholder={mp.roomTitlePlaceholder}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setOnlineIsPublic(true)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                        onlineIsPublic ? 'bg-[#164E9F] text-white' : 'text-slate-600'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{mp.publicRoom}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineIsPublic(false)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                        !onlineIsPublic ? 'bg-slate-800 text-white' : 'text-slate-600'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{mp.privateRoom}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200">
                    {([2, 3, 4, 5, 6] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setOnlineMaxPlayers(cnt)}
                        className={`flex-1 min-h-[34px] rounded-lg text-xs font-bold tabular-nums ${
                          onlineMaxPlayers === cnt ? 'bg-[#164E9F] text-white' : 'text-slate-600'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlineFillAI}
                      onChange={(e) => setOnlineFillAI(e.target.checked)}
                      className="rounded accent-[#164E9F]"
                    />
                    <span>{t.fillWithAI}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onCreateOnlineRoom({
                        name: onlineName.trim() || 'Hannibal',
                        token: onlineToken,
                        maxPlayers: onlineMaxPlayers,
                        fillWithAI: onlineFillAI,
                        aiDifficulty: onlineAIDiff,
                        isPublic: onlineIsPublic,
                        title: onlineRoomTitle.trim(),
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-sm font-extrabold shadow-sm"
                  >
                    {t.createRoom}
                  </button>
                </div>

                {/* Join Room Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-700" />
                      <span>{t.joinRoom}</span>
                    </h3>
                    <input
                      type="text"
                      value={joinCodeInput}
                      maxLength={8}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder={t.roomCodePlaceholder}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-300 text-sm font-extrabold tracking-widest uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#164E9F]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={joinCodeInput.trim().length < 4}
                    onClick={() =>
                      onJoinOnlineRoom({
                        code: joinCodeInput.trim(),
                        name: onlineName.trim() || 'Guest',
                        token: onlineToken,
                      })
                    }
                    className="w-full min-h-[46px] rounded-xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-sm font-extrabold shadow-sm disabled:opacity-45"
                  >
                    {t.joinRoom}
                  </button>
                </div>
              </div>

              {/* Public Rooms Browser */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#164E9F]" />
                    <span>{mp.publicRooms}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={onRefreshPublicRooms}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#164E9F] inline-flex items-center gap-1 hover:bg-slate-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{mp.refresh}</span>
                  </button>
                </div>
                {publicRooms.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2 text-center">{mp.noPublicRooms}</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {publicRooms.map((rm) => {
                      const rmFlag =
                        COUNTRY_OPTIONS.find((c) => c.code === rm.hostCountry)?.flag || '🇹🇳';
                      return (
                        <div
                          key={rm.code}
                          className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              {rmFlag} {rm.title}
                            </p>
                            <p className="text-[10px] text-slate-500 tabular-nums">
                              {rm.hostName} · {rm.code} · {rm.playerCount}/{rm.maxPlayers}P
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onJoinOnlineRoom({
                                code: rm.code,
                                name: onlineName.trim() || 'Guest',
                                token: onlineToken,
                              })
                            }
                            className="min-h-[34px] px-3 rounded-lg bg-[#164E9F] text-white text-xs font-extrabold hover:bg-[#123d7e] shrink-0"
                          >
                            {mp.joinBtn}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Active Online Room Lobby + Real WebRTC Voice Chat + Text Chat */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-500">
                    {onlineRoom.title} · {onlineRoom.isPublic ? mp.publicRoom : mp.privateRoom}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="font-display text-2xl font-extrabold tracking-widest text-[#164E9F] tabular-nums">
                      {onlineRoom.code}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(onlineRoom.code).catch(() => {});
                        setCopiedInvite('code');
                        window.setTimeout(() => setCopiedInvite(null), 2000);
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {copiedInvite === 'code' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedInvite === 'code'
                          ? language === 'ar'
                            ? 'تم النسخ'
                            : language === 'fr'
                            ? 'Copié'
                            : 'Copied'
                          : language === 'ar'
                          ? 'نسخ الكود'
                          : language === 'fr'
                          ? 'Copier Code'
                          : 'Copy Code'}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const inviteUrl = `${window.location.origin}/?room=${onlineRoom.code}`;
                      if (navigator.share) {
                        navigator
                          .share({
                            title: 'Monopoly Tunisia',
                            text: `${t.roomCodeLabel}: ${onlineRoom.code}`,
                            url: inviteUrl,
                          })
                          .catch(() => {
                            navigator.clipboard?.writeText(inviteUrl).catch(() => {});
                          });
                      } else {
                        navigator.clipboard?.writeText(inviteUrl).catch(() => {});
                      }
                      setCopiedInvite('link');
                      window.setTimeout(() => setCopiedInvite(null), 2200);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#C58B2A] to-[#B45309] hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  >
                    {copiedInvite === 'link' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                    <span>
                      {copiedInvite === 'link'
                        ? language === 'ar'
                          ? 'تم نسخ رابط الدعوة'
                          : language === 'fr'
                          ? 'Lien copié !'
                          : 'Invite Copied!'
                        : language === 'ar'
                        ? 'دعوة الأصدقاء'
                        : language === 'fr'
                        ? 'Inviter des Amis'
                        : 'Invite Friends'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onLeaveOnlineRoom}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4 text-[#C8102E]" />
                    <span>{t.leaveRoom}</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 font-medium">{t.waitingForFriendHint}</p>

              {/* Real Live Voice Chat Bar inside Lobby */}
              <VoiceChatBar
                language={language}
                room={onlineRoom}
                myClientId={myClientId}
                wsConnected={wsConnected}
                micEnabled={micEnabled}
                micMuted={micMuted}
                speaking={speaking}
                micLevel={micLevel}
                voiceVolume={voiceVolume}
                speakerMuted={speakerMuted}
                voiceError={voiceError}
                voiceErrorCode={voiceErrorCode}
                micPermission={micPermission}
                audioPlaybackBlocked={audioPlaybackBlocked}
                supportsSinkSelection={supportsSinkSelection}
                listAudioOutputs={listAudioOutputs}
                pushToTalk={pushToTalk}
                pttHeld={pttHeld}
                mutedPeerIds={mutedPeerIds}
                blockedPeerIds={blockedPeerIds}
                onTogglePushToTalk={onTogglePushToTalk}
                onSetPttHeld={onSetPttHeld}
                onTogglePeerMute={onTogglePeerMute}
                onTogglePeerBlock={onTogglePeerBlock}
                onToggleMic={onToggleMic}
                onToggleMuteMic={onToggleMuteMic}
                onChangeVoiceVolume={onChangeVoiceVolume}
                onToggleSpeakerMute={onToggleSpeakerMute}
                onSelectAudioOutput={onSelectAudioOutput}
                onOpenMicSetup={onOpenMicSetup}
                onUnlockAudio={onUnlockAudio}
              />

              {/* Connected Peers List */}
              <div className="space-y-2">
                {onlineRoom.peers.map((peer) => {
                  const isMe = peer.clientId === myClientId;
                  const isSpeakingNow = peer.speaking && peer.micEnabled && !peer.muted;
                  return (
                    <div
                      key={peer.clientId}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                        isSpeakingNow
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-[#FAF7F0] border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenAvatar token={peer.token} size="sm" language={language} active={isMe} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {COUNTRY_OPTIONS.find((c) => c.code === peer.country)?.flag || '🇹🇳'}{' '}
                            {peer.name}{' '}
                            {peer.isHost && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#164E9F]/15 text-[#164E9F] font-extrabold">
                                {t.hostBadge}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {peer.equippedTitle && PLAYER_TITLES[peer.equippedTitle]
                              ? `${PLAYER_TITLES[peer.equippedTitle].name[language]} · `
                              : ''}
                            {TOKEN_META[peer.token].name[language]}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMe && (
                          <div className="flex items-center gap-1">
                            {ALL_TOKENS.map((tk) => (
                              <button
                                key={tk}
                                type="button"
                                onClick={() => {
                                  setOnlineToken(tk);
                                  setPreviewToken(tk);
                                  onUpdateOnlineLobby({ token: tk });
                                }}
                                className={`p-1 rounded-lg border ${
                                  peer.token === tk
                                    ? 'border-[#164E9F] bg-white'
                                    : 'border-transparent opacity-60 hover:opacity-100'
                                }`}
                              >
                                <TokenAvatar token={tk} size="xs" language={language} />
                              </button>
                            ))}
                          </div>
                        )}
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isSpeakingNow
                              ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                              : peer.muted || !peer.micEnabled
                              ? 'bg-slate-200 text-slate-500'
                              : 'bg-[#164E9F]/15 text-[#164E9F]'
                          }`}
                        >
                          {peer.muted || !peer.micEnabled ? (
                            <MicOff className="w-4 h-4" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live In-Lobby Co-op Team Mission Preview */}
              {onlineRoom.coopMission && (
                <div className="p-3 rounded-2xl bg-amber-50/90 border border-amber-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-950">
                    <span className="truncate">{onlineRoom.coopMission.title[language]}</span>
                    <span className="tabular-nums shrink-0">
                      {onlineRoom.coopMission.progress}/{onlineRoom.coopMission.target}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-amber-200 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (onlineRoom.coopMission.progress /
                              Math.max(1, onlineRoom.coopMission.target)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Waiting-Room Entertainment: Mini-Games & Tunisian Café */}
              {(onOpenMiniGames || onOpenCafeLounge) && (
                <div className="grid grid-cols-2 gap-2">
                  {onOpenMiniGames && (
                    <button
                      type="button"
                      onClick={onOpenMiniGames}
                      className="min-h-[42px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-900 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Gamepad2 className="w-4 h-4 text-[#C8102E] shrink-0" />
                      <span className="truncate">
                        {language === 'ar' ? 'ليدو والمنقلة' : 'Ludo & Manqala'}
                      </span>
                    </button>
                  )}
                  {onOpenCafeLounge && (
                    <button
                      type="button"
                      onClick={onOpenCafeLounge}
                      className="min-h-[42px] px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Coffee className="w-4 h-4 text-[#164E9F] shrink-0" />
                      <span className="truncate">
                        {language === 'ar' ? 'القعدة التونسية' : 'Tunisian Café'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Live In-Lobby Chat */}
              <ChatPanel
                compact
                language={language}
                messages={onlineRoom.chatMessages || []}
                privateMessages={privateMessages}
                peers={onlineRoom.peers}
                mutedPeerIds={mutedPeerIds}
                blockedPeerIds={blockedPeerIds}
                roomCode={onlineRoom.code}
                myClientId={myClientId}
                onSendMessage={onSendChat}
                onSendPrivateMessage={onSendPrivateMessage}
                onMutePeer={onTogglePeerMute}
                onBlockPeer={onTogglePeerBlock}
                onReportPeer={onReportPeer}
              />

              {onlineRoom.hostClientId === myClientId ? (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlineRoom.fillWithAI}
                        onChange={(e) => onUpdateOnlineLobby({ fillWithAI: e.target.checked })}
                        className="rounded accent-[#164E9F]"
                      />
                      <span>{t.fillWithAI}</span>
                    </label>
                    {onlineRoom.fillWithAI && (
                      <select
                        value={onlineRoom.aiDifficulty}
                        onChange={(e) => {
                          const d = e.target.value as AIDifficulty;
                          setOnlineAIDiff(d);
                          onUpdateOnlineLobby({ aiDifficulty: d });
                        }}
                        className="min-h-[36px] px-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700"
                      >
                        <option value="casual">{t.casual}</option>
                        <option value="strategist">{t.strategist}</option>
                        <option value="tycoon">{t.tycoon}</option>
                      </select>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!onlineRoom.fillWithAI && onlineRoom.peers.length < 2}
                    onClick={onStartOnlineGame}
                    className="w-full min-h-[52px] rounded-2xl bg-[#C8102E] hover:bg-[#a60d26] text-white font-extrabold text-base disabled:opacity-45 shadow-md flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>{t.launchOnlineMatch}</span>
                  </button>
                  {!onlineRoom.fillWithAI && onlineRoom.peers.length < 2 && (
                    <p className="text-[11px] text-amber-700 font-semibold text-center">
                      {t.needTwoPlayersMsg}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-center text-xs font-bold text-[#164E9F]">
                  {t.waitingForHost}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Rules Modal */}
      {showRules && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowRules(false)}
        >
          <div
            className="w-full sm:max-w-lg bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="font-display text-lg font-bold text-slate-900">{t.rulesTitle}</h3>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {t.rulesList.map((rule, i) => (
                <div key={i} className="flex gap-3 p-3 rounded-xl bg-white border border-slate-200">
                  <span className="w-6 h-6 rounded-full bg-[#164E9F] text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {i + 1}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">{rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
