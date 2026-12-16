import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BatteryCharging,
  Check,
  CloudFog,
  CloudLightning,
  Compass,
  Copy,
  Disc3,
  ExternalLink,
  Heart,
  ListMusic,
  LogOut,
  Mic,
  Minimize2,
  Moon,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Settings2,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wifi,
  Wind,
} from 'lucide-react';
import { BUILTIN_PLAYLISTS, BUILTIN_TUNISIA_TRACKS } from '../data/musicCatalog';
import { TRANSLATIONS } from '../data/translations';
import {
  connectSpotifyPopup,
  fetchSpotifyLikedTracks,
  fetchSpotifyPlaylists,
  fetchSpotifyPlaylistTracks,
  logoutSpotify,
  searchPublicMusic,
  searchSpotifyCatalog,
  SpotifyAuthStatus,
} from '../lib/spotifyClient';
import {
  GraphicsQuality,
  Language,
  MusicTrack,
  NpcVoiceMode,
  RegionId,
  ResolvedTimeOfDay,
  ResolvedWeather,
  SpotifyPlaylistSummary,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';
import { sound } from '../utils/sound';

interface SmartphoneOverlayProps {
  open: boolean;
  language: Language;
  currentRegion: RegionId;
  resolvedWeather: ResolvedWeather;
  resolvedTimeOfDay: ResolvedTimeOfDay;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  graphicsQuality: GraphicsQuality;
  muted: boolean;
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  isPlaying: boolean;
  activeTrack: MusicTrack;
  featuredHits: MusicTrack[];
  localTracks: MusicTrack[];
  trackCurrentSec: number;
  trackDurationSec: number;
  spotifyStatus: SpotifyAuthStatus;
  spotifyDeviceId: string | null;
  spotifySdkError: string | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onSelectTrack: (track: MusicTrack, queue?: MusicTrack[]) => void;
  onPlayPlaylist: (contextUri: string, firstTrack?: MusicTrack, tracksQueue?: MusicTrack[]) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeekTrack: (sec: number) => void;
  onAddLocalSongs: (files: FileList) => void;
  onSpotifyStatusRefresh: () => Promise<void>;
  onEmbedActiveChange: (active: boolean) => void;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  onChangeTimeOfDayMode: (mode: TimeOfDayMode) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (v: number) => void;
  onChangeAmbientVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  npcVoiceMode: NpcVoiceMode;
  onChangeNpcVoiceMode: (mode: NpcVoiceMode) => void;
  onOpenVoiceStudio?: () => void;
}

type PhoneTab = 'spotify' | 'weather' | 'settings';
type SpotifySubView = 'home' | 'search' | 'player' | 'playlist';

function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const SmartphoneOverlay: React.FC<SmartphoneOverlayProps> = ({
  open,
  language,
  currentRegion,
  resolvedWeather,
  resolvedTimeOfDay,
  weatherMode,
  timeOfDayMode,
  graphicsQuality,
  muted,
  musicVolume,
  ambientVolume,
  sfxVolume,
  isPlaying,
  activeTrack,
  featuredHits,
  localTracks,
  trackCurrentSec,
  trackDurationSec,
  spotifyStatus,
  spotifyDeviceId,
  spotifySdkError,
  onClose,
  onTogglePlay,
  onSelectTrack,
  onPlayPlaylist,
  onPrevTrack,
  onNextTrack,
  onSeekTrack,
  onAddLocalSongs,
  onSpotifyStatusRefresh,
  onEmbedActiveChange,
  onChangeWeatherMode,
  onChangeTimeOfDayMode,
  onChangeGraphicsQuality,
  onToggleMute,
  onChangeMusicVolume,
  onChangeAmbientVolume,
  onChangeSfxVolume,
  npcVoiceMode,
  onChangeNpcVoiceMode,
  onOpenVoiceStudio,
}) => {
  const t = TRANSLATIONS[language];
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<PhoneTab>('spotify');
  const [spotifyView, setSpotifyView] = useState<SpotifySubView>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MusicTrack[]>([]);
  const [searchPlaylistResults, setSearchPlaylistResults] = useState<SpotifyPlaylistSummary[]>([]);
  const [searching, setSearching] = useState(false);

  const [showOAuthDetails, setShowOAuthDetails] = useState(false);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylistSummary[]>([]);
  const [likedSongsCount, setLikedSongsCount] = useState<number>(0);
  const [selectedPlaylistTitle, setSelectedPlaylistTitle] = useState<string>('');
  const [selectedPlaylistUri, setSelectedPlaylistUri] = useState<string | undefined>(undefined);
  const [selectedPlaylistTracks, setSelectedPlaylistTracks] = useState<MusicTrack[]>([]);
  const [loadingPlaylist, setLoadingPlaylist] = useState(false);

  const [connecting, setConnecting] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const callbackUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/auth/callback';
    return `${window.location.origin}/auth/callback`;
  }, []);

  useEffect(() => {
    onEmbedActiveChange(false);
  }, [onEmbedActiveChange]);

  // Load user Spotify playlists & liked songs count once authenticated
  useEffect(() => {
    if (!spotifyStatus.connected) {
      setSpotifyPlaylists([]);
      setLikedSongsCount(0);
      return;
    }
    fetchSpotifyPlaylists()
      .then((list) => setSpotifyPlaylists(list))
      .catch(() => {});
    fetchSpotifyLikedTracks()
      .then((liked) => setLikedSongsCount(liked.length))
      .catch(() => {});
  }, [spotifyStatus.connected]);

  // Live search across Spotify API (tracks + playlists) and full-length public music
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchPlaylistResults([]);
      return;
    }

    const lower = q.toLowerCase();
    const localPool = [...localTracks, ...featuredHits, ...BUILTIN_TUNISIA_TRACKS];
    const localMatches = localPool.filter(
      (tr) =>
        tr.title.toLowerCase().includes(lower) ||
        tr.artist.toLowerCase().includes(lower) ||
        tr.album.toLowerCase().includes(lower)
    );

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      Promise.all([
        spotifyStatus.connected
          ? searchSpotifyCatalog(q)
          : Promise.resolve({ tracks: [] as MusicTrack[], playlists: [] as SpotifyPlaylistSummary[] }),
        spotifyStatus.connected ? Promise.resolve([] as MusicTrack[]) : searchPublicMusic(q),
      ])
        .then(([spotifyRes, publicTracks]) => {
          if (cancelled) return;
          const seen = new Set<string>();
          const combined = [...spotifyRes.tracks, ...publicTracks, ...localMatches].filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
          setSearchResults(combined);
          setSearchPlaylistResults(spotifyRes.playlists);
        })
        .catch(() => {
          if (!cancelled) {
            setSearchResults(localMatches);
            setSearchPlaylistResults([]);
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, spotifyStatus.connected, featuredHits, localTracks]);

  if (!open) return null;

  const canSeekTrack =
    (Boolean(spotifyDeviceId && activeTrack.spotifyUri) || Boolean(activeTrack.previewUrl)) &&
    trackDurationSec > 0;

  const handleConnectSpotify = async () => {
    sound.phoneClick();
    setOauthError(null);
    setConnecting(true);
    try {
      await connectSpotifyPopup();
      await onSpotifyStatusRefresh();
      setShowOAuthDetails(false);
    } catch (err) {
      setShowOAuthDetails(true);
      setOauthError(err instanceof Error ? err.message : 'OAuth setup required');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    sound.phoneClick();
    await logoutSpotify();
    await onSpotifyStatusRefresh();
    setSpotifyView('home');
  };

  const handleCopyCallback = () => {
    sound.phoneClick();
    navigator.clipboard?.writeText(callbackUrl).catch(() => {});
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  const openBuiltinPlaylist = (pl: (typeof BUILTIN_PLAYLISTS)[number]) => {
    sound.phoneClick();
    const tracks = BUILTIN_TUNISIA_TRACKS.filter((tr) => pl.trackIds.includes(tr.id));
    setSelectedPlaylistTitle(pl.name);
    setSelectedPlaylistUri(undefined);
    setSelectedPlaylistTracks(tracks);
    setSpotifyView('playlist');
  };

  const openSpotifyPlaylist = async (pl: SpotifyPlaylistSummary) => {
    sound.phoneClick();
    setSelectedPlaylistTitle(pl.name);
    setSelectedPlaylistUri(pl.uri);
    setSpotifyView('playlist');
    setLoadingPlaylist(true);
    try {
      const tracks = await fetchSpotifyPlaylistTracks(pl.id, pl.uri);
      setSelectedPlaylistTracks(tracks);
    } finally {
      setLoadingPlaylist(false);
    }
  };

  const openLikedSongs = async () => {
    sound.phoneClick();
    setSelectedPlaylistTitle(t.likedSongs);
    setSelectedPlaylistUri(undefined);
    setSpotifyView('playlist');
    setLoadingPlaylist(true);
    try {
      const tracks = await fetchSpotifyLikedTracks();
      setSelectedPlaylistTracks(tracks);
    } finally {
      setLoadingPlaylist(false);
    }
  };

  const regionLabelMap: Record<RegionId, string> = {
    desert: t.regionDesert,
    coast: t.regionCoast,
    historic: t.regionHistoric,
    urban: t.regionUrban,
  };

  return (
    <div
      className="fixed z-40 bottom-3 inset-x-0 sm:inset-x-auto sm:right-5 sm:bottom-5 flex justify-center sm:justify-end pointer-events-none px-2"
      aria-label={t.phoneApp}
    >
      {/* Realistic Smartphone Chassis (Non-blocking; gameplay continues live behind/beside) */}
      <div className="pointer-events-auto w-[342px] max-w-[95vw] h-[565px] max-h-[84vh] rounded-[36px] bg-[#0B0D12] p-[9px] shadow-2xl border-[2.5px] border-slate-700/90 flex flex-col overflow-hidden">
        {/* Inner OLED Screen */}
        <div className="flex-1 rounded-[28px] bg-[#121212] text-white flex flex-col overflow-hidden border border-white/10">
          {/* Top Realistic Phone Status Bar + Speaker Pill */}
          <div className="px-4 pt-2.5 pb-1.5 bg-[#0C0C0E] flex items-center justify-between text-[10px] font-bold text-slate-300 shrink-0">
            <span className="tabular-nums">08:45</span>
            <div className="w-20 h-4 rounded-full bg-black border border-slate-800 flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1DB954]" />
              <span className="w-7 h-1 rounded-full bg-slate-800" />
            </div>
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3 text-slate-200" />
              <BatteryCharging className="w-3.5 h-3.5 text-[#1DB954]" />
              <button
                type="button"
                onClick={() => {
                  sound.phoneClick();
                  onClose();
                }}
                aria-label={t.close}
                className="ml-1 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <Minimize2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Active Phone Screen Content */}
          <div className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-3">
            {tab === 'spotify' && (
              <>
                {/* Spotify Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {spotifyStatus.connected && spotifyStatus.profile?.avatarUrl ? (
                      <img
                        src={spotifyStatus.profile.avatarUrl}
                        alt={spotifyStatus.profile.displayName}
                        className="w-7 h-7 rounded-full object-cover border border-[#1DB954] shrink-0"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[#1DB954] flex items-center justify-center text-black shrink-0">
                        <Music2 className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-black tracking-tight text-white truncate">
                        {t.spotifyTitle}
                      </h3>
                      {spotifyStatus.connected && spotifyStatus.profile && (
                        <p className="text-[10px] text-[#1DB954] font-bold truncate">
                          {spotifyStatus.profile.displayName} ·{' '}
                          {spotifyStatus.profile.product === 'premium' ? 'Premium' : 'Free'}
                        </p>
                      )}
                    </div>
                  </div>

                  {spotifyStatus.connected ? (
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="px-2.5 py-1 rounded-lg bg-[#282828] hover:bg-[#333] text-[10px] font-bold text-slate-200 inline-flex items-center gap-1"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>{t.disconnectSpotify}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={connecting}
                      onClick={handleConnectSpotify}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1DB954] hover:bg-[#1ed760] text-black text-[10px] font-black inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{connecting ? '...' : t.connectAccountBtn}</span>
                    </button>
                  )}
                </div>

                {/* Live SDK / Account Status Pill */}
                {spotifyStatus.connected && spotifyStatus.profile?.product === 'premium' && (
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold flex items-center justify-between gap-2 ${
                      spotifyDeviceId
                        ? 'bg-[#1DB954]/15 border-[#1DB954]/40 text-[#1ed760]'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          spotifyDeviceId ? 'bg-[#1DB954]' : 'bg-amber-400'
                        }`}
                      />
                      <span className="truncate">
                        {spotifyDeviceId ? t.spotifySdkActive : t.spotifySdkConnecting}
                      </span>
                    </span>
                  </div>
                )}

                {/* Transparent Spotify API / DRM / Free Limitation Banner */}
                {spotifySdkError && (
                  <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-[10px] text-amber-200 flex items-start gap-2 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">{spotifySdkError}</p>
                      <p className="text-amber-300/80 text-[9px]">{t.spotifyMobileDrmHint}</p>
                    </div>
                  </div>
                )}

                {/* Sub-view switcher inside Spotify App */}
                <div className="grid grid-cols-3 gap-1 bg-[#1C1C1F] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      setSpotifyView('home');
                    }}
                    className={`py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 ${
                      spotifyView === 'home' || spotifyView === 'playlist'
                        ? 'bg-[#282828] text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    <ListMusic className="w-3 h-3" />
                    <span className="truncate">{t.spotifyPlaylists}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      setSpotifyView('search');
                    }}
                    className={`py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 ${
                      spotifyView === 'search' ? 'bg-[#282828] text-white' : 'text-slate-400'
                    }`}
                  >
                    <Search className="w-3 h-3" />
                    <span className="truncate">{t.searchMusic}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      setSpotifyView('player');
                    }}
                    className={`py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 ${
                      spotifyView === 'player' ? 'bg-[#1DB954] text-black' : 'text-slate-300'
                    }`}
                  >
                    <Disc3 className={`w-3 h-3 ${isPlaying ? 'animate-spin' : ''}`} />
                    <span className="truncate">{t.nowPlaying}</span>
                  </button>
                </div>

                {/* OAuth setup instructions if Secrets or Redirect URI aren't configured yet */}
                {(showOAuthDetails || (!spotifyStatus.configured && !spotifyStatus.connected)) && (
                  <div className="p-2.5 rounded-xl bg-[#18181B] border border-amber-500/35 space-y-1.5 text-[10px]">
                    {oauthError && <p className="text-rose-400 font-bold">{oauthError}</p>}
                    <p className="text-slate-300 leading-relaxed">{t.oauthSetupHint}</p>
                    <div className="flex items-center gap-1 bg-black/50 rounded-lg px-2 py-1 border border-white/10">
                      <code className="text-[9px] text-[#1DB954] truncate flex-1">{callbackUrl}</code>
                      <button
                        type="button"
                        onClick={handleCopyCallback}
                        className="px-1.5 py-0.5 rounded bg-[#282828] text-white font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        {copiedUrl ? <Check className="w-2.5 h-2.5 text-[#1DB954]" /> : <Copy className="w-2.5 h-2.5" />}
                        <span>{copiedUrl ? t.copied : t.copyUrl}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* FULL NOW-PLAYING VIEW (Large Album Cover, Seek Slider, -15s/+15s, Full Controls) */}
                {spotifyView === 'player' && (
                  <div className="space-y-3 pt-1">
                    <div className="mx-auto w-44 h-44 rounded-2xl overflow-hidden shadow-xl border border-white/10 bg-[#18181B]">
                      {activeTrack.coverUrl ? (
                        <img
                          src={activeTrack.coverUrl}
                          alt={activeTrack.album}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center"
                          style={{
                            background: `linear-gradient(135deg, ${activeTrack.coverColorA}, ${activeTrack.coverColorB})`,
                          }}
                        >
                          <Disc3 className={`w-16 h-16 text-white/90 ${isPlaying ? 'animate-spin' : ''}`} />
                        </div>
                      )}
                    </div>

                    <div className="text-center px-2">
                      <h4 className="text-sm font-black text-white truncate">{activeTrack.title}</h4>
                      <p className="text-xs text-slate-400 truncate">{activeTrack.artist}</p>
                      <p className="text-[10px] text-[#1DB954] font-bold mt-0.5 truncate">
                        {activeTrack.album} ·{' '}
                        {spotifyDeviceId && activeTrack.spotifyUri
                          ? 'Spotify Web Playback SDK'
                          : t.fullTrackBadge}
                      </p>
                    </div>

                    {canSeekTrack && (
                      <div className="space-y-1 px-1">
                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, Math.floor(trackDurationSec))}
                          value={Math.min(Math.floor(trackCurrentSec), Math.floor(trackDurationSec))}
                          onChange={(e) => onSeekTrack(Number(e.target.value))}
                          aria-label="Seek track"
                          className="w-full accent-[#1DB954] h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>{formatDuration(trackCurrentSec * 1000)}</span>
                          <span>{formatDuration(trackDurationSec * 1000)}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        disabled={!canSeekTrack}
                        onClick={() => {
                          sound.phoneClick();
                          onSeekTrack(Math.max(0, trackCurrentSec - 15));
                        }}
                        title={t.seekBackward15}
                        className="w-8 h-8 rounded-full bg-[#242429] hover:bg-[#323239] disabled:opacity-40 text-slate-200 flex items-center justify-center text-[9px] font-bold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onPrevTrack();
                        }}
                        aria-label="Previous"
                        className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                      >
                        <SkipBack className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onTogglePlay();
                        }}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        className="w-12 h-12 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black flex items-center justify-center shadow-lg"
                      >
                        {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onNextTrack();
                        }}
                        aria-label="Next"
                        className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
                      >
                        <SkipForward className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        disabled={!canSeekTrack}
                        onClick={() => {
                          sound.phoneClick();
                          onSeekTrack(Math.min(trackDurationSec, trackCurrentSec + 15));
                        }}
                        title={t.seekForward15}
                        className="w-8 h-8 rounded-full bg-[#242429] hover:bg-[#323239] disabled:opacity-40 text-slate-200 flex items-center justify-center text-[9px] font-bold"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* SEARCH VIEW (Spotify Songs & Playlists when connected + Full-Length Music) */}
                {spotifyView === 'search' && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#242429] border border-white/10 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#1DB954]"
                      />
                    </div>

                    {searching && <p className="text-[11px] text-slate-400">Searching Spotify...</p>}

                    {searchQuery.trim() && searchPlaylistResults.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1DB954]">
                          {t.spotifyPlaylistsResults}
                        </p>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {searchPlaylistResults.slice(0, 8).map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => openSpotifyPlaylist(pl)}
                              className="w-24 shrink-0 p-1.5 rounded-xl bg-[#18181B] hover:bg-[#232329] text-left space-y-1 border border-white/5"
                            >
                              {pl.coverUrl ? (
                                <img
                                  src={pl.coverUrl}
                                  alt={pl.name}
                                  className="w-full aspect-square rounded-lg object-cover"
                                />
                              ) : (
                                <div className="w-full aspect-square rounded-lg bg-[#282828] flex items-center justify-center">
                                  <ListMusic className="w-5 h-5 text-[#1DB954]" />
                                </div>
                              )}
                              <p className="text-[10px] font-bold text-white truncate">{pl.name}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {(searchQuery.trim() ? searchResults : [...localTracks, ...featuredHits, ...BUILTIN_TUNISIA_TRACKS]).map(
                        (tr, _idx, arr) => {
                          const isCurr = tr.id === activeTrack.id;
                          return (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => {
                                sound.phoneClick();
                                onSelectTrack(tr, arr);
                              }}
                              className={`w-full p-2 rounded-xl flex items-center gap-2.5 text-left transition-colors ${
                                isCurr ? 'bg-[#1DB954]/20 border border-[#1DB954]/50' : 'bg-[#18181B] hover:bg-[#222227]'
                              }`}
                            >
                              {tr.coverUrl ? (
                                <img
                                  src={tr.coverUrl}
                                  alt={tr.album}
                                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                                  style={{
                                    background: `linear-gradient(135deg, ${tr.coverColorA}, ${tr.coverColorB})`,
                                  }}
                                >
                                  <Disc3 className="w-4 h-4 text-white/90" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className={`text-xs font-bold truncate ${isCurr ? 'text-[#1DB954]' : 'text-white'}`}>
                                  {tr.title}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">{tr.artist}</p>
                              </div>
                              <span className="text-[10px] text-[#1DB954] font-bold tabular-nums">
                                {formatDuration(tr.durationMs)}
                              </span>
                            </button>
                          );
                        }
                      )}
                      {searchQuery.trim() && !searching && searchResults.length === 0 && searchPlaylistResults.length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-4">{t.noResults}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* HOME VIEW (Added Full Songs + Real Full-Length Tunisian/World Tracks + Spotify Albums) */}
                {spotifyView === 'home' && (
                  <div className="space-y-3">
                    {/* Hidden File Picker for User's Own Full Audio Files */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          onAddLocalSongs(e.target.files);
                          e.target.value = '';
                        }
                      }}
                    />

                    {/* User's Added Full-Length Songs */}
                    {localTracks.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1DB954]">
                            {t.mySongsTitle}
                          </p>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-2 py-0.5 rounded-md bg-[#1DB954]/20 text-[#1DB954] text-[10px] font-bold inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{t.addMySongs}</span>
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {localTracks.map((tr) => {
                            const isCurr = tr.id === activeTrack.id;
                            return (
                              <button
                                key={tr.id}
                                type="button"
                                onClick={() => {
                                  sound.phoneClick();
                                  onSelectTrack(tr, localTracks);
                                }}
                                className={`w-full p-2 rounded-xl flex items-center gap-2.5 text-left transition-colors ${
                                  isCurr
                                    ? 'bg-[#1DB954]/20 border border-[#1DB954]/50'
                                    : 'bg-[#18181B] hover:bg-[#232329]'
                                }`}
                              >
                                <div
                                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                                  style={{
                                    background: `linear-gradient(135deg, ${tr.coverColorA}, ${tr.coverColorB})`,
                                  }}
                                >
                                  <Disc3 className="w-4 h-4 text-white" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className={`text-xs font-extrabold truncate ${isCurr ? 'text-[#1DB954]' : 'text-white'}`}>
                                    {tr.title}
                                  </p>
                                  <p className="text-[10px] text-slate-400 tabular-nums">
                                    {formatDuration(tr.durationMs)} · {t.fullTrackBadge}
                                  </p>
                                </div>
                                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                                  {isCurr && isPlaying ? (
                                    <Pause className="w-3.5 h-3.5 text-[#1DB954]" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 text-white ml-0.5" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Spotify Account Liked Songs & Playlists (first when connected) */}
                    {spotifyStatus.connected && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={openLikedSongs}
                          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-indigo-700/80 to-emerald-700/60 hover:from-indigo-600/80 hover:to-emerald-600/70 flex items-center gap-2.5 text-left border border-white/10"
                        >
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-teal-300 flex items-center justify-center shrink-0">
                            <Heart className="w-5 h-5 text-white fill-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-white truncate">{t.likedSongs}</p>
                            <p className="text-[10px] text-slate-200">
                              {likedSongsCount > 0 ? `${likedSongsCount}+ tracks` : 'Spotify Library'}
                            </p>
                          </div>
                        </button>

                        {spotifyPlaylists.length > 0 && (
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1DB954] mb-1.5">
                              {t.spotifyPlaylists}
                            </p>
                            <div className="space-y-1.5">
                              {spotifyPlaylists.map((pl) => (
                                <div
                                  key={pl.id}
                                  className="p-2 rounded-xl bg-[#18181B] hover:bg-[#232329] flex items-center gap-2.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() => openSpotifyPlaylist(pl)}
                                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                                  >
                                    {pl.coverUrl ? (
                                      <img
                                        src={pl.coverUrl}
                                        alt={pl.name}
                                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 rounded-lg bg-[#282828] flex items-center justify-center shrink-0">
                                        <ListMusic className="w-4 h-4 text-[#1DB954]" />
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-white truncate">{pl.name}</p>
                                      <p className="text-[10px] text-slate-400">{pl.trackCount} tracks</p>
                                    </div>
                                  </button>
                                  {spotifyStatus.profile?.product === 'premium' && spotifyDeviceId && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sound.phoneClick();
                                        onPlayPlaylist(pl.uri);
                                      }}
                                      aria-label={t.playPlaylist}
                                      className="w-8 h-8 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black flex items-center justify-center shrink-0"
                                    >
                                      <Play className="w-3.5 h-3.5 ml-0.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Real Full-Length Streaming Tracks (3-6+ min, no 30s cuts!) */}
                    {featuredHits.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1DB954]">
                            {t.tunisianHits}
                          </p>
                          {localTracks.length === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.phoneClick();
                                fileInputRef.current?.click();
                              }}
                              className="px-2 py-0.5 rounded-md bg-[#242429] hover:bg-[#2f2f36] text-[#1DB954] text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{t.addMySongs}</span>
                            </button>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {featuredHits.map((tr) => {
                            const isCurr = tr.id === activeTrack.id;
                            return (
                              <button
                                key={tr.id}
                                type="button"
                                onClick={() => {
                                  sound.phoneClick();
                                  onSelectTrack(tr, featuredHits);
                                }}
                                className={`w-full p-2 rounded-xl flex items-center gap-2.5 text-left transition-colors ${
                                  isCurr
                                    ? 'bg-[#1DB954]/20 border border-[#1DB954]/50'
                                    : 'bg-[#18181B] hover:bg-[#232329]'
                                }`}
                              >
                                {tr.coverUrl ? (
                                  <img
                                    src={tr.coverUrl}
                                    alt={tr.album}
                                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                                  />
                                ) : (
                                  <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                                    style={{
                                      background: `linear-gradient(135deg, ${tr.coverColorA}, ${tr.coverColorB})`,
                                    }}
                                  >
                                    <Disc3 className="w-4 h-4 text-white" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className={`text-xs font-extrabold truncate ${isCurr ? 'text-[#1DB954]' : 'text-white'}`}>
                                    {tr.title}
                                  </p>
                                  <p className="text-[10px] text-slate-400 truncate">
                                    {tr.artist} · <span className="text-[#1DB954] font-bold">{formatDuration(tr.durationMs)}</span>
                                  </p>
                                </div>
                                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                                  {isCurr && isPlaying ? (
                                    <Pause className="w-3.5 h-3.5 text-[#1DB954]" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 text-white ml-0.5" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Built-in Regional Instrumental Radio */}
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                        {t.instrumentalRadio}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {BUILTIN_PLAYLISTS.map((pl) => (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => openBuiltinPlaylist(pl)}
                            className="p-2 rounded-xl bg-[#18181B] hover:bg-[#232329] text-left border border-white/5 space-y-1 transition-colors"
                          >
                            <div
                              className="h-10 rounded-lg flex items-end p-1.5"
                              style={{
                                background: `linear-gradient(135deg, ${pl.colorA}, ${pl.colorB})`,
                              }}
                            >
                              <Music2 className="w-3.5 h-3.5 text-white/90" />
                            </div>
                            <p className="text-[10px] font-extrabold text-white truncate">{pl.name}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Playlist Track Drill-down */}
                {spotifyView === 'playlist' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold text-white truncate flex-1">
                        {selectedPlaylistTitle}
                      </h4>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {selectedPlaylistUri && spotifyStatus.profile?.product === 'premium' && spotifyDeviceId && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.phoneClick();
                              onPlayPlaylist(
                                selectedPlaylistUri,
                                selectedPlaylistTracks[0],
                                selectedPlaylistTracks
                              );
                            }}
                            className="px-2.5 py-1 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black text-[10px] font-black inline-flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" />
                            <span>{t.playPlaylist}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            sound.phoneClick();
                            setSpotifyView('home');
                          }}
                          className="text-[10px] font-bold text-[#1DB954]"
                        >
                          ← Back
                        </button>
                      </div>
                    </div>
                    {loadingPlaylist ? (
                      <p className="text-xs text-slate-400 py-4 text-center">Loading tracks...</p>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedPlaylistTracks.map((tr) => {
                          const isCurr = tr.id === activeTrack.id;
                          return (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => {
                                sound.phoneClick();
                                onSelectTrack(tr, selectedPlaylistTracks);
                              }}
                              className={`w-full p-2 rounded-xl flex items-center gap-2.5 text-left ${
                                isCurr ? 'bg-[#1DB954]/20 border border-[#1DB954]/50' : 'bg-[#18181B] hover:bg-[#232329]'
                              }`}
                            >
                              {tr.coverUrl ? (
                                <img
                                  src={tr.coverUrl}
                                  alt={tr.album}
                                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                                  style={{
                                    background: `linear-gradient(135deg, ${tr.coverColorA}, ${tr.coverColorB})`,
                                  }}
                                >
                                  <Disc3 className="w-4 h-4 text-white" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className={`text-xs font-bold truncate ${isCurr ? 'text-[#1DB954]' : 'text-white'}`}>
                                  {tr.title}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">{tr.artist}</p>
                              </div>
                              <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                                {formatDuration(tr.durationMs)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* WEATHER & TIME TAB */}
            {tab === 'weather' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-[#18181B] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-amber-400" />
                    <div>
                      <p className="text-[10px] text-slate-400">{t.regionLabel}</p>
                      <p className="text-xs font-extrabold text-white">{regionLabelMap[currentRegion]}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-amber-300">
                    {resolvedWeather} · {resolvedTimeOfDay}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold text-slate-300 mb-1.5">{t.weatherTitle}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'auto' as WeatherMode, label: t.autoMode, icon: Sparkles },
                      { id: 'clear' as WeatherMode, label: t.sunny, icon: Sun },
                      { id: 'sandstorm' as WeatherMode, label: t.sandstorm, icon: Wind },
                      { id: 'rain' as WeatherMode, label: t.rainThunder, icon: CloudLightning },
                      { id: 'fog' as WeatherMode, label: t.foggy, icon: CloudFog },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onChangeWeatherMode(id);
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 text-[11px] font-bold ${
                          weatherMode === id
                            ? 'bg-[#1DB954]/20 border-[#1DB954] text-white'
                            : 'bg-[#18181B] border-white/5 text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold text-slate-300 mb-1.5">{t.timeOfDayTitle}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'auto' as TimeOfDayMode, label: t.autoMode, icon: Sparkles },
                      { id: 'day' as TimeOfDayMode, label: t.dayTime, icon: Sun },
                      { id: 'sunset' as TimeOfDayMode, label: t.sunsetTime, icon: Sunset },
                      { id: 'night' as TimeOfDayMode, label: t.nightTime, icon: Moon },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onChangeTimeOfDayMode(id);
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 text-[11px] font-bold ${
                          timeOfDayMode === id
                            ? 'bg-sky-500/20 border-sky-400 text-white'
                            : 'bg-[#18181B] border-white/5 text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SETTINGS TAB */}
            {tab === 'settings' && (
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-extrabold text-slate-300 mb-1.5">{t.graphicsQuality}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'high' as GraphicsQuality, label: t.qualityHigh },
                      { id: 'medium' as GraphicsQuality, label: t.qualityMedium },
                      { id: 'battery' as GraphicsQuality, label: t.qualityBattery },
                    ].map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onChangeGraphicsQuality(q.id);
                        }}
                        className={`py-2 px-1.5 rounded-xl border text-[10px] font-extrabold ${
                          graphicsQuality === q.id
                            ? 'bg-[#1DB954] border-[#1DB954] text-black'
                            : 'bg-[#18181B] border-white/10 text-slate-300'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#18181B] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">{t.settingsTitle}</span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.phoneClick();
                        onToggleMute();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#282828] text-[10px] font-bold inline-flex items-center gap-1"
                    >
                      {muted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-[#1DB954]" />}
                      <span>{muted ? t.soundOff : t.soundOn}</span>
                    </button>
                  </div>

                  {[
                    { label: t.musicVolume, value: musicVolume, onChange: onChangeMusicVolume },
                    { label: t.ambientVolume, value: ambientVolume, onChange: onChangeAmbientVolume },
                    { label: t.sfxVolume, value: sfxVolume, onChange: onChangeSfxVolume },
                  ].map((slider) => (
                    <label key={slider.label} className="block space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-300 font-bold">
                        <span>{slider.label}</span>
                        <span className="tabular-nums">{Math.round(slider.value * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(slider.value * 100)}
                        onChange={(e) => slider.onChange(Number(e.target.value) / 100)}
                        className="w-full accent-[#1DB954] h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                <div className="p-3 rounded-2xl bg-[#18181B] border border-white/10 space-y-2">
                  <p className="text-[11px] font-extrabold text-slate-300">{t.npcVoiceLabel}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'regional' as NpcVoiceMode, label: t.voiceRegional },
                      { id: 'match_ui' as NpcVoiceMode, label: t.voiceMatchUi },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sound.phoneClick();
                          onChangeNpcVoiceMode(opt.id);
                        }}
                        className={`py-2 px-2 rounded-xl border text-[10px] font-extrabold ${
                          npcVoiceMode === opt.id
                            ? 'bg-[#1DB954] border-[#1DB954] text-black'
                            : 'bg-[#242429] border-white/10 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {onOpenVoiceStudio && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.phoneClick();
                        onOpenVoiceStudio();
                      }}
                      className="w-full py-2 px-2.5 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{t.voiceStudioTitle}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Persistent Spotify Now-Playing Dock inside the Phone */}
          {!(tab === 'spotify' && spotifyView === 'player') && (
            <div className="px-3 py-2 bg-[#1A1A1F] border-t border-white/10 space-y-1.5 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.phoneClick();
                    setTab('spotify');
                    setSpotifyView('player');
                  }}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left"
                >
                  {activeTrack.coverUrl ? (
                    <img
                      src={activeTrack.coverUrl}
                      alt={activeTrack.album}
                      className="w-9 h-9 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${activeTrack.coverColorA}, ${activeTrack.coverColorB})`,
                      }}
                    >
                      <Disc3 className={`w-4 h-4 text-white ${isPlaying ? 'animate-spin' : ''}`} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold text-white truncate">{activeTrack.title}</p>
                    <p className="text-[9px] text-slate-400 truncate">
                      {activeTrack.artist} · {spotifyDeviceId && activeTrack.spotifyUri ? 'Spotify SDK' : activeTrack.isFullTrack ? t.fullTrackBadge : t.instrumentalRadio}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      onPrevTrack();
                    }}
                    aria-label="Previous"
                    className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-200"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      onTogglePlay();
                    }}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-8 h-8 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-black flex items-center justify-center shadow"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.phoneClick();
                      onNextTrack();
                    }}
                    aria-label="Next"
                    className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-200"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Full-track seekable time progress bar (supports Spotify Web Playback SDK & Audio Streams) */}
              {canSeekTrack && (
                <div className="flex items-center gap-1.5 text-[9px] text-slate-400 tabular-nums">
                  <span>{formatDuration(trackCurrentSec * 1000)}</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, Math.floor(trackDurationSec))}
                    value={Math.min(Math.floor(trackCurrentSec), Math.floor(trackDurationSec))}
                    onChange={(e) => onSeekTrack(Number(e.target.value))}
                    aria-label="Seek track"
                    className="flex-1 accent-[#1DB954] h-1 bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <span>{formatDuration(trackDurationSec * 1000)}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Volume2 className="w-3 h-3 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                  aria-label={t.musicVolume}
                  className="w-full accent-[#1DB954] h-1 bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Smartphone Bottom App Navigation Bar */}
          <div className="px-3 py-1.5 bg-[#0C0C0E] border-t border-white/10 grid grid-cols-3 gap-1 shrink-0">
            {[
              { id: 'spotify' as PhoneTab, label: t.spotifyTitle, icon: Music2 },
              { id: 'weather' as PhoneTab, label: t.weatherTitle, icon: Sliders },
              { id: 'settings' as PhoneTab, label: t.settingsTitle, icon: Settings2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.phoneClick();
                  setTab(id);
                }}
                className={`py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                  tab === id ? 'text-[#1DB954] bg-white/5' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
