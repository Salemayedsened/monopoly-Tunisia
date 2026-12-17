import {
  AccessoryId,
  AchievementId,
  ChallengeRecord,
  CharacterSkinId,
  CountryCode,
  DiceSkinId,
  GiftRecord,
  LeaderboardEntry,
  MissionId,
  MysteryBoxReward,
  MysteryBoxTier,
  OutfitStyleId,
  PetCompanionId,
  PlayerProgression,
  PlayerTitleId,
  SocialStateResponse,
  TokenId,
  WeeklyMissionId,
  WheelSpinResult,
} from '../types/game';

const DEVICE_PLAYER_ID_KEY = 'mt_player_id_v1';
const DEVICE_PLAYER_SECRET_KEY = 'mt_player_secret_v1';

export function getOrCreateDevicePlayerIdentity(): { playerId: string; ownerKey: string } {
  let playerId = '';
  let ownerKey = '';
  try {
    playerId = localStorage.getItem(DEVICE_PLAYER_ID_KEY) || '';
    ownerKey = localStorage.getItem(DEVICE_PLAYER_SECRET_KEY) || '';
    if (!playerId || playerId.length < 6) {
      playerId = `pl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(DEVICE_PLAYER_ID_KEY, playerId);
    }
    if (!ownerKey || ownerKey.length < 12) {
      ownerKey = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(DEVICE_PLAYER_SECRET_KEY, ownerKey);
    }
  } catch {
    playerId = playerId || 'pl_guest_local';
    ownerKey = ownerKey || 'guest_secret_fallback_key';
  }
  return { playerId, ownerKey };
}

function makeHeaders(ownerKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-player-key': ownerKey,
  };
}

export async function fetchProgression(
  playerId: string,
  ownerKey: string,
  nameHint?: string,
  tokenHint?: TokenId
): Promise<PlayerProgression | null> {
  try {
    const qs = new URLSearchParams();
    if (nameHint) qs.set('name', nameHint);
    if (tokenHint) qs.set('token', tokenHint);
    const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}?${qs.toString()}`, {
      headers: { 'x-player-key': ownerKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { progression?: PlayerProgression };
    return data.progression ?? null;
  } catch {
    return null;
  }
}

export async function syncProgressionProfile(
  playerId: string,
  ownerKey: string,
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
): Promise<PlayerProgression | null> {
  try {
    const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/sync`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify(patch),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { progression?: PlayerProgression };
    return data.progression ?? null;
  } catch {
    return null;
  }
}

export async function claimDailyLoginReward(
  playerId: string,
  ownerKey: string
): Promise<{
  ok: boolean;
  reward?: { day: number; coins: number; diamonds: number };
  progression?: PlayerProgression;
  error?: string;
}> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/daily-login`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data };
}

export async function reportMissionEvent(
  playerId: string,
  ownerKey: string,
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
): Promise<PlayerProgression | null> {
  try {
    const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/mission-event`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ event }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { progression?: PlayerProgression };
    return data.progression ?? null;
  } catch {
    return null;
  }
}

export async function claimMissionReward(
  playerId: string,
  ownerKey: string,
  missionId: MissionId
): Promise<PlayerProgression | null> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/claim-mission`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ missionId }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { progression?: PlayerProgression };
  return data.progression ?? null;
}

export async function claimAchievementReward(
  playerId: string,
  ownerKey: string,
  achievementId: AchievementId
): Promise<PlayerProgression | null> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/claim-achievement`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ achievementId }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { progression?: PlayerProgression };
  return data.progression ?? null;
}

export async function spinLuckyWheel(
  playerId: string,
  ownerKey: string,
  usePaidSpin: boolean
): Promise<{
  ok: boolean;
  result?: WheelSpinResult;
  progression?: PlayerProgression;
  error?: string;
}> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/spin-wheel`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ usePaidSpin }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data };
}

export async function openMysteryBoxApi(
  playerId: string,
  ownerKey: string,
  tier: MysteryBoxTier
): Promise<{
  ok: boolean;
  reward?: MysteryBoxReward;
  progression?: PlayerProgression;
  error?: string;
}> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/open-box`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ tier }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data };
}

export async function buyOrEquipSkinApi(
  playerId: string,
  ownerKey: string,
  kind: 'character' | 'dice',
  skinId: string
): Promise<{ ok: boolean; progression?: PlayerProgression; error?: string }> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/buy-skin`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ kind, skinId }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data };
}

