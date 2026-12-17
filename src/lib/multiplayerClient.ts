import {
  AccessoryId,
  AIDifficulty,
  CharacterAnimState,
  CharacterSkinId,
  ChatMessage,
  CountryCode,
  EmoteId,
  GameState,
  LocalizedText,
  MiniGameSyncEnvelope,
  MiniGameType,
  OnlineReactionPayload,
  OutfitStyleId,
  PetCompanionId,
  PlayerTitleId,
  PublicRoomSummary,
  RoomState,
  StickerReactionKind,
  TokenId,
} from '../types/game';

const ACTIVE_ROOM_SESSION_KEY = 'mt_active_room_session_v1';

interface SavedRoomSession {
  code: string;
  name: string;
  token: TokenId;
  playerId?: string;
  country?: CountryCode;
  equippedTitle?: PlayerTitleId;
  reconnectKey: string;
  savedAt: number;
}

export interface VoiceAudioOutputDevice {
  deviceId: string;
  label: string;
}

export type VoiceErrorCode =
  | 'MIC_DENIED'
  | 'NO_MIC'
  | 'MIC_BUSY'
  | 'UNSUPPORTED'
  | 'INSECURE_CONTEXT'
  | 'ROOM_ERROR';

export type MicPermissionStatus = 'granted' | 'prompt' | 'denied' | 'unsupported' | 'unknown';

export interface GlobalOnlineStats {
  onlinePlayersCount: number;
  activeRoomsCount: number;
  openPublicRoomsCount: number;
}

export interface MultiplayerEvents {
  onConnectionState?: (connected: boolean) => void;
  onOnlineStats?: (stats: GlobalOnlineStats) => void;
  onRoomJoined?: (payload: {
    clientId: string;
    seatPlayerId: string;
    room: RoomState;
    gameState: GameState | null;
  }) => void;
  onRoomUpdate?: (room: RoomState) => void;
  onPublicRooms?: (rooms: PublicRoomSummary[]) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onPrivateMessage?: (message: ChatMessage) => void;
  onPlayerEmote?: (payload: { fromClientId: string; seatPlayerId: string; emote: EmoteId }) => void;
  onPlayerReaction?: (payload: OnlineReactionPayload) => void;
  onMiniGameSync?: (payload: MiniGameSyncEnvelope) => void;
  onGameSync?: (payload: {
    gameState: GameState;
    version: number;
    triggerDiceRoll: boolean;
  }) => void;
  onVoiceStateLocal?: (state: {
    micEnabled: boolean;
    micMuted: boolean;
    speaking: boolean;
    micLevel: number;
  }) => void;
  onMicPermissionChange?: (status: MicPermissionStatus) => void;
  onAudioPlaybackBlocked?: (blocked: boolean) => void;
  onVoiceError?: (code: VoiceErrorCode, message?: string) => void;
  onCoopCompleted?: (payload: {
    missionTitle: LocalizedText;
    coins: number;
    diamonds: number;
  }) => void;
  onError?: (code: string, message: string) => void;
}

