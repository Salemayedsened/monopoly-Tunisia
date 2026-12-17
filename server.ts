import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { MultiplayerServer } from './server/multiplayerServer.ts';
import { ProgressionStore } from './server/progressionStore.ts';
import { SocialStore } from './server/socialStore.ts';
import {
  ACCESSORY_ITEMS,
  CHARACTER_SKINS,
  DICE_SKINS,
  OUTFIT_ITEMS,
  PET_ITEMS,
} from './src/data/rewardsData.ts';
import type { AchievementId, MissionId, MysteryBoxTier, TokenId, WeeklyMissionId } from './src/types/game.ts';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSessionEntry,
  getRedirectUri,
  getSessionEntry,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSessionEntry,
} from './server/oauthHelpers.ts';

const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
].join(' ');

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

function getSpotifyCredentials(): { clientId: string; clientSecret: string } {
  return {
    clientId: process.env['SPOTIFY_CLIENT_ID']?.trim() || '',
    clientSecret: process.env['SPOTIFY_CLIENT_SECRET']?.trim() || '',
  };
}

function getBasicAuthHeader(clientId: string, clientSecret: string): string {
  return `Basic ${Buffer.from(`${clientId}:${clientSecret}`, 'utf8').toString('base64')}`;
}

async function ensureValidSpotifyToken(
  sessionId: string | undefined,
  forceRefresh = false
): Promise<string | null> {
  const entry = getSessionEntry(sessionId);
  if (!entry) return null;

  if (!forceRefresh && Date.now() < entry.tokenExpiresAt - 60_000) {
    return entry.accessToken;
  }

  if (!entry.refreshToken || !sessionId) {
    return forceRefresh ? null : entry.accessToken;
  }

  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId || !clientSecret) return null;

  try {
    const resp = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: {
        Authorization: getBasicAuthHeader(clientId, clientSecret),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: entry.refreshToken,
      }),
    });

    if (!resp.ok) {
      return null;
    }

    const data = (await resp.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) return null;

    saveSessionEntry(sessionId, {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || entry.refreshToken,
      tokenExpiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    });
    return data.access_token;
  } catch {
    return null;
  }
}

async function spotifyApiFetch(
  sessionId: string | undefined,
  apiPath: string,
  init: RequestInit = {}
): Promise<Response | null> {
  let token = await ensureValidSpotifyToken(sessionId, false);
  if (!token) return null;

  const makeHeaders = (t: string): Record<string, string> => ({
    ...(init.headers as Record<string, string> | undefined),
    Authorization: `Bearer ${t}`,
  });

  let apiRes = await fetch(`${SPOTIFY_API_BASE}${apiPath}`, {
    ...init,
    headers: makeHeaders(token),
  });

  if (apiRes.status === 401) {
    token = await ensureValidSpotifyToken(sessionId, true);
    if (!token) return apiRes;
    apiRes = await fetch(`${SPOTIFY_API_BASE}${apiPath}`, {
      ...init,
      headers: makeHeaders(token),
    });
  }

  return apiRes;
}

function parseDeviceIdQuery(rawDeviceId: unknown): string {
  return typeof rawDeviceId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(rawDeviceId)
    ? `?device_id=${encodeURIComponent(rawDeviceId)}`
    : '';
}

// 1. Return Spotify OAuth authorization URL
app.get('/api/auth/url', (_req, res) => {
  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId || !clientSecret) {
    res.status(400).json({
      error: 'SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET must be configured in Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: SPOTIFY_SCOPES,
    state,
    show_dialog: 'true',
  });
  res.json({ url: `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}` });
});

// 2. OAuth Callback (register BOTH with and without trailing slash)
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
    return;
  }

  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId || !clientSecret) {
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Missing Spotify credentials'));
    return;
  }

  try {
    const tokenResp = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: getBasicAuthHeader(clientId, clientSecret),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
      error?: string;
    };

    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSessionEntry(sessionId, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      tokenExpiresAt: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
    });

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Spotify OAuth callback error:', err);
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Spotify token exchange failed'));
  }
});