export async function claimWeeklyMissionReward(
  playerId: string,
  ownerKey: string,
  missionId: WeeklyMissionId
): Promise<PlayerProgression | null> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/claim-weekly`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ missionId }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { progression?: PlayerProgression };
  return data.progression ?? null;
}

export async function buyOrEquipCosmeticApi(
  playerId: string,
  ownerKey: string,
  kind: 'outfit' | 'pet' | 'accessory',
  itemId: string
): Promise<{ ok: boolean; progression?: PlayerProgression; error?: string }> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/buy-cosmetic`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ kind, itemId }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, ...data };
}

export async function recordTournamentWinApi(
  playerId: string,
  ownerKey: string,
  kind: 'duelWin' | 'cupWin'
): Promise<{
  ok: boolean;
  earned?: { coins: number; diamonds: number; tournamentPoints: number };
  progression?: PlayerProgression;
} | null> {
  try {
    const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/tournament-win`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ kind }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function claimSeasonTierApi(
  playerId: string,
  ownerKey: string,
  tier: number
): Promise<PlayerProgression | null> {
  const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/claim-season`, {
    method: 'POST',
    headers: makeHeaders(ownerKey),
    body: JSON.stringify({ tier }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { progression?: PlayerProgression };
  return data.progression ?? null;
}

export async function recordMatchResultApi(
  playerId: string,
  ownerKey: string,
  payload: { won: boolean; netWorth: number; propertiesOwned: number; isOnline: boolean }
): Promise<{
  earned?: { coins: number; diamonds: number; xp: number; tournamentPoints: number };
  progression?: PlayerProgression;
} | null> {
  try {
    const res = await fetch(`/api/progression/${encodeURIComponent(playerId)}/match-result`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      earned?: { coins: number; diamonds: number; xp: number; tournamentPoints: number };
      progression?: PlayerProgression;
    };
  } catch {
    return null;
  }
}

export async function fetchLeaderboard(playerId?: string): Promise<{
  weekId: string;
  weekEndsAt: number;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
} | null> {
  try {
    const qs = playerId ? `?playerId=${encodeURIComponent(playerId)}` : '';
    const res = await fetch(`/api/leaderboard${qs}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchSocialState(
  playerId: string,
  ownerKey: string
): Promise<SocialStateResponse | null> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/state`, {
      headers: { 'x-player-key': ownerKey },
    });
    if (!res.ok) return null;
    return (await res.json()) as SocialStateResponse;
  } catch {
    return null;
  }
}

export async function addFriendApi(
  playerId: string,
  ownerKey: string,
  query: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/friends/add`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ query }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function removeFriendApi(
  playerId: string,
  ownerKey: string,
  targetId: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/friends/remove`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ targetId }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function toggleBlockFriendApi(
  playerId: string,
  ownerKey: string,
  targetId: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/friends/block`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ targetId }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendGiftApi(
  playerId: string,
  ownerKey: string,
  toPlayerId: string,
  bundle: 'coins_bag' | 'diamond_box',
  note?: string
): Promise<{ ok: boolean; gift?: GiftRecord; progression?: PlayerProgression; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/gift`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ toPlayerId, bundle, note }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function claimGiftApi(
  playerId: string,
  ownerKey: string,
  giftId: string
): Promise<{ ok: boolean; progression?: PlayerProgression; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/gift/claim`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ giftId }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function sendChallengeApi(
  playerId: string,
  ownerKey: string,
  toPlayerId: string,
  roomCode: string
): Promise<{ ok: boolean; challenge?: ChallengeRecord; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/challenge`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ toPlayerId, roomCode }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function respondChallengeApi(
  playerId: string,
  ownerKey: string,
  challengeId: string,
  action: 'accepted' | 'declined'
): Promise<{ ok: boolean; challenge?: ChallengeRecord; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/challenge/respond`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify({ challengeId, action }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function reportPlayerApi(
  playerId: string,
  ownerKey: string,
  payload: { targetId: string; targetName?: string; reason: string; roomCode?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/social/${encodeURIComponent(playerId)}/report`, {
      method: 'POST',
      headers: makeHeaders(ownerKey),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, error: data.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}
