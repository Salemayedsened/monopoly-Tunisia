import { MusicTrack, RegionId, SpotifyPlaylistSummary, SpotifyProfile } from '../types/game';

export interface SpotifyAuthStatus {
  configured: boolean;
  connected: boolean;
  profile: SpotifyProfile | null;
}

export async function fetchSpotifyStatus(): Promise<SpotifyAuthStatus> {
  try {
    const res = await fetch('/api/auth/status', { credentials: 'include' });
    if (!res.ok) return { configured: false, connected: false, profile: null };
    return (await res.json()) as SpotifyAuthStatus;
  } catch {
    return { configured: false, connected: false, profile: null };
  }
}

export async function connectSpotifyPopup(): Promise<void> {
  const res = await fetch('/api/auth/url', { credentials: 'include' });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Spotify OAuth is not configured yet.');
  }

  const popup = window.open(
    data.url,
    'spotify_oauth',
    'width=500,height=700,menubar=no,toolbar=no,status=no'
  );
  if (!popup) {
    throw new Error('Popup blocked. Please allow popups for Spotify sign-in.');
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(pollTimer);
      window.clearTimeout(timeoutTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popup && event.source && event.source !== popup) return;
      const msg = event.data as { type?: string; error?: string } | null;
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        settled = true;
        cleanup();
        resolve();
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        settled = true;
        cleanup();
        reject(new Error(msg.error || 'Spotify authentication failed.'));
      }
    };

    const pollTimer = window.setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        // Check status in case cookie was set right before close
        fetchSpotifyStatus()
          .then((status) => {
            if (status.connected) resolve();
            else reject(new Error('Sign-in window closed before completing.'));
          })
          .catch(() => reject(new Error('Sign-in cancelled.')));
      }
    }, 500);

    const timeoutTimer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('Spotify login timed out.'));
      }
    }, 180_000);

    window.addEventListener('message', onMessage);
  });
}

export async function logoutSpotify(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
}

interface RawSpotifyImage {
  url: string;
}

interface RawSpotifyTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists?: Array<{ name: string }>;
  album?: {
    name: string;
    images?: RawSpotifyImage[];
  };
}

interface RawSpotifyPlaylist {
  id: string;
  name: string;
  description?: string;
  uri: string;
  images?: RawSpotifyImage[];
  tracks?: { total?: number };
}

function mapSpotifyTrack(
  raw: RawSpotifyTrack,
  fallbackRegion: RegionId = 'urban',
  spotifyContextUri?: string
): MusicTrack {
  return {
    id: `sp_${raw.id}`,
    title: raw.name,
    artist: raw.artists?.map((a) => a.name).join(', ') || 'Spotify Artist',
    album: raw.album?.name || 'Spotify',
    durationMs: raw.duration_ms || 180_000,
    coverColorA: '#1DB954',
    coverColorB: '#0F172A',
    coverUrl: raw.album?.images?.[0]?.url || null,
    region: fallbackRegion,
    spotifyUri: raw.uri,
    spotifyContextUri,
    previewUrl: null,
    isFullTrack: true,
  };
}

function mapSpotifyPlaylist(pl: RawSpotifyPlaylist): SpotifyPlaylistSummary {
  return {
    id: pl.id,
    name: pl.name,
    description: pl.description || '',
    trackCount: pl.tracks?.total ?? 0,
    coverUrl: pl.images?.[0]?.url || null,
    uri: pl.uri,
  };
}

export async function fetchSpotifyPlaylists(): Promise<SpotifyPlaylistSummary[]> {
  const res = await fetch('/api/spotify/playlists', { credentials: 'include' });
  if (!res.ok) return [];
  const data = (await res.json()) as { items?: RawSpotifyPlaylist[] };
  return (data.items || []).filter((pl) => Boolean(pl?.id && pl?.name)).map(mapSpotifyPlaylist);
}

export async function fetchSpotifyLikedTracks(): Promise<MusicTrack[]> {
  const res = await fetch('/api/spotify/liked', { credentials: 'include' });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    items?: Array<{ track?: RawSpotifyTrack | null }>;
  };
  return (data.items || [])
    .map((item) => item.track)
    .filter((t): t is RawSpotifyTrack => Boolean(t && t.id && t.name))
    .map((t) => mapSpotifyTrack(t));
}