// 3. Session & Spotify account status
app.get('/api/auth/status', async (req, res) => {
  const { clientId, clientSecret } = getSpotifyCredentials();
  const configured = Boolean(clientId && clientSecret);
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;

  try {
    const meRes = await spotifyApiFetch(sid, '/me');
    if (!meRes) {
      res.json({ configured, connected: false, profile: null });
      return;
    }
    if (!meRes.ok) {
      if (meRes.status === 401) {
        deleteSessionEntry(sid);
        res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
        res.json({ configured, connected: false, profile: null });
        return;
      }
      res.json({ configured, connected: true, profile: null });
      return;
    }
    const me = (await meRes.json()) as {
      id: string;
      display_name?: string;
      product?: string;
      images?: Array<{ url: string }>;
    };
    res.json({
      configured,
      connected: true,
      profile: {
        id: me.id,
        displayName: me.display_name || me.id,
        product: me.product || 'free',
        avatarUrl: me.images?.[0]?.url || null,
      },
    });
  } catch {
    res.json({ configured, connected: false, profile: null });
  }
});

// Force token refresh (CSRF origin enforced)
app.post('/api/auth/refresh', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const token = await ensureValidSpotifyToken(sid, true);
  if (!token) {
    res.status(401).json({ error: 'Session expired' });
    return;
  }
  res.json({ ok: true });
});

// 4. Logout (CSRF origin enforced)
app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSessionEntry(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// 5. Ephemeral Spotify Web Playback SDK token provider (HttpOnly cookie authenticated)
app.get('/api/spotify/token', async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const force = req.query['force'] === '1';
  const token = await ensureValidSpotifyToken(sid, force);
  if (!token) {
    res.status(401).json({ error: 'Not connected to Spotify' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ accessToken: token });
});

// 6. Spotify User Playlists
app.get('/api/spotify/playlists', async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  try {
    const apiRes = await spotifyApiFetch(sid, '/me/playlists?limit=25');
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to load Spotify playlists' });
  }
});

// 6b. Spotify User Liked Songs
app.get('/api/spotify/liked', async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  try {
    const apiRes = await spotifyApiFetch(sid, '/me/tracks?limit=30&market=from_token');
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to load liked tracks' });
  }
});

