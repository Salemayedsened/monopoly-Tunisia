import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ChallengeRecord,
  FriendRecord,
  GiftRecord,
  PlayerProgression,
  SocialStateResponse,
} from '../src/types/game.ts';
import { ProgressionStore, sanitizePlayerId } from './progressionStore.ts';

const DATA_DIR = path.resolve('.data');
const SOCIAL_STORE_PATH = path.join(DATA_DIR, 'social.json');

export interface PlayerReportRecord {
  id: string;
  reporterId: string;
  targetId: string;
  targetName: string;
  reason: string;
  roomCode?: string;
  createdAt: number;
}

interface SocialPersistedShape {
  friendsByPlayer: Record<string, string[]>;
  blockedByPlayer: Record<string, string[]>;
  gifts: GiftRecord[];
  challenges: ChallengeRecord[];
  reports: PlayerReportRecord[];
}

function sanitizeShortText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F<>]/g, '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

export class SocialStore {
  private data: SocialPersistedShape = {
    friendsByPlayer: {},
    blockedByPlayer: {},
    gifts: [],
    challenges: [],
    reports: [],
  };

  constructor(private progressionStore: ProgressionStore) {
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(SOCIAL_STORE_PATH)) {
        const raw = fs.readFileSync(SOCIAL_STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as Partial<SocialPersistedShape>;
        if (parsed && typeof parsed === 'object') {
          this.data = {
            friendsByPlayer: parsed.friendsByPlayer || {},
            blockedByPlayer: parsed.blockedByPlayer || {},
            gifts: Array.isArray(parsed.gifts) ? parsed.gifts : [],
            challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
            reports: Array.isArray(parsed.reports) ? parsed.reports : [],
          };
        }
      }
    } catch {
      this.data = {
        friendsByPlayer: {},
        blockedByPlayer: {},
        gifts: [],
        challenges: [],
        reports: [],
      };
    }
  }

  private saveToDisk() {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${SOCIAL_STORE_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpPath, SOCIAL_STORE_PATH);
    } catch {
      // non-fatal if filesystem is temporarily busy
    }
  }

  public getState(
    playerId: string,
    ownerKey: string | undefined,
    onlinePlayerIds: ReadonlySet<string> = new Set()
  ): { ok: boolean; status: number; state?: SocialStateResponse; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;

    // Seed 2 starter Tunisian community friends on very first open if empty
    if (!this.data.friendsByPlayer[cleanId]) {
      this.data.friendsByPlayer[cleanId] = ['rival_hannibal_tn', 'rival_sidibou_bey'];
      this.saveToDisk();
    }

    const directory = this.progressionStore.listDirectory(cleanId).map((d) => ({
      ...d,
      online: onlinePlayerIds.has(d.playerId) || d.online,
    }));
    const dirMap = new Map(directory.map((d) => [d.playerId, d]));
    const blockedSet = new Set(this.data.blockedByPlayer[cleanId] || []);

    const friendIds = this.data.friendsByPlayer[cleanId] || [];
    const friends: FriendRecord[] = friendIds
      .map((fid): FriendRecord | null => {
        const entry = dirMap.get(fid) || this.progressionStore.findPlayerByQuery(fid);
        if (!entry) return null;
        const isOnline = onlinePlayerIds.has(entry.playerId) || entry.online;
        return {
          id: entry.playerId,
          name: entry.name,
          token: entry.token,
          country: entry.country,
          equippedTitle: entry.equippedTitle,
          friendCode: entry.friendCode,
          online: isOnline,
          status: isOnline ? 'Online · Plaza' : 'Offline',
          blocked: blockedSet.has(entry.playerId),
          wins: entry.wins,
          level: entry.level,
        };
      })
      .filter((x): x is FriendRecord => Boolean(x));

    const incomingGifts = this.data.gifts
      .filter((g) => g.toPlayerId === cleanId && !g.claimed)
      .slice(-20)
      .reverse();

    const now = Date.now();
    const maxAgeMs = 12 * 60 * 60 * 1000;
    const incomingChallenges = this.data.challenges
      .filter((c) => c.toPlayerId === cleanId && c.status === 'pending' && now - c.createdAt < maxAgeMs)
      .slice(-15)
      .reverse();

    const sentChallenges = this.data.challenges
      .filter((c) => c.fromPlayerId === cleanId && now - c.createdAt < maxAgeMs)
      .slice(-10)
      .reverse();

    return {
      ok: true,
      status: 200,
      state: {
        friendCode: auth.progression.friendCode || cleanId,
        friends,
        incomingGifts,
        incomingChallenges,
        sentChallenges,
        directory,
      },
    };
  }

  public addFriend(
    playerId: string,
    ownerKey: string | undefined,
    query: string
  ): { ok: boolean; status: number; addedFriendId?: string; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;
    const cleanQuery = sanitizeShortText(query, 48);
    if (!cleanQuery) return { ok: false, status: 400, error: 'Friend code or name is required' };

    const target = this.progressionStore.findPlayerByQuery(cleanQuery);
    if (!target) {
      return { ok: false, status: 404, error: 'Player not found — check their Friend Code' };
    }
    if (target.playerId === cleanId) {
      return { ok: false, status: 400, error: 'Cannot add yourself as a friend' };
    }

    const list = this.data.friendsByPlayer[cleanId] || [];
    if (!list.includes(target.playerId)) {
      list.unshift(target.playerId);
      this.data.friendsByPlayer[cleanId] = list.slice(0, 50);
    }

    // Reciprocal link when real players add each other
    if (!target.playerId.startsWith('rival_')) {
      const otherList = this.data.friendsByPlayer[target.playerId] || [];
      if (!otherList.includes(cleanId)) {
        otherList.unshift(cleanId);
        this.data.friendsByPlayer[target.playerId] = otherList.slice(0, 50);
      }
    }

    this.saveToDisk();
    return { ok: true, status: 200, addedFriendId: target.playerId };
  }

  public removeFriend(
    playerId: string,
    ownerKey: string | undefined,
    targetId: string
  ): { ok: boolean; status: number; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;
    const cleanTarget = sanitizePlayerId(targetId);
    if (!cleanTarget) return { ok: false, status: 400, error: 'Invalid friend ID' };

    this.data.friendsByPlayer[cleanId] = (this.data.friendsByPlayer[cleanId] || []).filter(
      (id) => id !== cleanTarget
    );
    this.saveToDisk();
    return { ok: true, status: 200 };
  }

  public toggleBlockFriend(
    playerId: string,
    ownerKey: string | undefined,
    targetId: string
  ): { ok: boolean; status: number; blocked?: boolean; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;
    const cleanTarget = sanitizePlayerId(targetId);
    if (!cleanTarget) return { ok: false, status: 400, error: 'Invalid target ID' };

    const current = this.data.blockedByPlayer[cleanId] || [];
    const exists = current.includes(cleanTarget);
    this.data.blockedByPlayer[cleanId] = exists
      ? current.filter((id) => id !== cleanTarget)
      : [...current, cleanTarget];
    this.saveToDisk();
    return { ok: true, status: 200, blocked: !exists };
  }

  public sendGift(
    playerId: string,
    ownerKey: string | undefined,
    payload: { toPlayerId: string; bundle: 'coins_bag' | 'diamond_box'; note?: string }
  ): {
    ok: boolean;
    status: number;
    gift?: GiftRecord;
    progression?: PlayerProgression;
    error?: string;
  } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const sender = auth.progression;
    const cleanTarget = sanitizePlayerId(payload.toPlayerId);
    if (!cleanTarget || cleanTarget === sender.playerId) {
      return { ok: false, status: 400, error: 'Invalid gift recipient' };
    }

    const coins = payload.bundle === 'coins_bag' ? 100 : 0;
    const diamonds = payload.bundle === 'diamond_box' ? 4 : 0;
    const spendCostCoins = payload.bundle === 'coins_bag' ? 100 : 0;
    const spendCostDiamonds = payload.bundle === 'diamond_box' ? 4 : 0;

    const spent = this.progressionStore.spendForGift(
      sender.playerId,
      ownerKey,
      spendCostCoins,
      spendCostDiamonds
    );
    if (!spent.ok || !spent.progression) {
      return { ok: false, status: spent.status, progression: spent.progression, error: spent.error };
    }

    const gift: GiftRecord = {
      id: `gift_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      fromPlayerId: sender.playerId,
      fromName: sender.name,
      fromToken: sender.token,
      toPlayerId: cleanTarget,
      coins,
      diamonds,
      note: sanitizeShortText(payload.note, 80, 'Marhaba! A gift for you 🇹🇳'),
      createdAt: Date.now(),
      claimed: false,
    };
    this.data.gifts.push(gift);
    if (this.data.gifts.length > 400) {
      this.data.gifts = this.data.gifts.slice(-300);
    }
    this.saveToDisk();
    return { ok: true, status: 200, gift, progression: spent.progression };
  }

  public claimGift(
    playerId: string,
    ownerKey: string | undefined,
    giftId: string
  ): { ok: boolean; status: number; progression?: PlayerProgression; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;
    const gift = this.data.gifts.find((g) => g.id === giftId && g.toPlayerId === cleanId);
    if (!gift) return { ok: false, status: 404, error: 'Gift not found' };
    if (gift.claimed) return { ok: false, status: 409, error: 'Gift already claimed' };

    gift.claimed = true;
    const credited = this.progressionStore.creditClaimedGift(
      cleanId,
      ownerKey,
      gift.coins,
      gift.diamonds
    );
    if (!credited.ok) {
      gift.claimed = false;
      return { ok: false, status: credited.status, error: credited.error };
    }
    this.saveToDisk();
    return { ok: true, status: 200, progression: credited.progression };
  }

  public sendChallenge(
    playerId: string,
    ownerKey: string | undefined,
    payload: { toPlayerId: string; roomCode: string }
  ): { ok: boolean; status: number; challenge?: ChallengeRecord; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const sender = auth.progression;
    const cleanTarget = sanitizePlayerId(payload.toPlayerId);
    const roomCode = sanitizeShortText(payload.roomCode, 10).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanTarget || !roomCode || cleanTarget === sender.playerId) {
      return { ok: false, status: 400, error: 'Invalid challenge recipient or room code' };
    }
    const targetEntry = this.progressionStore.findPlayerByQuery(cleanTarget);

    const challenge: ChallengeRecord = {
      id: `ch_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      fromPlayerId: sender.playerId,
      fromName: sender.name,
      fromToken: sender.token,
      fromCountry: sender.country || 'TN',
      toPlayerId: cleanTarget,
      toName: targetEntry?.name,
      roomCode,
      status: 'pending',
      createdAt: Date.now(),
    };
    this.data.challenges.push(challenge);
    if (this.data.challenges.length > 250) {
      this.data.challenges = this.data.challenges.slice(-180);
    }
    this.saveToDisk();
    return { ok: true, status: 200, challenge };
  }

  public respondChallenge(
    playerId: string,
    ownerKey: string | undefined,
    challengeId: string,
    action: 'accepted' | 'declined'
  ): { ok: boolean; status: number; challenge?: ChallengeRecord; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const cleanId = auth.progression.playerId;
    const ch = this.data.challenges.find((item) => item.id === challengeId && item.toPlayerId === cleanId);
    if (!ch) return { ok: false, status: 404, error: 'Challenge not found' };
    ch.status = action;
    this.saveToDisk();
    return { ok: true, status: 200, challenge: ch };
  }

  public reportPlayer(
    playerId: string,
    ownerKey: string | undefined,
    payload: { targetId: string; targetName?: string; reason: string; roomCode?: string }
  ): { ok: boolean; status: number; report?: PlayerReportRecord; error?: string } {
    const auth = this.progressionStore.verifyOwnership(playerId, ownerKey);
    if (!auth.ok || !auth.progression) {
      return { ok: false, status: auth.status, error: auth.error };
    }
    const targetId = sanitizeShortText(payload.targetId, 64);
    const reason = sanitizeShortText(payload.reason, 200);
    if (!targetId || !reason) {
      return { ok: false, status: 400, error: 'Target and report reason are required' };
    }
    const record: PlayerReportRecord = {
      id: `rep_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      reporterId: auth.progression.playerId,
      targetId,
      targetName: sanitizeShortText(payload.targetName, 32, targetId),
      reason,
      roomCode: sanitizeShortText(payload.roomCode, 10) || undefined,
      createdAt: Date.now(),
    };
    this.data.reports.push(record);
    if (this.data.reports.length > 500) {
      this.data.reports = this.data.reports.slice(-400);
    }
    this.saveToDisk();
    return { ok: true, status: 200, report: record };
  }
}
