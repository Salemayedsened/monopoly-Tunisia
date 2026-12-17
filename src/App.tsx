import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Coffee,
  Coins,
  Compass,
  Copy,
  Crown,
  Dices,
  Eye,
  Gamepad2,
  Gavel,
  Gem,
  Gift,
  History,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Settings,
  ShoppingBag,
  Smartphone,
  Smile,
  Sparkles,
  Trophy,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AuctionModal } from './components/AuctionModal';
import { CardModal } from './components/CardModal';
import { ChatPanel } from './components/ChatPanel';
import { BoardParticleEvent, CashToast, GameBoard3D } from './components/GameBoard3D';
import { MainMenu, PlayerSetupDraft } from './components/MainMenu';
import { MatchRewardsModal } from './components/MatchRewardsModal';
import { MicPermissionModal } from './components/MicPermissionModal';
import { PortfolioDrawer } from './components/PortfolioDrawer';
import { ProfilesModal } from './components/ProfilesModal';
import { PropertyModal } from './components/PropertyModal';
import type { RewardsTabId } from './components/RewardsHubModal';
import { SettingsModal } from './components/SettingsModal';
import { TokenAvatar } from './components/TokenAvatar';
import type { ActivityRewardPayload } from './components/TunisianActivitiesModal';
import { TunisianEventModal } from './components/TunisianEventModal';
import { VoiceChatBar } from './components/VoiceChatBar';
import { WelcomeSplash } from './components/WelcomeSplash';
import {
  GlobalOnlineStats,
  MicPermissionStatus,
  MultiplayerVoiceClient,
  VoiceErrorCode,
} from './lib/multiplayerClient';
import {
  addFriendApi,
  buyOrEquipCosmeticApi,
  buyOrEquipSkinApi,
  claimAchievementReward,
  claimDailyLoginReward,
  claimGiftApi,
  claimMissionReward,
  claimSeasonTierApi,
  claimWeeklyMissionReward,
  fetchLeaderboard,
  fetchProgression,
  fetchSocialState,
  getOrCreateDevicePlayerIdentity,
  openMysteryBoxApi,
  recordMatchResultApi,
  recordTournamentWinApi,
  removeFriendApi,
  reportMissionEvent,
  reportPlayerApi,
  respondChallengeApi,
  sendChallengeApi,
  sendGiftApi,
  spinLuckyWheel,
  syncProgressionProfile,
  toggleBlockFriendApi,
} from './lib/progressionClient';

const FriendsChatModal = lazy(() =>
  import('./components/FriendsChatModal').then((m) => ({ default: m.FriendsChatModal }))
);
const RewardsHubModal = lazy(() =>
  import('./components/RewardsHubModal').then((m) => ({ default: m.RewardsHubModal }))
);
const SmartphoneOverlay = lazy(() =>
  import('./components/SmartphoneOverlay').then((m) => ({ default: m.SmartphoneOverlay }))
);
const TournamentsModal = lazy(() =>
  import('./components/TournamentsModal').then((m) => ({ default: m.TournamentsModal }))
);
const TunisianActivitiesModal = lazy(() =>
  import('./components/TunisianActivitiesModal').then((m) => ({
    default: m.TunisianActivitiesModal,
  }))
);
const MiniGamesHubModal = lazy(() =>
  import('./components/MiniGamesHubModal').then((m) => ({
    default: m.MiniGamesHubModal,
  }))
);
const TunisianCafeLoungeModal = lazy(() =>
  import('./components/TunisianCafeLoungeModal').then((m) => ({
    default: m.TunisianCafeLoungeModal,
  }))
);
import { ParticleBurstKind } from './three/particles3d';
import { getSquareRegion } from './three/weather3d';
import { BOARD_SQUARES, GROUP_COLORS, SURPRISE_CARDS } from './data/boardData';
import { BUILTIN_TUNISIA_TRACKS } from './data/musicCatalog';
import { MATCH_REACTION_EMOJIS, TUNISIAN_ANIMATED_STICKERS } from './data/reactionsData';
import { getSquareWorldConfig } from './data/squareWorlds';
import {
  createInitialCoopMission,
  drawTunisianRandomEvent,
} from './data/tunisianSystems';
import { TOKEN_META, TRANSLATIONS } from './data/translations';
import {
  fetchFeaturedTunisiaMusic,
  fetchSpotifyStatus,
  SpotifyAuthStatus,
  spotifyPause,
  spotifyPlay,
  spotifySeek,
  spotifySetVolume,
  spotifyTransferPlayback,
  SpotifyWebPlayerManager,
} from './lib/spotifyClient';
import {
  AccessoryId,
  AchievementId,
  ActiveCardModal,
  ActiveSquareEncounter,
  ActivityProgressStats,
  AIDifficulty,
  AuctionState,
  BusinessType,
  CardData,
  CharacterAnimState,
  CharacterSkinId,
  ChatMessage,
  CountryCode,
  DiceSkinId,
  EmoteId,
  GameState,
  GraphicsQuality,
  Language,
  LeaderboardEntry,
  LogEntry,
  MiniGameSyncEnvelope,
  MiniGameType,
  MissionId,
  MusicTrack,
  MysteryBoxTier,
  OnlineReactionPayload,
  OutfitStyleId,
  PetCompanionId,
  Player,
  PlayerProfile,
  PlayerProgression,
  PlayerTitleId,
  PropertyState,
  PublicRoomSummary,
  ReactionBubble,
  RegionId,
  ResolvedTimeOfDay,
  ResolvedWeather,
  RoomState,
  SocialStateResponse,
  StickerReactionKind,
  TimeOfDayMode,
  TokenId,
  TunisianActivityId,
  TunisianRandomEvent,
  WeatherMode,
  WeeklyMissionId,
} from './types/game';
import {
  findAILiquidationAction,
  getAIMaxBid,
  pickAIBuildTarget,
  shouldAIBuyProperty,
  shouldAIPayJailBail,
} from './utils/aiLogic';
import { backgroundMusic } from './utils/backgroundMusic';
import {
  BUSINESS_META,
  calculateNetWorth,
  calculateRent,
  canBuildOnSquare,
  canMortgageSquare,
  canSellBuildingOnSquare,
  getLiquidableValue,
} from './utils/gameHelpers';
import { laughterPlayer } from './utils/laughterPlayer';
import { sound } from './utils/sound';
import {
  clearSavedGame,
  loadActivityStats,
  loadProfiles,
  loadSavedGame,
  loadSettings,
  saveActivityStats,
  saveGameState,
  saveProfiles,
  saveSettings,
} from './utils/storage';

const PLAYER_COLORS = ['#164E9F', '#C8102E', '#0F766E', '#B45309', '#7C3AED', '#059669'];

function makeLog(text: string, type: LogEntry['type'] = 'info'): LogEntry {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text,
    type,
    timestamp: Date.now(),
  };
}

function createInitialProperties(): Record<number, PropertyState> {
  const map: Record<number, PropertyState> = {};
  for (const sq of BOARD_SQUARES) {
    if (sq.type === 'property' || sq.type === 'transport' || sq.type === 'utility') {
      map[sq.id] = { ownerId: null, buildings: 0, mortgaged: false };
    }
  }
  return map;
}

