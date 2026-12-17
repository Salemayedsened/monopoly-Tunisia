import crypto from 'node:crypto';
import type http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  AccessoryId,
  AIDifficulty,
  CharacterAnimState,
  CharacterSkinId,
  ChatMessage,
  CoopMissionState,
  CountryCode,
  EmoteId,
  GameState,
  MiniGameType,
  OnlineReactionPayload,
  OutfitStyleId,
  PetCompanionId,
  PlayerTitleId,
  PublicRoomSummary,
  RoomPeer,
  RoomState,
  StickerReactionKind,
  TokenId,
} from '../src/types/game.ts';
import { createInitialCoopMission } from '../src/data/tunisianSystems.ts';
import { isAllowedRequestOrigin } from './oauthHelpers.ts';

const VALID_TOKENS: ReadonlySet<TokenId> = new Set([
  'carthage',
  'chechia',
  'fennec',
  'falcon',
  'nomad',
  'artist',
]);
const VALID_SKINS: ReadonlySet<CharacterSkinId> = new Set([
  'classic',
  'golden_emperor',
  'obsidian_commander',
  'royal_purple',
]);
const VALID_OUTFITS: ReadonlySet<OutfitStyleId> = new Set([
  'classic',
  'jebba',
  'chechia_suit',
  'modern',
]);
const VALID_PETS: ReadonlySet<PetCompanionId> = new Set([
  'none',
  'fennec_pet',
  'falcon_pet',
  'camel_pet',
]);
const VALID_ACCESSORIES: ReadonlySet<AccessoryId> = new Set([
  'none',
  'sunglasses',
  'lantern',
  'chechia',
]);
const VALID_EMOTES: ReadonlySet<EmoteId> = new Set([
  'dance',
  'laugh',
  'wave',
  'victory',
  'slap_loss',
  'bankrupt_shock',
  'tunisian_dance',
]);
const VALID_ANIM_STATES: ReadonlySet<CharacterAnimState> = new Set([
  'idle',
  'dance',
  'tunisian_dance',
  'laugh',
  'wave',
  'victory',
  'react',
  'slap_loss',
  'bankrupt_shock',
]);
const VALID_MINIGAMES: ReadonlySet<MiniGameType> = new Set(['ludo', 'mancala', 'challenge']);
const VALID_DIFFICULTIES: ReadonlySet<AIDifficulty> = new Set(['casual', 'strategist', 'tycoon']);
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
const SEAT_IDS = ['p_1', 'p_2', 'p_3', 'p_4', 'p_5', 'p_6'] as const;

interface ServerPeer extends RoomPeer {
  reconnectKey: string;
  ws: WebSocket | null;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  lastChatAt?: number;
}

interface ServerRoom {
  code: string;
  title: string;
  isPublic: boolean;
  hostClientId: string;
  maxPlayers: 2 | 3 | 4 | 5 | 6;
  fillWithAI: boolean;
  aiDifficulty: AIDifficulty;
  started: boolean;
  stateVersion: number;
  gameState: GameState | null;
  peers: ServerPeer[];
  chatMessages: ChatMessage[];
  coopMissionIndex: number;
  coopMission: CoopMissionState;
  createdAt: number;
  updatedAt: number;
}

interface SocketMeta {
  clientId: string | null;
  roomCode: string | null;
  playerId: string | null;
  alive: boolean;
}

function sanitizeCountry(raw: unknown, fallback: CountryCode = 'TN'): CountryCode {
  return typeof raw === 'string' && VALID_COUNTRIES.has(raw as CountryCode)
    ? (raw as CountryCode)
    : fallback;
}

function sanitizeTitle(raw: unknown, fallback: PlayerTitleId = 'rookie'): PlayerTitleId {
  return typeof raw === 'string' && VALID_TITLES.has(raw as PlayerTitleId)
    ? (raw as PlayerTitleId)
    : fallback;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 18);
  return cleaned || fallback;
}

function sanitizeToken(raw: unknown, fallback: TokenId = 'carthage'): TokenId {
  return typeof raw === 'string' && VALID_TOKENS.has(raw as TokenId) ? (raw as TokenId) : fallback;
}

function sanitizeSkin(raw: unknown, fallback: CharacterSkinId = 'classic'): CharacterSkinId {
  return typeof raw === 'string' && VALID_SKINS.has(raw as CharacterSkinId)
    ? (raw as CharacterSkinId)
    : fallback;
}