interface PeerRtcSession {
  remoteId: string;
  pc: RTCPeerConnection;
  audioSender: RTCRtpSender | null;
  audioEl: HTMLAudioElement;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isPolite: boolean;
  hadLocalTrackSent: boolean;
  pendingCandidates: RTCIceCandidateInit[];
  remoteSpeaking?: boolean;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export class MultiplayerVoiceClient {
  private ws: WebSocket | null = null;
  private events: MultiplayerEvents = {};
  private reconnectKey: string;
  private clientId: string | null = null;
  private room: RoomState | null = null;
  private iceServers: RTCIceServer[] = DEFAULT_ICE_SERVERS;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private intentionalClose = false;
  private pendingJoin: {
    code: string;
    name: string;
    token: TokenId;
    playerId?: string;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
    characterSkin?: CharacterSkinId;
    outfit?: OutfitStyleId;
    pet?: PetCompanionId;
    accessory?: AccessoryId;
  } | null = null;
  private localPlayerId: string | null = null;

  // WebRTC & Microphone state
  private peers = new Map<string, PeerRtcSession>();
  private audioSinkContainer: HTMLDivElement | null = null;
  private localStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserSource: MediaStreamAudioSourceNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;
  private vadInterval: number | null = null;
  private lastSpeechAt = 0;
  private permissionStatus: MicPermissionStatus = 'unknown';

  private micEnabled = false;
  private micMuted = false;
  private pttMode = false;
  private pttHeld = false;
  private speaking = false;
  private testingMic = false;
  private speakerVolume = 0.9;
  private speakerMuted = false;
  private sinkId = 'default';
  private mutedPeerIds = new Set<string>();
  private blockedPeerIds = new Set<string>();

  constructor(events: MultiplayerEvents = {}) {
    this.events = events;
    const savedKey =
      (typeof localStorage !== 'undefined' ? localStorage.getItem('mt_reconnect_key') : null) ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('mt_reconnect_key') : null);
    if (savedKey && savedKey.length >= 8) {
      this.reconnectKey = savedKey;
    } else {
      const rand = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      this.reconnectKey = rand;
      try {
        localStorage.setItem('mt_reconnect_key', rand);
        sessionStorage.setItem('mt_reconnect_key', rand);
      } catch {
        // ignore
      }
    }
    this.probeMicPermission().catch(() => {});
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleNetworkResume);
      document.addEventListener('visibilitychange', this.handleNetworkResume);
    }
  }

  private handleNetworkResume = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (this.pendingJoin && !this.intentionalClose && (!this.ws || this.ws.readyState !== WebSocket.OPEN)) {
      this.connect().catch(() => {});
    }
  };

  private saveActiveRoomSession(session: SavedRoomSession | null) {
    try {
      if (!session) {
        localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
      } else {
        localStorage.setItem(ACTIVE_ROOM_SESSION_KEY, JSON.stringify(session));
      }
    } catch {
      // ignore
    }
  }

  public getSavedRoomSession(): SavedRoomSession | null {
    try {
      const raw = localStorage.getItem(ACTIVE_ROOM_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedRoomSession;
      if (!parsed?.code || !parsed?.reconnectKey) return null;
      if (Date.now() - (parsed.savedAt || 0) > 30 * 60 * 1000) {
        localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public setEvents(events: MultiplayerEvents) {
    this.events = events;
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public getRoom(): RoomState | null {
    return this.room;
  }

  public getRoomState(): RoomState | null {
    return this.room;
  }

  public getPermissionStatus(): MicPermissionStatus {
    return this.permissionStatus;
  }

  public getSupportsSinkSelection(): boolean {
    if (typeof HTMLMediaElement === 'undefined') return false;
    return typeof (HTMLMediaElement.prototype as unknown as { setSinkId?: unknown }).setSinkId === 'function';
  }

  public async probeMicPermission(): Promise<MicPermissionStatus> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.permissionStatus = 'unsupported';
      this.events.onMicPermissionChange?.('unsupported');
      return 'unsupported';
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      this.permissionStatus = 'unsupported';
      this.events.onMicPermissionChange?.('unsupported');
      return 'unsupported';
    }
    try {
      if (navigator.permissions?.query) {
        const res = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        const mapState = (s: PermissionState): MicPermissionStatus =>
          s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : 'prompt';
        this.permissionStatus = mapState(res.state);
        this.events.onMicPermissionChange?.(this.permissionStatus);
        res.onchange = () => {
          this.permissionStatus = mapState(res.state);
          this.events.onMicPermissionChange?.(this.permissionStatus);
        };
        return this.permissionStatus;
      }
    } catch {
      // Safari / Firefox fallback when microphone query isn't exposed
    }
    this.permissionStatus = this.micEnabled ? 'granted' : 'prompt';
    this.events.onMicPermissionChange?.(this.permissionStatus);
    return this.permissionStatus;
  }

  private ensureAudioSinkContainer(): HTMLDivElement | null {
    if (typeof document === 'undefined') return null;
    if (this.audioSinkContainer && document.body.contains(this.audioSinkContainer)) {
      return this.audioSinkContainer;
    }
    let container = document.getElementById('mt-rtc-audio-sink') as HTMLDivElement | null;
    if (!container) {
      container = document.createElement('div');
      container.id = 'mt-rtc-audio-sink';
      container.setAttribute('aria-hidden', 'true');
      container.style.position = 'fixed';
      container.style.width = '1px';
      container.style.height = '1px';
      container.style.opacity = '0';
      container.style.pointerEvents = 'none';
      container.style.overflow = 'hidden';
      container.style.bottom = '0';
      container.style.left = '0';
      document.body.appendChild(container);
    }
    this.audioSinkContainer = container;
    return container;
  }

  // Must be invoked synchronously inside click/tap handler before any await for mobile Safari/Chrome
  private ensureAudioContextSync(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public async connect(): Promise<void> {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) return;
      return new Promise((resolve) => {
        const check = () => {
          if (!this.ws || this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CLOSED) {
            resolve();
          } else {
            window.setTimeout(check, 60);
          }
        };
        check();
      });
    }

    this.intentionalClose = false;
    fetch('/api/multiplayer/ice-servers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { iceServers?: RTCIceServer[] } | null) => {
        if (data?.iceServers?.length) {
          this.iceServers = data.iceServers;
        }
      })
      .catch(() => {});

    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/multiplayer`);
      this.ws = ws;

      let settled = false;
      ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.events.onConnectionState?.(true);
        if (this.localPlayerId) {
          this.sendRaw({ type: 'presence:hello', playerId: this.localPlayerId });
        }
        if (!settled) {
          settled = true;
          resolve();
        }
        if (this.pendingJoin) {
          this.sendRaw({
            type: 'room:join',
            code: this.pendingJoin.code,
            name: this.pendingJoin.name,
            token: this.pendingJoin.token,
            playerId: this.pendingJoin.playerId,
            country: this.pendingJoin.country,
            equippedTitle: this.pendingJoin.equippedTitle,
            characterSkin: this.pendingJoin.characterSkin,
            outfit: this.pendingJoin.outfit,
            pet: this.pendingJoin.pet,
            accessory: this.pendingJoin.accessory,
            reconnectKey: this.reconnectKey,
          });
        }
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          this.handleWsMessage(msg);
        } catch {
          // ignore malformed
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket connection failed'));
        }
      };

      ws.onclose = () => {
        this.events.onConnectionState?.(false);
        this.ws = null;
        if (!this.intentionalClose && this.pendingJoin) {
          const delay = Math.min(5000, 1000 * Math.pow(1.6, this.reconnectAttempts++));
          this.reconnectTimer = window.setTimeout(() => {
            this.connect().catch(() => {});
          }, delay);
        }
      };
    });
  }

  private sendRaw(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public async sendPresenceHello(playerId: string): Promise<void> {
    this.localPlayerId = playerId;
    await this.connect();
    this.sendRaw({ type: 'presence:hello', playerId });
  }

  public async tryRestoreSavedRoom(): Promise<boolean> {
    const saved = this.getSavedRoomSession();
    if (!saved) return false;
    try {
      const probe = await fetch(`/api/multiplayer/rooms/${encodeURIComponent(saved.code)}`);
      if (!probe.ok) {
        this.saveActiveRoomSession(null);
        return false;
      }
      this.reconnectKey = saved.reconnectKey;
      await this.joinRoom({
        code: saved.code,
        name: saved.name,
        token: saved.token,
        playerId: saved.playerId,
        country: saved.country,
        equippedTitle: saved.equippedTitle,
      });
      return true;
    } catch {
      return false;
    }
  }

  public async listPublicRooms(): Promise<void> {
    await this.connect();
    this.sendRaw({ type: 'room:list_public' });
  }

  public async createRoom(params: {
    name: string;
    token: TokenId;
    playerId?: string;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
    maxPlayers: 2 | 3 | 4 | 5 | 6;
    fillWithAI: boolean;
    aiDifficulty: AIDifficulty;
    isPublic?: boolean;
    title?: string;
    characterSkin?: CharacterSkinId;
    outfit?: OutfitStyleId;
    pet?: PetCompanionId;
    accessory?: AccessoryId;
  }) {
    if (params.playerId) this.localPlayerId = params.playerId;
    await this.connect();
    this.sendRaw({
      type: 'room:create',
      ...params,
      reconnectKey: this.reconnectKey,
    });
  }

  public async joinRoom(params: {
    code: string;
    name: string;
    token: TokenId;
    playerId?: string;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
    characterSkin?: CharacterSkinId;
    outfit?: OutfitStyleId;
    pet?: PetCompanionId;
    accessory?: AccessoryId;
  }) {
    if (params.playerId) this.localPlayerId = params.playerId;
    await this.connect();
    const cleanCode = params.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    this.pendingJoin = {
      code: cleanCode,
      name: params.name,
      token: params.token,
      playerId: params.playerId,
      country: params.country,
      equippedTitle: params.equippedTitle,
      characterSkin: params.characterSkin,
      outfit: params.outfit,
      pet: params.pet,
      accessory: params.accessory,
    };
    this.sendRaw({
      type: 'room:join',
      code: cleanCode,
      name: params.name,
      token: params.token,
      playerId: params.playerId,
      country: params.country,
      equippedTitle: params.equippedTitle,
      characterSkin: params.characterSkin,
      outfit: params.outfit,
      pet: params.pet,
      accessory: params.accessory,
      reconnectKey: this.reconnectKey,
    });
  }

  public async quickMatch(params: {
    name: string;
    token: TokenId;
    playerId?: string;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
    characterSkin?: CharacterSkinId;
    outfit?: OutfitStyleId;
    pet?: PetCompanionId;
    accessory?: AccessoryId;
    aiDifficulty?: AIDifficulty;
    maxPlayers?: 2 | 3 | 4 | 5 | 6;
    fillWithAI?: boolean;
  }) {
    if (params.playerId) this.localPlayerId = params.playerId;
    await this.connect();
    this.sendRaw({
      type: 'room:quick_match',
      name: params.name,
      token: params.token,
      playerId: params.playerId,
      country: params.country,
      equippedTitle: params.equippedTitle,
      characterSkin: params.characterSkin,
      outfit: params.outfit,
      pet: params.pet,
      accessory: params.accessory,
      maxPlayers: params.maxPlayers ?? 4,
      fillWithAI: params.fillWithAI,
      aiDifficulty: params.aiDifficulty || 'strategist',
      reconnectKey: this.reconnectKey,
    });
  }

  public sendChatMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.sendRaw({ type: 'chat:send', text: trimmed });
  }

  public sendPrivateMessage(targetClientId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed || !targetClientId) return;
    this.sendRaw({ type: 'chat:pm', targetId: targetClientId, text: trimmed });
  }

  public sendEmote(emote: EmoteId) {
    this.sendRaw({ type: 'player:emote', emote });
  }

  public sendReaction(params: {
    kind: StickerReactionKind;
    value: string;
    label?: string;
    targetPlayerId?: string;
    animState?: CharacterAnimState;
  }) {
    this.sendRaw({ type: 'player:reaction', ...params });
  }

  public sendMiniGameSync(minigameType: MiniGameType, state: Record<string, unknown>) {
    if (!this.room) return;
    this.sendRaw({ type: 'minigame:sync', minigameType, state });
  }

  public updateLobby(patch: {
    name?: string;
    token?: TokenId;
    country?: CountryCode;
    equippedTitle?: PlayerTitleId;
    maxPlayers?: 2 | 3 | 4 | 5 | 6;
    fillWithAI?: boolean;
    aiDifficulty?: AIDifficulty;
    isPublic?: boolean;
    title?: string;
    characterSkin?: CharacterSkinId;
    outfit?: OutfitStyleId;
    pet?: PetCompanionId;
    accessory?: AccessoryId;
  }) {
    if (this.pendingJoin && patch.name) this.pendingJoin.name = patch.name;
    if (this.pendingJoin && patch.token) this.pendingJoin.token = patch.token;
    if (this.pendingJoin && patch.country) this.pendingJoin.country = patch.country;
    if (this.pendingJoin && patch.equippedTitle) this.pendingJoin.equippedTitle = patch.equippedTitle;
    if (this.pendingJoin && patch.characterSkin) this.pendingJoin.characterSkin = patch.characterSkin;
    if (this.pendingJoin && patch.outfit) this.pendingJoin.outfit = patch.outfit;
    if (this.pendingJoin && patch.pet) this.pendingJoin.pet = patch.pet;
    if (this.pendingJoin && patch.accessory) this.pendingJoin.accessory = patch.accessory;
    this.sendRaw({ type: 'room:update_lobby', ...patch });
  }

  public startGame(gameState: GameState) {
    this.sendRaw({ type: 'room:start_game', gameState });
  }

  public sendRematch(gameState: GameState) {
    this.sendRaw({ type: 'room:rematch', gameState });
  }

  public syncGameState(gameState: GameState, triggerDiceRoll = false) {
    this.sendRaw({ type: 'game:sync', gameState, triggerDiceRoll });
  }

  public reportCoopProgress(kind: 'dinars' | 'goals' | 'activities', amount: number) {
    if (!this.room || amount <= 0) return;
    this.sendRaw({ type: 'coop:progress', kind, amount });
  }

  public announceRoomActivity(text: string) {
    if (!this.room) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    this.sendRaw({ type: 'room:activity_announce', text: trimmed });
  }

  public leaveRoom() {
    this.pendingJoin = null;
    this.saveActiveRoomSession(null);
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopMic();
    this.closeAllPeerConnections();
    this.sendRaw({ type: 'room:leave' });
    this.room = null;
    this.clientId = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private async acquireMicStream(): Promise<MediaStream> {
    const constraintsList: MediaStreamConstraints[] = [
      {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      },
      { audio: true, video: false },
    ];

    let lastErr: unknown = null;
    for (const constraints of constraintsList) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (stream && stream.getAudioTracks().length > 0) {
          return stream;
        }
        stream?.getTracks().forEach((t) => t.stop());
      } catch (err) {
        lastErr = err;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
          throw err;
        }
      }
    }
    throw lastErr || new DOMException('No audio input available', 'NotFoundError');
  }

  private mapMicError(err: unknown): { code: VoiceErrorCode; message: string; perm: MicPermissionStatus } {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'SecurityError') {
      return {
        code: 'INSECURE_CONTEXT',
        message: 'Microphone requires HTTPS or localhost secure origin.',
        perm: 'unsupported',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        code: 'NO_MIC',
        message: 'No microphone hardware was detected on this device.',
        perm: 'prompt',
      };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        code: 'MIC_BUSY',
        message: 'Microphone is busy or used by another app (call/recorder).',
        perm: 'granted',
      };
    }
    return {
      code: 'MIC_DENIED',
      message: 'Microphone access denied by browser or system permissions.',
      perm: 'denied',
    };
  }

  // Real Microphone Capture + WebRTC Track Attachment + VAD Speaking Indicator
  public async toggleMicrophone(enable?: boolean): Promise<boolean> {
    const target = enable ?? !this.micEnabled;
    if (target) {
      return this.startMic();
    }
    this.stopMic();
    return false;
  }

  public async startMic(): Promise<boolean> {
    // Prepare AudioContext & unlock playback synchronously inside user tap gesture
    this.ensureAudioContextSync();
    this.unlockRemoteAudio();

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      this.permissionStatus = 'unsupported';
      this.events.onMicPermissionChange?.('unsupported');
      this.events.onVoiceError?.('INSECURE_CONTEXT', 'HTTPS is required to capture microphone audio.');
      return false;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.permissionStatus = 'unsupported';
      this.events.onMicPermissionChange?.('unsupported');
      this.events.onVoiceError?.('UNSUPPORTED', 'Microphone API unsupported in this browser.');
      return false;
    }

    try {
      const existingTrack = this.localStream?.getAudioTracks()[0];
      if (!existingTrack || existingTrack.readyState === 'ended') {
        if (this.localStream) {
          this.localStream.getTracks().forEach((t) => t.stop());
        }
        this.localStream = await this.acquireMicStream();
      }

      const audioTrack = this.localStream?.getAudioTracks()[0] || null;
      if (!audioTrack) {
        this.events.onVoiceError?.('NO_MIC', 'No microphone audio track available');
        return false;
      }

      this.permissionStatus = 'granted';
      this.events.onMicPermissionChange?.('granted');
      this.testingMic = false;
      this.micEnabled = true;
      this.micMuted = false;
      audioTrack.enabled = true;

      audioTrack.onended = () => {
        if (this.micEnabled) {
          this.stopMic();
        }
      };

      // Attach live mic track to every connected WebRTC peer & renegotiate if sender never sent track
      for (const peer of this.peers.values()) {
        await this.attachLocalTrackToPeer(peer, audioTrack, this.localStream!);
      }

      this.startVadLoop();
      this.emitVoiceState();
      return true;
    } catch (err) {
      const mapped = this.mapMicError(err);
      this.permissionStatus = mapped.perm;
      this.events.onMicPermissionChange?.(mapped.perm);
      this.events.onVoiceError?.(mapped.code, mapped.message);
      this.stopMic();
      return false;
    }
  }

  private async attachLocalTrackToPeer(
    peer: PeerRtcSession,
    audioTrack: MediaStreamTrack,
    stream: MediaStream
  ) {
    try {
      if (peer.audioSender) {
        await peer.audioSender.replaceTrack(audioTrack);
        const trans = peer.pc.getTransceivers().find((t) => t.sender === peer.audioSender);
        if (trans && trans.direction !== 'sendrecv' && trans.direction !== 'sendonly') {
          trans.direction = 'sendrecv';
        }
        if (!peer.hadLocalTrackSent) {
          peer.hadLocalTrackSent = true;
          await this.triggerRenegotiation(peer);
        }
      } else {
        peer.audioSender = peer.pc.addTrack(audioTrack, stream);
        peer.hadLocalTrackSent = true;
      }
    } catch {
      // ignore transient peer error
    }
  }

  private async triggerRenegotiation(peer: PeerRtcSession) {
    if (peer.makingOffer || peer.pc.signalingState !== 'stable') return;
    try {
      peer.makingOffer = true;
      await peer.pc.setLocalDescription();
      this.sendRaw({
        type: 'rtc:offer',
        targetId: peer.remoteId,
        sdp: peer.pc.localDescription,
      });
    } catch {
      // ignore
    } finally {
      peer.makingOffer = false;
    }
  }

  // Standalone local microphone verification (for Mic Test & Permission Recovery Modal)
  public async startMicTest(): Promise<boolean> {
    this.ensureAudioContextSync();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.events.onVoiceError?.('UNSUPPORTED', 'Microphone API unsupported');
      return false;
    }
    try {
      if (!this.localStream || this.localStream.getAudioTracks()[0]?.readyState === 'ended') {
        this.localStream = await this.acquireMicStream();
      }
      this.permissionStatus = 'granted';
      this.events.onMicPermissionChange?.('granted');
      this.testingMic = true;
      this.startVadLoop();
      return true;
    } catch (err) {
      const mapped = this.mapMicError(err);
      this.permissionStatus = mapped.perm;
      this.events.onMicPermissionChange?.(mapped.perm);
      this.events.onVoiceError?.(mapped.code, mapped.message);
      return false;
    }
  }

  public stopMicTest() {
    this.testingMic = false;
    if (!this.micEnabled) {
      this.stopVadLoop();
      if (this.localStream) {
        this.localStream.getTracks().forEach((t) => t.stop());
        this.localStream = null;
      }
      this.events.onVoiceStateLocal?.({
        micEnabled: false,
        micMuted: false,
        speaking: false,
        micLevel: 0,
      });
    }
  }

  public stopMic() {
    this.micEnabled = false;
    this.micMuted = false;
    this.speaking = false;
    this.testingMic = false;
    this.stopVadLoop();

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }

    for (const peer of this.peers.values()) {
      if (peer.audioSender) {
        peer.audioSender.replaceTrack(null).catch(() => {});
      }
    }

    this.emitVoiceState(0);
  }

  public setMicMuted(muted: boolean) {
    this.ensureAudioContextSync();
    this.unlockRemoteAudio();
    this.micMuted = muted;
    if (this.localStream) {
      const allowTx = this.pttMode ? this.pttHeld && !muted : !muted;
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = allowTx;
      });
    }
    if (muted) this.speaking = false;
    this.emitVoiceState();
  }

  public setPushToTalkMode(enabled: boolean) {
    this.pttMode = enabled;
    if (!enabled) {
      this.pttHeld = false;
    }
    if (this.micEnabled && this.localStream) {
      const nextMuted = enabled ? !this.pttHeld : false;
      this.micMuted = nextMuted;
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
      if (nextMuted) this.speaking = false;
      this.emitVoiceState();
    }
  }

  public async setPushToTalkHeld(held: boolean) {
    this.pttHeld = held;
    if (!this.pttMode) return;
    if (held && !this.micEnabled) {
      const ok = await this.startMic();
      if (!ok) return;
    }
    if (this.micEnabled) {
      this.setMicMuted(!held);
    }
  }

  public setPeerMuted(remoteId: string, muted: boolean) {
    if (muted) this.mutedPeerIds.add(remoteId);
    else this.mutedPeerIds.delete(remoteId);
    this.applyAudioOutputSettings();
  }

  public setPeerBlocked(remoteId: string, blocked: boolean) {
    if (blocked) {
      this.blockedPeerIds.add(remoteId);
      this.mutedPeerIds.add(remoteId);
    } else {
      this.blockedPeerIds.delete(remoteId);
    }
    this.applyAudioOutputSettings();
  }

  public setSpeakerVolume(vol: number) {
    this.speakerVolume = Math.max(0, Math.min(1, vol));
    this.applyAudioOutputSettings();
  }

  public setSpeakerMuted(muted: boolean) {
    this.speakerMuted = muted;
    this.applyAudioOutputSettings();
  }

  public async listAudioOutputs(): Promise<VoiceAudioOutputDevice[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'audiooutput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Speaker ${idx + 1}`,
        }));
    } catch {
      return [];
    }
  }

  public async setAudioOutputDevice(deviceId: string) {
    this.sinkId = deviceId || 'default';
    for (const peer of this.peers.values()) {
      const el = peer.audioEl as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
      if (typeof el.setSinkId === 'function') {
        await el.setSinkId(this.sinkId).catch(() => {});
      }
    }
  }

  public unlockRemoteAudio() {
    let stillBlocked = false;
    for (const peer of this.peers.values()) {
      if (peer.audioEl.srcObject) {
        peer.audioEl
          .play()
          .then(() => {
            this.events.onAudioPlaybackBlocked?.(false);
          })
          .catch((err) => {
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
              stillBlocked = true;
              this.events.onAudioPlaybackBlocked?.(true);
            }
          });
      }
    }
    if (!stillBlocked && this.peers.size === 0) {
      this.events.onAudioPlaybackBlocked?.(false);
    }
  }

  private applyAudioOutputSettings() {
    for (const peer of this.peers.values()) {
      const peerSilenced =
        this.speakerMuted ||
        this.mutedPeerIds.has(peer.remoteId) ||
        this.blockedPeerIds.has(peer.remoteId);
      peer.audioEl.muted = peerSilenced;
      peer.audioEl.volume = peerSilenced ? 0 : this.speakerVolume;
    }
  }

  private emitVoiceState(micLevel = 0) {
    const activeSpeaking = this.micEnabled && !this.micMuted && this.speaking;
    this.events.onVoiceStateLocal?.({
      micEnabled: this.micEnabled,
      micMuted: this.micMuted,
      speaking: activeSpeaking,
      micLevel,
    });
    this.sendRaw({
      type: 'voice:state',
      micEnabled: this.micEnabled,
      muted: this.micMuted,
      speaking: activeSpeaking,
    });
  }

  private startVadLoop() {
    this.stopVadLoop();
    if (!this.localStream) return;
    try {
      const ctx = this.ensureAudioContextSync();
      if (!ctx) return;
      const source = ctx.createMediaStreamSource(this.localStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      this.analyserSource = source;
      this.analyser = analyser;
      this.analyserData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      this.vadInterval = window.setInterval(() => {
        if (!this.analyser || !this.analyserData || (!this.micEnabled && !this.testingMic)) return;
        if (this.audioCtx?.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
        this.analyser.getByteTimeDomainData(this.analyserData);
        let sumSq = 0;
        for (let i = 0; i < this.analyserData.length; i++) {
          const sample = (this.analyserData[i] - 128) / 128;
          sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / this.analyserData.length);
        const level = Math.min(1, rms * 6.0);
        const now = performance.now();
        if (!this.micMuted && rms > 0.02) {
          this.lastSpeechAt = now;
        }
        const nextSpeaking = !this.micMuted && now - this.lastSpeechAt < 340;
        if (this.micEnabled && nextSpeaking !== this.speaking) {
          this.speaking = nextSpeaking;
          this.emitVoiceState(level);
        } else {
          this.events.onVoiceStateLocal?.({
            micEnabled: this.micEnabled,
            micMuted: this.micMuted,
            speaking: this.micEnabled ? this.speaking : nextSpeaking,
            micLevel: level,
          });
        }
      }, 85);
    } catch {
      // ignore VAD errors on unsupported devices
    }
  }

  private stopVadLoop() {
    if (this.vadInterval !== null) {
      clearInterval(this.vadInterval);
      this.vadInterval = null;
    }
    if (this.analyserSource) {
      try {
        this.analyserSource.disconnect();
      } catch {
        // ignore
      }
      this.analyserSource = null;
    }
    this.analyser = null;
    this.analyserData = null;
  }

  // WebSocket Signaling & State Sync Handlers
  private handleWsMessage(msg: Record<string, unknown>) {
    switch (msg['type']) {
      case 'online:stats': {
        this.events.onOnlineStats?.({
          onlinePlayersCount: Number(msg['onlinePlayersCount'] ?? 1),
          activeRoomsCount: Number(msg['activeRoomsCount'] ?? 0),
          openPublicRoomsCount: Number(msg['openPublicRoomsCount'] ?? 0),
        });
        return;
      }

      case 'room:joined': {
        const cid = String(msg['clientId'] || '');
        const seatId = String(msg['seatPlayerId'] || 'p_1');
        const room = msg['room'] as RoomState;
        const gameState = (msg['gameState'] as GameState | null) ?? null;

        this.clientId = cid;
        this.room = room;
        const me = room.peers.find((p) => p.clientId === cid);
        this.pendingJoin = {
          code: room.code,
          name: me?.name || 'Player',
          token: me?.token || 'carthage',
          playerId: me?.playerId,
          country: me?.country,
          equippedTitle: me?.equippedTitle,
          characterSkin: me?.characterSkin,
          outfit: me?.outfit,
          pet: me?.pet,
          accessory: me?.accessory,
        };
        this.saveActiveRoomSession({
          code: room.code,
          name: me?.name || 'Player',
          token: me?.token || 'carthage',
          playerId: me?.playerId,
          country: me?.country,
          equippedTitle: me?.equippedTitle,
          reconnectKey: this.reconnectKey,
          savedAt: Date.now(),
        });
        this.reconcileWebRtcPeers(room);
        this.events.onRoomJoined?.({ clientId: cid, seatPlayerId: seatId, room, gameState });
        return;
      }

      case 'room:update': {
        const room = msg['room'] as RoomState;
        this.room = room;
        this.reconcileWebRtcPeers(room);
        this.events.onRoomUpdate?.(room);
        return;
      }

      case 'public:rooms': {
        const rooms = Array.isArray(msg['rooms']) ? (msg['rooms'] as PublicRoomSummary[]) : [];
        this.events.onPublicRooms?.(rooms);
        return;
      }

      case 'chat:message': {
        const message = msg['message'] as ChatMessage | undefined;
        if (message && !this.blockedPeerIds.has(message.senderId)) {
          this.events.onChatMessage?.(message);
        }
        return;
      }

      case 'chat:pm': {
        const message = msg['message'] as ChatMessage | undefined;
        if (message && !this.blockedPeerIds.has(message.senderId)) {
          this.events.onPrivateMessage?.(message);
        }
        return;
      }

      case 'player:emote': {
        const fromClientId = String(msg['fromClientId'] || '');
        const seatPlayerId = String(msg['seatPlayerId'] || '');
        const emote = msg['emote'] as EmoteId | undefined;
        if (seatPlayerId && emote) {
          this.events.onPlayerEmote?.({ fromClientId, seatPlayerId, emote });
        }
        return;
      }

      case 'player:reaction': {
        const reaction = msg['reaction'] as OnlineReactionPayload | undefined;
        if (reaction && !this.blockedPeerIds.has(reaction.fromClientId)) {
          this.events.onPlayerReaction?.(reaction);
        }
        return;
      }

      case 'minigame:sync': {
        const minigameType = msg['minigameType'] as MiniGameType | undefined;
        const senderClientId = String(msg['senderClientId'] || '');
        const senderName = String(msg['senderName'] || '');
        const state = msg['state'] as Record<string, unknown> | undefined;
        const updatedAt = Number(msg['updatedAt'] ?? Date.now());
        if (minigameType && state && senderClientId !== this.clientId) {
          this.events.onMiniGameSync?.({
            minigameType,
            senderClientId,
            senderName,
            state,
            updatedAt,
          });
        }
        return;
      }

      case 'peer:left': {
        const leftId = String(msg['clientId'] || '');
        this.closePeer(leftId);
        return;
      }

      case 'game:sync': {
        const gameState = msg['gameState'] as GameState;
        const version = Number(msg['version'] ?? 0);
        const triggerDiceRoll = Boolean(msg['triggerDiceRoll']);
        this.events.onGameSync?.({ gameState, version, triggerDiceRoll });
        return;
      }

      case 'coop:completed': {
        const missionTitle = msg['missionTitle'] as LocalizedText | undefined;
        const coins = Number(msg['coins'] ?? 0);
        const diamonds = Number(msg['diamonds'] ?? 0);
        if (missionTitle) {
          this.events.onCoopCompleted?.({ missionTitle, coins, diamonds });
        }
        return;
      }

      case 'rtc:offer':
      case 'rtc:answer':
      case 'rtc:ice': {
        this.handleRtcSignal(msg).catch(() => {});
        return;
      }

      case 'error': {
        const code = String(msg['code'] || 'ROOM_ERROR');
        const message = String(msg['message'] || 'Multiplayer error');
        if (code === 'ROOM_NOT_FOUND' || code === 'GAME_ALREADY_STARTED' || code === 'ROOM_FULL') {
          this.pendingJoin = null;
          this.saveActiveRoomSession(null);
        }
        this.events.onError?.(code, message);
        return;
      }
    }
  }

  private reconcileWebRtcPeers(room: RoomState) {
    if (!this.clientId) return;
    const activeIds = new Set(
      room.peers.filter((p) => p.connected && p.clientId !== this.clientId).map((p) => p.clientId)
    );

    for (const remoteId of this.peers.keys()) {
      if (!activeIds.has(remoteId)) {
        this.closePeer(remoteId);
      }
    }

    for (const remoteId of activeIds) {
      if (!this.peers.has(remoteId)) {
        this.createPeerSession(remoteId);
      }
    }
  }

  private createPeerSession(remoteId: string): PeerRtcSession {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    (audioEl as unknown as { playsInline?: boolean }).playsInline = true;
    audioEl.setAttribute('playsinline', '');
    audioEl.setAttribute('webkit-playsinline', '');
    audioEl.muted = this.speakerMuted;
    audioEl.volume = this.speakerMuted ? 0 : this.speakerVolume;

    const sinkContainer = this.ensureAudioSinkContainer();
    if (sinkContainer) {
      sinkContainer.appendChild(audioEl);
    }

    const sinkCapable = audioEl as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
    if (this.sinkId !== 'default' && typeof sinkCapable.setSinkId === 'function') {
      sinkCapable.setSinkId(this.sinkId).catch(() => {});
    }

    const micTrack = this.localStream?.getAudioTracks()[0] || null;
    const hasActiveLocal = Boolean(micTrack && this.localStream && this.micEnabled);

    const session: PeerRtcSession = {
      remoteId,
      pc,
      audioSender: null,
      audioEl,
      makingOffer: false,
      ignoreOffer: false,
      isPolite: Boolean(this.clientId && this.clientId < remoteId),
      hadLocalTrackSent: hasActiveLocal,
      pendingCandidates: [],
    };
    this.peers.set(remoteId, session);

    if (hasActiveLocal && micTrack && this.localStream) {
      session.audioSender = pc.addTrack(micTrack, this.localStream);
    } else {
      const trans = pc.addTransceiver('audio', { direction: 'sendrecv' });
      session.audioSender = trans.sender;
    }

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track]);
      session.audioEl.srcObject = stream;
      const peerSilenced =
        this.speakerMuted || this.mutedPeerIds.has(remoteId) || this.blockedPeerIds.has(remoteId);
      session.audioEl.muted = peerSilenced;
      session.audioEl.volume = peerSilenced ? 0 : this.speakerVolume;
      session.audioEl
        .play()
        .then(() => {
          this.events.onAudioPlaybackBlocked?.(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            this.events.onAudioPlaybackBlocked?.(true);
          }
        });
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendRaw({
          type: 'rtc:ice',
          targetId: remoteId,
          candidate: ev.candidate.toJSON(),
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') {
        pc.restartIce?.();
        window.setTimeout(() => {
          const current = this.peers.get(remoteId);
          if (current && current.pc.iceConnectionState === 'failed') {
            this.triggerRenegotiation(current).catch(() => {});
          }
        }, 700);
      }
    };

    pc.onnegotiationneeded = async () => {
      await this.triggerRenegotiation(session);
    };

    return session;
  }

  private async handleRtcSignal(msg: Record<string, unknown>) {
    const fromId = String(msg['fromId'] || '');
    if (!fromId || fromId === this.clientId) return;

    const session = this.peers.get(fromId) || this.createPeerSession(fromId);
    const { pc } = session;

    if (msg['type'] === 'rtc:offer' && msg['sdp']) {
      const desc = msg['sdp'] as RTCSessionDescriptionInit;
      const offerCollision = session.makingOffer || pc.signalingState !== 'stable';
      session.ignoreOffer = !session.isPolite && offerCollision;
      if (session.ignoreOffer) return;

      if (offerCollision) {
        await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
      }

      await pc.setRemoteDescription(desc);
      for (const c of session.pendingCandidates) {
        await pc.addIceCandidate(c).catch(() => {});
      }
      session.pendingCandidates = [];

      await pc.setLocalDescription();
      this.sendRaw({
        type: 'rtc:answer',
        targetId: fromId,
        sdp: pc.localDescription,
      });
      return;
    }

    if (msg['type'] === 'rtc:answer' && msg['sdp']) {
      const desc = msg['sdp'] as RTCSessionDescriptionInit;
      if (pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(desc);
        for (const c of session.pendingCandidates) {
          await pc.addIceCandidate(c).catch(() => {});
        }
        session.pendingCandidates = [];
      }
      return;
    }

    if (msg['type'] === 'rtc:ice' && msg['candidate']) {
      if (session.ignoreOffer) return;
      const cand = msg['candidate'] as RTCIceCandidateInit;
      if (pc.remoteDescription) {
        await pc.addIceCandidate(cand).catch(() => {});
      } else {
        session.pendingCandidates.push(cand);
      }
    }
  }

  private closePeer(remoteId: string) {
    const session = this.peers.get(remoteId);
    if (!session) return;
    session.audioEl.pause();
    session.audioEl.srcObject = null;
    session.audioEl.remove();
    session.pc.close();
    this.peers.delete(remoteId);
  }

  private closeAllPeerConnections() {
    for (const remoteId of Array.from(this.peers.keys())) {
      this.closePeer(remoteId);
    }
    this.events.onAudioPlaybackBlocked?.(false);
  }
}