// 7. Spotify Playlist Tracks
app.get('/api/spotify/playlist/:id', async (req, res) => {
  const playlistId = req.params['id'];
  if (!playlistId || !/^[A-Za-z0-9]{10,45}$/.test(playlistId)) {
    res.status(400).json({ error: 'Invalid playlist ID' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  try {
    const apiRes = await spotifyApiFetch(
      sid,
      `/playlists/${playlistId}/tracks?limit=40&market=from_token`
    );
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to load playlist tracks' });
  }
});

// 8. Spotify Catalog Search (Tracks + Playlists)
app.get('/api/spotify/search', async (req, res) => {
  const query = typeof req.query['q'] === 'string' ? req.query['q'].trim() : '';
  if (!query || query.length > 100) {
    res.status(400).json({ error: 'Invalid search query' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  try {
    const params = new URLSearchParams({
      q: query,
      type: 'track,playlist',
      market: 'from_token',
      limit: '15',
    });
    const apiRes = await spotifyApiFetch(sid, `/search?${params.toString()}`);
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to search Spotify tracks' });
  }
});

// 9. Spotify Playback Controls (all CSRF origin enforced)
app.put('/api/spotify/transfer', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId : '';
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(deviceId)) {
    res.status(400).json({ error: 'Invalid device ID' });
    return;
  }
  try {
    const apiRes = await spotifyApiFetch(sid, '/me/player', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_ids: [deviceId], play: Boolean(req.body?.play) }),
    });
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to transfer playback device' });
  }
});

app.put('/api/spotify/play', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const qs = parseDeviceIdQuery(req.body?.deviceId);
  const uris = Array.isArray(req.body?.uris)
    ? (req.body.uris as unknown[])
        .filter((u): u is string => typeof u === 'string' && /^spotify:track:[A-Za-z0-9]+$/.test(u))
        .slice(0, 50)
    : undefined;
  const contextUri =
    typeof req.body?.contextUri === 'string' &&
    /^spotify:(playlist|album|artist):[A-Za-z0-9]+$/.test(req.body.contextUri)
      ? req.body.contextUri
      : undefined;

  const offsetObj = req.body?.offset as { position?: unknown; uri?: unknown } | undefined;
  const positionMs =
    typeof req.body?.positionMs === 'number' && Number.isFinite(req.body.positionMs) && req.body.positionMs >= 0
      ? Math.round(req.body.positionMs)
      : undefined;

  const payload: Record<string, unknown> = {};
  if (contextUri) {
    payload['context_uri'] = contextUri;
    if (offsetObj && typeof offsetObj.uri === 'string' && /^spotify:track:[A-Za-z0-9]+$/.test(offsetObj.uri)) {
      payload['offset'] = { uri: offsetObj.uri };
    } else if (offsetObj && typeof offsetObj.position === 'number' && offsetObj.position >= 0) {
      payload['offset'] = { position: Math.floor(offsetObj.position) };
    }
  } else if (uris && uris.length > 0) {
    payload['uris'] = uris;
    if (offsetObj && typeof offsetObj.uri === 'string' && uris.includes(offsetObj.uri)) {
      payload['offset'] = { uri: offsetObj.uri };
    } else if (offsetObj && typeof offsetObj.position === 'number' && offsetObj.position >= 0) {
      payload['offset'] = { position: Math.floor(offsetObj.position) };
    }
  }
  if (positionMs !== undefined) {
    payload['position_ms'] = positionMs;
  }

  try {
    const apiRes = await spotifyApiFetch(sid, `/me/player/play${qs}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: Object.keys(payload).length > 0 ? JSON.stringify(payload) : undefined,
    });
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    if (apiRes.status === 204 || apiRes.ok) {
      res.json({ ok: true });
      return;
    }
    const errBody = await apiRes.json().catch(() => ({}));
    res.status(apiRes.status).json(errBody);
  } catch {
    res.status(500).json({ error: 'Failed to trigger Spotify playback' });
  }
});

app.put('/api/spotify/pause', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const qs = parseDeviceIdQuery(req.body?.deviceId);
  try {
    const apiRes = await spotifyApiFetch(sid, `/me/player/pause${qs}`, { method: 'PUT' });
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to pause playback' });
  }
});

app.put('/api/spotify/next', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const qs = parseDeviceIdQuery(req.body?.deviceId);
  try {
    const apiRes = await spotifyApiFetch(sid, `/me/player/next${qs}`, { method: 'POST' });
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to skip track' });
  }
});

app.put('/api/spotify/previous', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const qs = parseDeviceIdQuery(req.body?.deviceId);
  try {
    const apiRes = await spotifyApiFetch(sid, `/me/player/previous${qs}`, { method: 'POST' });
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to go to previous track' });
  }
});

app.put('/api/spotify/seek', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const positionMs = Math.max(0, Math.round(Number(req.body?.positionMs ?? 0)));
  const deviceId = typeof req.body?.deviceId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(req.body.deviceId)
    ? `&device_id=${encodeURIComponent(req.body.deviceId)}`
    : '';
  try {
    const apiRes = await spotifyApiFetch(
      sid,
      `/me/player/seek?position_ms=${positionMs}${deviceId}`,
      { method: 'PUT' }
    );
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to seek track' });
  }
});

app.put('/api/spotify/volume', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const pct = Math.max(0, Math.min(100, Math.round(Number(req.body?.volumePercent ?? 70))));
  const deviceId = typeof req.body?.deviceId === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(req.body.deviceId)
    ? `&device_id=${encodeURIComponent(req.body.deviceId)}`
    : '';
  try {
    const apiRes = await spotifyApiFetch(
      sid,
      `/me/player/volume?volume_percent=${pct}${deviceId}`,
      { method: 'PUT' }
    );
    if (!apiRes) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }
    res.status(apiRes.status === 204 ? 200 : apiRes.status).json({ ok: apiRes.ok || apiRes.status === 204 });
  } catch {
    res.status(500).json({ error: 'Failed to set volume' });
  }
});

// 10. Public Real Full-Length Music Catalog & Search (Audius Full Streams ONLY — zero 30s previews)
interface RawAudiusTrack {
  id?: string;
  title?: string;
  duration?: number;
  user?: { name?: string };
  genre?: string;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
  } | null;
}

function mapAudiusTrack(
  item: RawAudiusTrack,
  fallbackRegion: 'desert' | 'coast' | 'historic' | 'urban' = 'urban'
) {
  const id = String(item.id || '');
  return {
    id: `au_${id}`,
    title: item.title || 'Track',
    artist: item.user?.name || 'Artist',
    album: item.genre || 'Full Track',
    durationMs: (item.duration || 180) * 1000,
    coverColorA: '#1DB954',
    coverColorB: '#0F172A',
    coverUrl: item.artwork?.['480x480'] || item.artwork?.['150x150'] || null,
    region: fallbackRegion,
    previewUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(id)}/stream?app_name=monopoly_tunisia`,
    isFullTrack: true,
  };
}

let cachedFeaturedTracks: { expiresAt: number; items: ReturnType<typeof mapAudiusTrack>[] } | null = null;

app.get('/api/music/featured', async (_req, res) => {
  if (cachedFeaturedTracks && cachedFeaturedTracks.expiresAt > Date.now()) {
    res.json({ items: cachedFeaturedTracks.items });
    return;
  }

  const queries: Array<{ term: string; region: 'desert' | 'coast' | 'historic' | 'urban' }> = [
    { term: 'tunisia', region: 'coast' },
    { term: 'arabic oud', region: 'historic' },
    { term: 'sahara desert', region: 'desert' },
    { term: 'maghreb', region: 'urban' },
    { term: 'arabian chill', region: 'coast' },
  ];

  try {
    const responses = await Promise.all(
      queries.map(async (q) => {
        const params = new URLSearchParams({
          query: q.term,
          app_name: 'monopoly_tunisia',
        });
        const r = await fetch(`https://api.audius.co/v1/tracks/search?${params.toString()}`);
        if (!r.ok) return [];
        const data = (await r.json()) as { data?: RawAudiusTrack[] };
        return (data.data || [])
          .filter((item) => Boolean(item.id && item.title && (item.duration ?? 0) >= 60))
          .slice(0, 3)
          .map((item) => mapAudiusTrack(item, q.region));
      })
    );

    const seen = new Set<string>();
    const merged = responses.flat().filter((tr) => {
      if (seen.has(tr.id)) return false;
      seen.add(tr.id);
      return true;
    });

    cachedFeaturedTracks = {
      expiresAt: Date.now() + 30 * 60 * 1000,
      items: merged,
    };
    res.json({ items: merged });
  } catch {
    res.json({ items: [] });
  }
});

app.get('/api/music/search', async (req, res) => {
  const query = typeof req.query['q'] === 'string' ? req.query['q'].trim() : '';
  if (!query || query.length > 100) {
    res.status(400).json({ error: 'Invalid search query' });
    return;
  }

  try {
    const audiusRes = await fetch(
      `https://api.audius.co/v1/tracks/search?${new URLSearchParams({
        query,
        app_name: 'monopoly_tunisia',
      }).toString()}`
    );

    if (!audiusRes.ok) {
      res.json({ items: [] });
      return;
    }

    const aData = (await audiusRes.json()) as { data?: RawAudiusTrack[] };
    const fullTracks = (aData.data || [])
      .filter((item) => Boolean(item.id && item.title && (item.duration ?? 0) >= 45))
      .slice(0, 15)
      .map((item) => mapAudiusTrack(item, 'urban'));

    res.json({ items: fullTracks });
  } catch {
    res.status(500).json({ items: [] });
  }
});

// 11. Safe Spotify oEmbed Link Resolver (only allows https://open.spotify.com/...)
app.get('/api/music/spotify-oembed', async (req, res) => {
  const raw = typeof req.query['url'] === 'string' ? req.query['url'].trim() : '';
  let canonicalUrl = '';

  const uriMatch = raw.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{10,40})$/);
  if (uriMatch) {
    canonicalUrl = `https://open.spotify.com/${uriMatch[1]}/${uriMatch[2]}`;
  } else {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'open.spotify.com') {
        res.status(400).json({ error: 'Invalid Spotify URL' });
        return;
      }
      const pathMatch = parsed.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,40})/);
      if (!pathMatch) {
        res.status(400).json({ error: 'Unsupported Spotify URL path' });
        return;
      }
      canonicalUrl = `https://open.spotify.com/${pathMatch[1]}/${pathMatch[2]}`;
    } catch {
      res.status(400).json({ error: 'Invalid URL' });
      return;
    }
  }

  try {
    const oembedRes = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`
    );
    if (!oembedRes.ok) {
      res.status(404).json({ error: 'Spotify item not found' });
      return;
    }
    const meta = (await oembedRes.json()) as {
      title?: string;
      thumbnail_url?: string;
    };
    const parts = new URL(canonicalUrl).pathname.split('/').filter(Boolean);
    const kind = parts[0];
    const id = parts[1];
    res.json({
      title: meta.title || 'Spotify',
      thumbnailUrl: meta.thumbnail_url || null,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      spotifyUri: `spotify:${kind}:${id}`,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load Spotify item' });
  }
});

const httpServer = http.createServer(app);
const multiplayerServer = new MultiplayerServer(httpServer);
const progressionStore = new ProgressionStore();
const socialStore = new SocialStore(progressionStore);

// 12. Real-Time Multiplayer ICE Servers (STUN + optional TURN) & Room Status
app.get('/api/multiplayer/ice-servers', (_req, res) => {
  const iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }> = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
  const turnUrl = process.env['TURN_SERVER_URL']?.trim();
  const turnUser = process.env['TURN_USERNAME']?.trim();
  const turnCred = process.env['TURN_CREDENTIAL']?.trim();
  if (turnUrl) {
    iceServers.push({
      urls: turnUrl,
      ...(turnUser ? { username: turnUser } : {}),
      ...(turnCred ? { credential: turnCred } : {}),
    });
  }
  res.json({ iceServers });
});

app.get('/api/multiplayer/stats', (_req, res) => {
  res.json(multiplayerServer.getGlobalStats());
});

app.get('/api/multiplayer/public-rooms', (_req, res) => {
  res.json({ rooms: multiplayerServer.getPublicRooms() });
});

app.get('/api/multiplayer/rooms/:code', (req, res) => {
  const summary = multiplayerServer.getRoomSummary(req.params['code'] || '');
  if (!summary) {
    res.status(404).json({ exists: false });
    return;
  }
  res.json(summary);
});

// 13. Progression, Rewards, Lucky Wheel, Mystery Boxes, Skins & Weekly Tournament Leaderboard
function readOwnerKey(req: express.Request): string | undefined {
  const raw = req.headers['x-player-key'];
  return typeof raw === 'string' && raw.length >= 8 ? raw.slice(0, 128) : undefined;
}

app.get('/api/progression/:playerId', (req, res) => {
  const ownerKey = readOwnerKey(req);
  const nameHint = typeof req.query['name'] === 'string' ? req.query['name'] : undefined;
  const tokenHint = typeof req.query['token'] === 'string' ? (req.query['token'] as TokenId) : undefined;
  const prog = progressionStore.getProgression(req.params['playerId'], ownerKey, nameHint, tokenHint);
  if (!prog) {
    res.status(400).json({ error: 'Invalid or unauthorized player profile' });
    return;
  }
  res.json({ progression: prog });
});

app.post('/api/progression/:playerId/sync', (req, res) => {
  const result = progressionStore.updateProfileAndSkins(req.params['playerId'], readOwnerKey(req), {
    name: typeof req.body?.name === 'string' ? req.body.name : undefined,
    token: req.body?.token,
    country: req.body?.country,
    equippedTitle: req.body?.equippedTitle,
    equippedCharacterSkin: req.body?.equippedCharacterSkin,
    equippedDiceSkin: req.body?.equippedDiceSkin,
    equippedOutfit: req.body?.equippedOutfit,
    equippedPet: req.body?.equippedPet,
    equippedAccessory: req.body?.equippedAccessory,
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/daily-login', (req, res) => {
  const result = progressionStore.claimDailyLogin(req.params['playerId'], readOwnerKey(req));
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ reward: result.reward, progression: result.progression });
});

app.post('/api/progression/:playerId/mission-event', (req, res) => {
  const event = req.body?.event;
  const validEvents = [
    'roll',
    'doubles',
    'buy_property',
    'build_shop',
    'collect_rent',
    'pass_go',
    'finish_match',
    'minigame_win',
    'business_upgrade',
  ];
  if (!validEvents.includes(event)) {
    res.status(400).json({ error: 'Invalid mission event' });
    return;
  }
  const result = progressionStore.recordMissionEvent(req.params['playerId'], readOwnerKey(req), event);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/claim-mission', (req, res) => {
  const missionId = req.body?.missionId as MissionId;
  const result = progressionStore.claimMission(req.params['playerId'], readOwnerKey(req), missionId);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/claim-achievement', (req, res) => {
  const achievementId = req.body?.achievementId as AchievementId;
  const result = progressionStore.claimAchievement(req.params['playerId'], readOwnerKey(req), achievementId);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/spin-wheel', (req, res) => {
  const usePaidSpin = Boolean(req.body?.usePaidSpin);
  const result = progressionStore.spinWheel(req.params['playerId'], readOwnerKey(req), usePaidSpin);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ result: result.result, progression: result.progression });
});

app.post('/api/progression/:playerId/open-box', (req, res) => {
  const tier = req.body?.tier as MysteryBoxTier;
  const result = progressionStore.openMysteryBox(req.params['playerId'], readOwnerKey(req), tier);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ reward: result.reward, progression: result.progression });
});

app.post('/api/progression/:playerId/buy-skin', (req, res) => {
  const kind = req.body?.kind === 'dice' ? 'dice' : 'character';
  const skinId = String(req.body?.skinId || '');
  const catalog = kind === 'character' ? CHARACTER_SKINS : DICE_SKINS;
  const item = catalog.find((s) => s.id === skinId);
  if (!item) {
    res.status(400).json({ error: 'Unknown skin' });
    return;
  }
  const result = progressionStore.buyOrEquipSkin(
    req.params['playerId'],
    readOwnerKey(req),
    kind,
    skinId,
    item.costCoins,
    item.costDiamonds
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/claim-weekly', (req, res) => {
  const missionId = req.body?.missionId as WeeklyMissionId;
  const result = progressionStore.claimWeeklyMission(req.params['playerId'], readOwnerKey(req), missionId);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/buy-cosmetic', (req, res) => {
  const rawKind = req.body?.kind;
  const kind: 'outfit' | 'pet' | 'accessory' =
    rawKind === 'pet' ? 'pet' : rawKind === 'accessory' ? 'accessory' : 'outfit';
  const itemId = String(req.body?.itemId || '');
  const catalog = kind === 'pet' ? PET_ITEMS : kind === 'accessory' ? ACCESSORY_ITEMS : OUTFIT_ITEMS;
  const item = catalog.find((c) => c.id === itemId);
  if (!item) {
    res.status(400).json({ error: 'Unknown cosmetic item' });
    return;
  }
  const result = progressionStore.buyOrEquipCosmetic(
    req.params['playerId'],
    readOwnerKey(req),
    kind,
    itemId,
    item.costCoins,
    item.costDiamonds
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/tournament-win', (req, res) => {
  const kind = req.body?.kind === 'cupWin' ? 'cupWin' : 'duelWin';
  const result = progressionStore.recordTournamentProgress(req.params['playerId'], readOwnerKey(req), kind);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ earned: result.earned, progression: result.progression });
});

app.post('/api/progression/:playerId/claim-season', (req, res) => {
  const tier = Number(req.body?.tier || 0);
  const result = progressionStore.claimSeasonTier(req.params['playerId'], readOwnerKey(req), tier);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ progression: result.progression });
});

app.post('/api/progression/:playerId/match-result', (req, res) => {
  const result = progressionStore.recordMatchResult(req.params['playerId'], readOwnerKey(req), {
    won: Boolean(req.body?.won),
    netWorth: Number(req.body?.netWorth || 0),
    propertiesOwned: Number(req.body?.propertiesOwned || 0),
    isOnline: Boolean(req.body?.isOnline),
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ earned: result.earned, progression: result.progression });
});

app.get('/api/leaderboard', (req, res) => {
  const playerId = typeof req.query['playerId'] === 'string' ? req.query['playerId'] : undefined;
  res.json(progressionStore.getLeaderboard(playerId));
});

// 14. Persistent Social Friends, Gifts, Challenges & Moderation Reports
app.get('/api/social/:playerId/state', (req, res) => {
  const result = socialStore.getState(
    req.params['playerId'],
    readOwnerKey(req),
    multiplayerServer.getOnlinePlayerIds()
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(result.state);
});

app.post('/api/social/:playerId/friends/add', (req, res) => {
  const result = socialStore.addFriend(
    req.params['playerId'],
    readOwnerKey(req),
    String(req.body?.query || '')
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, addedFriendId: result.addedFriendId });
});

app.post('/api/social/:playerId/friends/remove', (req, res) => {
  const result = socialStore.removeFriend(
    req.params['playerId'],
    readOwnerKey(req),
    String(req.body?.targetId || '')
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/social/:playerId/friends/block', (req, res) => {
  const result = socialStore.toggleBlockFriend(
    req.params['playerId'],
    readOwnerKey(req),
    String(req.body?.targetId || '')
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, blocked: result.blocked });
});

app.post('/api/social/:playerId/gift', (req, res) => {
  const bundle = req.body?.bundle === 'diamond_box' ? 'diamond_box' : 'coins_bag';
  const result = socialStore.sendGift(req.params['playerId'], readOwnerKey(req), {
    toPlayerId: String(req.body?.toPlayerId || ''),
    bundle,
    note: typeof req.body?.note === 'string' ? req.body.note : undefined,
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error, progression: result.progression });
    return;
  }
  res.json({ ok: true, gift: result.gift, progression: result.progression });
});

app.post('/api/social/:playerId/gift/claim', (req, res) => {
  const result = socialStore.claimGift(
    req.params['playerId'],
    readOwnerKey(req),
    String(req.body?.giftId || '')
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, progression: result.progression });
});

app.post('/api/social/:playerId/challenge', (req, res) => {
  const result = socialStore.sendChallenge(req.params['playerId'], readOwnerKey(req), {
    toPlayerId: String(req.body?.toPlayerId || ''),
    roomCode: String(req.body?.roomCode || ''),
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, challenge: result.challenge });
});

app.post('/api/social/:playerId/challenge/respond', (req, res) => {
  const action = req.body?.action === 'accepted' ? 'accepted' : 'declined';
  const result = socialStore.respondChallenge(
    req.params['playerId'],
    readOwnerKey(req),
    String(req.body?.challengeId || ''),
    action
  );
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, challenge: result.challenge });
});

app.post('/api/social/:playerId/report', (req, res) => {
  const result = socialStore.reportPlayer(req.params['playerId'], readOwnerKey(req), {
    targetId: String(req.body?.targetId || ''),
    targetName: typeof req.body?.targetName === 'string' ? req.body.targetName : undefined,
    reason: String(req.body?.reason || ''),
    roomCode: typeof req.body?.roomCode === 'string' ? req.body.roomCode : undefined,
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true, report: result.report });
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