export default function App() {
  const initialSettings = loadSettings();
  const [language, setLanguage] = useState<Language>(initialSettings.language);
  const [muted, setMuted] = useState<boolean>(initialSettings.muted);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(initialSettings.graphicsQuality);
  const [musicVolume, setMusicVolume] = useState<number>(initialSettings.musicVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(initialSettings.sfxVolume);
  const [sfxMuted, setSfxMuted] = useState<boolean>(initialSettings.laughterMuted);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(initialSettings.weatherMode);
  const [timeOfDayMode, setTimeOfDayMode] = useState<TimeOfDayMode>(initialSettings.timeOfDayMode);
  sound.muted = muted;
  sound.sfxMuted = sfxMuted;
  sound.sfxVolume = sfxVolume;

  const [profiles, setProfiles] = useState<PlayerProfile[]>(() => loadProfiles());
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadSavedGame());
  const [game, setGame] = useState<GameState | null>(null);
  const gameRef = useRef<GameState | null>(null);
  gameRef.current = game;

  const [inspectSquareId, setInspectSquareId] = useState<number | null>(null);
  const [portfolioTab, setPortfolioTab] = useState<'portfolio' | 'trade' | null>(null);
  const [showProfiles, setShowProfiles] = useState(false);
  const [showMobileLog, setShowMobileLog] = useState(false);
  const [hideVictoryModal, setHideVictoryModal] = useState(false);
  const [copiedInviteInMatch, setCopiedInviteInMatch] = useState(false);
  const [diceRollSeq, setDiceRollSeq] = useState(0);
  const [reactionBubble, setReactionBubble] = useState<ReactionBubble | null>(null);
  const [activeAnimOverrides, setActiveAnimOverrides] = useState<
    Record<string, { state: CharacterAnimState; until: number }>
  >({});
  const [particleEvent, setParticleEvent] = useState<BoardParticleEvent | null>(null);
  const [cashToast, setCashToast] = useState<CashToast | null>(null);
  const [activeSquareEncounter, setActiveSquareEncounter] = useState<ActiveSquareEncounter | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [activeActivityTab, setActiveActivityTab] = useState<TunisianActivityId>('camel');
  const [activityStats, setActivityStats] = useState<ActivityProgressStats>(() => loadActivityStats());
  const [activeRandomEvent, setActiveRandomEvent] = useState<TunisianRandomEvent | null>(null);
  const [localCoopIndex, setLocalCoopIndex] = useState(0);
  const [localCoopMission, setLocalCoopMission] = useState(() => createInitialCoopMission(0));

  // In-game Smartphone, Spotify OAuth & Dynamic Atmosphere State
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(true);
  const [spotifyEmbedActive, setSpotifyEmbedActive] = useState(false);
  const [featuredHits, setFeaturedHits] = useState<MusicTrack[]>([]);
  const [localTracks, setLocalTracks] = useState<MusicTrack[]>([]);
  const [trackQueue, setTrackQueue] = useState<MusicTrack[]>(BUILTIN_TUNISIA_TRACKS);
  const [activeTrack, setActiveTrack] = useState<MusicTrack>(BUILTIN_TUNISIA_TRACKS[0]);
  const [trackCurrentSec, setTrackCurrentSec] = useState(0);
  const [trackDurationSec, setTrackDurationSec] = useState(0);
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyAuthStatus>({
    configured: false,
    connected: false,
    profile: null,
  });
  const [spotifyDeviceId, setSpotifyDeviceId] = useState<string | null>(null);
  const [spotifySdkError, setSpotifySdkError] = useState<string | null>(null);
  const [currentRegion, setCurrentRegion] = useState<RegionId>('urban');
  const [resolvedWeather, setResolvedWeather] = useState<ResolvedWeather>('clear');
  const [resolvedTimeOfDay, setResolvedTimeOfDay] = useState<ResolvedTimeOfDay>('day');

  const [initialRoomCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  });
  const [onlineRoom, setOnlineRoom] = useState<RoomState | null>(null);
  const [myClientId, setMyClientId] = useState<string | null>(null);
  const [mySeatPlayerId, setMySeatPlayerId] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceVolume, setVoiceVolume] = useState<number>(initialSettings.voiceVolume ?? 0.9);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [pushToTalk, setPushToTalk] = useState<boolean>(initialSettings.pushToTalk ?? false);
  const [pttHeld, setPttHeld] = useState(false);
  const [privateMessages, setPrivateMessages] = useState<ChatMessage[]>([]);
  const [mutedPeerIds, setMutedPeerIds] = useState<string[]>([]);
  const [blockedPeerIds, setBlockedPeerIds] = useState<string[]>([]);
  const blockedPeerIdsRef = useRef<string[]>([]);
  blockedPeerIdsRef.current = blockedPeerIds;
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceErrorCode, setVoiceErrorCode] = useState<VoiceErrorCode | null>(null);
  const [micPermission, setMicPermission] = useState<MicPermissionStatus>('unknown');
  const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [onlineStats, setOnlineStats] = useState<GlobalOnlineStats>({
    onlinePlayersCount: 0,
    activeRoomsCount: 0,
    openPublicRoomsCount: 0,
  });
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [tournamentsOpen, setTournamentsOpen] = useState(false);
  const [friendsChatOpen, setFriendsChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [miniGamesOpen, setMiniGamesOpen] = useState(false);
  const [cafeLoungeOpen, setCafeLoungeOpen] = useState(false);
  const [latestMiniGameSync, setLatestMiniGameSync] = useState<MiniGameSyncEnvelope | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<OnlineReactionPayload[]>([]);
  const [reactionTargetId, setReactionTargetId] = useState<string>('all');
  const [comedicAnimationsEnabled, setComedicAnimationsEnabled] = useState<boolean>(() => {
    try {
      const raw = window.localStorage.getItem('mt_comedic_anims_v1');
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const comedicEnabledRef = useRef(comedicAnimationsEnabled);
  comedicEnabledRef.current = comedicAnimationsEnabled;

  // Rewards, Missions, Tournaments, Account & Social Progression State
  const deviceIdentityRef = useRef(getOrCreateDevicePlayerIdentity());
  const [progression, setProgression] = useState<PlayerProgression | null>(null);
  const [socialState, setSocialState] = useState<SocialStateResponse | null>(null);
  const [leaderboard, setLeaderboard] = useState<{
    weekId: string;
    weekEndsAt: number;
    entries: LeaderboardEntry[];
    myEntry: LeaderboardEntry | null;
  } | null>(null);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [rewardsTab, setRewardsTab] = useState<RewardsTabId>('daily');
  const [lastMatchRewards, setLastMatchRewards] = useState<{
    coins: number;
    diamonds: number;
    xp: number;
    tournamentPoints: number;
  } | null>(null);
  const [lastMatchWon, setLastMatchWon] = useState(false);

  const moveTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const sdkManagerRef = useRef<SpotifyWebPlayerManager | null>(null);
  const localObjectUrlsRef = useRef<string[]>([]);
  const mpClientRef = useRef<MultiplayerVoiceClient | null>(null);
  const isRemoteSyncRef = useRef(false);
  const prevGamePhaseRef = useRef<GameState['phase'] | null>(null);
  const reportedMatchIdsRef = useRef<Set<string>>(new Set());
  const seqRef = useRef(1);
  const activeSkinRef = useRef<CharacterSkinId>('classic');
  activeSkinRef.current = progression?.equippedCharacterSkin || 'classic';
  const activeOutfitRef = useRef<OutfitStyleId>('classic');
  activeOutfitRef.current = progression?.equippedOutfit || 'classic';
  const activePetRef = useRef<PetCompanionId>('none');
  activePetRef.current = progression?.equippedPet || 'none';
  const activeAccessoryRef = useRef<AccessoryId>('none');
  activeAccessoryRef.current = progression?.equippedAccessory || 'none';
  const t = TRANSLATIONS[language];
  const latestTRef = useRef(t);
  latestTRef.current = t;
  const latestLangRef = useRef(language);
  latestLangRef.current = language;

  const handleEnvironmentChange = useCallback(
    (region: RegionId, weather: ResolvedWeather, timeOfDay: ResolvedTimeOfDay) => {
      setCurrentRegion(region);
      setResolvedWeather(weather);
      setResolvedTimeOfDay(timeOfDay);
    },
    []
  );

  const refreshSpotifyStatus = useCallback(async () => {
    const status = await fetchSpotifyStatus();
    setSpotifyStatus(status);
  }, []);

  // Load initial Spotify OAuth status + featured real Tunisian hits
  useEffect(() => {
    refreshSpotifyStatus().catch(() => {});
    fetchFeaturedTunisiaMusic()
      .then((hits) => {
        if (hits.length > 0) {
          setFeaturedHits(hits);
          setTrackQueue(hits);
          setActiveTrack((curr) =>
            curr.id.startsWith('tn_') ? hits[0] : curr
          );
        }
      })
      .catch(() => {});
  }, [refreshSpotifyStatus]);

  // Initialize Spotify Web Playback SDK when a Premium account connects
  useEffect(() => {
    if (!spotifyStatus.connected) {
      sdkManagerRef.current?.dispose();
      sdkManagerRef.current = null;
      setSpotifyDeviceId(null);
      setSpotifySdkError(null);
      return;
    }

    if (spotifyStatus.profile?.product !== 'premium') {
      sdkManagerRef.current?.dispose();
      sdkManagerRef.current = null;
      setSpotifyDeviceId(null);
      setSpotifySdkError(t.spotifyFreeLimitation);
      return;
    }

    setSpotifySdkError(null);
    const mgr = new SpotifyWebPlayerManager();
    sdkManagerRef.current = mgr;
    mgr
      .init({
        volume: muted ? 0 : musicVolume,
        onReady: (id) => {
          setSpotifyDeviceId(id);
          setSpotifySdkError(null);
          spotifyTransferPlayback(id, false).catch(() => {});
        },
        onNotReady: () => setSpotifyDeviceId(null),
        onPlaybackSnapshot: (snap) => {
          setMusicPlaying(!snap.paused);
          setTrackCurrentSec(snap.positionMs / 1000);
          if (snap.durationMs > 0) {
            setTrackDurationSec(snap.durationMs / 1000);
          }
          if (snap.track) {
            const sdkTrack = snap.track;
            setActiveTrack((prev) =>
              prev.spotifyUri === sdkTrack.spotifyUri
                ? {
                    ...sdkTrack,
                    region: prev.region,
                    spotifyContextUri: prev.spotifyContextUri,
                  }
                : sdkTrack
            );
          }
        },
        onError: (msg) => setSpotifySdkError(msg),
      })
      .catch((err) => {
        setSpotifySdkError(err instanceof Error ? err.message : 'Spotify Web Playback SDK error');
      });

    return () => {
      mgr.dispose();
      if (sdkManagerRef.current === mgr) sdkManagerRef.current = null;
      setSpotifyDeviceId(null);
    };
  }, [spotifyStatus.connected, spotifyStatus.profile?.product, t.spotifyFreeLimitation]);

  // Smooth progress ticker when streaming via Spotify Web Playback SDK
  useEffect(() => {
    if (!musicPlaying || !activeTrack.spotifyUri || !spotifyDeviceId) return;
    const interval = window.setInterval(() => {
      setTrackCurrentSec((sec) => {
        if (trackDurationSec > 0 && sec + 0.5 >= trackDurationSec) return trackDurationSec;
        return sec + 0.5;
      });
    }, 500);
    return () => window.clearInterval(interval);
  }, [musicPlaying, activeTrack.spotifyUri, spotifyDeviceId, trackDurationSec]);

  // Sync audio volumes to Web Playback SDK & HTMLAudioElement preview
  useEffect(() => {
    const effective = muted ? 0 : musicVolume;
    sdkManagerRef.current?.setVolume(effective);
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = effective;
    }
    if (spotifyDeviceId && musicPlaying) {
      spotifySetVolume(Math.round(effective * 100), spotifyDeviceId).catch(() => {});
    }
  }, [musicVolume, muted, spotifyDeviceId, musicPlaying]);

  // Opening & Main-Menu-ONLY music controller (stops immediately on match start, never plays during matches)
  useEffect(() => {
    backgroundMusic.initAndAutoStart();
    return () => {
      backgroundMusic.dispose();
    };
  }, []);

  useEffect(() => {
    const onMenuOrSplash = !game;
    backgroundMusic.updateConfig({
      playing: onMenuOrSplash && musicPlaying,
      muted,
      volume: musicVolume,
    });
    if (!onMenuOrSplash) {
      backgroundMusic.stop();
    }

    if (game) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (spotifyDeviceId) {
        sdkManagerRef.current?.pause().catch(() => {});
        spotifyPause(spotifyDeviceId).catch(() => {});
      }
    }
  }, [game, musicPlaying, muted, musicVolume, spotifyDeviceId]);

  useEffect(() => {
    if (game) return;
    const handleUnlockMusic = () => {
      backgroundMusic.unlock();
    };
    window.addEventListener('pointerdown', handleUnlockMusic, { passive: true });
    window.addEventListener('keydown', handleUnlockMusic, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlockMusic);
      window.removeEventListener('keydown', handleUnlockMusic);
    };
  }, [game]);

  const stepTrackRef = useRef<(delta: 1 | -1) => void>(() => {});

  const startTrackPlayback = useCallback(
    async (track: MusicTrack, explicitQueue?: MusicTrack[]) => {
      backgroundMusic.unlock();
      sdkManagerRef.current?.activateElement();
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      setTrackCurrentSec(0);
      setTrackDurationSec(Math.round((track.durationMs || 0) / 1000));

      if (track.spotifyUri) {
        if (!spotifyStatus.connected || spotifyStatus.profile?.product !== 'premium') {
          setSpotifySdkError(t.spotifyFreeLimitation);
          setMusicPlaying(false);
          return;
        }
        if (!spotifyDeviceId) {
          setSpotifySdkError(t.spotifySdkConnecting);
          setMusicPlaying(false);
          return;
        }

        const queueSource = explicitQueue || trackQueue;
        const spotifyQueueUris = queueSource
          .map((item) => item.spotifyUri)
          .filter((u): u is string => Boolean(u));

        const res = track.spotifyContextUri
          ? await spotifyPlay({
              deviceId: spotifyDeviceId,
              contextUri: track.spotifyContextUri,
              offset: { uri: track.spotifyUri },
            })
          : await spotifyPlay({
              deviceId: spotifyDeviceId,
              uris: spotifyQueueUris.includes(track.spotifyUri)
                ? spotifyQueueUris
                : [track.spotifyUri],
              offset: { uri: track.spotifyUri },
            });

        if (res.ok) {
          setSpotifySdkError(null);
          setMusicPlaying(true);
        } else {
          setSpotifySdkError(res.error || 'Spotify playback failed.');
          setMusicPlaying(false);
        }
        return;
      }

      if (track.previewUrl) {
        const audio = new Audio(track.previewUrl);
        audio.volume = muted ? 0 : musicVolume;
        audio.onloadedmetadata = () => {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setTrackDurationSec(audio.duration);
          }
        };
        audio.ontimeupdate = () => {
          setTrackCurrentSec(audio.currentTime || 0);
        };
        audio.onended = () => stepTrackRef.current(1);
        previewAudioRef.current = audio;
        await audio.play().catch(() => {});
        setMusicPlaying(true);
        return;
      }

      setMusicPlaying(true);
    },
    [
      musicVolume,
      muted,
      spotifyDeviceId,
      spotifyStatus.connected,
      spotifyStatus.profile?.product,
      t.spotifyFreeLimitation,
      t.spotifySdkConnecting,
      trackQueue,
    ]
  );

  const handlePlaySpotifyPlaylist = useCallback(
    async (contextUri: string, firstTrack?: MusicTrack, tracksQueue?: MusicTrack[]) => {
      backgroundMusic.unlock();
      sdkManagerRef.current?.activateElement();
      if (!spotifyDeviceId) {
        setSpotifySdkError(t.spotifySdkConnecting);
        return;
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      if (tracksQueue && tracksQueue.length > 0) {
        setTrackQueue(tracksQueue);
      }
      if (firstTrack) {
        setActiveTrack(firstTrack);
        setTrackCurrentSec(0);
        setTrackDurationSec(Math.round((firstTrack.durationMs || 0) / 1000));
      }
      const res = await spotifyPlay({ deviceId: spotifyDeviceId, contextUri });
      if (res.ok) {
        setSpotifySdkError(null);
        setMusicPlaying(true);
      } else {
        setSpotifySdkError(res.error || 'Unable to start playlist playback.');
      }
    },
    [spotifyDeviceId, t.spotifySdkConnecting]
  );

  const handleSeekTrack = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Math.min(seconds, trackDurationSec || seconds));
      if (activeTrack.spotifyUri && spotifyDeviceId) {
        setTrackCurrentSec(clamped);
        sdkManagerRef.current?.seek(clamped * 1000).catch(() => {
          spotifySeek(clamped * 1000, spotifyDeviceId).catch(() => {});
        });
        return;
      }
      if (previewAudioRef.current && Number.isFinite(clamped)) {
        previewAudioRef.current.currentTime = clamped;
        setTrackCurrentSec(previewAudioRef.current.currentTime);
      }
    },
    [activeTrack.spotifyUri, spotifyDeviceId, trackDurationSec]
  );

  const handleAddLocalSongs = useCallback(
    async (files: FileList) => {
      const added: MusicTrack[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name)) {
          continue;
        }
        const blobUrl = URL.createObjectURL(file);
        localObjectUrlsRef.current.push(blobUrl);
        const durationMs = await new Promise<number>((resolve) => {
          const probe = new Audio(blobUrl);
          probe.onloadedmetadata = () => {
            resolve(Number.isFinite(probe.duration) ? Math.round(probe.duration * 1000) : 180_000);
          };
          probe.onerror = () => resolve(180_000);
        });
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        added.push({
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          artist: 'My Library',
          album: 'Device Audio',
          durationMs,
          coverColorA: '#1DB954',
          coverColorB: '#0F766E',
          region: currentRegion,
          previewUrl: blobUrl,
          isFullTrack: true,
        });
      }
      if (added.length === 0) return;
      setLocalTracks((prev) => {
        const next = [...added, ...prev];
        setTrackQueue(next);
        return next;
      });
      setActiveTrack(added[0]);
      startTrackPlayback(added[0], added).catch(() => {});
    },
    [currentRegion, startTrackPlayback]
  );

  const handleToggleMusic = useCallback(async () => {
    if (game) return;
    backgroundMusic.unlock();
    setMusicPlaying((p) => !p);
  }, [game]);

  const handleSelectTrack = useCallback(
    (track: MusicTrack, queue?: MusicTrack[]) => {
      if (queue && queue.length > 0) {
        setTrackQueue(queue);
      }
      setActiveTrack(track);
      startTrackPlayback(track, queue).catch(() => {});
    },
    [startTrackPlayback]
  );

  const handleStepTrack = useCallback(
    (dirDelta: 1 | -1) => {
      sdkManagerRef.current?.activateElement();
      if (activeTrack.spotifyUri && spotifyDeviceId) {
        if (dirDelta === 1) {
          sdkManagerRef.current?.nextTrack();
        } else {
          sdkManagerRef.current?.previousTrack();
        }
        return;
      }

      const pool = trackQueue.length > 0 ? trackQueue : BUILTIN_TUNISIA_TRACKS;
      const idx = pool.findIndex((tr) => tr.id === activeTrack.id);
      const nextIdx = (idx === -1 ? 0 : idx + dirDelta + pool.length) % pool.length;
      const nextTrack = pool[nextIdx];
      setActiveTrack(nextTrack);
      startTrackPlayback(nextTrack, pool).catch(() => {});
    },
    [activeTrack.id, activeTrack.spotifyUri, spotifyDeviceId, startTrackPlayback, trackQueue]
  );
  stepTrackRef.current = handleStepTrack;

  const spawnParticle = useCallback((playerId: string, kind: ParticleBurstKind) => {
    setParticleEvent({ id: seqRef.current++, playerId, kind });
  }, []);

  const showCashToast = useCallback((text: string, positive: boolean) => {
    setCashToast({ id: seqRef.current++, text, positive });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setCashToast(null);
    }, 2200);
  }, []);

  const triggerReaction = useCallback(
    (
      player: Player,
      category: 'buy' | 'rent' | 'win' | 'jail',
      mood: ReactionBubble['mood'],
      anim: CharacterAnimState,
      durationMs = 2600
    ) => {
      const options = TOKEN_META[player.token].reactions[category][language];
      const text = options[Math.floor(Math.random() * options.length)] ?? '';
      if (anim === 'victory') sound.celebrate();
      else if (anim === 'react') sound.grumble();

      setReactionBubble({ id: Date.now(), playerId: player.id, text, mood });
      setActiveAnimOverrides((prev) => ({
        ...prev,
        [player.id]: { state: anim, until: Date.now() + durationMs },
      }));

      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = window.setTimeout(() => {
        setReactionBubble(null);
      }, durationMs);
    },
    [language]
  );

  // Sync & persist all user settings
  useEffect(() => {
    saveSettings({
      language,
      muted,
      graphicsQuality,
      musicVolume,
      voiceVolume,
      ambientVolume: 0,
      sfxVolume,
      laughterVolume: sfxVolume,
      laughterMuted: sfxMuted,
      pushToTalk,
      weatherMode,
      timeOfDayMode,
      npcVoiceMode: 'regional',
    });
    sound.muted = muted;
    sound.sfxMuted = sfxMuted;
    sound.sfxVolume = sfxVolume;
  }, [
    language,
    muted,
    graphicsQuality,
    musicVolume,
    voiceVolume,
    sfxVolume,
    sfxMuted,
    pushToTalk,
    weatherMode,
    timeOfDayMode,
  ]);

  // Sync automatic & event-triggered Tunisian SFX clips during active gameplay
  const isGameplayActive = Boolean(game) && game?.phase !== 'GAME_OVER';
  useEffect(() => {
    laughterPlayer.updateConfig({
      enabled: isGameplayActive,
      masterMuted: muted,
      laughterMuted: sfxMuted,
      volume: sfxVolume,
    });
  }, [isGameplayActive, muted, sfxMuted, sfxVolume]);

  useEffect(() => {
    if (!isGameplayActive) return;
    const handleUnlockGesture = () => {
      laughterPlayer.unlock();
    };
    window.addEventListener('pointerdown', handleUnlockGesture, { passive: true });
    window.addEventListener('keydown', handleUnlockGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlockGesture);
      window.removeEventListener('keydown', handleUnlockGesture);
    };
  }, [isGameplayActive]);

  useEffect(() => {
    mpClientRef.current?.setSpeakerVolume(muted || speakerMuted ? 0 : voiceVolume);
  }, [muted, speakerMuted, voiceVolume]);

  useEffect(() => {
    mpClientRef.current?.setPushToTalkMode(pushToTalk);
  }, [pushToTalk]);

  useEffect(() => {
    if (!pushToTalk || !micEnabled) {
      setPttHeld(false);
      mpClientRef.current?.setPushToTalkHeld(false);
      return;
    }
    const isTypingTarget = (target: EventTarget | null) => {
      const tag = (target as HTMLElement | null)?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !isTypingTarget(e.target)) {
        e.preventDefault();
        setPttHeld(true);
        mpClientRef.current?.setPushToTalkHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) {
        e.preventDefault();
        setPttHeld(false);
        mpClientRef.current?.setPushToTalkHeld(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pushToTalk, micEnabled]);

  // Load Progression, Social Inbox, Leaderboard & Online Stats
  const refreshSocialState = useCallback(async () => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const st = await fetchSocialState(playerId, ownerKey);
    if (st) setSocialState(st);
  }, []);

  useEffect(() => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const primary = profiles[0];
    fetchProgression(playerId, ownerKey, primary?.name, primary?.preferredToken)
      .then((prog) => {
        if (prog) {
          setProgression(prog);
          mpClientRef.current?.sendPresenceHello(prog.playerId).catch(() => {});
        }
      })
      .catch(() => {});
    refreshSocialState().catch(() => {});
    fetchLeaderboard(playerId)
      .then((lb) => {
        if (lb) setLeaderboard(lb);
      })
      .catch(() => {});
    fetch('/api/multiplayer/public-rooms')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { rooms?: PublicRoomSummary[] } | null) => {
        if (data?.rooms) setPublicRooms(data.rooms);
      })
      .catch(() => {});
    fetch('/api/multiplayer/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((stats: GlobalOnlineStats | null) => {
        if (stats && typeof stats.onlinePlayersCount === 'number') setOnlineStats(stats);
      })
      .catch(() => {});
  }, [profiles, refreshSocialState]);

  useEffect(() => {
    if (friendsChatOpen || showProfiles) {
      refreshSocialState().catch(() => {});
    }
  }, [friendsChatOpen, showProfiles, refreshSocialState]);

  useEffect(() => {
    if (!rewardsOpen) return;
    const { playerId } = deviceIdentityRef.current;
    fetchLeaderboard(playerId)
      .then((lb) => {
        if (lb) setLeaderboard(lb);
      })
      .catch(() => {});
  }, [rewardsOpen, rewardsTab]);

  // Initialize Real-Time Multiplayer WebSocket + WebRTC Voice Client
  useEffect(() => {
    const client = new MultiplayerVoiceClient({
      onConnectionState: (connected) => {
        setWsConnected(connected);
        if (connected) {
          client.sendPresenceHello(deviceIdentityRef.current.playerId).catch(() => {});
        }
      },
      onOnlineStats: (stats) => {
        setOnlineStats(stats);
      },
      onRoomJoined: ({ clientId, seatPlayerId, room, gameState }) => {
        setOnlineRoom(room);
        setMyClientId(clientId);
        setMySeatPlayerId(seatPlayerId);
        setIsSearchingMatch(false);
        setRoomError(null);
        if (gameState) {
          backgroundMusic.stop();
          isRemoteSyncRef.current = true;
          setGame(gameState);
        }
      },
      onRoomUpdate: (room) => {
        setOnlineRoom(room);
      },
      onPublicRooms: (rooms) => {
        setPublicRooms(rooms);
      },
      onChatMessage: (message) => {
        setOnlineRoom((prev) => {
          if (!prev) return prev;
          if (prev.chatMessages?.some((m) => m.id === message.id)) return prev;
          return {
            ...prev,
            chatMessages: [...(prev.chatMessages || []), message].slice(-60),
          };
        });
      },
      onPrivateMessage: (message) => {
        setPrivateMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message].slice(-60);
        });
      },
      onPlayerEmote: ({ seatPlayerId, emote }) => {
        const anim: CharacterAnimState = emote;
        setActiveAnimOverrides((prev) => ({
          ...prev,
          [seatPlayerId]: { state: anim, until: Date.now() + 2600 },
        }));
      },
      onPlayerReaction: (reaction) => {
        if (blockedPeerIdsRef.current.includes(reaction.fromClientId)) return;
        setFloatingReactions((prev) => [...prev.slice(-7), reaction]);
        window.setTimeout(() => {
          setFloatingReactions((prev) => prev.filter((r) => r.id !== reaction.id));
        }, 3200);
        if (reaction.animState) {
          const targetSeat = reaction.targetPlayerId || reaction.seatPlayerId;
          if (targetSeat) {
            setActiveAnimOverrides((prev) => ({
              ...prev,
              [targetSeat]: { state: reaction.animState!, until: Date.now() + 2600 },
            }));
          }
        }
        if (reaction.kind === 'sticker') sound.celebrate();
        else sound.click();
      },
      onMiniGameSync: (envelope) => {
        setLatestMiniGameSync(envelope);
      },
      onGameSync: ({ gameState, triggerDiceRoll }) => {
        isRemoteSyncRef.current = true;
        setGame(gameState);
        if (triggerDiceRoll) {
          setDiceRollSeq((s) => s + 1);
          sound.dice();
        }
      },
      onVoiceStateLocal: (vs) => {
        setMicEnabled(vs.micEnabled);
        setMicMuted(vs.micMuted);
        setSpeaking(vs.speaking);
        setMicLevel(vs.micLevel);
      },
      onMicPermissionChange: (status) => {
        setMicPermission(status);
      },
      onAudioPlaybackBlocked: (blocked) => {
        setAudioPlaybackBlocked(blocked);
      },
      onVoiceError: (code, msg) => {
        const curT = latestTRef.current;
        setVoiceErrorCode(code);
        if (code === 'MIC_DENIED' || code === 'NO_MIC' || code === 'UNSUPPORTED' || code === 'INSECURE_CONTEXT') {
          setVoiceError(msg || curT.micDeniedHint);
          setMicModalOpen(true);
        } else {
          setVoiceError(msg || curT.micDeniedHint);
        }
      },
      onCoopCompleted: ({ missionTitle, coins, diamonds }) => {
        sound.oudFlourish();
        const curLang = latestLangRef.current;
        setGame((prev) =>
          prev
            ? {
                ...prev,
                logs: [
                  makeLog(
                    `${missionTitle[curLang]} (+${coins} Coins, +${diamonds} Gems)`,
                    'lottery'
                  ),
                  ...prev.logs,
                ].slice(0, 40),
              }
            : prev
        );
      },
      onError: (code, message) => {
        setIsSearchingMatch(false);
        const curT = latestTRef.current;
        if (code === 'ROOM_NOT_FOUND') setRoomError(curT.roomNotFoundMsg);
        else if (code === 'ROOM_FULL') setRoomError(curT.roomFullMsg);
        else if (code === 'GAME_ALREADY_STARTED') setRoomError(curT.roomStartedMsg);
        else setRoomError(message);
      },
    });
    mpClientRef.current = client;
    setMicPermission(client.getPermissionStatus());

    if (!initialRoomCode) {
      client.tryRestoreSavedRoom().catch(() => {});
    }

    return () => {
      client.leaveRoom();
      mpClientRef.current = null;
    };
  }, [initialRoomCode]);

  // Persist offline game state & broadcast real-time online state updates (without echo loops)
  useEffect(() => {
    const prevPhase = prevGamePhaseRef.current;
    prevGamePhaseRef.current = game?.phase ?? null;

    if (!game || game.phase === 'MENU') return;

    if (!onlineRoom) {
      saveGameState(game);
      setSavedGame(game);
      return;
    }

    if (isRemoteSyncRef.current) {
      isRemoteSyncRef.current = false;
      return;
    }

    const wasRollJustTriggered = game.phase === 'ROLLING' && prevPhase !== 'ROLLING';
    mpClientRef.current?.syncGameState(game, wasRollJustTriggered);
  }, [game, onlineRoom]);

  // Cleanup movement, audio, blob URLs & toast timers on unmount
  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
      if (previewAudioRef.current) previewAudioRef.current.pause();
      localObjectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      laughterPlayer.dispose();
      backgroundMusic.dispose();
    };
  }, []);

  const handleToggleMute = () => {
    setMuted((m) => !m);
  };

  const handleChangeSfxVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setSfxVolume(clamped);
    if (clamped > 0) setSfxMuted(false);
    laughterPlayer.unlock();
  }, []);

  const handleToggleSfxMute = useCallback(() => {
    laughterPlayer.unlock();
    setSfxMuted((m) => !m);
  }, []);

  const handleCreateProfile = (name: string, token: TokenId) => {
    const newProf: PlayerProfile = {
      id: `prof_${Date.now()}`,
      name,
      preferredToken: token,
      gamesPlayed: 0,
      wins: 0,
      highestNetWorth: 1500,
      propertiesBought: 0,
      createdAt: Date.now(),
    };
    const next = [newProf, ...profiles];
    setProfiles(next);
    saveProfiles(next);
    sound.click();
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    saveProfiles(next);
    sound.click();
  };

  const emitMissionEvent = useCallback(
    (
      event:
        | 'roll'
        | 'doubles'
        | 'buy_property'
        | 'build_shop'
        | 'collect_rent'
        | 'pass_go'
        | 'finish_match'
        | 'minigame_win'
        | 'business_upgrade',
      actingPlayer?: Player
    ) => {
      if (actingPlayer?.isAI) return;
      if (actingPlayer && onlineRoom && actingPlayer.id !== mySeatPlayerId) return;
      const { playerId, ownerKey } = deviceIdentityRef.current;
      reportMissionEvent(playerId, ownerKey, event)
        .then((prog) => {
          if (prog) setProgression(prog);
        })
        .catch(() => {});
    },
    [mySeatPlayerId, onlineRoom]
  );

  const recordMatchStats = useCallback(
    (finalState: GameState) => {
      const winnerId = finalState.winnerId;
      setProfiles((prev) => {
        const updated = prev.map((prof) => {
          const participant = finalState.players.find((p) => p.profileId === prof.id);
          if (!participant) return prof;
          const nw = calculateNetWorth(participant, finalState.properties);
          const ownedCount = Object.values(finalState.properties).filter(
            (pr) => pr.ownerId === participant.id
          ).length;
          return {
            ...prof,
            gamesPlayed: prof.gamesPlayed + 1,
            wins: prof.wins + (participant.id === winnerId ? 1 : 0),
            highestNetWorth: Math.max(prof.highestNetWorth, nw),
            propertiesBought: prof.propertiesBought + ownedCount,
          };
        });
        saveProfiles(updated);
        return updated;
      });

      if (reportedMatchIdsRef.current.has(finalState.id)) return;
      const myPlayer = onlineRoom
        ? finalState.players.find((p) => p.id === mySeatPlayerId)
        : finalState.players.find((p) => !p.isAI);
      if (!myPlayer) return;
      reportedMatchIdsRef.current.add(finalState.id);

      const won = myPlayer.id === winnerId;
      const netWorth = calculateNetWorth(myPlayer, finalState.properties);
      const propertiesOwned = Object.values(finalState.properties).filter(
        (pr) => pr.ownerId === myPlayer.id
      ).length;
      const { playerId, ownerKey } = deviceIdentityRef.current;

      recordMatchResultApi(playerId, ownerKey, {
        won,
        netWorth,
        propertiesOwned,
        isOnline: Boolean(onlineRoom),
      })
        .then((res) => {
          if (res?.progression) setProgression(res.progression);
          if (res?.earned) {
            setLastMatchWon(won);
            setLastMatchRewards(res.earned);
          }
        })
        .catch(() => {});
    },
    [mySeatPlayerId, onlineRoom]
  );

  useEffect(() => {
    if (game?.phase === 'GAME_OVER' && game.winnerId) {
      recordMatchStats(game);
    }
  }, [game, recordMatchStats]);

  const startNewGame = (drafts: PlayerSetupDraft[]) => {
    backgroundMusic.stop();
    laughterPlayer.unlock();
    sound.buy();
    const players: Player[] = drafts.map((d, idx) => ({
      id: `p_${idx + 1}`,
      name: d.name,
      token: d.token,
      color: TOKEN_META[d.token]?.color ?? PLAYER_COLORS[idx % PLAYER_COLORS.length],
      characterSkin: idx === 0 && !d.isAI ? activeSkinRef.current : 'classic',
      outfit: idx === 0 && !d.isAI ? activeOutfitRef.current : 'classic',
      pet: idx === 0 && !d.isAI ? activePetRef.current : 'none',
      accessory: idx === 0 && !d.isAI ? activeAccessoryRef.current : 'none',
      isAI: d.isAI,
      aiDifficulty: d.aiDifficulty,
      cash: 1500,
      position: 0,
      inJail: false,
      jailTurns: 0,
      getOutOfJailCards: 0,
      bankrupt: false,
      profileId: d.profileId,
    }));

    const freshGame: GameState = {
      id: `game_${Date.now()}`,
      phase: 'WAITING_ROLL',
      players,
      currentPlayerIndex: 0,
      properties: createInitialProperties(),
      dice: [1, 1],
      doublesCount: 0,
      hasRolledThisTurn: false,
      lotteryPot: 200,
      turnNumber: 1,
      activeCard: null,
      auction: null,
      pendingDebt: null,
      winnerId: null,
      logs: [makeLog(`${t.appTitle} — ${players.map((p) => p.name).join(' vs ')}`, 'info')],
      updatedAt: Date.now(),
    };
    setGame(freshGame);
    setActiveSquareEncounter(null);
    setInspectSquareId(null);
    setPortfolioTab(null);
  };

  const continueSavedGame = () => {
    if (!savedGame) return;
    backgroundMusic.stop();
    laughterPlayer.unlock();
    sound.click();
    setActiveSquareEncounter(null);
    setGame(savedGame);
  };

  // Online Room, Public Matchmaking, Chat & Live WebRTC Voice Handlers
  const supportsSinkSelection =
    typeof HTMLMediaElement !== 'undefined' &&
    typeof (HTMLMediaElement.prototype as unknown as { setSinkId?: unknown }).setSinkId === 'function';

  const listAudioOutputs = useCallback(async () => {
    if (!mpClientRef.current) return [];
    return mpClientRef.current.listAudioOutputs();
  }, []);

  const handleRefreshPublicRooms = useCallback(() => {
    mpClientRef.current?.listPublicRooms().catch(() => {
      fetch('/api/multiplayer/public-rooms')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { rooms?: PublicRoomSummary[] } | null) => {
          if (data?.rooms) setPublicRooms(data.rooms);
        })
        .catch(() => {});
    });
  }, []);

  const handleCreateOnlineRoom = useCallback(
    async (params: {
      name: string;
      token: TokenId;
      maxPlayers: 2 | 3 | 4 | 5 | 6;
      fillWithAI: boolean;
      aiDifficulty: AIDifficulty;
      isPublic: boolean;
      title: string;
    }) => {
      setRoomError(null);
      setVoiceError(null);
      setVoiceErrorCode(null);
      laughterPlayer.unlock();
      mpClientRef.current?.unlockRemoteAudio();
      await mpClientRef.current
        ?.createRoom({
          ...params,
          playerId: deviceIdentityRef.current.playerId,
          country: progression?.country || 'TN',
          equippedTitle: progression?.equippedTitle || 'rookie',
          characterSkin: activeSkinRef.current,
          outfit: activeOutfitRef.current,
          pet: activePetRef.current,
          accessory: activeAccessoryRef.current,
        })
        .catch(() => {
          setRoomError('Unable to connect to multiplayer server');
        });
    },
    [progression?.country, progression?.equippedTitle]
  );

  const handleJoinOnlineRoom = useCallback(
    async (params: { code: string; name: string; token: TokenId }) => {
      setRoomError(null);
      setVoiceError(null);
      setVoiceErrorCode(null);
      laughterPlayer.unlock();
      mpClientRef.current?.unlockRemoteAudio();
      await mpClientRef.current
        ?.joinRoom({
          ...params,
          playerId: deviceIdentityRef.current.playerId,
          country: progression?.country || 'TN',
          equippedTitle: progression?.equippedTitle || 'rookie',
          characterSkin: activeSkinRef.current,
          outfit: activeOutfitRef.current,
          pet: activePetRef.current,
          accessory: activeAccessoryRef.current,
        })
        .catch(() => {
          setRoomError('Unable to connect to multiplayer server');
        });
    },
    [progression?.country, progression?.equippedTitle]
  );

  const handleQuickMatch = useCallback(
    async (params: {
      name: string;
      token: TokenId;
      maxPlayers?: 2 | 3 | 4 | 5 | 6;
      fillWithAI?: boolean;
    }) => {
      setRoomError(null);
      setVoiceError(null);
      setVoiceErrorCode(null);
      setIsSearchingMatch(true);
      laughterPlayer.unlock();
      mpClientRef.current?.unlockRemoteAudio();
      await mpClientRef.current
        ?.quickMatch({
          ...params,
          playerId: deviceIdentityRef.current.playerId,
          country: progression?.country || 'TN',
          equippedTitle: progression?.equippedTitle || 'rookie',
          characterSkin: activeSkinRef.current,
          outfit: activeOutfitRef.current,
          pet: activePetRef.current,
          accessory: activeAccessoryRef.current,
          aiDifficulty: 'strategist',
        })
        .catch(() => {
          setIsSearchingMatch(false);
          setRoomError('Unable to connect to multiplayer server');
        });
    },
    [progression?.country, progression?.equippedTitle]
  );

  const handleSendChat = useCallback((text: string) => {
    sound.click();
    mpClientRef.current?.sendChatMessage(text);
  }, []);

  const handleSendPrivateMessage = useCallback((recipientId: string, text: string) => {
    sound.click();
    mpClientRef.current?.sendPrivateMessage(recipientId, text);
  }, []);

  const handleTogglePushToTalk = useCallback(() => {
    sound.click();
    setPushToTalk((prev) => {
      const next = !prev;
      mpClientRef.current?.setPushToTalkMode(next);
      return next;
    });
  }, []);

  const handleSetPttHeld = useCallback((held: boolean) => {
    setPttHeld(held);
    mpClientRef.current?.setPushToTalkHeld(held);
  }, []);

  const handleTogglePeerMute = useCallback((clientId: string) => {
    sound.click();
    setMutedPeerIds((prev) => {
      const exists = prev.includes(clientId);
      const next = exists ? prev.filter((id) => id !== clientId) : [...prev, clientId];
      mpClientRef.current?.setPeerMuted(clientId, !exists);
      return next;
    });
  }, []);

  const handleTogglePeerBlock = useCallback((clientId: string) => {
    sound.click();
    setBlockedPeerIds((prev) => {
      const exists = prev.includes(clientId);
      const next = exists ? prev.filter((id) => id !== clientId) : [...prev, clientId];
      mpClientRef.current?.setPeerBlocked(clientId, !exists);
      return next;
    });
  }, []);

  const handleUpdateOnlineLobby = useCallback(
    (patch: {
      name?: string;
      token?: TokenId;
      maxPlayers?: 2 | 3 | 4 | 5 | 6;
      fillWithAI?: boolean;
      aiDifficulty?: AIDifficulty;
      isPublic?: boolean;
      characterSkin?: CharacterSkinId;
      outfit?: OutfitStyleId;
      pet?: PetCompanionId;
      accessory?: AccessoryId;
    }) => {
      mpClientRef.current?.updateLobby(patch);
    },
    []
  );

  const handleLeaveOnlineRoom = useCallback(() => {
    mpClientRef.current?.leaveRoom();
    setOnlineRoom(null);
    setMyClientId(null);
    setMySeatPlayerId(null);
    setPrivateMessages([]);
    setMutedPeerIds([]);
    setBlockedPeerIds([]);
    setRoomError(null);
    setVoiceError(null);
    setVoiceErrorCode(null);
    setAudioPlaybackBlocked(false);
  }, []);

  const handleToggleMic = useCallback(async () => {
    setVoiceError(null);
    setVoiceErrorCode(null);
    mpClientRef.current?.unlockRemoteAudio();
    await mpClientRef.current?.toggleMicrophone();
  }, []);

  const handleToggleMuteMic = useCallback(() => {
    mpClientRef.current?.setMicMuted(!micMuted);
  }, [micMuted]);

  const handleChangeVoiceVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVoiceVolume(clamped);
    const shouldMute = clamped === 0;
    setSpeakerMuted(shouldMute);
    mpClientRef.current?.setSpeakerMuted(shouldMute);
    mpClientRef.current?.setSpeakerVolume(clamped);
    mpClientRef.current?.unlockRemoteAudio();
  }, []);

  const handleToggleSpeakerMute = useCallback(() => {
    setSpeakerMuted((prev) => {
      const next = !prev;
      mpClientRef.current?.setSpeakerMuted(next);
      mpClientRef.current?.unlockRemoteAudio();
      return next;
    });
  }, []);

  const handleSelectAudioOutput = useCallback((deviceId: string) => {
    mpClientRef.current?.setAudioOutputDevice(deviceId).catch(() => {});
  }, []);

  const handleOpenMicSetup = useCallback(() => {
    mpClientRef.current?.probeMicPermission().catch(() => {});
    setMicModalOpen(true);
  }, []);

  const handleRetryMic = useCallback(async () => {
    setVoiceError(null);
    setVoiceErrorCode(null);
    mpClientRef.current?.unlockRemoteAudio();
    const ok = await mpClientRef.current?.startMic();
    return Boolean(ok);
  }, []);

  const handleStartMicTest = useCallback(async () => {
    setVoiceError(null);
    setVoiceErrorCode(null);
    const ok = await mpClientRef.current?.startMicTest();
    return Boolean(ok);
  }, []);

  const handleStopMicTest = useCallback(() => {
    mpClientRef.current?.stopMicTest();
  }, []);

  const handleUnlockVoiceAudio = useCallback(() => {
    mpClientRef.current?.unlockRemoteAudio();
  }, []);

  // Rewards Hub & Skins Handlers
  const handleOpenRewards = useCallback((tab: RewardsTabId = 'daily') => {
    sound.click();
    setRewardsTab(tab);
    setRewardsOpen(true);
  }, []);

  const handleClaimDailyLogin = useCallback(async () => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const res = await claimDailyLoginReward(playerId, ownerKey);
    if (res.ok && res.progression) {
      sound.oudFlourish();
      setProgression(res.progression);
    }
    return { ok: res.ok, error: res.error };
  }, []);

  const handleClaimMission = useCallback(async (missionId: MissionId) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const prog = await claimMissionReward(playerId, ownerKey, missionId);
    if (prog) {
      sound.coin();
      setProgression(prog);
    }
  }, []);

  const handleClaimAchievement = useCallback(async (achievementId: AchievementId) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const prog = await claimAchievementReward(playerId, ownerKey, achievementId);
    if (prog) {
      sound.oudFlourish();
      setProgression(prog);
    }
  }, []);

  const handleClaimSeasonTier = useCallback(async (tier: number) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const prog = await claimSeasonTierApi(playerId, ownerKey, tier);
    if (prog) {
      sound.oudFlourish();
      setProgression(prog);
    }
  }, []);

  const handleSpinWheel = useCallback(async (usePaidSpin: boolean) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const res = await spinLuckyWheel(playerId, ownerKey, usePaidSpin);
    if (res.ok && res.progression) {
      setProgression(res.progression);
    }
    return { ok: res.ok, result: res.result, error: res.error };
  }, []);

  const handleOpenMysteryBox = useCallback(async (tier: MysteryBoxTier) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const res = await openMysteryBoxApi(playerId, ownerKey, tier);
    if (res.ok && res.progression) {
      sound.oudFlourish();
      setProgression(res.progression);
    }
    return { ok: res.ok, reward: res.reward, error: res.error };
  }, []);

  const handleBuyOrEquipSkin = useCallback(
    async (kind: 'character' | 'dice', skinId: CharacterSkinId | DiceSkinId) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const res = await buyOrEquipSkinApi(playerId, ownerKey, kind, skinId);
      if (res.ok && res.progression) {
        sound.buy();
        setProgression(res.progression);
        if (kind === 'character') {
          const charSkin = skinId as CharacterSkinId;
          syncProgressionProfile(playerId, ownerKey, { equippedCharacterSkin: charSkin }).catch(() => {});
          if (onlineRoom) {
            mpClientRef.current?.updateLobby({ characterSkin: charSkin });
          }
          setGame((prev) => {
            if (!prev) return prev;
            const targetId = onlineRoom ? mySeatPlayerId : prev.players.find((p) => !p.isAI)?.id;
            if (!targetId) return prev;
            return {
              ...prev,
              players: prev.players.map((p) =>
                p.id === targetId ? { ...p, characterSkin: charSkin } : p
              ),
            };
          });
        }
      }
      return { ok: res.ok, error: res.error };
    },
    [mySeatPlayerId, onlineRoom]
  );

  const handleClaimWeeklyMission = useCallback(async (missionId: WeeklyMissionId) => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const prog = await claimWeeklyMissionReward(playerId, ownerKey, missionId);
    if (prog) {
      sound.oudFlourish();
      setProgression(prog);
    }
  }, []);

  const handleBuyOrEquipCosmetic = useCallback(
    async (kind: 'outfit' | 'pet' | 'accessory', itemId: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const res = await buyOrEquipCosmeticApi(playerId, ownerKey, kind, itemId);
      if (res.ok && res.progression) {
        sound.buy();
        setProgression(res.progression);
        const patch =
          kind === 'outfit'
            ? { outfit: itemId as OutfitStyleId }
            : kind === 'pet'
            ? { pet: itemId as PetCompanionId }
            : { accessory: itemId as AccessoryId };
        if (onlineRoom) {
          mpClientRef.current?.updateLobby(patch);
        }
        setGame((prev) => {
          if (!prev) return prev;
          const targetId = onlineRoom ? mySeatPlayerId : prev.players.find((p) => !p.isAI)?.id;
          if (!targetId) return prev;
          return {
            ...prev,
            players: prev.players.map((p) => (p.id === targetId ? { ...p, ...patch } : p)),
          };
        });
      }
      return { ok: res.ok, error: res.error };
    },
    [mySeatPlayerId, onlineRoom]
  );

  const handleUpdateAccount = useCallback(
    async (patch: {
      name?: string;
      token?: TokenId;
      country?: CountryCode;
      equippedTitle?: PlayerTitleId;
    }) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const updated = await syncProgressionProfile(playerId, ownerKey, patch);
      if (updated) {
        setProgression(updated);
        if (onlineRoom) {
          mpClientRef.current?.updateLobby({
            name: updated.name,
            token: updated.token,
            country: updated.country,
            equippedTitle: updated.equippedTitle,
          });
        }
      }
    },
    [onlineRoom]
  );

  const handleAddFriend = useCallback(
    async (query: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const res = await addFriendApi(playerId, ownerKey, query);
      if (res.ok) await refreshSocialState();
      return res;
    },
    [refreshSocialState]
  );

  const handleRemoveFriend = useCallback(
    async (targetId: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      await removeFriendApi(playerId, ownerKey, targetId);
      await refreshSocialState();
    },
    [refreshSocialState]
  );

  const handleToggleFriendBlock = useCallback(
    async (targetId: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      await toggleBlockFriendApi(playerId, ownerKey, targetId);
      await refreshSocialState();
    },
    [refreshSocialState]
  );

  const handleSendGift = useCallback(
    async (toPlayerId: string, bundle: 'coins_bag' | 'diamond_box') => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const res = await sendGiftApi(playerId, ownerKey, toPlayerId, bundle);
      if (res.progression) setProgression(res.progression);
      if (res.ok) await refreshSocialState();
      return { ok: res.ok, error: res.error };
    },
    [refreshSocialState]
  );

  const handleClaimGift = useCallback(
    async (giftId: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      const res = await claimGiftApi(playerId, ownerKey, giftId);
      if (res.progression) setProgression(res.progression);
      if (res.ok) await refreshSocialState();
      return { ok: res.ok, error: res.error };
    },
    [refreshSocialState]
  );

  const handleSendChallenge = useCallback(
    async (toPlayerId: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      let targetRoomCode = onlineRoom?.code || '';
      if (!targetRoomCode && mpClientRef.current) {
        await mpClientRef.current
          .createRoom({
            name: progression?.name || profiles[0]?.name || 'Hannibal',
            token: progression?.token || profiles[0]?.preferredToken || 'carthage',
            playerId,
            country: progression?.country || 'TN',
            equippedTitle: progression?.equippedTitle || 'rookie',
            maxPlayers: 2,
            fillWithAI: false,
            aiDifficulty: 'strategist',
            isPublic: false,
            title: `${progression?.name || 'Hannibal'} Duel`,
          })
          .catch(() => null);
        for (let attempt = 0; attempt < 30; attempt++) {
          const code = mpClientRef.current.getRoom()?.code;
          if (code) {
            targetRoomCode = code;
            break;
          }
          await new Promise((r) => window.setTimeout(r, 80));
        }
      }
      if (!targetRoomCode) {
        return { ok: false, error: 'Create or open a room first to send a duel challenge.' };
      }
      const res = await sendChallengeApi(playerId, ownerKey, toPlayerId, targetRoomCode);
      if (res.ok) await refreshSocialState();
      return { ok: res.ok, error: res.error };
    },
    [onlineRoom?.code, profiles, progression?.country, progression?.equippedTitle, progression?.name, progression?.token, refreshSocialState]
  );

  const handleRespondChallenge = useCallback(
    async (challengeId: string, action: 'accepted' | 'declined', roomCode?: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      await respondChallengeApi(playerId, ownerKey, challengeId, action);
      await refreshSocialState();
      if (action === 'accepted' && roomCode) {
        await handleJoinOnlineRoom({
          code: roomCode,
          name: progression?.name || profiles[0]?.name || 'Hannibal',
          token: progression?.token || profiles[0]?.preferredToken || 'carthage',
        });
      }
    },
    [handleJoinOnlineRoom, profiles, progression?.name, progression?.token, refreshSocialState]
  );

  const handleReportPlayer = useCallback(
    async (targetId: string, targetName: string, reason: string, roomCode?: string) => {
      const { playerId, ownerKey } = deviceIdentityRef.current;
      return reportPlayerApi(playerId, ownerKey, { targetId, targetName, reason, roomCode });
    },
    []
  );

  const handleRecordTournamentWin = useCallback(async (kind: 'duelWin' | 'cupWin') => {
    const { playerId, ownerKey } = deviceIdentityRef.current;
    const res = await recordTournamentWinApi(playerId, ownerKey, kind);
    if (res?.progression) {
      setProgression(res.progression);
    }
    const lb = await fetchLeaderboard(playerId);
    if (lb) setLeaderboard(lb);
  }, []);

  const handleTriggerEmote = useCallback(
    (emote: EmoteId) => {
      if (!game) return;
      const targetId =
        onlineRoom && mySeatPlayerId
          ? mySeatPlayerId
          : game.players.find((p) => !p.isAI)?.id || game.players[game.currentPlayerIndex]?.id;
      if (!targetId) return;
      if (emote === 'victory') sound.celebrate();
      else if (emote === 'dance') sound.oudFlourish();
      else if (emote === 'laugh') laughterPlayer.playNext();
      else sound.click();
      setActiveAnimOverrides((prev) => ({
        ...prev,
        [targetId]: { state: emote, until: Date.now() + 2600 },
      }));
      if (onlineRoom) {
        mpClientRef.current?.sendEmote(emote);
      }
    },
    [game, mySeatPlayerId, onlineRoom]
  );

  const handleToggleComedicAnimations = useCallback(() => {
    setComedicAnimationsEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mt_comedic_anims_v1', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSendReaction = useCallback(
    (params: {
      kind: StickerReactionKind;
      value: string;
      label?: string;
      animState?: CharacterAnimState;
      targetPlayerId?: string;
    }) => {
      const effectiveTarget =
        params.targetPlayerId !== undefined
          ? params.targetPlayerId
          : reactionTargetId !== 'all'
          ? reactionTargetId
          : undefined;

      const senderSeat =
        onlineRoom && mySeatPlayerId
          ? mySeatPlayerId
          : game?.players.find((p) => !p.isAI)?.id || game?.players[game.currentPlayerIndex]?.id;

      const senderName =
        (onlineRoom
          ? onlineRoom.peers.find((p) => p.clientId === myClientId)?.name
          : game?.players.find((p) => p.id === senderSeat)?.name) ||
        profiles[0]?.name ||
        'Hannibal';

      if (params.animState) {
        const animTarget = effectiveTarget || senderSeat;
        if (animTarget) {
          setActiveAnimOverrides((prev) => ({
            ...prev,
            [animTarget]: { state: params.animState!, until: Date.now() + 2600 },
          }));
        }
      }

      if (params.animState === 'laugh') laughterPlayer.playNext();
      else if (params.animState === 'slap_loss') sound.grumble();
      else if (params.kind === 'sticker') sound.celebrate();
      else sound.click();

      if (onlineRoom && mpClientRef.current) {
        mpClientRef.current.sendReaction({
          kind: params.kind,
          value: params.value,
          label: params.label,
          targetPlayerId: effectiveTarget,
          animState: params.animState,
        });
      } else {
        const localReaction: OnlineReactionPayload = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fromClientId: 'local',
          seatPlayerId: senderSeat || 'p_1',
          senderName,
          senderToken:
            (onlineRoom
              ? onlineRoom.peers.find((p) => p.clientId === myClientId)?.token
              : game?.players.find((p) => p.id === senderSeat)?.token) ||
            profiles[0]?.preferredToken ||
            'carthage',
          targetPlayerId: effectiveTarget,
          targetName: effectiveTarget
            ? game?.players.find((p) => p.id === effectiveTarget)?.name
            : undefined,
          kind: params.kind,
          value: params.value,
          label: params.label,
          animState: params.animState,
          createdAt: Date.now(),
        };
        setFloatingReactions((prev) => [...prev.slice(-7), localReaction]);
        window.setTimeout(() => {
          setFloatingReactions((prev) => prev.filter((r) => r.id !== localReaction.id));
        }, 3200);
      }
    },
    [game, myClientId, mySeatPlayerId, onlineRoom, profiles, reactionTargetId]
  );

  const handleBroadcastMiniGameSync = useCallback(
    (minigameType: MiniGameType, state: Record<string, unknown>) => {
      mpClientRef.current?.sendMiniGameSync(minigameType, state);
    },
    []
  );

  const handleRecordMiniGameWin = useCallback(
    (kind: MiniGameType, points: number, coins: number) => {
      sound.oudFlourish();
      setActivityStats((prev) => {
        const next: ActivityProgressStats = {
          ...prev,
          activitiesPlayed: prev.activitiesPlayed + 1,
          totalActivityDinars: prev.totalActivityDinars + coins,
          ludoWins: (prev.ludoWins ?? 0) + (kind === 'ludo' ? 1 : 0),
          mancalaWins: (prev.mancalaWins ?? 0) + (kind === 'mancala' ? 1 : 0),
          challengeWins: (prev.challengeWins ?? 0) + (kind === 'challenge' ? 1 : 0),
          miniGamePoints: (prev.miniGamePoints ?? 0) + points,
        };
        saveActivityStats(next);
        return next;
      });
      emitMissionEvent('minigame_win');
      if (onlineRoom && coins > 0) {
        mpClientRef.current?.reportCoopProgress('dinars', coins);
        mpClientRef.current?.reportCoopProgress('activities', 1);
      }
      if (game && coins > 0) {
        const targetId =
          onlineRoom && mySeatPlayerId
            ? mySeatPlayerId
            : game.players.find((p) => !p.isAI)?.id || game.players[game.currentPlayerIndex]?.id;
        if (targetId) {
          spawnParticle(targetId, 'gold');
          showCashToast(`+${coins} ${t.tnd}`, true);
          setGame((prev) =>
            prev
              ? {
                  ...prev,
                  players: prev.players.map((p) =>
                    p.id === targetId ? { ...p, cash: p.cash + coins } : p
                  ),
                  logs: [
                    makeLog(`${kind.toUpperCase()} +${points} pts / +${coins} ${t.tnd}`, 'lottery'),
                    ...prev.logs,
                  ].slice(0, 40),
                }
              : prev
          );
        }
      }
    },
    [emitMissionEvent, game, mySeatPlayerId, onlineRoom, showCashToast, spawnParticle, t.tnd]
  );

  const handleStartOnlineGame = useCallback(
    (isRematch = false) => {
      if (!onlineRoom || myClientId !== onlineRoom.hostClientId) return;
      backgroundMusic.stop();
      laughterPlayer.unlock();
      mpClientRef.current?.unlockRemoteAudio();
      sound.buy();

      const allTokens: TokenId[] = ['carthage', 'chechia', 'fennec', 'falcon', 'nomad', 'artist'];
      const seatTokensTaken = new Set(onlineRoom.peers.map((p) => p.token));

      const humanPlayers: Player[] = onlineRoom.peers.map((peer, idx) => ({
        id: peer.seatPlayerId,
        name: peer.name,
        token: peer.token,
        color: TOKEN_META[peer.token]?.color ?? PLAYER_COLORS[idx % PLAYER_COLORS.length],
        characterSkin: peer.characterSkin || 'classic',
        outfit: peer.outfit || 'classic',
        pet: peer.pet || 'none',
        accessory: peer.accessory || 'none',
        isAI: false,
        aiDifficulty: onlineRoom.aiDifficulty,
        cash: 1500,
        position: 0,
        inJail: false,
        jailTurns: 0,
        getOutOfJailCards: 0,
        bankrupt: false,
      }));

      const aiPlayers: Player[] = [];
      if (onlineRoom.fillWithAI) {
        for (let slot = onlineRoom.peers.length; slot < onlineRoom.maxPlayers; slot++) {
          const nextTok =
            allTokens.find((tk) => !seatTokensTaken.has(tk)) || allTokens[slot % allTokens.length];
          seatTokensTaken.add(nextTok);
          aiPlayers.push({
            id: `p_${slot + 1}`,
            name: `${TOKEN_META[nextTok].name[language]} (AI)`,
            token: nextTok,
            color: TOKEN_META[nextTok]?.color ?? PLAYER_COLORS[slot % PLAYER_COLORS.length],
            characterSkin: 'classic',
            outfit: 'classic',
            pet: 'none',
            accessory: 'none',
            isAI: true,
            aiDifficulty: onlineRoom.aiDifficulty,
            cash: 1500,
            position: 0,
            inJail: false,
            jailTurns: 0,
            getOutOfJailCards: 0,
            bankrupt: false,
          });
        }
      }

      const players = [...humanPlayers, ...aiPlayers];
      if (players.length < 2) return;

      const freshGame: GameState = {
        id: `online_${onlineRoom.code}_${Date.now()}`,
        phase: 'WAITING_ROLL',
        players,
        currentPlayerIndex: 0,
        properties: createInitialProperties(),
        dice: [1, 1],
        doublesCount: 0,
        hasRolledThisTurn: false,
        lotteryPot: 200,
        turnNumber: 1,
        activeCard: null,
        auction: null,
        pendingDebt: null,
        winnerId: null,
        logs: [makeLog(`${t.appTitle} — ${players.map((p) => p.name).join(' vs ')}`, 'info')],
        updatedAt: Date.now(),
      };

      isRemoteSyncRef.current = true;
      setGame(freshGame);
      setInspectSquareId(null);
      setPortfolioTab(null);
      if (isRematch) {
        mpClientRef.current?.sendRematch(freshGame);
      } else {
        mpClientRef.current?.startGame(freshGame);
      }
    },
    [language, myClientId, onlineRoom, t.appTitle]
  );

  const checkWinner = useCallback(
    (state: GameState): GameState => {
      const alive = state.players.filter((p) => !p.bankrupt);
      if (alive.length === 1) {
        sound.win();
        sound.victoryGoldenFanfare();
        sound.oudFlourish();
        laughterPlayer.playCategory('win', 0);
        setHideVictoryModal(false);
        triggerReaction(alive[0], 'win', 'excited', 'victory', 6500);
        spawnParticle(alive[0].id, 'firework');
        const finished: GameState = {
          ...state,
          phase: 'GAME_OVER',
          winnerId: alive[0].id,
          logs: [makeLog(`${alive[0].name} ${t.winsTheGame}`, 'lottery'), ...state.logs].slice(0, 40),
        };
        recordMatchStats(finished);
        emitMissionEvent('finish_match', alive[0]);
        clearSavedGame();
        setSavedGame(null);
        return finished;
      }
      return state;
    },
    [emitMissionEvent, recordMatchStats, spawnParticle, t.winsTheGame, triggerReaction]
  );

  const advanceTurn = useCallback((state: GameState): GameState => {
    const total = state.players.length;
    let nextIdx = (state.currentPlayerIndex + 1) % total;
    let safety = 0;
    while (state.players[nextIdx].bankrupt && safety < total) {
      nextIdx = (nextIdx + 1) % total;
      safety++;
    }
    const wrapped = nextIdx <= state.currentPlayerIndex;
    return {
      ...state,
      currentPlayerIndex: nextIdx,
      phase: 'WAITING_ROLL',
      doublesCount: 0,
      hasRolledThisTurn: false,
      turnNumber: wrapped ? state.turnNumber + 1 : state.turnNumber,
    };
  }, []);

  const finishLandingStep = useCallback(
    (state: GameState, playerId: string, diceTotal: number, wasDouble: boolean): GameState => {
      const pIdx = state.players.findIndex((p) => p.id === playerId);
      if (pIdx === -1) return state;
      const player = state.players[pIdx];
      const sq = BOARD_SQUARES[player.position];
      const canRollAgain = wasDouble && !player.inJail && state.doublesCount > 0 && state.doublesCount < 3;

      const finishToRollOrEnd = (s: GameState): GameState => ({
        ...s,
        phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
        hasRolledThisTurn: !canRollAgain,
      });

      if (sq.type === 'go' || sq.type === 'jail') {
        return finishToRollOrEnd(state);
      }

      if (sq.type === 'gotojail') {
        sound.jail();
        laughterPlayer.playCategory('jail');
        triggerReaction(player, 'jail', 'grumpy', 'react', 2500);
        spawnParticle(player.id, 'alert');
        const updatedPlayers = state.players.map((p, i) =>
          i === pIdx ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
        );
        return {
          ...state,
          players: updatedPlayers,
          doublesCount: 0,
          hasRolledThisTurn: true,
          phase: 'TURN_END',
          logs: [makeLog(`${player.name} → ${BOARD_SQUARES[10].name[language]}`, 'alert'), ...state.logs].slice(0, 40),
        };
      }

      if (sq.type === 'tax') {
        const tax = sq.taxAmount ?? 100;
        if (player.cash >= tax) {
          sound.grumble();
          laughterPlayer.playCategory('loss');
          const taxAnim: CharacterAnimState =
            comedicEnabledRef.current && tax >= 100 ? 'slap_loss' : 'react';
          triggerReaction(player, 'rent', 'grumpy', taxAnim, 2700);
          spawnParticle(player.id, 'alert');
          showCashToast(`-${tax} ${t.tnd}`, false);
          const updatedPlayers = state.players.map((p, i) =>
            i === pIdx ? { ...p, cash: p.cash - tax } : p
          );
          return finishToRollOrEnd({
            ...state,
            players: updatedPlayers,
            lotteryPot: state.lotteryPot + tax,
            logs: [
              makeLog(`${player.name} ${t.taxPaid} ${tax} ${t.tnd}`, 'money'),
              ...state.logs,
            ].slice(0, 40),
          });
        }
        return {
          ...state,
          phase: 'DEBT_RESOLUTION',
          hasRolledThisTurn: true,
          pendingDebt: {
            playerId: player.id,
            amount: tax,
            creditorId: null,
            reason: sq.name[language],
          },
        };
      }

      if (sq.type === 'lottery') {
        sound.lottery();
        laughterPlayer.playCategory('surprise');
        const tickets = [50, 100, 200].sort(() => Math.random() - 0.5);
        const modal: ActiveCardModal = {
          deck: 'lottery',
          title: t.freeParkingLottery,
          description: `${t.lotterySubtitle} (${t.lotteryJackpot}: ${state.lotteryPot} ${t.tnd})`,
          lotteryOptions: tickets,
        };
        return {
          ...state,
          phase: 'CARD_REVEAL',
          hasRolledThisTurn: !canRollAgain,
          activeCard: modal,
        };
      }

      if (sq.type === 'chance' || sq.type === 'community') {
        sound.card();
        laughterPlayer.playCategory('surprise');
        const pool = SURPRISE_CARDS.filter((c) => c.deck === sq.type);
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const modal: ActiveCardModal = {
          deck: picked.deck,
          title: picked.title[language],
          description: picked.description[language],
          card: picked,
        };
        return {
          ...state,
          phase: 'CARD_REVEAL',
          hasRolledThisTurn: !canRollAgain,
          activeCard: modal,
        };
      }

      if (sq.type === 'property' || sq.type === 'transport' || sq.type === 'utility') {
        const prop = state.properties[sq.id];
        if (!prop?.ownerId) {
          return {
            ...state,
            phase: 'BUY_DECISION',
            hasRolledThisTurn: !canRollAgain,
          };
        }
        if (prop.ownerId === player.id || prop.mortgaged) {
          return finishToRollOrEnd(state);
        }
        const rent = calculateRent(sq, state.properties, diceTotal);
        const owner = state.players.find((p) => p.id === prop.ownerId);
        if (!owner) return finishToRollOrEnd(state);

        if (player.cash >= rent) {
          sound.grumble();
          if (rent >= 80) laughterPlayer.playCategory('loss');
          const rentAnim: CharacterAnimState =
            comedicEnabledRef.current && rent >= 100 ? 'slap_loss' : 'react';
          triggerReaction(player, 'rent', 'grumpy', rentAnim, 2700);
          spawnParticle(player.id, 'alert');
          showCashToast(`-${rent} ${t.tnd}`, false);
          emitMissionEvent('collect_rent', owner);
          const updatedPlayers = state.players.map((p) => {
            if (p.id === player.id) return { ...p, cash: p.cash - rent };
            if (p.id === owner.id) return { ...p, cash: p.cash + rent };
            return p;
          });
          return finishToRollOrEnd({
            ...state,
            players: updatedPlayers,
            logs: [
              makeLog(`${player.name} ${t.rentPaid} ${rent} ${t.tnd} → ${owner.name}`, 'money'),
              ...state.logs,
            ].slice(0, 40),
          });
        }
        return {
          ...state,
          phase: 'DEBT_RESOLUTION',
          hasRolledThisTurn: true,
          pendingDebt: {
            playerId: player.id,
            amount: rent,
            creditorId: owner.id,
            reason: `${sq.name[language]} (${t.rent})`,
          },
        };
      }

      return finishToRollOrEnd(state);
    },
    [emitMissionEvent, language, showCashToast, spawnParticle, t, triggerReaction]
  );

  const openSquareEncounter = useCallback(
    (
      squareId: number,
      player: Player,
      opts?: { mode?: 'landing' | 'explore'; isJailPenalty?: boolean; lockedInCell?: boolean }
    ) => {
      const cfg = getSquareWorldConfig(squareId);
      const mode = opts?.mode ?? 'landing';
      const isJailPenalty = Boolean(opts?.isJailPenalty);
      const lockedInCell =
        opts?.lockedInCell !== undefined
          ? opts.lockedInCell
          : cfg.theme === 'prison_arrest' && !isJailPenalty;

      const enc: ActiveSquareEncounter = {
        id: seqRef.current++,
        squareId,
        playerId: player.id,
        mode,
        missionStep: 0,
        missionTarget: cfg.missionTarget,
        missionDone: false,
        startedAt: Date.now(),
        lockedInCell,
        riddleAnswered: false,
        isJailPenalty,
      };
      setActiveSquareEncounter(enc);

      if (cfg.theme === 'prison_arrest' && isJailPenalty) {
        sound.jail();
      } else if (cfg.theme === 'desert_camel' || cfg.theme === 'oasis_tozeur') {
        sound.camelCall();
      } else if (cfg.theme === 'djerba_beach' || cfg.theme === 'hammamet_resort') {
        sound.waterSplash();
      } else {
        sound.card();
      }
    },
    []
  );

  const triggerLandingEncounterIfEligible = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.phase === 'GAME_OVER' || g.phase === 'MENU') return;
    const curr = g.players[g.currentPlayerIndex];
    if (!curr || curr.isAI) return;
    if (onlineRoom && curr.id !== mySeatPlayerId) return;

    if (curr.inJail && curr.position === 10 && g.phase === 'TURN_END') {
      openSquareEncounter(10, curr, {
        mode: 'landing',
        isJailPenalty: true,
        lockedInCell: false,
      });
      return;
    }

    if (g.phase === 'CARD_REVEAL' || g.phase === 'DEBT_RESOLUTION' || g.phase === 'AUCTION') {
      return;
    }

    openSquareEncounter(curr.position, curr, {
      mode: 'landing',
      isJailPenalty: false,
      lockedInCell: curr.position === 10,
    });
  }, [mySeatPlayerId, onlineRoom, openSquareEncounter]);

  const animateMovement = useCallback(
    (startState: GameState, steps: number, diceTotal: number, wasDouble: boolean) => {
      const player = startState.players[startState.currentPlayerIndex];
      let remaining = steps;
      let simPos = player.position;

      const stepOnce = (currState: GameState) => {
        if (remaining <= 0) {
          setGame((latest) => (latest ? finishLandingStep(latest, player.id, diceTotal, wasDouble) : latest));
          window.setTimeout(() => {
            triggerLandingEncounterIfEligible();
          }, 160);
          return;
        }
        remaining -= 1;
        simPos = (simPos + 1) % 40;
        const passedGoNow = simPos === 0;
        sound.step(getSquareRegion(simPos));
        if (passedGoNow) {
          sound.coin();
          sound.archPass();
          showCashToast(`+200 ${t.tnd}`, true);
          spawnParticle(player.id, 'gold');
          emitMissionEvent('pass_go', player);
        }

        setGame((latest) => {
          if (!latest) return latest;
          const pIdx = latest.currentPlayerIndex;
          const p = latest.players[pIdx];
          const nextPos = (p.position + 1) % 40;
          const passedGo = nextPos === 0;

          const updatedPlayers = latest.players.map((pl, idx) =>
            idx === pIdx
              ? { ...pl, position: nextPos, cash: passedGo ? pl.cash + 200 : pl.cash }
              : pl
          );

          return {
            ...latest,
            players: updatedPlayers,
            logs: passedGo
              ? [makeLog(`${p.name} ${t.goCollect}`, 'money'), ...latest.logs].slice(0, 40)
              : latest.logs,
          };
        });

        moveTimerRef.current = window.setTimeout(() => stepOnce(currState), 190);
      };

      stepOnce(startState);
    },
    [emitMissionEvent, finishLandingStep, showCashToast, spawnParticle, t.goCollect, t.tnd]
  );

  const handleRollDice = useCallback(() => {
    if (!game || game.phase !== 'WAITING_ROLL') return;
    laughterPlayer.unlock();
    sound.dice();

    const roller = game.players[game.currentPlayerIndex];
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const total = d1 + d2;
    const isDouble = d1 === d2;

    emitMissionEvent('roll', roller);
    if (isDouble) emitMissionEvent('doubles', roller);

    setDiceRollSeq((s) => s + 1);
    setGame((prev) => (prev ? { ...prev, phase: 'ROLLING', dice: [d1, d2] } : prev));

    moveTimerRef.current = window.setTimeout(() => {
      setGame((prev) => {
        if (!prev) return prev;
        const pIdx = prev.currentPlayerIndex;
        const curr = prev.players[pIdx];

        // Handle player inside Bardo Prison
        if (curr.inJail) {
          if (isDouble) {
            sound.coin();
            const freedPlayers = prev.players.map((p, i) =>
              i === pIdx ? { ...p, inJail: false, jailTurns: 0 } : p
            );
            const nextState: GameState = {
              ...prev,
              players: freedPlayers,
              phase: 'MOVING',
              doublesCount: 0,
              logs: [makeLog(`${curr.name} ${t.doublesBonus}`, 'info'), ...prev.logs].slice(0, 40),
            };
            window.setTimeout(() => animateMovement(nextState, total, total, false), 60);
            return nextState;
          }

          const nextTurns = curr.jailTurns + 1;
          if (nextTurns >= 3) {
            // Mandatory bail after 3rd failed roll
            if (curr.cash >= 50) {
              sound.coin();
              const freedPlayers = prev.players.map((p, i) =>
                i === pIdx ? { ...p, inJail: false, jailTurns: 0, cash: p.cash - 50 } : p
              );
              const nextState: GameState = {
                ...prev,
                players: freedPlayers,
                lotteryPot: prev.lotteryPot + 50,
                phase: 'MOVING',
                logs: [makeLog(`${curr.name} ${t.payBail}`, 'money'), ...prev.logs].slice(0, 40),
              };
              window.setTimeout(() => animateMovement(nextState, total, total, false), 60);
              return nextState;
            }
            return {
              ...prev,
              phase: 'DEBT_RESOLUTION',
              hasRolledThisTurn: true,
              pendingDebt: {
                playerId: curr.id,
                amount: 50,
                creditorId: null,
                reason: t.inJail,
              },
            };
          }

          const updatedPlayers = prev.players.map((p, i) =>
            i === pIdx ? { ...p, jailTurns: nextTurns } : p
          );
          return {
            ...prev,
            players: updatedPlayers,
            phase: 'TURN_END',
            hasRolledThisTurn: true,
            logs: [makeLog(`${curr.name} (${t.inJail} ${nextTurns}/3)`, 'info'), ...prev.logs].slice(0, 40),
          };
        }

        // Normal board roll
        const nextDoubles = isDouble ? prev.doublesCount + 1 : 0;
        if (nextDoubles >= 3) {
          sound.jail();
          laughterPlayer.playCategory('jail');
          const jailedPlayers = prev.players.map((p, i) =>
            i === pIdx ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
          );
          window.setTimeout(() => {
            triggerLandingEncounterIfEligible();
          }, 180);
          return {
            ...prev,
            players: jailedPlayers,
            doublesCount: 0,
            phase: 'TURN_END',
            hasRolledThisTurn: true,
            logs: [makeLog(`${curr.name}: ${t.threeDoublesJail}`, 'alert'), ...prev.logs].slice(0, 40),
          };
        }

        const movingState: GameState = {
          ...prev,
          phase: 'MOVING',
          doublesCount: nextDoubles,
          logs: isDouble
            ? [makeLog(`${curr.name}: ${d1}+${d2} — ${t.doublesBonus}`, 'info'), ...prev.logs].slice(0, 40)
            : prev.logs,
        };
        window.setTimeout(() => animateMovement(movingState, total, total, isDouble), 80);
        return movingState;
      });
    }, 880);
  }, [animateMovement, emitMissionEvent, game, t, triggerLandingEncounterIfEligible]);

  const handlePayJailBail = useCallback(
    (allowDuringTurnEnd = false) => {
      if (!game) return;
      if (game.phase !== 'WAITING_ROLL' && !(allowDuringTurnEnd && game.phase === 'TURN_END')) return;
      const curr = game.players[game.currentPlayerIndex];
      if (!curr.inJail || curr.cash < 50) return;
      sound.coin();
      showCashToast(`-50 ${t.tnd}`, false);
      setGame((prev) => {
        if (!prev) return prev;
        const updated = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, inJail: false, jailTurns: 0, cash: p.cash - 50 } : p
        );
        return {
          ...prev,
          players: updated,
          lotteryPot: prev.lotteryPot + 50,
          logs: [makeLog(`${curr.name} — ${t.payBail}`, 'money'), ...prev.logs].slice(0, 40),
        };
      });
    },
    [game, showCashToast, t.payBail, t.tnd]
  );

  const handleUseJailCard = useCallback(
    (allowDuringTurnEnd = false) => {
      if (!game) return;
      if (game.phase !== 'WAITING_ROLL' && !(allowDuringTurnEnd && game.phase === 'TURN_END')) return;
      const curr = game.players[game.currentPlayerIndex];
      if (!curr.inJail || curr.getOutOfJailCards <= 0) return;
      sound.card();
      setGame((prev) => {
        if (!prev) return prev;
        const updated = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex
            ? { ...p, inJail: false, jailTurns: 0, getOutOfJailCards: p.getOutOfJailCards - 1 }
            : p
        );
        return {
          ...prev,
          players: updated,
          logs: [makeLog(`${curr.name} — ${t.useJailCard}`, 'info'), ...prev.logs].slice(0, 40),
        };
      });
    },
    [game, t.useJailCard]
  );

  // Interactive 3D Square World Encounter Handlers
  const grantEncounterBonus = useCallback(
    (playerId: string, rewardTnd: number, squareName: string) => {
      if (rewardTnd <= 0) return;
      sound.buy();
      spawnParticle(playerId, 'gold');
      showCashToast(`+${rewardTnd} ${t.tnd}`, true);
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash + rewardTnd } : p
          ),
          logs: [
            makeLog(`${squareName} (+${rewardTnd} ${t.tnd})`, 'money'),
            ...prev.logs,
          ].slice(0, 40),
        };
      });
    },
    [showCashToast, spawnParticle, t.tnd]
  );

  const handleEncounterTapProp = useCallback(() => {
    setActiveSquareEncounter((prev) => {
      if (!prev || prev.missionDone) return prev;
      const cfg = getSquareWorldConfig(prev.squareId);
      if (cfg.missionKind === 'collect_water') sound.waterSplash();
      else if (cfg.missionKind === 'pour_tea') sound.teaPour();
      else if (cfg.missionKind === 'load_crates') sound.crateThud();
      else if (cfg.missionKind === 'catch_taxi') sound.carHorn();
      else sound.coin();

      const nextStep = Math.min(prev.missionTarget, prev.missionStep + 1);
      const done = nextStep >= prev.missionTarget;
      if (done && prev.mode === 'landing') {
        const sqName = BOARD_SQUARES[prev.squareId].name[language];
        window.setTimeout(() => {
          grantEncounterBonus(prev.playerId, cfg.missionRewardTnd, sqName);
        }, 20);
      }
      return { ...prev, missionStep: nextStep, missionDone: done };
    });
  }, [grantEncounterBonus, language]);

  const handleEncounterAnswerRiddle = useCallback(
    (optionIndex: 0 | 1) => {
      setActiveSquareEncounter((prev) => {
        if (!prev || prev.riddleAnswered) return prev;
        const cfg = getSquareWorldConfig(prev.squareId);
        const isRight = cfg.riddle?.correctIndex === optionIndex;
        if (isRight) sound.oudFlourish();
        else sound.click();

        if (isRight && prev.mode === 'landing') {
          const sqName = BOARD_SQUARES[prev.squareId].name[language];
          window.setTimeout(() => {
            grantEncounterBonus(prev.playerId, cfg.missionRewardTnd, sqName);
          }, 20);
        }
        return {
          ...prev,
          riddleAnswered: true,
          missionStep: prev.missionTarget,
          missionDone: true,
        };
      });
    },
    [grantEncounterBonus, language]
  );

  const handleEncounterJailLocked = useCallback(() => {
    sound.jailDoorKeys();
    setActiveSquareEncounter((prev) => (prev ? { ...prev, lockedInCell: true } : prev));
  }, []);

  const handleEncounterPayBail = useCallback(() => {
    handlePayJailBail(true);
    setActiveSquareEncounter(null);
  }, [handlePayJailBail]);

  const handleEncounterUseJailCard = useCallback(() => {
    handleUseJailCard(true);
    setActiveSquareEncounter(null);
  }, [handleUseJailCard]);

  const handleCloseEncounter = useCallback(() => {
    setActiveSquareEncounter(null);
  }, []);

  const handleBuyCurrentProperty = useCallback(() => {
    if (!game || game.phase !== 'BUY_DECISION') return;
    const pIdx = game.currentPlayerIndex;
    const player = game.players[pIdx];
    const sq = BOARD_SQUARES[player.position];
    const price = sq.price ?? 0;
    if (player.cash < price) return;

    sound.buy();
    laughterPlayer.playCategory('buy');
    triggerReaction(player, 'buy', 'happy', 'victory', 2400);
    spawnParticle(player.id, 'gold');
    showCashToast(`-${price} ${t.tnd}`, false);
    emitMissionEvent('buy_property', player);
    setGame((prev) => {
      if (!prev) return prev;
      const updatedPlayers = prev.players.map((p, i) =>
        i === pIdx ? { ...p, cash: p.cash - price } : p
      );
      const updatedProps = {
        ...prev.properties,
        [sq.id]: { ownerId: player.id, buildings: 0, mortgaged: false },
      };
      const canRollAgain = !prev.hasRolledThisTurn;
      return {
        ...prev,
        players: updatedPlayers,
        properties: updatedProps,
        phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
        logs: [
          makeLog(`${player.name} ${t.boughtFor} ${sq.name[language]} (${price} ${t.tnd})`, 'property'),
          ...prev.logs,
        ].slice(0, 40),
      };
    });
  }, [emitMissionEvent, game, language, showCashToast, spawnParticle, t.boughtFor, t.tnd, triggerReaction]);

  const handleStartAuction = useCallback(() => {
    if (!game || game.phase !== 'BUY_DECISION') return;
    const player = game.players[game.currentPlayerIndex];
    const activeIds = game.players.filter((p) => !p.bankrupt).map((p) => p.id);
    if (activeIds.length === 0) return;

    sound.click();
    const auction: AuctionState = {
      squareId: player.position,
      highestBid: 10,
      highestBidderId: null,
      activeBidderIds: activeIds,
      currentBidderIndex: 0,
    };
    setGame((prev) => (prev ? { ...prev, phase: 'AUCTION', auction } : prev));
  }, [game]);

  const resolveAuctionWinner = useCallback(
    (state: GameState, auction: AuctionState): GameState => {
      const sq = BOARD_SQUARES[auction.squareId];
      const canRollAgain = !state.hasRolledThisTurn;

      if (!auction.highestBidderId) {
        return {
          ...state,
          auction: null,
          phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
        };
      }
      sound.buy();
      laughterPlayer.playCategory('buy');
      const winner = state.players.find((p) => p.id === auction.highestBidderId);
      const updatedPlayers = state.players.map((p) =>
        p.id === auction.highestBidderId ? { ...p, cash: p.cash - auction.highestBid } : p
      );
      const updatedProps = {
        ...state.properties,
        [sq.id]: { ownerId: auction.highestBidderId, buildings: 0, mortgaged: false },
      };
      return {
        ...state,
        players: updatedPlayers,
        properties: updatedProps,
        auction: null,
        phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
        logs: [
          makeLog(
            `${winner?.name ?? ''} ${t.boughtFor} ${sq.name[language]} (${auction.highestBid} ${t.tnd})`,
            'property'
          ),
          ...state.logs,
        ].slice(0, 40),
      };
    },
    [language, t.boughtFor, t.tnd]
  );

  const handleAuctionBid = useCallback(
    (amount: number) => {
      if (!game || game.phase !== 'AUCTION' || !game.auction) return;
      const auction = game.auction;
      const bidderId = auction.activeBidderIds[auction.currentBidderIndex];
      const bidder = game.players.find((p) => p.id === bidderId);
      if (!bidder || bidder.cash < amount || amount <= auction.highestBid) return;

      sound.click();
      setGame((prev) => {
        if (!prev || !prev.auction) return prev;
        const a = prev.auction;
        if (a.activeBidderIds.length === 1) {
          return resolveAuctionWinner(prev, {
            ...a,
            highestBid: amount,
            highestBidderId: bidderId,
          });
        }
        const nextIdx = (a.currentBidderIndex + 1) % a.activeBidderIds.length;
        return {
          ...prev,
          auction: {
            ...a,
            highestBid: amount,
            highestBidderId: bidderId,
            currentBidderIndex: nextIdx,
          },
        };
      });
    },
    [game, resolveAuctionWinner]
  );

  const handleAuctionPass = useCallback(() => {
    if (!game || game.phase !== 'AUCTION' || !game.auction) return;
    sound.click();
    setGame((prev) => {
      if (!prev || !prev.auction) return prev;
      const a = prev.auction;
      const remaining = a.activeBidderIds.filter((_, idx) => idx !== a.currentBidderIndex);
      if (remaining.length === 0) {
        return resolveAuctionWinner(prev, { ...a, activeBidderIds: [] });
      }
      if (remaining.length === 1 && a.highestBidderId === remaining[0]) {
        return resolveAuctionWinner(prev, { ...a, activeBidderIds: remaining });
      }
      const nextIdx = a.currentBidderIndex % remaining.length;
      return {
        ...prev,
        auction: { ...a, activeBidderIds: remaining, currentBidderIndex: nextIdx },
      };
    });
  }, [game, resolveAuctionWinner]);

  const handlePickLotteryTicket = useCallback((idx: number) => {
    sound.lottery();
    setGame((prev) => {
      if (!prev || !prev.activeCard || !prev.activeCard.lotteryOptions) return prev;
      const bonus = prev.activeCard.lotteryOptions[idx] ?? 50;
      const totalWon = prev.lotteryPot + bonus;
      return {
        ...prev,
        activeCard: {
          ...prev.activeCard,
          lotteryChosenIndex: idx,
          amountDelta: totalWon,
          description: `${t.youWon} ${totalWon} ${t.tnd}! (${prev.lotteryPot} + ${bonus})`,
        },
      };
    });
  }, [t.tnd, t.youWon]);

  const handleConfirmCardModal = useCallback(() => {
    if (!game || game.phase !== 'CARD_REVEAL' || !game.activeCard) return;
    const modal = game.activeCard;
    const pIdx = game.currentPlayerIndex;
    const player = game.players[pIdx];
    const canRollAgain = !game.hasRolledThisTurn;

    // Lottery resolution
    if (modal.deck === 'lottery') {
      const won = modal.amountDelta ?? game.lotteryPot;
      sound.coin();
      triggerReaction(player, 'win', 'excited', 'victory', 3200);
      spawnParticle(player.id, 'gold');
      showCashToast(`+${won} ${t.tnd}`, true);
      setGame((prev) => {
        if (!prev) return prev;
        const updatedPlayers = prev.players.map((p, i) =>
          i === pIdx ? { ...p, cash: p.cash + won } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          lotteryPot: 200,
          activeCard: null,
          phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
          logs: [makeLog(`${player.name} ${t.youWon} ${won} ${t.tnd}!`, 'lottery'), ...prev.logs].slice(0, 40),
        };
      });
      return;
    }

    const card: CardData | undefined = modal.card;
    if (!card) return;
    const eff = card.effect;

    setGame((prev) => {
      if (!prev) return prev;
      const curr = prev.players[pIdx];

      if (eff.kind === 'money') {
        if (eff.amount >= 0) {
          sound.coin();
          const updated = prev.players.map((p, i) =>
            i === pIdx ? { ...p, cash: p.cash + eff.amount } : p
          );
          return {
            ...prev,
            players: updated,
            activeCard: null,
            phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
            logs: [makeLog(`${curr.name}: +${eff.amount} ${t.tnd}`, 'money'), ...prev.logs].slice(0, 40),
          };
        }
        const cost = Math.abs(eff.amount);
        if (curr.cash >= cost) {
          sound.coin();
          const updated = prev.players.map((p, i) =>
            i === pIdx ? { ...p, cash: p.cash - cost } : p
          );
          return {
            ...prev,
            players: updated,
            lotteryPot: prev.lotteryPot + cost,
            activeCard: null,
            phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
            logs: [makeLog(`${curr.name}: -${cost} ${t.tnd}`, 'money'), ...prev.logs].slice(0, 40),
          };
        }
        return {
          ...prev,
          activeCard: null,
          phase: 'DEBT_RESOLUTION',
          hasRolledThisTurn: true,
          pendingDebt: { playerId: curr.id, amount: cost, creditorId: null, reason: card.title[language] },
        };
      }

      if (eff.kind === 'jailFree') {
        sound.card();
        const updated = prev.players.map((p, i) =>
          i === pIdx ? { ...p, getOutOfJailCards: p.getOutOfJailCards + 1 } : p
        );
        return {
          ...prev,
          players: updated,
          activeCard: null,
          phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
          logs: [makeLog(`${curr.name} +1 ${t.jailCards}`, 'info'), ...prev.logs].slice(0, 40),
        };
      }

      if (eff.kind === 'jail') {
        sound.jail();
        laughterPlayer.playCategory('jail');
        const updated = prev.players.map((p, i) =>
          i === pIdx ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
        );
        window.setTimeout(() => {
          triggerLandingEncounterIfEligible();
        }, 180);
        return {
          ...prev,
          players: updated,
          doublesCount: 0,
          hasRolledThisTurn: true,
          activeCard: null,
          phase: 'TURN_END',
          logs: [makeLog(`${curr.name} → ${BOARD_SQUARES[10].name[language]}`, 'alert'), ...prev.logs].slice(0, 40),
        };
      }

      if (eff.kind === 'collectFromPlayers') {
        sound.coin();
        let collected = 0;
        const updated = prev.players.map((p) => {
          if (p.bankrupt || p.id === curr.id) return p;
          const give = Math.min(p.cash, eff.amount);
          collected += give;
          return { ...p, cash: p.cash - give };
        });
        const finalPlayers = updated.map((p, i) =>
          i === pIdx ? { ...p, cash: p.cash + collected } : p
        );
        return {
          ...prev,
          players: finalPlayers,
          activeCard: null,
          phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
          logs: [makeLog(`${curr.name}: +${collected} ${t.tnd}`, 'money'), ...prev.logs].slice(0, 40),
        };
      }

      if (eff.kind === 'repairs') {
        let totalCost = 0;
        Object.values(prev.properties).forEach((pr) => {
          if (pr.ownerId === curr.id) {
            if (pr.buildings === 5) totalCost += eff.hotelCost;
            else totalCost += pr.buildings * eff.shopCost;
          }
        });
        if (curr.cash >= totalCost) {
          sound.coin();
          const updated = prev.players.map((p, i) =>
            i === pIdx ? { ...p, cash: p.cash - totalCost } : p
          );
          return {
            ...prev,
            players: updated,
            lotteryPot: prev.lotteryPot + totalCost,
            activeCard: null,
            phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END',
            logs: [makeLog(`${curr.name}: -${totalCost} ${t.tnd}`, 'money'), ...prev.logs].slice(0, 40),
          };
        }
        return {
          ...prev,
          activeCard: null,
          phase: 'DEBT_RESOLUTION',
          hasRolledThisTurn: true,
          pendingDebt: { playerId: curr.id, amount: totalCost, creditorId: null, reason: card.title[language] },
        };
      }

      if (eff.kind === 'move' || eff.kind === 'moveBack' || eff.kind === 'nearestTransport') {
        let target = curr.position;
        let collectGo = false;
        if (eff.kind === 'move') {
          target = eff.target;
          collectGo = Boolean(eff.collectGo && target < curr.position);
        } else if (eff.kind === 'moveBack') {
          target = (curr.position - eff.steps + 40) % 40;
        } else {
          const transports = [5, 15, 25, 35];
          const found = transports.find((pos) => pos > curr.position);
          target = found ?? 5;
          if (!found) collectGo = true;
        }
        if (collectGo) sound.coin();
        const updated = prev.players.map((p, i) =>
          i === pIdx ? { ...p, position: target, cash: collectGo ? p.cash + 200 : p.cash } : p
        );
        const movedState: GameState = {
          ...prev,
          players: updated,
          activeCard: null,
        };
        const landedState = finishLandingStep(
          movedState,
          curr.id,
          prev.dice[0] + prev.dice[1],
          !prev.hasRolledThisTurn
        );
        window.setTimeout(() => {
          triggerLandingEncounterIfEligible();
        }, 180);
        return landedState;
      }

      return { ...prev, activeCard: null, phase: canRollAgain ? 'WAITING_ROLL' : 'TURN_END' };
    });
  }, [finishLandingStep, game, language, showCashToast, spawnParticle, t, triggerLandingEncounterIfEligible, triggerReaction]);

  // Property management handlers
  const handleBuild = useCallback(
    (squareId: number) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      if (!canBuildOnSquare(sq, curr, game.properties) || !sq.houseCost) return;
      sound.build();
      spawnParticle(curr.id, 'gold');
      showCashToast(`-${sq.houseCost} ${t.tnd}`, false);
      emitMissionEvent('build_shop', curr);
      setGame((prev) => {
        if (!prev) return prev;
        const prop = prev.properties[squareId];
        const updatedPlayers = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, cash: p.cash - sq.houseCost! } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          properties: {
            ...prev.properties,
            [squareId]: { ...prop, buildings: prop.buildings + 1 },
          },
          logs: [makeLog(`${curr.name} ${t.builtOn} ${sq.name[language]}`, 'property'), ...prev.logs].slice(0, 40),
        };
      });
    },
    [emitMissionEvent, game, language, showCashToast, spawnParticle, t.builtOn, t.tnd]
  );

  const handleSellBuilding = useCallback(
    (squareId: number) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      if (!canSellBuildingOnSquare(sq, curr.id, game.properties) || !sq.houseCost) return;
      const refund = Math.floor(sq.houseCost / 2);
      sound.coin();
      setGame((prev) => {
        if (!prev) return prev;
        const prop = prev.properties[squareId];
        const updatedPlayers = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, cash: p.cash + refund } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          properties: {
            ...prev.properties,
            [squareId]: { ...prop, buildings: prop.buildings - 1 },
          },
        };
      });
    },
    [game]
  );

  const handleMortgage = useCallback(
    (squareId: number) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      if (!canMortgageSquare(sq, curr.id, game.properties) || !sq.mortgage) return;
      sound.coin();
      setGame((prev) => {
        if (!prev) return prev;
        const prop = prev.properties[squareId];
        const updatedPlayers = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, cash: p.cash + sq.mortgage! } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          properties: { ...prev.properties, [squareId]: { ...prop, mortgaged: true } },
        };
      });
    },
    [game]
  );

  const handleUnmortgage = useCallback(
    (squareId: number) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      const prop = game.properties[squareId];
      const cost = sq.mortgage ? Math.ceil(sq.mortgage * 1.1) : 0;
      if (!prop?.mortgaged || prop.ownerId !== curr.id || curr.cash < cost) return;
      sound.buy();
      setGame((prev) => {
        if (!prev) return prev;
        const updatedPlayers = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, cash: p.cash - cost } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          properties: { ...prev.properties, [squareId]: { ...prop, mortgaged: false } },
        };
      });
    },
    [game]
  );

  const handleSellLandToBank = useCallback(
    (squareId: number) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      const prop = game.properties[squareId];
      if (!prop || prop.ownerId !== curr.id || prop.mortgaged || prop.buildings > 0 || !sq.price) return;
      const salePrice = Math.floor(sq.price * 0.7);
      sound.coin();
      setGame((prev) => {
        if (!prev) return prev;
        const updatedPlayers = prev.players.map((p, i) =>
          i === prev.currentPlayerIndex ? { ...p, cash: p.cash + salePrice } : p
        );
        return {
          ...prev,
          players: updatedPlayers,
          properties: { ...prev.properties, [squareId]: { ownerId: null, buildings: 0, mortgaged: false } },
          logs: [makeLog(`${curr.name} ${t.sellFor} ${salePrice} ${t.tnd} (${sq.name[language]})`, 'money'), ...prev.logs].slice(0, 40),
        };
      });
      setInspectSquareId(null);
    },
    [game, language, t.sellFor, t.tnd]
  );

  const handleSelectBusiness = useCallback(
    (squareId: number, businessType: BusinessType) => {
      if (!game) return;
      const sq = BOARD_SQUARES[squareId];
      const curr = game.players[game.currentPlayerIndex];
      const prop = game.properties[squareId];
      const meta = BUSINESS_META[businessType];
      if (!prop || prop.ownerId !== curr.id || prop.mortgaged || !meta) return;
      if ((prop.businessType || 'standard') === businessType) return;
      if (curr.cash < meta.cost) return;

      sound.buy();
      spawnParticle(curr.id, 'gold');
      if (meta.cost > 0) showCashToast(`-${meta.cost} ${t.tnd}`, false);
      emitMissionEvent('business_upgrade', curr);

      setGame((prev) => {
        if (!prev) return prev;
        const p = prev.properties[squareId];
        if (!p) return prev;
        return {
          ...prev,
          players: prev.players.map((pl, idx) =>
            idx === prev.currentPlayerIndex ? { ...pl, cash: pl.cash - meta.cost } : pl
          ),
          properties: {
            ...prev.properties,
            [squareId]: { ...p, businessType },
          },
          logs: [
            makeLog(
              `${curr.name}: ${meta.label[language]} → ${sq.name[language]}`,
              'property'
            ),
            ...prev.logs,
          ].slice(0, 40),
        };
      });
    },
    [emitMissionEvent, game, language, showCashToast, spawnParticle, t.tnd]
  );

  const handleExecuteTrade = useCallback(
    (
      partnerId: string,
      offerPropertyIds: number[],
      requestPropertyIds: number[],
      offerCash: number,
      requestCash: number
    ) => {
      if (!game) return;
      const curr = game.players[game.currentPlayerIndex];
      const partner = game.players.find((p) => p.id === partnerId);
      if (!partner || curr.cash < offerCash || partner.cash < requestCash) return;

      sound.buy();
      setGame((prev) => {
        if (!prev) return prev;
        const nextProps = { ...prev.properties };
        offerPropertyIds.forEach((id) => {
          if (nextProps[id]?.ownerId === curr.id) {
            nextProps[id] = { ...nextProps[id], ownerId: partner.id };
          }
        });
        requestPropertyIds.forEach((id) => {
          if (nextProps[id]?.ownerId === partner.id) {
            nextProps[id] = { ...nextProps[id], ownerId: curr.id };
          }
        });
        const nextPlayers = prev.players.map((p) => {
          if (p.id === curr.id) return { ...p, cash: p.cash - offerCash + requestCash };
          if (p.id === partner.id) return { ...p, cash: p.cash + offerCash - requestCash };
          return p;
        });
        return {
          ...prev,
          players: nextPlayers,
          properties: nextProps,
          logs: [makeLog(`${curr.name} ⇄ ${partner.name}`, 'property'), ...prev.logs].slice(0, 40),
        };
      });
    },
    [game]
  );

  const handlePayDebt = useCallback(() => {
    if (!game || game.phase !== 'DEBT_RESOLUTION' || !game.pendingDebt) return;
    const debt = game.pendingDebt;
    const debtor = game.players.find((p) => p.id === debt.playerId);
    if (!debtor || debtor.cash < debt.amount) return;

    sound.coin();
    setGame((prev) => {
      if (!prev || !prev.pendingDebt) return prev;
      const d = prev.pendingDebt;
      const updatedPlayers = prev.players.map((p) => {
        if (p.id === d.playerId) return { ...p, cash: p.cash - d.amount };
        if (d.creditorId && p.id === d.creditorId) return { ...p, cash: p.cash + d.amount };
        return p;
      });
      return {
        ...prev,
        players: updatedPlayers,
        lotteryPot: d.creditorId ? prev.lotteryPot : prev.lotteryPot + d.amount,
        pendingDebt: null,
        phase: 'TURN_END',
        logs: [makeLog(`${debtor.name} — ${d.amount} ${t.tnd}`, 'money'), ...prev.logs].slice(0, 40),
      };
    });
  }, [game, t.tnd]);

  const handleBankruptcy = useCallback(() => {
    if (!game || game.phase !== 'DEBT_RESOLUTION' || !game.pendingDebt) return;
    const debt = game.pendingDebt;
    const debtor = game.players.find((p) => p.id === debt.playerId);
    if (!debtor) return;

    sound.grumble();
    laughterPlayer.playCategory('loss');
    spawnParticle(debtor.id, 'alert');
    if (comedicEnabledRef.current) {
      setReactionBubble({
        id: Date.now(),
        playerId: debtor.id,
        text:
          language === 'ar'
            ? 'يا حسرة! طارت الفلوس 😭💸'
            : language === 'fr'
            ? 'Ya Hasra ! Ruiné 😭💸'
            : 'Ya Hasra! Bankrupt! 😭💸',
        mood: 'grumpy',
      });
      setActiveAnimOverrides((prev) => ({
        ...prev,
        [debtor.id]: { state: 'bankrupt_shock', until: Date.now() + 3500 },
      }));
      window.setTimeout(() => setReactionBubble(null), 3400);
    }
    setGame((prev) => {
      if (!prev || !prev.pendingDebt) return prev;
      const d = prev.pendingDebt;
      const remainingCash = debtor.cash;
      const nextProps = { ...prev.properties };
      Object.keys(nextProps).forEach((k) => {
        const sqId = Number(k);
        if (nextProps[sqId].ownerId === debtor.id) {
          nextProps[sqId] = d.creditorId
            ? { ...nextProps[sqId], ownerId: d.creditorId, buildings: 0 }
            : { ownerId: null, buildings: 0, mortgaged: false };
        }
      });
      const updatedPlayers = prev.players.map((p) => {
        if (p.id === debtor.id) return { ...p, cash: 0, bankrupt: true };
        if (d.creditorId && p.id === d.creditorId) return { ...p, cash: p.cash + remainingCash };
        return p;
      });
      const nextState: GameState = {
        ...prev,
        players: updatedPlayers,
        properties: nextProps,
        pendingDebt: null,
        logs: [makeLog(`${debtor.name} — ${t.bankruptLabel}`, 'alert'), ...prev.logs].slice(0, 40),
      };
      const checked = checkWinner(nextState);
      if (checked.phase === 'GAME_OVER') return checked;
      return advanceTurn(checked);
    });
  }, [advanceTurn, checkWinner, game, spawnParticle, t.bankruptLabel]);

  const handleClaimActivityReward = useCallback(
    (payload: ActivityRewardPayload) => {
      sound.oudFlourish();
      setActivityStats((prev) => {
        const next: ActivityProgressStats = {
          activitiesPlayed: prev.activitiesPlayed + 1,
          totalActivityDinars: prev.totalActivityDinars + payload.tndEarned,
          footballGoals: prev.footballGoals + (payload.goalsScored ?? 0),
          fishCaught: prev.fishCaught + (payload.fishCaught ?? 0),
          treasuresFound: prev.treasuresFound + (payload.treasuresFound ?? 0),
          triviaCorrect: prev.triviaCorrect + (payload.triviaCorrect ?? 0),
          bestCamelScore: Math.max(prev.bestCamelScore, payload.camelScore ?? 0),
          bestDriveScore: Math.max(prev.bestDriveScore, payload.driveScore ?? 0),
        };
        saveActivityStats(next);
        return next;
      });

      emitMissionEvent('minigame_win');

      if (game) {
        const targetId =
          onlineRoom && mySeatPlayerId
            ? mySeatPlayerId
            : game.players.find((p) => !p.isAI)?.id || game.players[game.currentPlayerIndex].id;
        spawnParticle(targetId, 'gold');
        showCashToast(`+${payload.tndEarned} ${t.tnd}`, true);
        setGame((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            players: prev.players.map((p) =>
              p.id === targetId ? { ...p, cash: p.cash + payload.tndEarned } : p
            ),
            logs: [
              makeLog(`${payload.summary} (+${payload.tndEarned} ${t.tnd})`, 'lottery'),
              ...prev.logs,
            ].slice(0, 40),
          };
        });
      }

      if (onlineRoom) {
        if (payload.goalsScored && payload.goalsScored > 0) {
          mpClientRef.current?.reportCoopProgress('goals', payload.goalsScored);
        }
        if (payload.tndEarned > 0) {
          mpClientRef.current?.reportCoopProgress('dinars', payload.tndEarned);
        }
        mpClientRef.current?.reportCoopProgress('activities', 1);
        mpClientRef.current?.announceRoomActivity(payload.summary);
      } else {
        setLocalCoopMission((prev) => {
          const add =
            prev.kind === 'dinars'
              ? payload.tndEarned
              : prev.kind === 'goals'
              ? payload.goalsScored ?? 0
              : 1;
          if (add <= 0) return prev;
          const nextProg = Math.min(prev.target, prev.progress + add);
          if (nextProg >= prev.target) {
            const nextIdx = localCoopIndex + 1;
            setLocalCoopIndex(nextIdx);
            return createInitialCoopMission(nextIdx);
          }
          return { ...prev, progress: nextProg };
        });
      }
    },
    [emitMissionEvent, game, localCoopIndex, mySeatPlayerId, onlineRoom, showCashToast, spawnParticle, t.tnd]
  );

  const handleResolveRandomEvent = useCallback(
    (payload: { tndDelta: number; coinsDelta: number; diamondsDelta: number }) => {
      const evt = activeRandomEvent;
      setActiveRandomEvent(null);
      if (!game) return;

      const curr = game.players[game.currentPlayerIndex];
      let bonusTnd = 0;
      if (evt?.bonusPerBusiness && curr) {
        const matchCount = Object.values(game.properties).filter(
          (pr) => pr.ownerId === curr.id && pr.businessType === evt.bonusPerBusiness
        ).length;
        bonusTnd = matchCount * 35;
      }
      const totalTndDelta = payload.tndDelta + bonusTnd;

      if (curr && totalTndDelta !== 0) {
        if (totalTndDelta > 0) {
          sound.win();
          spawnParticle(curr.id, 'gold');
          showCashToast(`+${totalTndDelta} ${t.tnd}`, true);
        } else {
          sound.grumble();
          spawnParticle(curr.id, 'alert');
          showCashToast(`${totalTndDelta} ${t.tnd}`, false);
        }
      }

      setGame((prev) => {
        if (!prev) return prev;
        const acting = prev.players[prev.currentPlayerIndex];
        const nextPlayers =
          acting && totalTndDelta !== 0
            ? prev.players.map((p) =>
                p.id === acting.id
                  ? { ...p, cash: Math.max(0, p.cash + totalTndDelta) }
                  : p
              )
            : prev.players;
        const eventLog = evt
          ? [
              makeLog(
                `${evt.title[language]} (${totalTndDelta >= 0 ? `+${totalTndDelta}` : totalTndDelta} ${t.tnd})`,
                totalTndDelta >= 0 ? 'lottery' : 'alert'
              ),
              ...prev.logs,
            ].slice(0, 40)
          : prev.logs;
        return advanceTurn({
          ...prev,
          players: nextPlayers,
          logs: eventLog,
        });
      });
    },
    [activeRandomEvent, advanceTurn, game, language, showCashToast, spawnParticle, t.tnd]
  );

  const handleEndTurn = useCallback(() => {
    if (!game || game.phase !== 'TURN_END') return;
    setActiveSquareEncounter(null);

    const curr = game.players[game.currentPlayerIndex];
    const isActingHuman = curr && !curr.isAI && (!onlineRoom || curr.id === mySeatPlayerId);
    if (isActingHuman && !activeRandomEvent && Math.random() < 0.34) {
      setActiveRandomEvent(drawTunisianRandomEvent(game.turnNumber));
      return;
    }

    setGame((prev) => (prev ? advanceTurn(prev) : prev));
  }, [activeRandomEvent, advanceTurn, game, mySeatPlayerId, onlineRoom]);

  // Smart AI Turn Orchestrator (Host-only in Online Rooms)
  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER' || game.phase === 'MENU') return;
    if (onlineRoom && myClientId !== onlineRoom.hostClientId) return;

    // Auction AI handling (any AI bidder whose turn it is to bid)
    if (game.phase === 'AUCTION' && game.auction) {
      const bidderId = game.auction.activeBidderIds[game.auction.currentBidderIndex];
      const bidder = game.players.find((p) => p.id === bidderId);
      if (bidder?.isAI) {
        const timer = window.setTimeout(() => {
          const sq = BOARD_SQUARES[game.auction!.squareId];
          const maxBid = getAIMaxBid(bidder, sq, game.properties);
          const nextBid = game.auction!.highestBid + 10;
          if (game.auction!.highestBidderId !== bidder.id && nextBid <= maxBid && bidder.cash >= nextBid) {
            handleAuctionBid(nextBid);
          } else {
            handleAuctionPass();
          }
        }, 550);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const curr = game.players[game.currentPlayerIndex];
    if (!curr || !curr.isAI) return;

    if (game.phase === 'WAITING_ROLL') {
      const timer = window.setTimeout(() => {
        if (curr.inJail) {
          if (curr.getOutOfJailCards > 0) {
            handleUseJailCard();
            return;
          }
          if (shouldAIPayJailBail(curr, game.properties)) {
            handlePayJailBail();
            return;
          }
        }
        const buildTarget = pickAIBuildTarget(curr, game.properties);
        if (buildTarget) {
          handleBuild(buildTarget.id);
          return;
        }
        handleRollDice();
      }, 620);
      return () => window.clearTimeout(timer);
    }

    if (game.phase === 'BUY_DECISION') {
      const timer = window.setTimeout(() => {
        const sq = BOARD_SQUARES[curr.position];
        if (shouldAIBuyProperty(curr, sq, game.properties)) {
          handleBuyCurrentProperty();
        } else {
          handleStartAuction();
        }
      }, 650);
      return () => window.clearTimeout(timer);
    }

    if (game.phase === 'CARD_REVEAL' && game.activeCard) {
      const timer = window.setTimeout(() => {
        if (game.activeCard?.deck === 'lottery' && game.activeCard.lotteryChosenIndex === undefined) {
          handlePickLotteryTicket(Math.floor(Math.random() * 3));
        } else {
          handleConfirmCardModal();
        }
      }, 900);
      return () => window.clearTimeout(timer);
    }

    if (game.phase === 'DEBT_RESOLUTION' && game.pendingDebt) {
      const timer = window.setTimeout(() => {
        if (curr.cash >= game.pendingDebt!.amount) {
          handlePayDebt();
          return;
        }
        const maxPossible = getLiquidableValue(curr, game.properties);
        if (maxPossible < game.pendingDebt!.amount) {
          handleBankruptcy();
          return;
        }
        const action = findAILiquidationAction(curr, game.properties);
        if (!action) {
          handleBankruptcy();
          return;
        }
        if (action.type === 'sellBuilding') handleSellBuilding(action.squareId);
        else handleMortgage(action.squareId);
      }, 550);
      return () => window.clearTimeout(timer);
    }

    if (game.phase === 'TURN_END') {
      const timer = window.setTimeout(() => {
        const buildTarget = pickAIBuildTarget(curr, game.properties);
        if (buildTarget) {
          handleBuild(buildTarget.id);
          return;
        }
        handleEndTurn();
      }, 520);
      return () => window.clearTimeout(timer);
    }
  }, [
    game,
    handleAuctionBid,
    handleAuctionPass,
    handleBankruptcy,
    handleBuild,
    handleBuyCurrentProperty,
    handleConfirmCardModal,
    handleEndTurn,
    handleMortgage,
    handlePayDebt,
    handlePayJailBail,
    handlePickLotteryTicket,
    handleRollDice,
    handleSellBuilding,
    handleStartAuction,
    handleUseJailCard,
    myClientId,
    onlineRoom,
  ]);

  const dir = language === 'ar' ? 'rtl' : 'ltr';

  if (!game) {
    return (
      <div dir={dir}>
        <MainMenu
          language={language}
          muted={muted}
          savedGame={savedGame}
          profiles={profiles}
          progression={progression}
          initialRoomCode={initialRoomCode}
          onlineRoom={onlineRoom}
          publicRooms={publicRooms}
          onlineStats={onlineStats}
          onlineCountry={progression?.country || 'TN'}
          isSearchingMatch={isSearchingMatch}
          pendingSocialCount={
            (socialState?.incomingGifts.filter((g) => !g.claimed).length || 0) +
            (socialState?.incomingChallenges.filter((c) => c.status === 'pending').length || 0)
          }
          onChangeCountry={(country) => handleUpdateAccount({ country })}
          myClientId={myClientId}
          wsConnected={wsConnected}
          roomError={roomError}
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
          onChangeLanguage={setLanguage}
          onToggleMute={handleToggleMute}
          onContinueGame={continueSavedGame}
          onStartNewGame={startNewGame}
          onOpenProfiles={() => setShowProfiles(true)}
          onOpenRewards={handleOpenRewards}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onQuickMatch={handleQuickMatch}
          onRefreshPublicRooms={handleRefreshPublicRooms}
          onUpdateOnlineLobby={handleUpdateOnlineLobby}
          onLeaveOnlineRoom={handleLeaveOnlineRoom}
          onStartOnlineGame={() => handleStartOnlineGame(false)}
          onSendChat={handleSendChat}
          onSendPrivateMessage={handleSendPrivateMessage}
          privateMessages={privateMessages}
          pushToTalk={pushToTalk}
          pttHeld={pttHeld}
          mutedPeerIds={mutedPeerIds}
          blockedPeerIds={blockedPeerIds}
          onTogglePushToTalk={handleTogglePushToTalk}
          onSetPttHeld={handleSetPttHeld}
          onTogglePeerMute={handleTogglePeerMute}
          onTogglePeerBlock={handleTogglePeerBlock}
          onReportPeer={(peer, reason) =>
            handleReportPlayer(peer.playerId || peer.clientId, peer.name, reason, onlineRoom?.code)
          }
          onToggleMic={handleToggleMic}
          onToggleMuteMic={handleToggleMuteMic}
          onChangeVoiceVolume={handleChangeVoiceVolume}
          onToggleSpeakerMute={handleToggleSpeakerMute}
          onSelectAudioOutput={handleSelectAudioOutput}
          onOpenMicSetup={handleOpenMicSetup}
          onUnlockAudio={handleUnlockVoiceAudio}
          onOpenActivities={() => setActivitiesOpen(true)}
          onOpenMiniGames={() => setMiniGamesOpen(true)}
          onOpenCafeLounge={() => setCafeLoungeOpen(true)}
          onOpenWelcome={() => setWelcomeOpen(true)}
          onOpenTournaments={() => setTournamentsOpen(true)}
          onOpenFriendsChat={() => setFriendsChatOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          musicPlaying={musicPlaying}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          sfxMuted={sfxMuted}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={setMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleSfxMute={handleToggleSfxMute}
        />
        <ProfilesModal
          open={showProfiles}
          profiles={profiles}
          language={language}
          progression={progression}
          socialState={socialState}
          onClose={() => setShowProfiles(false)}
          onCreateProfile={handleCreateProfile}
          onDeleteProfile={handleDeleteProfile}
          onUpdateAccount={handleUpdateAccount}
          onAddFriend={handleAddFriend}
          onOpenSocialHub={() => setFriendsChatOpen(true)}
        />
        <Suspense fallback={null}>
          {rewardsOpen && (
            <RewardsHubModal
              open={rewardsOpen}
              initialTab={rewardsTab}
              language={language}
              progression={progression}
              leaderboard={leaderboard}
              onClose={() => setRewardsOpen(false)}
              onClaimDailyLogin={handleClaimDailyLogin}
              onClaimMission={handleClaimMission}
              onClaimAchievement={handleClaimAchievement}
              onClaimSeasonTier={handleClaimSeasonTier}
              onSpinWheel={handleSpinWheel}
              onOpenMysteryBox={handleOpenMysteryBox}
              onBuyOrEquipSkin={handleBuyOrEquipSkin}
              onClaimWeeklyMission={handleClaimWeeklyMission}
              onBuyOrEquipCosmetic={handleBuyOrEquipCosmetic}
              onSelectTitle={(titleId) => handleUpdateAccount({ equippedTitle: titleId })}
            />
          )}
          {tournamentsOpen && (
            <TournamentsModal
              open={tournamentsOpen}
              language={language}
              progression={progression}
              leaderboard={leaderboard}
              onClose={() => setTournamentsOpen(false)}
              onStartLocalDuel={() => {
                setTournamentsOpen(false);
                startNewGame([
                  {
                    name: profiles[0]?.name || 'Hannibal Barca',
                    token: profiles[0]?.preferredToken || 'carthage',
                    isAI: false,
                    aiDifficulty: 'strategist',
                    profileId: profiles[0]?.id,
                  },
                  {
                    name: 'Bey of Carthage (AI)',
                    token: 'falcon',
                    isAI: true,
                    aiDifficulty: 'tycoon',
                  },
                ]);
              }}
              onStartOnlineDuel={() => {
                setTournamentsOpen(false);
                handleQuickMatch({
                  name: profiles[0]?.name || 'Hannibal',
                  token: profiles[0]?.preferredToken || 'carthage',
                  maxPlayers: 2,
                });
              }}
              onRecordCupWin={handleRecordTournamentWin}
            />
          )}
          {friendsChatOpen && (
            <FriendsChatModal
              open={friendsChatOpen}
              language={language}
              progression={progression}
              socialState={socialState}
              onlineRoom={onlineRoom}
              myClientId={myClientId}
              privateMessages={privateMessages}
              mutedPeerIds={mutedPeerIds}
              blockedPeerIds={blockedPeerIds}
              onClose={() => setFriendsChatOpen(false)}
              onSendRoomChat={handleSendChat}
              onSendPrivateMessage={handleSendPrivateMessage}
              onTogglePeerMute={handleTogglePeerMute}
              onTogglePeerBlock={handleTogglePeerBlock}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
              onToggleFriendBlock={handleToggleFriendBlock}
              onSendGift={handleSendGift}
              onClaimGift={handleClaimGift}
              onSendChallenge={handleSendChallenge}
              onRespondChallenge={handleRespondChallenge}
              onReportPlayer={handleReportPlayer}
              onOpenOnlineLobby={() => {
                setFriendsChatOpen(false);
                handleQuickMatch({
                  name: profiles[0]?.name || 'Hannibal',
                  token: profiles[0]?.preferredToken || 'carthage',
                  maxPlayers: 4,
                });
              }}
            />
          )}
          {activitiesOpen && (
            <TunisianActivitiesModal
              open={activitiesOpen}
              language={language}
              muted={muted}
              sfxVolume={sfxVolume}
              inMatch={false}
              playerName={profiles[0]?.name || 'Hannibal'}
              stats={activityStats}
              coopMission={onlineRoom?.coopMission ?? localCoopMission}
              initialActivity={activeActivityTab}
              onClose={() => setActivitiesOpen(false)}
              onClaimReward={handleClaimActivityReward}
            />
          )}
          {miniGamesOpen && (
            <MiniGamesHubModal
              open={miniGamesOpen}
              language={language}
              playerName={profiles[0]?.name || 'Hannibal'}
              stats={activityStats}
              onlineRoom={onlineRoom}
              myClientId={myClientId}
              remoteSync={latestMiniGameSync}
              leaderboard={leaderboard?.entries || []}
              onBroadcastSync={handleBroadcastMiniGameSync}
              onRecordWin={handleRecordMiniGameWin}
              onClose={() => setMiniGamesOpen(false)}
            />
          )}
          {cafeLoungeOpen && (
            <TunisianCafeLoungeModal
              open={cafeLoungeOpen}
              language={language}
              playerName={profiles[0]?.name || 'Hannibal'}
              playerToken={profiles[0]?.preferredToken || 'carthage'}
              onlineRoom={onlineRoom}
              myClientId={myClientId}
              muted={muted}
              onSendChat={handleSendChat}
              onOpenMiniGames={() => {
                setCafeLoungeOpen(false);
                setMiniGamesOpen(true);
              }}
              onClose={() => setCafeLoungeOpen(false)}
            />
          )}
        </Suspense>
        <SettingsModal
          open={settingsOpen}
          language={language}
          muted={muted}
          musicPlaying={musicPlaying}
          musicVolume={musicVolume}
          voiceVolume={voiceVolume}
          sfxVolume={sfxVolume}
          sfxMuted={sfxMuted}
          pushToTalk={pushToTalk}
          graphicsQuality={graphicsQuality}
          weatherMode={weatherMode}
          timeOfDayMode={timeOfDayMode}
          comedicAnimationsEnabled={comedicAnimationsEnabled}
          onClose={() => setSettingsOpen(false)}
          onChangeLanguage={setLanguage}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onChangeMusicVolume={setMusicVolume}
          onChangeVoiceVolume={handleChangeVoiceVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleSfxMute={handleToggleSfxMute}
          onTogglePushToTalk={handleTogglePushToTalk}
          onToggleComedicAnimations={handleToggleComedicAnimations}
          onOpenMicSetup={() => {
            setSettingsOpen(false);
            handleOpenMicSetup();
          }}
          onChangeGraphicsQuality={setGraphicsQuality}
          onChangeWeatherMode={setWeatherMode}
          onChangeTimeOfDayMode={setTimeOfDayMode}
        />
        <MatchRewardsModal
          rewards={lastMatchRewards}
          won={lastMatchWon}
          language={language}
          onClose={() => setLastMatchRewards(null)}
        />
        <MicPermissionModal
          open={micModalOpen}
          language={language}
          permissionStatus={micPermission}
          errorCode={voiceErrorCode}
          micLevel={micLevel}
          micEnabled={micEnabled}
          onClose={() => {
            handleStopMicTest();
            setMicModalOpen(false);
          }}
          onRetryMic={handleRetryMic}
          onStartMicTest={handleStartMicTest}
          onStopMicTest={handleStopMicTest}
        />
        <WelcomeSplash
          open={welcomeOpen}
          language={language}
          muted={muted}
          onChangeLanguage={setLanguage}
          onToggleMute={handleToggleMute}
          onEnterGame={() => {
            backgroundMusic.unlock();
            laughterPlayer.unlock();
            setWelcomeOpen(false);
          }}
        />
      </div>
    );
  }

  const currentPlayer = game.players[game.currentPlayerIndex];
  const currentSquare = BOARD_SQUARES[currentPlayer.position];
  const currentProp = game.properties[currentSquare.id];
  const currentOwner = currentProp?.ownerId
    ? game.players.find((p) => p.id === currentProp.ownerId)
    : undefined;
  const inspectedSquare = inspectSquareId !== null ? BOARD_SQUARES[inspectSquareId] : null;
  const inspectedProp = inspectSquareId !== null ? game.properties[inspectSquareId] : undefined;
  const inspectedOwner = inspectedProp?.ownerId
    ? game.players.find((p) => p.id === inspectedProp.ownerId)
    : undefined;

  const peerBySeat = new Map((onlineRoom?.peers || []).map((p) => [p.seatPlayerId, p]));
  const currentPeer = peerBySeat.get(currentPlayer.id);
  const currentIsSpeaking = Boolean(
    currentPeer && currentPeer.speaking && currentPeer.micEnabled && !currentPeer.muted
  );

  const canHumanAct = !currentPlayer.isAI && (!onlineRoom || currentPlayer.id === mySeatPlayerId);
  const canManageNow =
    canHumanAct &&
    (game.phase === 'WAITING_ROLL' ||
      game.phase === 'TURN_END' ||
      game.phase === 'DEBT_RESOLUTION');

  const auctionBidderId =
    game.phase === 'AUCTION' && game.auction
      ? game.auction.activeBidderIds[game.auction.currentBidderIndex]
      : null;
  const canBidInAuction = !onlineRoom || auctionBidderId === mySeatPlayerId;

  const groupColor = currentSquare.group ? GROUP_COLORS[currentSquare.group] : null;
  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const activeEncounterConfig = activeSquareEncounter
    ? getSquareWorldConfig(activeSquareEncounter.squareId)
    : null;

  return (
    <div dir={dir} className="min-h-screen bg-[#FAF7F0] text-slate-900 flex flex-col pb-[70px] lg:pb-6">
      {/* Compact Mobile/Desktop Top Bar (<= 52px, no backdrop-blur over WebGL) */}
      <header className="sticky top-0 z-30 h-[52px] bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            sound.click();
            if (onlineRoom) handleLeaveOnlineRoom();
            setGame(null);
          }}
          className="min-h-[40px] px-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{onlineRoom ? t.leaveRoom : t.saveExit}</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <TokenAvatar token={currentPlayer.token} size="sm" language={language} active />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                {currentPlayer.name}
              </p>
              {currentIsSpeaking && (
                <Mic className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 tabular-nums">
              {t.turn} {game.turnNumber} · {currentPlayer.cash} {t.tnd}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.click();
              setActivitiesOpen(true);
            }}
            aria-label="Tunisia Activities"
            className="min-h-[40px] px-2.5 rounded-xl border border-emerald-700 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden md:inline">
              {language === 'ar'
                ? 'أنشطة تونس'
                : language === 'fr'
                ? 'Activités'
                : 'Activities'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.click();
              setMiniGamesOpen(true);
            }}
            aria-label="Ludo & Manqala"
            className="min-h-[40px] px-2.5 rounded-xl border border-rose-700 bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden xl:inline">
              {language === 'ar' ? 'ليدو ومنقلة' : 'Ludo & Manqala'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.click();
              setCafeLoungeOpen(true);
            }}
            aria-label="Tunisian Café"
            className="min-h-[40px] px-2.5 rounded-xl border border-[#164E9F] bg-[#164E9F] hover:bg-[#123d7e] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden xl:inline">
              {language === 'ar' ? 'القعدة' : 'Café'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenRewards('daily')}
            aria-label="Rewards"
            className="min-h-[40px] px-2 sm:px-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            <span className="tabular-nums hidden sm:inline">{progression?.coins ?? 0}</span>
            <Gem className="w-3 h-3 text-sky-600 hidden md:inline" />
            <Gift className="w-3.5 h-3.5 text-[#C8102E]" />
          </button>
          {onlineRoom && (
            <>
              <button
                type="button"
                onClick={() => {
                  const inviteUrl = `${window.location.origin}/?room=${onlineRoom.code}`;
                  navigator.clipboard?.writeText(inviteUrl).catch(() => {});
                  setCopiedInviteInMatch(true);
                  window.setTimeout(() => setCopiedInviteInMatch(false), 2000);
                }}
                aria-label="Invite Friends"
                className="min-h-[40px] px-2.5 rounded-xl border border-[#C58B2A]/60 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                {copiedInviteInMatch ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5 text-[#C58B2A]" />
                )}
                <span className="hidden lg:inline">
                  {copiedInviteInMatch
                    ? language === 'ar'
                      ? 'تم النسخ'
                      : language === 'fr'
                      ? 'Copié'
                      : 'Copied'
                    : onlineRoom.code}
                </span>
              </button>
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={micEnabled ? t.micOn : t.micOff}
                className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1 transition-all ${
                  micEnabled
                    ? micMuted
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : speaking
                      ? 'bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-300'
                      : 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-[#164E9F] text-white border-[#164E9F]'
                }`}
              >
                {micEnabled && !micMuted ? (
                  <Mic className="w-4 h-4" />
                ) : (
                  <MicOff className="w-4 h-4" />
                )}
                <span className="hidden md:inline">
                  {micEnabled ? (micMuted ? t.unmuteVoice : t.micOn) : t.micOff}
                </span>
              </button>
              {micEnabled && (
                <button
                  type="button"
                  onClick={handleToggleMuteMic}
                  aria-label={micMuted ? t.unmuteVoice : t.muteVoice}
                  className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center ${
                    micMuted
                      ? 'bg-[#C8102E] text-white border-[#C8102E]'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-700" />}
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => {
              sound.phoneClick();
              setPhoneOpen((o) => !o);
            }}
            aria-label={t.phoneApp}
            className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
              phoneOpen
                ? 'bg-[#121212] text-[#1DB954] border-[#1DB954]/60'
                : 'bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">{t.phoneApp}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setLanguage(language === 'en' ? 'fr' : language === 'fr' ? 'ar' : 'en')
            }
            className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-[#164E9F]"
          >
            {language === 'en' ? 'EN' : language === 'fr' ? 'FR' : 'عربي'}
          </button>
          <button
            type="button"
            onClick={() => setShowMobileLog((s) => !s)}
            aria-label={t.activity}
            className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.click();
              setFriendsChatOpen(true);
            }}
            aria-label="Friends & Chat"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
          >
            <MessageSquare className="w-4 h-4 text-[#164E9F]" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.click();
              setTournamentsOpen(true);
            }}
            aria-label="Tournaments"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
          >
            <Crown className="w-4 h-4 text-[#C58B2A]" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.click();
              setSettingsOpen(true);
            }}
            aria-label="Settings"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
          >
            <Settings className="w-4 h-4 text-slate-700" />
          </button>
          <button
            type="button"
            onClick={handleToggleSfxMute}
            aria-label={
              sfxMuted
                ? language === 'ar'
                  ? 'تفعيل المؤثرات الصوتية'
                  : language === 'fr'
                  ? 'Activer les effets'
                  : 'Unmute Sound Effects'
                : language === 'ar'
                ? 'كتم المؤثرات الصوتية'
                : language === 'fr'
                ? 'Couper les effets'
                : 'Mute Sound Effects'
            }
            title={t.sfxVolume}
            className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center transition-colors ${
              sfxMuted || muted
                ? 'bg-slate-50 text-slate-400 border-slate-200'
                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Smile className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#164E9F]" />}
          </button>
        </div>
      </header>

      {/* Main Game Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-5 pt-2 sm:pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center: 3D Tunisian Monopoly Board, Landmarks, Dice & Animated Characters */}
        <section className="lg:col-span-7 xl:col-span-7 flex flex-col items-center relative">
          {floatingReactions.length > 0 && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 flex flex-wrap justify-center gap-2 max-w-[92%]">
              {floatingReactions.map((r) => (
                <div
                  key={r.id}
                  className="px-3 py-1.5 rounded-2xl bg-slate-950/90 text-white border border-amber-300/60 shadow-xl flex items-center gap-2 animate-bounce"
                >
                  <span className="text-xl leading-none">
                    {r.kind === 'sticker'
                      ? TUNISIAN_ANIMATED_STICKERS.find((s) => s.id === r.value)?.emoji || r.value
                      : r.value}
                  </span>
                  <div className="text-[11px] leading-tight">
                    <span className="font-black text-amber-300">{r.senderName}</span>
                    {r.targetName && (
                      <span className="text-sky-200 font-bold"> → {r.targetName}</span>
                    )}
                    {r.label && <span className="block text-white/95 font-bold">{r.label}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          <GameBoard3D
            players={game.players}
            currentPlayer={currentPlayer}
            properties={game.properties}
            dice={game.dice}
            diceRollSeq={diceRollSeq}
            diceSkin={progression?.equippedDiceSkin || 'ivory'}
            isRolling={game.phase === 'ROLLING'}
            lotteryPot={game.lotteryPot}
            turnNumber={game.turnNumber}
            language={language}
            weatherMode={weatherMode}
            timeOfDayMode={timeOfDayMode}
            graphicsQuality={graphicsQuality}
            comedicAnimationsEnabled={comedicAnimationsEnabled}
            isPhoneOpen={phoneOpen}
            isMusicPlaying={false}
            reactionBubble={reactionBubble}
            activeAnimOverrides={activeAnimOverrides}
            particleEvent={particleEvent}
            cashToast={cashToast}
            onSelectSquare={(id) => {
              sound.click();
              setInspectSquareId(id);
            }}
            onEnvironmentChange={handleEnvironmentChange}
            activeEncounter={activeSquareEncounter}
            encounterConfig={activeEncounterConfig}
            onEncounterTapProp={handleEncounterTapProp}
            onEncounterAnswerRiddle={handleEncounterAnswerRiddle}
            onEncounterJailLocked={handleEncounterJailLocked}
            onEncounterPayBail={handleEncounterPayBail}
            onEncounterUseJailCard={handleEncounterUseJailCard}
            onEncounterClose={handleCloseEncounter}
            winnerId={game.winnerId}
          />
        </section>

        {/* Right: Natural Thumb-Zone Command Hub & Player Roster */}
        <section className="lg:col-span-5 xl:col-span-5 space-y-3">
          {/* Active Square & Action Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              className="px-4 py-2.5 flex items-center justify-between"
              style={{
                backgroundColor: groupColor?.bg ?? '#164E9F',
                color: groupColor?.text ?? '#FFFFFF',
              }}
            >
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold truncate">
                  {currentSquare.name[language]}
                </h3>
                <p className="text-[11px] opacity-90 truncate">{currentSquare.subtitle[language]}</p>
              </div>
              {currentSquare.price && (
                <span className="text-sm font-extrabold tabular-nums shrink-0">
                  {currentSquare.price} {t.tnd}
                </span>
              )}
            </div>

            <div className="p-3.5 sm:p-4 space-y-3">
              {/* Ownership & 3D World Visit quick line */}
              <div className="flex items-center justify-between text-xs text-slate-600 gap-2">
                {currentSquare.price ? (
                  <span>
                    {currentOwner ? `${t.ownedBy} ${currentOwner.name}` : t.unowned}
                  </span>
                ) : (
                  <span className="font-semibold text-slate-500">{currentSquare.subtitle[language]}</span>
                )}
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      openSquareEncounter(currentSquare.id, currentPlayer, {
                        mode: 'explore',
                        isJailPenalty: currentPlayer.inJail && currentSquare.id === 10,
                        lockedInCell: currentSquare.id === 10,
                      })
                    }
                    className="font-extrabold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t.visitWorld3D}</span>
                  </button>
                  {currentSquare.price && (
                    <button
                      type="button"
                      onClick={() => setInspectSquareId(currentSquare.id)}
                      className="font-bold text-[#164E9F] underline-offset-2 hover:underline"
                    >
                      {t.rent} / Details
                    </button>
                  )}
                </div>
              </div>

              {/* Debt Resolution Banner */}
              {game.phase === 'DEBT_RESOLUTION' && game.pendingDebt && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2">
                  <p className="text-xs font-extrabold text-[#C8102E]">
                    {t.debtAlert}: {game.pendingDebt.amount} {t.tnd} ({game.pendingDebt.reason})
                  </p>
                  <p className="text-xs text-slate-600">
                    {t.raiseCashHint} {Math.max(0, game.pendingDebt.amount - currentPlayer.cash)} {t.tnd}
                  </p>
                  {canHumanAct && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={currentPlayer.cash < game.pendingDebt.amount}
                        onClick={handlePayDebt}
                        className="min-h-[46px] rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-40"
                      >
                        {t.payDebt}
                      </button>
                      <button
                        type="button"
                        onClick={handleBankruptcy}
                        className="min-h-[46px] rounded-xl bg-[#C8102E] text-white text-xs font-bold"
                      >
                        {t.declareBankruptcy}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Turn Action Buttons (Thumb Zone >= 48px) */}
              {game.phase === 'WAITING_ROLL' && canHumanAct && (
                <div className="space-y-2">
                  {currentPlayer.inJail && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          {t.inJail} ({currentPlayer.jailTurns}/3)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={currentPlayer.cash < 50}
                          onClick={() => handlePayJailBail(false)}
                          className="min-h-[44px] px-3 rounded-xl bg-white border border-amber-300 text-xs font-bold text-amber-950 disabled:opacity-40"
                        >
                          {t.payBail}
                        </button>
                        {currentPlayer.getOutOfJailCards > 0 && (
                          <button
                            type="button"
                            onClick={() => handleUseJailCard(false)}
                            className="min-h-[44px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                          >
                            {t.useJailCard}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleRollDice}
                    className="w-full min-h-[56px] rounded-2xl bg-[#C8102E] text-white font-extrabold text-base sm:text-lg hover:bg-[#a60d26] active:translate-y-0.5 active:scale-[0.98] transition-all shadow-lg flex items-center justify-center gap-2.5"
                  >
                    <Dices className="w-6 h-6" />
                    <span>{currentPlayer.inJail ? t.rollForDoubles : t.rollDice}</span>
                  </button>
                </div>
              )}

              {game.phase === 'BUY_DECISION' && canHumanAct && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={currentPlayer.cash < (currentSquare.price ?? 0)}
                    onClick={handleBuyCurrentProperty}
                    className="min-h-[54px] rounded-2xl bg-emerald-700 text-white font-extrabold text-sm sm:text-base disabled:opacity-40 hover:bg-emerald-800 active:translate-y-0.5 active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      {t.buyProperty} ({currentSquare.price})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartAuction}
                    className="min-h-[54px] rounded-2xl bg-[#164E9F] text-white font-extrabold text-sm sm:text-base hover:bg-[#123d7e] active:translate-y-0.5 active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Gavel className="w-4 h-4" />
                    <span>{t.auction}</span>
                  </button>
                </div>
              )}

              {game.phase === 'TURN_END' && canHumanAct && (
                <button
                  type="button"
                  onClick={handleEndTurn}
                  className="w-full min-h-[54px] rounded-2xl bg-[#164E9F] text-white font-extrabold text-base sm:text-lg hover:bg-[#123d7e] active:translate-y-0.5 active:scale-[0.98] transition-all shadow-lg"
                >
                  {t.endTurn}
                </button>
              )}

              {onlineRoom && !canHumanAct && !currentPlayer.isAI && (
                <div className="px-3 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#164E9F] flex items-center justify-between gap-2">
                  <span>{t.waitingTurnOf} {currentPlayer.name}</span>
                  {currentIsSpeaking && (
                    <Mic className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                </div>
              )}

              {/* Portfolio, Trade & Smartphone Quick Bar */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    setPortfolioTab('portfolio');
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Briefcase className="w-4 h-4 text-[#164E9F]" />
                  <span className="truncate">{t.portfolio}</span>
                </button>
                <button
                  type="button"
                  disabled={!canManageNow}
                  onClick={() => {
                    sound.click();
                    setPortfolioTab('trade');
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs sm:text-sm font-bold disabled:opacity-45 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Coins className="w-4 h-4 text-[#C58B2A]" />
                  <span className="truncate">{t.trade}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.phoneClick();
                    setPhoneOpen((o) => !o);
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-[#121212] hover:bg-[#1e1e24] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Smartphone className="w-4 h-4 text-[#1DB954]" />
                  <span className="truncate">{t.phoneApp}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live 3D Character Emote, Emoji & Animated Tunisian Sticker Reactions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-extrabold text-slate-600 inline-flex items-center gap-1 shrink-0">
                <Smile className="w-3.5 h-3.5 text-[#C58B2A]" />
                <span>
                  {language === 'ar' ? 'تفاعلات وملصقات' : language === 'fr' ? 'Réactions & Stickers' : 'Reactions & Emotes'}
                </span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {(
                  [
                    { id: 'dance' as EmoteId, en: 'Dance', fr: 'Danser', ar: 'رقص' },
                    { id: 'laugh' as EmoteId, en: 'Laugh', fr: 'Rire', ar: 'ضحك' },
                    { id: 'wave' as EmoteId, en: 'Wave', fr: 'Salut', ar: 'تحية' },
                    { id: 'victory' as EmoteId, en: 'Celebrate', fr: 'Fêter', ar: 'احتفال' },
                  ] as const
                ).map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => handleTriggerEmote(em.id)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-extrabold text-slate-800 whitespace-nowrap transition-colors"
                  >
                    {em[language]}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Player Selector + Quick Emojis */}
            <div className="flex items-center gap-2">
              <select
                value={reactionTargetId}
                onChange={(e) => setReactionTargetId(e.target.value)}
                aria-label="Reaction Target"
                className="min-h-[32px] px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 shrink-0 max-w-[120px]"
              >
                <option value="all">{language === 'ar' ? 'الجميع' : language === 'fr' ? 'Tous' : 'All Players'}</option>
                {game.players.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    → {pl.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {MATCH_REACTION_EMOJIS.map((item) => (
                  <button
                    key={item.emoji}
                    type="button"
                    title={item.label[language]}
                    onClick={() =>
                      handleSendReaction({
                        kind: 'emoji',
                        value: item.emoji,
                        label: item.label[language],
                        animState: item.animState,
                      })
                    }
                    className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-amber-50 border border-slate-200 text-base flex items-center justify-center shrink-0 transition-transform active:scale-90"
                  >
                    {item.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Animated Tunisian Stickers */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {TUNISIAN_ANIMATED_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() =>
                    handleSendReaction({
                      kind: 'sticker',
                      value: stk.id,
                      label: stk.title[language],
                      animState: stk.characterAnim,
                    })
                  }
                  className={`px-2.5 py-1 rounded-xl bg-gradient-to-r ${stk.bgClass} text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs hover:brightness-110 active:scale-95 transition-transform`}
                >
                  <span>{stk.emoji}</span>
                  <span>{stk.title[language]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Multiplayer Voice Chat & Room Chat Controls */}
          {onlineRoom && (
            <div className="space-y-3">
              <VoiceChatBar
                compact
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
                onTogglePushToTalk={handleTogglePushToTalk}
                onSetPttHeld={handleSetPttHeld}
                onTogglePeerMute={handleTogglePeerMute}
                onTogglePeerBlock={handleTogglePeerBlock}
                onToggleMic={handleToggleMic}
                onToggleMuteMic={handleToggleMuteMic}
                onChangeVoiceVolume={handleChangeVoiceVolume}
                onToggleSpeakerMute={handleToggleSpeakerMute}
                onSelectAudioOutput={handleSelectAudioOutput}
                onOpenMicSetup={handleOpenMicSetup}
                onUnlockAudio={handleUnlockVoiceAudio}
              />
              <ChatPanel
                compact
                collapsible
                defaultCollapsed={false}
                language={language}
                messages={onlineRoom.chatMessages || []}
                privateMessages={privateMessages}
                peers={onlineRoom.peers}
                mutedPeerIds={mutedPeerIds}
                blockedPeerIds={blockedPeerIds}
                roomCode={onlineRoom.code}
                myClientId={myClientId}
                onSendMessage={handleSendChat}
                onSendPrivateMessage={handleSendPrivateMessage}
                onSendReaction={handleSendReaction}
                onMutePeer={handleTogglePeerMute}
                onBlockPeer={handleTogglePeerBlock}
                onReportPeer={(peer, reason) =>
                  handleReportPlayer(
                    peer.playerId || peer.clientId,
                    peer.name,
                    reason,
                    onlineRoom.code
                  )
                }
              />
            </div>
          )}

          {/* Desktop Player Roster */}
          <div className="hidden lg:grid grid-cols-2 gap-2.5">
            {game.players.map((p, idx) => {
              const isCurrent = idx === game.currentPlayerIndex;
              const deedCount = Object.values(game.properties).filter((pr) => pr.ownerId === p.id).length;
              const peer = peerBySeat.get(p.id);
              const isTalking = Boolean(peer && peer.speaking && peer.micEnabled && !peer.muted);
              return (
                <div
                  key={p.id}
                  className={`p-3 rounded-2xl border transition-all ${
                    p.bankrupt
                      ? 'bg-slate-100 border-slate-200 opacity-50'
                      : isTalking
                      ? 'bg-emerald-50/70 border-emerald-500 shadow-sm ring-1 ring-emerald-300'
                      : isCurrent
                      ? 'bg-white border-[#164E9F] shadow-sm ring-1 ring-[#164E9F]/20'
                      : 'bg-white/80 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <TokenAvatar token={p.token} size="md" language={language} active={isCurrent} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                        {isTalking ? (
                          <Mic className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : peer && peer.muted ? (
                          <MicOff className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : null}
                      </div>
                      <p className="text-xs font-extrabold text-[#164E9F] tabular-nums">
                        {p.bankrupt ? t.bankruptLabel : `${p.cash} ${t.tnd}`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{deedCount} {t.properties}</span>
                    <span>{calculateNetWorth(p, game.properties)} {t.tnd}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Live Activity Feed */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 p-4">
            <h4 className="text-xs font-extrabold text-slate-500 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C58B2A]" />
              {t.activity}
            </h4>
            <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
              {game.logs.slice(0, 12).map((entry) => (
                <p
                  key={entry.id}
                  className={`py-1 border-b border-slate-100 last:border-0 ${
                    entry.type === 'alert'
                      ? 'text-[#C8102E] font-semibold'
                      : entry.type === 'lottery'
                      ? 'text-[#B45309] font-bold'
                      : 'text-slate-700'
                  }`}
                >
                  {entry.text}
                </p>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Compact Player Strip (Fixed Bottom, <= 60px, solid surface) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[60px] bg-white border-t border-slate-200 px-2 flex items-center justify-around gap-1">
        {game.players.map((p, idx) => {
          const isCurrent = idx === game.currentPlayerIndex;
          const peer = peerBySeat.get(p.id);
          const isTalking = Boolean(peer && peer.speaking && peer.micEnabled && !peer.muted);
          return (
            <div
              key={p.id}
              className={`flex-1 h-[48px] px-1.5 rounded-xl flex items-center gap-1.5 min-w-0 transition-colors ${
                p.bankrupt
                  ? 'opacity-40 bg-slate-100'
                  : isTalking
                  ? 'bg-emerald-50 border border-emerald-500'
                  : isCurrent
                  ? 'bg-blue-50 border border-[#164E9F]/40'
                  : ''
              }`}
            >
              <TokenAvatar token={p.token} size="sm" language={language} active={isCurrent} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-0.5">
                  <p className="text-[11px] font-bold text-slate-900 truncate leading-tight">{p.name}</p>
                  {isTalking && <Mic className="w-3 h-3 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-[10px] font-extrabold text-[#164E9F] tabular-nums leading-tight">
                  {p.bankrupt ? t.bankruptLabel : `${p.cash}`}
                </p>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Mobile History Sheet */}
      {showMobileLog && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-end lg:hidden"
          onClick={() => setShowMobileLog(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 max-h-[65vh] overflow-y-auto space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-2" />
            <h4 className="font-display font-bold text-base text-slate-900">{t.activity}</h4>
            {game.logs.map((entry) => (
              <p key={entry.id} className="text-xs text-slate-700 py-1.5 border-b border-slate-100">
                {entry.text}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Property Deed / Management Modal */}
      <PropertyModal
        square={inspectedSquare}
        propertyState={inspectedProp}
        owner={inspectedOwner}
        currentPlayer={currentPlayer}
        allProperties={game.properties}
        canManageCurrentTurn={canManageNow}
        language={language}
        onClose={() => setInspectSquareId(null)}
        onBuild={handleBuild}
        onSellBuilding={handleSellBuilding}
        onMortgage={handleMortgage}
        onUnmortgage={handleUnmortgage}
        onSellLandToBank={handleSellLandToBank}
        onSelectBusiness={handleSelectBusiness}
        onExploreWorld={(sqId) =>
          openSquareEncounter(sqId, currentPlayer, {
            mode: 'explore',
            isJailPenalty: currentPlayer.inJail && sqId === 10,
            lockedInCell: sqId === 10,
          })
        }
      />

      {/* Portfolio & Trade Drawer */}
      {portfolioTab !== null && (
        <PortfolioDrawer
          open
          initialTab={portfolioTab}
          players={game.players}
          currentPlayer={currentPlayer}
          properties={game.properties}
          canManage={canManageNow}
          language={language}
          onClose={() => setPortfolioTab(null)}
          onSelectSquare={(id) => setInspectSquareId(id)}
          onBuild={handleBuild}
          onExecuteTrade={handleExecuteTrade}
        />
      )}

      {/* Chance, Medina Chest & Tunisian Lottery Modal */}
      <CardModal
        activeCard={game.activeCard}
        language={language}
        isAI={currentPlayer.isAI}
        canAct={canHumanAct}
        onConfirm={handleConfirmCardModal}
        onPickLotteryTicket={handlePickLotteryTicket}
      />

      {/* Live Auction Modal */}
      <AuctionModal
        auction={game.phase === 'AUCTION' ? game.auction : null}
        players={game.players}
        language={language}
        canAct={canBidInAuction}
        onBid={handleAuctionBid}
        onPass={handleAuctionPass}
      />

      {/* Victory / Game Over Modal — Tunisian Nights Golden Celebration */}
      {game.phase === 'GAME_OVER' && winner && hideVictoryModal && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
          <button
            type="button"
            onClick={() => {
              sound.click();
              setHideVictoryModal(false);
            }}
            className="min-h-[48px] px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-sm shadow-2xl border-2 border-amber-200 inline-flex items-center gap-2 active:scale-95 transition-transform"
          >
            <Trophy className="w-4 h-4" />
            <span>{winner.name}</span>
          </button>
        </div>
      )}

      {game.phase === 'GAME_OVER' && winner && !hideVictoryModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="relative w-full max-w-md bg-gradient-to-b from-[#1E1409] via-[#2B1B0A] to-[#120C06] rounded-3xl shadow-2xl border-2 border-amber-400 p-6 text-center space-y-5 overflow-hidden text-white"
          >
            {/* Floating Golden Star Sparkles */}
            <Sparkles
              className="w-6 h-6 text-amber-300 absolute top-5 left-6 animate-golden-float pointer-events-none"
              style={{ animationDelay: '0s' }}
            />
            <Sparkles
              className="w-5 h-5 text-yellow-200 absolute top-10 right-7 animate-golden-float pointer-events-none"
              style={{ animationDelay: '0.6s' }}
            />
            <Sparkles
              className="w-4 h-4 text-amber-400 absolute bottom-24 left-8 animate-golden-float pointer-events-none"
              style={{ animationDelay: '1.1s' }}
            />
            <Sparkles
              className="w-5 h-5 text-yellow-300 absolute bottom-28 right-8 animate-golden-float pointer-events-none"
              style={{ animationDelay: '1.5s' }}
            />

            <div className="relative mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 flex items-center justify-center shadow-[0_0_32px_rgba(251,191,36,0.55)] border-2 border-amber-100">
              <Crown className="w-10 h-10 text-amber-950" />
            </div>

            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {language === 'ar'
                    ? 'احتفال ليالي تونس الذهبي'
                    : language === 'fr'
                    ? 'Célébration Nuits Tunisiennes'
                    : 'Tunisian Nights Golden Champion'}
                </span>
              </div>
              <TokenAvatar token={winner.token} size="xl" language={language} active />
              <h2 className="font-display text-2xl sm:text-3xl font-black text-amber-200 mt-1">
                {winner.name}
              </h2>
              <p className="text-sm font-bold text-amber-100/90">{t.winsTheGame}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-400/35 flex justify-around text-sm relative z-10">
              <div>
                <span className="text-xs text-amber-200/75 block">{t.netWorth}</span>
                <span className="font-extrabold text-amber-300 tabular-nums text-base">
                  {calculateNetWorth(winner, game.properties)} {t.tnd}
                </span>
              </div>
              <div>
                <span className="text-xs text-amber-200/75 block">{t.turn}</span>
                <span className="font-extrabold text-white tabular-nums text-base">
                  {game.turnNumber}
                </span>
              </div>
            </div>

            {/* Full Per-Player Match Statistics Breakdown */}
            <div className="p-3 rounded-2xl bg-black/35 border border-amber-300/25 text-start space-y-1.5 max-h-40 overflow-y-auto relative z-10">
              <p className="text-[11px] font-extrabold text-amber-200 uppercase tracking-wide">
                {language === 'ar'
                  ? 'إحصائيات المباراة الكاملة'
                  : language === 'fr'
                  ? 'Statistiques Complètes du Match'
                  : 'Full Match Statistics'}
              </p>
              {[...game.players]
                .sort(
                  (a, b) =>
                    calculateNetWorth(b, game.properties) -
                    calculateNetWorth(a, game.properties)
                )
                .map((p, idx) => {
                  const ownedSquares = Object.values(game.properties).filter(
                    (pr) => pr.ownerId === p.id
                  );
                  const buildingsCount = ownedSquares.reduce((acc, pr) => acc + pr.buildings, 0);
                  const netWorth = calculateNetWorth(p, game.properties);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-xs py-1 border-b border-white/10 last:border-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-amber-300 font-black tabular-nums">#{idx + 1}</span>
                        <span className="font-bold text-white truncate">{p.name}</span>
                        {p.id === winner.id && <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      </div>
                      <span className="text-[11px] text-amber-100/90 tabular-nums shrink-0">
                        {ownedSquares.length}🏠 · {buildingsCount}🏪 · {netWorth} {t.tnd}
                      </span>
                    </div>
                  );
                })}
            </div>

            <button
              type="button"
              onClick={() => {
                sound.click();
                setHideVictoryModal(true);
              }}
              className="w-full min-h-[40px] rounded-xl border border-amber-300/40 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'شاهد الألعاب النارية الذهبية 3D'
                  : language === 'fr'
                  ? 'Admirer les feux d’artifice 3D'
                  : 'Watch 3D Golden Fireworks'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3 relative z-10">
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setHideVictoryModal(false);
                  if (onlineRoom) handleLeaveOnlineRoom();
                  setGame(null);
                }}
                className="min-h-[48px] rounded-xl border border-amber-300/30 bg-white/10 font-bold text-sm text-white hover:bg-white/20"
              >
                {t.backToMenu}
              </button>
              {(!onlineRoom || myClientId === onlineRoom.hostClientId) && (
                <button
                  type="button"
                  onClick={() => {
                    setHideVictoryModal(false);
                    if (onlineRoom) {
                      handleStartOnlineGame(true);
                      return;
                    }
                    startNewGame(
                      game.players.map((p) => ({
                        name: p.name,
                        token: p.token,
                        isAI: p.isAI,
                        aiDifficulty: p.aiDifficulty,
                        profileId: p.profileId,
                      }))
                    );
                  }}
                  className="min-h-[48px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-sm hover:from-amber-400 hover:to-yellow-300 inline-flex items-center justify-center gap-1.5 shadow-lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{onlineRoom ? (language === 'ar' ? 'إعادة المباراة' : language === 'fr' ? 'Revanche' : 'Rematch') : t.playAgain}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking In-Game Smartphone & Lazy Modals */}
      <Suspense fallback={null}>
        {phoneOpen && (
          <SmartphoneOverlay
            open={phoneOpen}
            language={language}
            currentRegion={currentRegion}
            resolvedWeather={resolvedWeather}
            resolvedTimeOfDay={resolvedTimeOfDay}
            weatherMode={weatherMode}
            timeOfDayMode={timeOfDayMode}
            graphicsQuality={graphicsQuality}
            muted={muted}
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            sfxMuted={sfxMuted}
            isPlaying={false}
            activeTrack={activeTrack}
            featuredHits={featuredHits}
            localTracks={localTracks}
            trackCurrentSec={trackCurrentSec}
            trackDurationSec={trackDurationSec}
            spotifyStatus={spotifyStatus}
            spotifyDeviceId={spotifyDeviceId}
            spotifySdkError={spotifySdkError}
            onClose={() => setPhoneOpen(false)}
            onTogglePlay={handleToggleMusic}
            onSelectTrack={handleSelectTrack}
            onPlayPlaylist={handlePlaySpotifyPlaylist}
            onPrevTrack={() => handleStepTrack(-1)}
            onNextTrack={() => handleStepTrack(1)}
            onSeekTrack={handleSeekTrack}
            onAddLocalSongs={handleAddLocalSongs}
            onSpotifyStatusRefresh={refreshSpotifyStatus}
            onEmbedActiveChange={setSpotifyEmbedActive}
            onChangeWeatherMode={setWeatherMode}
            onChangeTimeOfDayMode={setTimeOfDayMode}
            onChangeGraphicsQuality={setGraphicsQuality}
            onToggleMute={handleToggleMute}
            onChangeMusicVolume={setMusicVolume}
            onChangeSfxVolume={handleChangeSfxVolume}
            onToggleSfxMute={handleToggleSfxMute}
          />
        )}

        {rewardsOpen && (
          <RewardsHubModal
            open={rewardsOpen}
            initialTab={rewardsTab}
            language={language}
            progression={progression}
            leaderboard={leaderboard}
            onClose={() => setRewardsOpen(false)}
            onClaimDailyLogin={handleClaimDailyLogin}
            onClaimMission={handleClaimMission}
            onClaimAchievement={handleClaimAchievement}
            onClaimSeasonTier={handleClaimSeasonTier}
            onSpinWheel={handleSpinWheel}
            onOpenMysteryBox={handleOpenMysteryBox}
            onBuyOrEquipSkin={handleBuyOrEquipSkin}
            onClaimWeeklyMission={handleClaimWeeklyMission}
            onBuyOrEquipCosmetic={handleBuyOrEquipCosmetic}
            onSelectTitle={(titleId) => handleUpdateAccount({ equippedTitle: titleId })}
          />
        )}

        {tournamentsOpen && (
          <TournamentsModal
            open={tournamentsOpen}
            language={language}
            progression={progression}
            leaderboard={leaderboard}
            onClose={() => setTournamentsOpen(false)}
            onStartLocalDuel={() => {
              setTournamentsOpen(false);
              startNewGame([
                {
                  name: currentPlayer.name,
                  token: currentPlayer.token,
                  isAI: false,
                  aiDifficulty: 'strategist',
                  profileId: currentPlayer.profileId,
                },
                {
                  name: 'Bey of Carthage (AI)',
                  token: 'falcon',
                  isAI: true,
                  aiDifficulty: 'tycoon',
                },
              ]);
            }}
            onStartOnlineDuel={() => {
              setTournamentsOpen(false);
              if (onlineRoom) handleLeaveOnlineRoom();
              setGame(null);
              handleQuickMatch({
                name: currentPlayer.name,
                token: currentPlayer.token,
                maxPlayers: 2,
              });
            }}
            onRecordCupWin={handleRecordTournamentWin}
          />
        )}

        {friendsChatOpen && (
          <FriendsChatModal
            open={friendsChatOpen}
            language={language}
            progression={progression}
            socialState={socialState}
            onlineRoom={onlineRoom}
            myClientId={myClientId}
            privateMessages={privateMessages}
            mutedPeerIds={mutedPeerIds}
            blockedPeerIds={blockedPeerIds}
            onClose={() => setFriendsChatOpen(false)}
            onSendRoomChat={handleSendChat}
            onSendPrivateMessage={handleSendPrivateMessage}
            onTogglePeerMute={handleTogglePeerMute}
            onTogglePeerBlock={handleTogglePeerBlock}
            onAddFriend={handleAddFriend}
            onRemoveFriend={handleRemoveFriend}
            onToggleFriendBlock={handleToggleFriendBlock}
            onSendGift={handleSendGift}
            onClaimGift={handleClaimGift}
            onSendChallenge={handleSendChallenge}
            onRespondChallenge={handleRespondChallenge}
            onReportPlayer={handleReportPlayer}
            onOpenOnlineLobby={() => {
              setFriendsChatOpen(false);
            }}
          />
        )}
      </Suspense>

      <SettingsModal
        open={settingsOpen}
        language={language}
        muted={muted}
        musicPlaying={musicPlaying}
        musicVolume={musicVolume}
        voiceVolume={voiceVolume}
        sfxVolume={sfxVolume}
        sfxMuted={sfxMuted}
        pushToTalk={pushToTalk}
        graphicsQuality={graphicsQuality}
        weatherMode={weatherMode}
        timeOfDayMode={timeOfDayMode}
        comedicAnimationsEnabled={comedicAnimationsEnabled}
        onClose={() => setSettingsOpen(false)}
        onChangeLanguage={setLanguage}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onChangeMusicVolume={setMusicVolume}
        onChangeVoiceVolume={handleChangeVoiceVolume}
        onChangeSfxVolume={handleChangeSfxVolume}
        onToggleSfxMute={handleToggleSfxMute}
        onTogglePushToTalk={handleTogglePushToTalk}
        onToggleComedicAnimations={handleToggleComedicAnimations}
        onOpenMicSetup={() => {
          setSettingsOpen(false);
          handleOpenMicSetup();
        }}
        onChangeGraphicsQuality={setGraphicsQuality}
        onChangeWeatherMode={setWeatherMode}
        onChangeTimeOfDayMode={setTimeOfDayMode}
      />

      <MatchRewardsModal
        rewards={lastMatchRewards}
        won={lastMatchWon}
        language={language}
        onClose={() => setLastMatchRewards(null)}
      />

      <MicPermissionModal
        open={micModalOpen}
        language={language}
        permissionStatus={micPermission}
        errorCode={voiceErrorCode}
        micLevel={micLevel}
        micEnabled={micEnabled}
        onClose={() => {
          handleStopMicTest();
          setMicModalOpen(false);
        }}
        onRetryMic={handleRetryMic}
        onStartMicTest={handleStartMicTest}
        onStopMicTest={handleStopMicTest}
      />
      <Suspense fallback={null}>
        {activitiesOpen && (
          <TunisianActivitiesModal
            open={activitiesOpen}
            language={language}
            muted={muted}
            sfxVolume={sfxVolume}
            inMatch
            playerName={currentPlayer.name}
            stats={activityStats}
            coopMission={onlineRoom?.coopMission ?? localCoopMission}
            initialActivity={activeActivityTab}
            onClose={() => setActivitiesOpen(false)}
            onClaimReward={handleClaimActivityReward}
          />
        )}
        {miniGamesOpen && (
          <MiniGamesHubModal
            open={miniGamesOpen}
            language={language}
            playerName={currentPlayer.name}
            stats={activityStats}
            onlineRoom={onlineRoom}
            myClientId={myClientId}
            remoteSync={latestMiniGameSync}
            leaderboard={leaderboard?.entries || []}
            onBroadcastSync={handleBroadcastMiniGameSync}
            onRecordWin={handleRecordMiniGameWin}
            onClose={() => setMiniGamesOpen(false)}
          />
        )}
        {cafeLoungeOpen && (
          <TunisianCafeLoungeModal
            open={cafeLoungeOpen}
            language={language}
            playerName={currentPlayer.name}
            playerToken={currentPlayer.token}
            onlineRoom={onlineRoom}
            myClientId={myClientId}
            muted={muted}
            onSendChat={handleSendChat}
            onOpenMiniGames={() => {
              setCafeLoungeOpen(false);
              setMiniGamesOpen(true);
            }}
            onClose={() => setCafeLoungeOpen(false)}
          />
        )}
      </Suspense>

      <TunisianEventModal
        event={activeRandomEvent}
        language={language}
        muted={muted}
        onResolve={handleResolveRandomEvent}
      />
    </div>
  );
}