export async function fetchSpotifyPlaylistTracks(
  playlistId: string,
  playlistUri?: string
): Promise<MusicTrack[]> {
  const res = await fetch(`/api/spotify/playlist/${encodeURIComponent(playlistId)}`, {
    credentials: 'include',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    items?: Array<{ track?: RawSpotifyTrack | null }>;
  };
  return (data.items || [])
    .map((item) => item.track)
    .filter((t): t is RawSpotifyTrack => Boolean(t && t.id && t.name))
    .map((t) => mapSpotifyTrack(t, 'urban', playlistUri));
}

export async function searchSpotifyCatalog(query: string): Promise<{
  tracks: MusicTrack[];
  playlists: SpotifyPlaylistSummary[];
}> {
  const q = query.trim();
  if (!q) return { tracks: [], playlists: [] };
  const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(q)}`, {
    credentials: 'include',
  });
  if (!res.ok) return { tracks: [], playlists: [] };
  const data = (await res.json()) as {
    tracks?: { items?: RawSpotifyTrack[] };
    playlists?: { items?: Array<RawSpotifyPlaylist | null> };
  };
  return {
    tracks: (data.tracks?.items || [])
      .filter((t): t is RawSpotifyTrack => Boolean(t && t.id && t.name))
      .map((t) => mapSpotifyTrack(t)),
    playlists: (data.playlists?.items || [])
      .filter((pl): pl is RawSpotifyPlaylist => Boolean(pl && pl.id && pl.name))
      .map(mapSpotifyPlaylist),
  };
}

export async function searchSpotifyTracks(query: string): Promise<MusicTrack[]> {
  const result = await searchSpotifyCatalog(query);
  return result.tracks;
}

export async function spotifyTransferPlayback(deviceId: string, play = false): Promise<boolean> {
  const res = await fetch('/api/spotify/transfer', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId, play }),
  });
  return res.ok;
}

export async function spotifyPlay(params: {
  deviceId?: string | null;
  uris?: string[];
  contextUri?: string;
  offset?: { position?: number; uri?: string };
  positionMs?: number;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/spotify/play', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (res.ok) return { ok: true };
  const errData = (await res.json().catch(() => ({}))) as {
    error?: { message?: string } | string;
  };
  const msg =
    typeof errData.error === 'string'
      ? errData.error
      : errData.error?.message || 'Playback request failed';
  return { ok: false, error: msg };
}

export async function spotifyPause(deviceId?: string | null): Promise<boolean> {
  const res = await fetch('/api/spotify/pause', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: deviceId || undefined }),
  });
  return res.ok;
}

export async function spotifyNext(deviceId?: string | null): Promise<boolean> {
  const res = await fetch('/api/spotify/next', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: deviceId || undefined }),
  });
  return res.ok;
}

export async function spotifyPrevious(deviceId?: string | null): Promise<boolean> {
  const res = await fetch('/api/spotify/previous', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: deviceId || undefined }),
  });
  return res.ok;
}

export async function spotifySeek(positionMs: number, deviceId?: string | null): Promise<boolean> {
  const res = await fetch('/api/spotify/seek', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ positionMs: Math.max(0, Math.round(positionMs)), deviceId: deviceId || undefined }),
  });
  return res.ok;
}

export async function spotifySetVolume(
  volumePercent: number,
  deviceId?: string | null
): Promise<boolean> {
  const res = await fetch('/api/spotify/volume', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ volumePercent, deviceId: deviceId || undefined }),
  });
  return res.ok;
}

// --- Spotify Web Playback SDK (Full-Track Streaming for Spotify Premium) ---
export interface SpotifySDKStatePayload {
  paused: boolean;
  position: number;
  duration: number;
  track_window?: {
    current_track?: {
      id?: string;
      uri?: string;
      name?: string;
      duration_ms?: number;
      artists?: Array<{ name: string }>;
      album?: { name?: string; images?: RawSpotifyImage[] };
    };
  };
}

export interface SpotifyPlaybackSnapshot {
  paused: boolean;
  positionMs: number;
  durationMs: number;
  track: MusicTrack | null;
}

interface SpotifySDKPlayer {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  activateElement: () => Promise<void>;
  setVolume: (vol: number) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  getCurrentState: () => Promise<SpotifySDKStatePayload | null>;
  addListener: (event: string, cb: (payload: unknown) => void) => void;
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (opts: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume: number;
        enableMediaSession?: boolean;
      }) => SpotifySDKPlayer;
    };
  }
}

export class SpotifyWebPlayerManager {
  private player: SpotifySDKPlayer | null = null;
  private scriptLoaded = false;

  public async init(params: {
    volume: number;
    onReady: (deviceId: string) => void;
    onNotReady: () => void;
    onPlaybackSnapshot?: (snapshot: SpotifyPlaybackSnapshot) => void;
    onError?: (msg: string) => void;
  }): Promise<void> {
    if (this.player) return;

    await this.loadSdkScript();
    if (!window.Spotify?.Player) {
      params.onError?.('Spotify Web Playback SDK unavailable in this browser.');
      return;
    }

    const player = new window.Spotify.Player({
      name: 'Monopoly Tunisia Smartphone',
      volume: params.volume,
      enableMediaSession: true,
      getOAuthToken: (cb) => {
        fetch('/api/spotify/token', { credentials: 'include' })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { accessToken?: string } | null) => {
            if (d?.accessToken) cb(d.accessToken);
            else params.onError?.('Spotify session expired. Please reconnect.');
          })
          .catch(() => {
            params.onError?.('Unable to fetch Spotify token.');
          });
      },
    });

    player.addListener('ready', (payload) => {
      const p = payload as { device_id?: string };
      if (p?.device_id) params.onReady(p.device_id);
    });

    player.addListener('not_ready', () => {
      params.onNotReady();
    });

    player.addListener('player_state_changed', (payload) => {
      const st = payload as SpotifySDKStatePayload | null;
      if (!st) return;
      const sdkTrack = st.track_window?.current_track;
      const mappedTrack: MusicTrack | null =
        sdkTrack && sdkTrack.uri
          ? {
              id: `sp_${sdkTrack.id || sdkTrack.uri}`,
              title: sdkTrack.name || 'Spotify Track',
              artist: sdkTrack.artists?.map((a) => a.name).join(', ') || 'Spotify Artist',
              album: sdkTrack.album?.name || 'Spotify',
              durationMs: st.duration || sdkTrack.duration_ms || 180_000,
              coverColorA: '#1DB954',
              coverColorB: '#0F172A',
              coverUrl: sdkTrack.album?.images?.[0]?.url || null,
              region: 'urban',
              spotifyUri: sdkTrack.uri,
              previewUrl: null,
              isFullTrack: true,
            }
          : null;

      params.onPlaybackSnapshot?.({
        paused: Boolean(st.paused),
        positionMs: st.position || 0,
        durationMs: st.duration || sdkTrack?.duration_ms || 0,
        track: mappedTrack,
      });
    });

    player.addListener('initialization_error', (payload) => {
      const e = payload as { message?: string };
      params.onError?.(
        e?.message || 'Browser DRM (EME) unsupported for Spotify Web Playback SDK.'
      );
    });
    player.addListener('authentication_error', (payload) => {
      const e = payload as { message?: string };
      params.onError?.(e?.message || 'Spotify authentication expired. Reconnect account.');
    });
    player.addListener('account_error', (payload) => {
      const e = payload as { message?: string };
      params.onError?.(e?.message || 'Spotify Premium is required by Spotify Web Playback SDK.');
    });

    const connected = await player.connect();
    if (!connected) {
      params.onError?.('Could not connect Spotify Web Playback SDK.');
      return;
    }
    this.player = player;
  }

  private loadSdkScript(): Promise<void> {
    if (window.Spotify?.Player) return Promise.resolve();
    if (this.scriptLoaded) {
      return new Promise((resolve) => {
        const check = window.setInterval(() => {
          if (window.Spotify?.Player) {
            window.clearInterval(check);
            resolve();
          }
        }, 150);
      });
    }
    this.scriptLoaded = true;
    return new Promise((resolve, reject) => {
      window.onSpotifyWebPlaybackSDKReady = () => resolve();
      const script = document.createElement('script');
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load Spotify SDK'));
      document.body.appendChild(script);
    });
  }

  public activateElement(): Promise<void> {
    if (!this.player?.activateElement) return Promise.resolve();
    return this.player.activateElement().catch(() => {});
  }

  public resume(): Promise<void> {
    return this.player ? this.player.resume().catch(() => {}) : Promise.resolve();
  }

  public pause(): Promise<void> {
    return this.player ? this.player.pause().catch(() => {}) : Promise.resolve();
  }

  public seek(positionMs: number): Promise<void> {
    return this.player
      ? this.player.seek(Math.max(0, Math.round(positionMs))).catch(() => {})
      : Promise.resolve();
  }

  public nextTrack(): Promise<void> {
    return this.player ? this.player.nextTrack().catch(() => {}) : Promise.resolve();
  }

  public previousTrack(): Promise<void> {
    return this.player ? this.player.previousTrack().catch(() => {}) : Promise.resolve();
  }

  public setVolume(vol: number) {
    this.player?.setVolume(Math.max(0, Math.min(1, vol))).catch(() => {});
  }

  public dispose() {
    this.player?.disconnect();
    this.player = null;
  }
}

export interface SpotifyEmbedPreset {
  id: string;
  title: string;
  artist: string;
  embedUrl: string;
  spotifyUri: string;
  coverUrl: string;
}

export const SPOTIFY_TUNISIA_EMBEDS: SpotifyEmbedPreset[] = [
  {
    id: 'sp_emel_tunis_diaries',
    title: 'The Tunis Diaries',
    artist: 'Emel Mathlouthi · تونس',
    embedUrl: 'https://open.spotify.com/embed/album/5c94ti7gIE7W4amqBrxh12?utm_source=generator&theme=0',
    spotifyUri: 'spotify:album:5c94ti7gIE7W4amqBrxh12',
    coverUrl: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02a5bbf053b4a25ef1404d817a',
  },
  {
    id: 'sp_dhafer_abu_nawas',
    title: 'Abu Nawas Rhapsody',
    artist: 'Dhafer Youssef · ظافر يوسف',
    embedUrl: 'https://open.spotify.com/embed/album/4iwU4rmHPrApGT7isexQ8J?utm_source=generator&theme=0',
    spotifyUri: 'spotify:album:4iwU4rmHPrApGT7isexQ8J',
    coverUrl: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e020cb3cf7c4c3bc7eb515f60f3',
  },
  {
    id: 'sp_anouar_rita',
    title: 'The Astounding Eyes Of Rita',
    artist: 'Anouar Brahem · أنور براهم',
    embedUrl: 'https://open.spotify.com/embed/album/23xoWiWxu8SmDFXwoBsLLw?utm_source=generator&theme=0',
    spotifyUri: 'spotify:album:23xoWiWxu8SmDFXwoBsLLw',
    coverUrl: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0274d02b1c1220a17842efe0f8',
  },
];

export async function fetchFeaturedTunisiaMusic(): Promise<MusicTrack[]> {
  try {
    const res = await fetch('/api/music/featured');
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: MusicTrack[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function searchPublicMusic(query: string): Promise<MusicTrack[]> {
  const q = query.trim();
  if (!q) return [];
  try {
    const res = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: MusicTrack[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function resolveSpotifyLink(urlOrUri: string): Promise<{
  title: string;
  thumbnailUrl: string | null;
  embedUrl: string;
  spotifyUri: string;
} | null> {
  try {
    const res = await fetch(`/api/music/spotify-oembed?url=${encodeURIComponent(urlOrUri.trim())}`);
    if (!res.ok) return null;
    return (await res.json()) as {
      title: string;
      thumbnailUrl: string | null;
      embedUrl: string;
      spotifyUri: string;
    };
  } catch {
    return null;
  }
}