function sanitizeOutfit(raw: unknown, fallback: OutfitStyleId = 'classic'): OutfitStyleId {
  return typeof raw === 'string' && VALID_OUTFITS.has(raw as OutfitStyleId)
    ? (raw as OutfitStyleId)
    : fallback;
}

function sanitizePet(raw: unknown, fallback: PetCompanionId = 'none'): PetCompanionId {
  return typeof raw === 'string' && VALID_PETS.has(raw as PetCompanionId)
    ? (raw as PetCompanionId)
    : fallback;
}

function sanitizeAccessory(raw: unknown, fallback: AccessoryId = 'none'): AccessoryId {
  return typeof raw === 'string' && VALID_ACCESSORIES.has(raw as AccessoryId)
    ? (raw as AccessoryId)
    : fallback;
}

function sanitizeMaxPlayers(raw: unknown, fallback: 2 | 3 | 4 | 5 | 6 = 4): 2 | 3 | 4 | 5 | 6 {
  if (raw === 2 || raw === 3 || raw === 4 || raw === 5 || raw === 6) return raw;
  return fallback;
}

function sanitizeRoomTitle(raw: unknown, hostName: string): string {
  if (typeof raw !== 'string') return `${hostName}'s Table`;
  const cleaned = raw.replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 28);
  return cleaned || `${hostName}'s Table`;
}

function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 800);
}

function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(existing: Map<string, ServerRoom>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = 'TN';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      code += chars[bytes[i] % chars.length];
    }
    if (!existing.has(code)) return code;
  }
  return `TN${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

function serializeRoom(room: ServerRoom): RoomState {
  return {
    code: room.code,
    title: room.title,
    isPublic: room.isPublic,
    hostClientId: room.hostClientId,
    maxPlayers: room.maxPlayers,
    fillWithAI: room.fillWithAI,
    aiDifficulty: room.aiDifficulty,
    started: room.started,
    stateVersion: room.stateVersion,
    peers: room.peers.map((p) => ({
      clientId: p.clientId,
      seatPlayerId: p.seatPlayerId,
      playerId: p.playerId,
      name: p.name,
      token: p.token,
      country: p.country || 'TN',
      equippedTitle: p.equippedTitle || 'rookie',
      isHost: p.clientId === room.hostClientId,
      micEnabled: p.micEnabled,
      muted: p.muted,
      speaking: p.speaking,
      connected: p.connected,
      characterSkin: p.characterSkin,
      outfit: p.outfit,
      pet: p.pet,
      accessory: p.accessory,
    })),
    chatMessages: room.chatMessages.slice(-40),
    coopMission: room.coopMission,
  };
}

export class MultiplayerServer {
  private wss: WebSocketServer;
  private rooms = new Map<string, ServerRoom>();
  private socketMeta = new WeakMap<WebSocket, SocketMeta>();
  private heartbeatTimer: ReturnType<typeof setInterval>;

  constructor(httpServer: http.Server) {
    this.wss = new WebSocketServer({
      noServer: true,
      maxPayload: 256 * 1024,
    });

    httpServer.on('upgrade', (req, socket, head) => {
      const urlPath = (req.url || '').split('?')[0];
      if (urlPath !== '/ws/multiplayer') {
        return;
      }

      const origin = req.headers.origin;
      const host = req.headers.host;
      let sameHost = false;
      if (origin && host) {
        try {
          sameHost = new URL(origin).host === host;
        } catch {
          sameHost = false;
        }
      }
      const sharedOrigin = process.env['SHARED_APP_URL']
        ? (() => {
            try {
              return new URL(process.env['SHARED_APP_URL']!).origin;
            } catch {
              return '';
            }
          })()
        : '';

      if (origin && !sameHost && !isAllowedRequestOrigin(origin) && (!sharedOrigin || origin !== sharedOrigin)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(req, socket, head, (ws) => {
        this.wss.emit('connection', ws, req);
      });
    });

    this.wss.on('connection', (ws) => {
      this.socketMeta.set(ws, { clientId: null, roomCode: null, playerId: null, alive: true });
      this.send(ws, { type: 'online:stats', ...this.getGlobalStats() });
      this.broadcastGlobalStats();

      ws.on('pong', () => {
        const meta = this.socketMeta.get(ws);
        if (meta) meta.alive = true;
      });

      ws.on('message', (rawData) => {
        try {
          const parsed = JSON.parse(rawData.toString('utf8')) as Record<string, unknown>;
          if (parsed && typeof parsed['type'] === 'string') {
            this.handleMessage(ws, parsed);
          }
        } catch {
          this.send(ws, { type: 'error', message: 'Invalid message payload' });
        }
      });

      ws.on('close', () => {
        this.handleDisconnect(ws);
        this.broadcastGlobalStats();
      });

      ws.on('error', () => {
        this.handleDisconnect(ws);
      });
    });

    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();
      this.wss.clients.forEach((client) => {
        const meta = this.socketMeta.get(client);
        if (!meta) return;
        if (!meta.alive) {
          client.terminate();
          return;
        }
        meta.alive = false;
        client.ping();
      });

      // Prune stale rooms inactive for > 3 hours
      for (const [code, room] of this.rooms.entries()) {
        const anyConnected = room.peers.some((p) => p.connected);
        if (!anyConnected && now - room.updatedAt > 3 * 60 * 60 * 1000) {
          this.rooms.delete(code);
        }
      }
    }, 25_000);
  }

  public getRoomSummary(rawCode: string) {
    const code = sanitizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return null;
    return {
      exists: true,
      code: room.code,
      title: room.title,
      isPublic: room.isPublic,
      playerCount: room.peers.length,
      maxPlayers: room.maxPlayers,
      started: room.started,
    };
  }

  public getGlobalStats(): {
    onlinePlayersCount: number;
    activeRoomsCount: number;
    openPublicRoomsCount: number;
  } {
    let openSockets = 0;
    this.wss.clients.forEach((c) => {
      if (c.readyState === WebSocket.OPEN) openSockets += 1;
    });
    const publicRooms = this.getPublicRooms();
    return {
      onlinePlayersCount: Math.max(openSockets, this.getOnlinePlayerIds().size),
      activeRoomsCount: this.rooms.size,
      openPublicRoomsCount: publicRooms.length,
    };
  }

  public getOnlinePlayerIds(): Set<string> {
    const ids = new Set<string>();
    this.wss.clients.forEach((c) => {
      if (c.readyState !== WebSocket.OPEN) return;
      const m = this.socketMeta.get(c);
      if (m?.playerId) ids.add(m.playerId);
    });
    for (const room of this.rooms.values()) {
      for (const peer of room.peers) {
        if (peer.connected && peer.playerId) ids.add(peer.playerId);
      }
    }
    return ids;
  }

  private broadcastGlobalStats() {
    const stats = this.getGlobalStats();
    const payload = JSON.stringify({ type: 'online:stats', ...stats });
    this.wss.clients.forEach((c) => {
      if (c.readyState === WebSocket.OPEN) {
        c.send(payload);
      }
    });
  }

  public getPublicRooms(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      const hasConnectedPeer = room.peers.some((p) => p.connected);
      if (room.isPublic && !room.started && hasConnectedPeer && room.peers.length < room.maxPlayers) {
        const host = room.peers.find((p) => p.clientId === room.hostClientId) || room.peers[0];
        list.push({
          code: room.code,
          title: room.title,
          hostName: host?.name || 'Host',
          hostCountry: host?.country || 'TN',
          playerCount: room.peers.length,
          maxPlayers: room.maxPlayers,
          fillWithAI: room.fillWithAI,
          createdAt: room.createdAt,
        });
      }
    }
    return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
  }

  private send(ws: WebSocket | null, payload: Record<string, unknown>) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify(payload));
  }

  private broadcastRoom(room: ServerRoom, payload: Record<string, unknown>, excludeClientId?: string) {
    for (const peer of room.peers) {
      if (excludeClientId && peer.clientId === excludeClientId) continue;
      if (peer.connected && peer.ws) {
        this.send(peer.ws, payload);
      }
    }
  }

  private leaveCurrentRoom(ws: WebSocket) {
    const meta = this.socketMeta.get(ws);
    if (!meta?.roomCode || !meta.clientId) return;

    const prevClientId = meta.clientId;
    const room = this.rooms.get(meta.roomCode);
    meta.roomCode = null;
    meta.clientId = null;
    if (!room) return;

    const targetPeer = room.peers.find((p) => p.clientId === prevClientId || p.ws === ws);
    if (!targetPeer) return;
    if (targetPeer.disconnectTimer) {
      clearTimeout(targetPeer.disconnectTimer);
      targetPeer.disconnectTimer = null;
    }

    room.peers = room.peers.filter((p) => p.clientId !== targetPeer.clientId);
    room.updatedAt = Date.now();

    if (room.peers.length === 0) {
      this.rooms.delete(room.code);
      return;
    }

    if (room.hostClientId === targetPeer.clientId) {
      const nextHost = room.peers.find((p) => p.connected) || room.peers[0];
      room.hostClientId = nextHost.clientId;
      nextHost.isHost = true;
    }

    this.broadcastRoom(room, { type: 'peer:left', clientId: targetPeer.clientId });
    this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
  }

  private handleDisconnect(ws: WebSocket) {
    const meta = this.socketMeta.get(ws);
    if (!meta?.roomCode || !meta.clientId) return;

    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    const peer = room.peers.find((p) => p.clientId === meta.clientId);
    if (!peer) return;

    peer.connected = false;
    peer.speaking = false;
    peer.ws = null;
    room.updatedAt = Date.now();

    this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });

    // Grace period (45s) for mobile network switches before freeing seat
    peer.disconnectTimer = setTimeout(() => {
      if (peer.connected) return;
      room.peers = room.peers.filter((p) => p.clientId !== peer.clientId);
      if (room.peers.length === 0) {
        this.rooms.delete(room.code);
        return;
      }
      if (room.hostClientId === peer.clientId) {
        const nextHost = room.peers.find((p) => p.connected) || room.peers[0];
        room.hostClientId = nextHost.clientId;
        nextHost.isHost = true;
      }
      this.broadcastRoom(room, { type: 'peer:left', clientId: peer.clientId });
      this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
    }, 45_000);
  }

  private handleMessage(ws: WebSocket, msg: Record<string, unknown>) {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;

    switch (msg['type']) {
      case 'presence:hello': {
        if (typeof msg['playerId'] === 'string') {
          meta.playerId = msg['playerId'].replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || null;
        }
        this.send(ws, { type: 'online:stats', ...this.getGlobalStats() });
        this.broadcastGlobalStats();
        return;
      }

      case 'room:list_public': {
        this.send(ws, { type: 'public:rooms', rooms: this.getPublicRooms() });
        this.send(ws, { type: 'online:stats', ...this.getGlobalStats() });
        return;
      }

      case 'room:quick_match': {
        const preferredMax = sanitizeMaxPlayers(msg['maxPlayers'], 4);
        const candidates = this.getPublicRooms();
        const open =
          preferredMax === 2
            ? candidates.find((r) => r.maxPlayers === 2) || candidates[0]
            : candidates[0];
        if (open) {
          this.handleMessage(ws, {
            ...msg,
            type: 'room:join',
            code: open.code,
          });
        } else {
          this.handleMessage(ws, {
            ...msg,
            type: 'room:create',
            isPublic: true,
            maxPlayers: preferredMax,
            fillWithAI: msg['fillWithAI'] !== false,
          });
        }
        return;
      }

      case 'room:create': {
        this.leaveCurrentRoom(ws);
        const code = generateRoomCode(this.rooms);
        const clientId = crypto.randomBytes(8).toString('hex');
        const reconnectKey =
          typeof msg['reconnectKey'] === 'string' && msg['reconnectKey'].length >= 8
            ? msg['reconnectKey'].slice(0, 64)
            : crypto.randomBytes(16).toString('hex');
        const maxPlayers = sanitizeMaxPlayers(msg['maxPlayers'], 4);
        const hostName = sanitizeName(msg['name'], 'Hannibal Barca');
        const cleanPlayerId =
          typeof msg['playerId'] === 'string'
            ? msg['playerId'].replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64)
            : undefined;
        if (cleanPlayerId) meta.playerId = cleanPlayerId;

        const hostPeer: ServerPeer = {
          clientId,
          seatPlayerId: 'p_1',
          playerId: cleanPlayerId,
          name: hostName,
          token: sanitizeToken(msg['token'], 'carthage'),
          country: sanitizeCountry(msg['country'], 'TN'),
          equippedTitle: sanitizeTitle(msg['equippedTitle'], 'rookie'),
          isHost: true,
          micEnabled: false,
          muted: false,
          speaking: false,
          connected: true,
          characterSkin: sanitizeSkin(msg['characterSkin'], 'classic'),
          outfit: sanitizeOutfit(msg['outfit'], 'classic'),
          pet: sanitizePet(msg['pet'], 'none'),
          accessory: sanitizeAccessory(msg['accessory'], 'none'),
          reconnectKey,
          ws,
          disconnectTimer: null,
        };

        const now = Date.now();
        const room: ServerRoom = {
          code,
          title: sanitizeRoomTitle(msg['title'], hostName),
          isPublic: Boolean(msg['isPublic']),
          hostClientId: clientId,
          maxPlayers,
          fillWithAI: msg['fillWithAI'] !== false,
          aiDifficulty: VALID_DIFFICULTIES.has(msg['aiDifficulty'] as AIDifficulty)
            ? (msg['aiDifficulty'] as AIDifficulty)
            : 'strategist',
          started: false,
          stateVersion: 0,
          gameState: null,
          peers: [hostPeer],
          chatMessages: [],
          coopMissionIndex: 0,
          coopMission: createInitialCoopMission(0),
          createdAt: now,
          updatedAt: now,
        };

        this.rooms.set(code, room);
        meta.clientId = clientId;
        meta.roomCode = code;

        this.send(ws, {
          type: 'room:joined',
          clientId,
          seatPlayerId: hostPeer.seatPlayerId,
          reconnectKey,
          room: serializeRoom(room),
          gameState: null,
        });
        this.broadcastGlobalStats();
        return;
      }

      case 'room:join': {
        const code = sanitizeRoomCode(msg['code']);
        const room = this.rooms.get(code);
        if (!room) {
          this.send(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'Room not found' });
          return;
        }

        const reconnectKey =
          typeof msg['reconnectKey'] === 'string' ? msg['reconnectKey'].slice(0, 64) : '';

        // Check reconnect to existing peer slot
        const existingPeer = reconnectKey
          ? room.peers.find((p) => p.reconnectKey === reconnectKey)
          : undefined;

        if (existingPeer) {
          if (existingPeer.disconnectTimer) {
            clearTimeout(existingPeer.disconnectTimer);
            existingPeer.disconnectTimer = null;
          }
          existingPeer.connected = true;
          existingPeer.ws = ws;
          existingPeer.name = sanitizeName(msg['name'], existingPeer.name);
          existingPeer.token = sanitizeToken(msg['token'], existingPeer.token);
          if (msg['characterSkin'] !== undefined) {
            existingPeer.characterSkin = sanitizeSkin(msg['characterSkin'], existingPeer.characterSkin);
          }
          if (msg['outfit'] !== undefined) {
            existingPeer.outfit = sanitizeOutfit(msg['outfit'], existingPeer.outfit);
          }
          if (msg['pet'] !== undefined) {
            existingPeer.pet = sanitizePet(msg['pet'], existingPeer.pet);
          }
          if (msg['accessory'] !== undefined) {
            existingPeer.accessory = sanitizeAccessory(msg['accessory'], existingPeer.accessory);
          }
          meta.clientId = existingPeer.clientId;
          meta.roomCode = room.code;
          room.updatedAt = Date.now();

          this.send(ws, {
            type: 'room:joined',
            clientId: existingPeer.clientId,
            seatPlayerId: existingPeer.seatPlayerId,
            reconnectKey: existingPeer.reconnectKey,
            room: serializeRoom(room),
            gameState: room.gameState,
          });
          this.broadcastRoom(
            room,
            { type: 'room:update', room: serializeRoom(room) },
            existingPeer.clientId
          );
          return;
        }

        if (room.started) {
          this.send(ws, { type: 'error', code: 'GAME_ALREADY_STARTED', message: 'Match already started' });
          return;
        }

        if (room.peers.length >= room.maxPlayers) {
          this.send(ws, { type: 'error', code: 'ROOM_FULL', message: 'Room is full' });
          return;
        }

        this.leaveCurrentRoom(ws);

        const takenSeats = new Set(room.peers.map((p) => p.seatPlayerId));
        const nextSeat = SEAT_IDS.find((s) => !takenSeats.has(s));
        if (!nextSeat) {
          this.send(ws, { type: 'error', code: 'ROOM_FULL', message: 'Room is full' });
          return;
        }

        const takenTokens = new Set(room.peers.map((p) => p.token));
        const preferredToken = sanitizeToken(msg['token'], 'chechia');
        const fallbackToken =
          (['carthage', 'chechia', 'fennec', 'falcon', 'nomad', 'artist'] as TokenId[]).find(
            (tk) => !takenTokens.has(tk)
          ) || preferredToken;
        const assignedToken = takenTokens.has(preferredToken) ? fallbackToken : preferredToken;

        const clientId = crypto.randomBytes(8).toString('hex');
        const newReconnectKey = reconnectKey || crypto.randomBytes(16).toString('hex');
        const cleanPlayerId =
          typeof msg['playerId'] === 'string'
            ? msg['playerId'].replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64)
            : undefined;
        if (cleanPlayerId) meta.playerId = cleanPlayerId;

        const peer: ServerPeer = {
          clientId,
          seatPlayerId: nextSeat,
          playerId: cleanPlayerId,
          name: sanitizeName(msg['name'], `Player ${room.peers.length + 1}`),
          token: assignedToken,
          country: sanitizeCountry(msg['country'], 'TN'),
          equippedTitle: sanitizeTitle(msg['equippedTitle'], 'rookie'),
          isHost: false,
          micEnabled: false,
          muted: false,
          speaking: false,
          connected: true,
          characterSkin: sanitizeSkin(msg['characterSkin'], 'classic'),
          outfit: sanitizeOutfit(msg['outfit'], 'classic'),
          pet: sanitizePet(msg['pet'], 'none'),
          accessory: sanitizeAccessory(msg['accessory'], 'none'),
          reconnectKey: newReconnectKey,
          ws,
          disconnectTimer: null,
        };

        room.peers.push(peer);
        room.updatedAt = Date.now();
        meta.clientId = clientId;
        meta.roomCode = room.code;

        this.send(ws, {
          type: 'room:joined',
          clientId,
          seatPlayerId: peer.seatPlayerId,
          reconnectKey: newReconnectKey,
          room: serializeRoom(room),
          gameState: room.gameState,
        });
        this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) }, clientId);
        this.broadcastGlobalStats();
        return;
      }

      case 'room:leave': {
        this.leaveCurrentRoom(ws);
        return;
      }

      case 'room:update_lobby': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        if (typeof msg['name'] === 'string') {
          peer.name = sanitizeName(msg['name'], peer.name);
        }
        if (typeof msg['token'] === 'string') {
          peer.token = sanitizeToken(msg['token'], peer.token);
        }
        if (typeof msg['country'] === 'string') {
          peer.country = sanitizeCountry(msg['country'], peer.country || 'TN');
        }
        if (typeof msg['equippedTitle'] === 'string') {
          peer.equippedTitle = sanitizeTitle(msg['equippedTitle'], peer.equippedTitle || 'rookie');
        }
        if (typeof msg['characterSkin'] === 'string') {
          peer.characterSkin = sanitizeSkin(msg['characterSkin'], peer.characterSkin);
        }
        if (typeof msg['outfit'] === 'string') {
          peer.outfit = sanitizeOutfit(msg['outfit'], peer.outfit);
        }
        if (typeof msg['pet'] === 'string') {
          peer.pet = sanitizePet(msg['pet'], peer.pet);
        }
        if (typeof msg['accessory'] === 'string') {
          peer.accessory = sanitizeAccessory(msg['accessory'], peer.accessory);
        }
        if (peer.clientId === room.hostClientId && !room.started) {
          if (typeof msg['isPublic'] === 'boolean') {
            room.isPublic = msg['isPublic'];
          }
          if (typeof msg['title'] === 'string') {
            room.title = sanitizeRoomTitle(msg['title'], peer.name);
          }
          const reqMax = sanitizeMaxPlayers(msg['maxPlayers'], room.maxPlayers);
          if (msg['maxPlayers'] !== undefined && reqMax >= room.peers.length) {
            room.maxPlayers = reqMax;
          }
          if (typeof msg['fillWithAI'] === 'boolean') {
            room.fillWithAI = msg['fillWithAI'];
          }
          if (VALID_DIFFICULTIES.has(msg['aiDifficulty'] as AIDifficulty)) {
            room.aiDifficulty = msg['aiDifficulty'] as AIDifficulty;
          }
        }
        room.updatedAt = Date.now();
        this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
        return;
      }

      case 'chat:send': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        const now = Date.now();
        if (peer.lastChatAt && now - peer.lastChatAt < 350) return;
        const text = sanitizeChatText(msg['text']);
        if (!text) return;

        peer.lastChatAt = now;
        const chatMsg: ChatMessage = {
          id: `${now}_${crypto.randomBytes(3).toString('hex')}`,
          senderId: peer.clientId,
          senderName: peer.name,
          token: peer.token,
          text,
          timestamp: now,
        };
        room.chatMessages.push(chatMsg);
        if (room.chatMessages.length > 50) {
          room.chatMessages = room.chatMessages.slice(-50);
        }
        room.updatedAt = now;
        this.broadcastRoom(room, { type: 'chat:message', message: chatMsg });
        return;
      }

      case 'chat:pm': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const sender = room.peers.find((p) => p.clientId === meta.clientId);
        if (!sender) return;

        const targetId = typeof msg['targetId'] === 'string' ? msg['targetId'] : '';
        const recipient = room.peers.find((p) => p.clientId === targetId);
        if (!recipient || recipient.clientId === sender.clientId) return;

        const now = Date.now();
        if (sender.lastChatAt && now - sender.lastChatAt < 250) return;
        const text = sanitizeChatText(msg['text']);
        if (!text) return;

        sender.lastChatAt = now;
        const pm: ChatMessage = {
          id: `pm_${now}_${crypto.randomBytes(3).toString('hex')}`,
          senderId: sender.clientId,
          senderName: sender.name,
          token: sender.token,
          text,
          timestamp: now,
          isPrivate: true,
          recipientId: recipient.clientId,
          recipientName: recipient.name,
        };
        this.send(sender.ws, { type: 'chat:pm', message: pm });
        this.send(recipient.ws, { type: 'chat:pm', message: pm });
        return;
      }

      case 'player:emote': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;
        const emote = msg['emote'];
        if (typeof emote !== 'string' || !VALID_EMOTES.has(emote as EmoteId)) return;

        this.broadcastRoom(room, {
          type: 'player:emote',
          fromClientId: peer.clientId,
          seatPlayerId: peer.seatPlayerId,
          emote,
        });
        return;
      }

      case 'player:reaction': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        const kind: StickerReactionKind = msg['kind'] === 'sticker' ? 'sticker' : 'emoji';
        const rawValue = typeof msg['value'] === 'string' ? msg['value'].replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 48) : '';
        if (!rawValue) return;
        const label =
          typeof msg['label'] === 'string'
            ? msg['label'].replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, 64)
            : undefined;
        const targetPlayerId =
          typeof msg['targetPlayerId'] === 'string'
            ? msg['targetPlayerId'].replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || undefined
            : undefined;
        const animState =
          typeof msg['animState'] === 'string' && VALID_ANIM_STATES.has(msg['animState'] as CharacterAnimState)
            ? (msg['animState'] as CharacterAnimState)
            : undefined;

        const targetPeer = targetPlayerId
          ? room.peers.find((p) => p.seatPlayerId === targetPlayerId)
          : undefined;
        const payload: OnlineReactionPayload = {
          id: `rx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          fromClientId: peer.clientId,
          seatPlayerId: peer.seatPlayerId,
          senderName: peer.name,
          senderToken: peer.token,
          kind,
          value: rawValue,
          label,
          targetPlayerId,
          targetName: targetPeer?.name,
          animState,
          createdAt: Date.now(),
        };

        this.broadcastRoom(room, {
          type: 'player:reaction',
          reaction: payload,
        });
        return;
      }

      case 'minigame:sync': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        const minigameType = msg['minigameType'];
        if (typeof minigameType !== 'string' || !VALID_MINIGAMES.has(minigameType as MiniGameType)) return;
        const state = msg['state'];
        if (!state || typeof state !== 'object' || Array.isArray(state)) return;

        this.broadcastRoom(
          room,
          {
            type: 'minigame:sync',
            minigameType,
            senderClientId: peer.clientId,
            senderName: peer.name,
            state,
            updatedAt: Date.now(),
          },
          peer.clientId
        );
        return;
      }

      case 'room:start_game':
      case 'room:rematch': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room || room.hostClientId !== meta.clientId) return;
        const gameState = msg['gameState'] as GameState | undefined;
        if (!gameState || !Array.isArray(gameState.players)) return;

        room.started = true;
        room.stateVersion = msg['type'] === 'room:rematch' ? room.stateVersion + 1 : 1;
        room.gameState = gameState;
        room.updatedAt = Date.now();

        this.broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoom(room),
        });
        this.broadcastRoom(room, {
          type: 'game:sync',
          gameState: room.gameState,
          version: room.stateVersion,
          triggerDiceRoll: false,
          fromClientId: meta.clientId,
        });
        return;
      }

      case 'game:sync': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room || !room.started || !room.gameState) return;
        const sender = room.peers.find((p) => p.clientId === meta.clientId);
        if (!sender) return;

        const nextState = msg['gameState'] as GameState | undefined;
        if (!nextState || !Array.isArray(nextState.players)) return;

        // Server authorization: active turn owner, active auction bidder, or host advancing AI seat
        const prev = room.gameState;
        const currPlayer = prev.players[prev.currentPlayerIndex];
        const activeAuctionBidder =
          prev.phase === 'AUCTION' && prev.auction
            ? prev.auction.activeBidderIds[prev.auction.currentBidderIndex]
            : null;
        const isHostActingForAI = sender.clientId === room.hostClientId && Boolean(currPlayer?.isAI);
        const isCurrentPlayer = currPlayer?.id === sender.seatPlayerId;
        const isAuctionBidder = activeAuctionBidder === sender.seatPlayerId;
        const isHostAuctionAI =
          sender.clientId === room.hostClientId &&
          Boolean(activeAuctionBidder && prev.players.find((p) => p.id === activeAuctionBidder)?.isAI);

        if (!isCurrentPlayer && !isHostActingForAI && !isAuctionBidder && !isHostAuctionAI) {
          // Resync client back to authoritative state
          this.send(ws, {
            type: 'game:sync',
            gameState: room.gameState,
            version: room.stateVersion,
            triggerDiceRoll: false,
            fromClientId: 'server',
          });
          return;
        }

        room.stateVersion += 1;
        room.gameState = nextState;
        room.updatedAt = Date.now();

        this.broadcastRoom(
          room,
          {
            type: 'game:sync',
            gameState: room.gameState,
            version: room.stateVersion,
            triggerDiceRoll: Boolean(msg['triggerDiceRoll']),
            fromClientId: sender.clientId,
          },
          sender.clientId
        );
        return;
      }

      case 'voice:state': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        if (typeof msg['micEnabled'] === 'boolean') peer.micEnabled = msg['micEnabled'];
        if (typeof msg['muted'] === 'boolean') peer.muted = msg['muted'];
        if (typeof msg['speaking'] === 'boolean') {
          peer.speaking = peer.micEnabled && !peer.muted && msg['speaking'];
        }
        room.updatedAt = Date.now();

        this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
        return;
      }

      case 'rtc:offer':
      case 'rtc:answer':
      case 'rtc:ice': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;

        const targetId = typeof msg['targetId'] === 'string' ? msg['targetId'] : '';
        const target = room.peers.find((p) => p.clientId === targetId && p.connected);
        if (!target || !target.ws || target.clientId === meta.clientId) return;

        this.send(target.ws, {
          type: msg['type'],
          fromId: meta.clientId,
          sdp: msg['sdp'],
          candidate: msg['candidate'],
        });
        return;
      }

      case 'coop:progress': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;

        const kind = msg['kind'];
        const rawAmount = Number(msg['amount'] ?? 0);
        if (
          (kind !== 'dinars' && kind !== 'goals' && kind !== 'activities') ||
          !Number.isFinite(rawAmount) ||
          rawAmount <= 0
        ) {
          return;
        }
        if (room.coopMission.kind !== kind) return;

        const clamped = Math.max(1, Math.min(1000, Math.round(rawAmount)));
        room.coopMission.progress = Math.min(
          room.coopMission.target,
          room.coopMission.progress + clamped
        );
        if (!room.coopMission.contributorNames.includes(peer.name)) {
          room.coopMission.contributorNames.push(peer.name);
        }
        room.updatedAt = Date.now();

        if (room.coopMission.progress >= room.coopMission.target) {
          const completed = room.coopMission;
          this.broadcastRoom(room, {
            type: 'coop:completed',
            missionTitle: completed.title,
            coins: completed.rewardCoins,
            diamonds: completed.rewardDiamonds,
          });
          room.coopMissionIndex += 1;
          room.coopMission = createInitialCoopMission(room.coopMissionIndex);
        }

        this.broadcastRoom(room, { type: 'room:update', room: serializeRoom(room) });
        return;
      }

      case 'room:activity_announce': {
        if (!meta.roomCode || !meta.clientId) return;
        const room = this.rooms.get(meta.roomCode);
        if (!room) return;
        const peer = room.peers.find((p) => p.clientId === meta.clientId);
        if (!peer) return;
        const text = sanitizeChatText(msg['text']);
        if (!text) return;

        const message: ChatMessage = {
          id: `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          senderId: peer.clientId,
          senderName: peer.name,
          token: peer.token,
          text,
          timestamp: Date.now(),
        };
        room.chatMessages.push(message);
        if (room.chatMessages.length > 60) {
          room.chatMessages = room.chatMessages.slice(-40);
        }
        this.broadcastRoom(room, { type: 'chat:message', message });
        return;
      }
    }
  }

  public dispose() {
    clearInterval(this.heartbeatTimer);
    this.wss.close();
  }
}
