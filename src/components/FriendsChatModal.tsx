import React, { useState } from 'react';
import {
  Ban,
  Check,
  Coins,
  Copy,
  Flag,
  Gem,
  Gift,
  MessageSquare,
  Send,
  ShieldAlert,
  Swords,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { COUNTRY_OPTIONS, PLAYER_TITLES } from '../data/rewardsData';
import { TUNISIAN_ANIMATED_STICKERS } from '../data/reactionsData';
import {
  ChatMessage,
  CountryCode,
  Language,
  PlayerProgression,
  RoomState,
  SocialStateResponse,
} from '../types/game';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

interface FriendsChatModalProps {
  open: boolean;
  language: Language;
  progression: PlayerProgression | null;
  socialState: SocialStateResponse | null;
  onlineRoom: RoomState | null;
  myClientId: string | null;
  privateMessages: ChatMessage[];
  mutedPeerIds: string[];
  blockedPeerIds: string[];
  onClose: () => void;
  onSendRoomChat: (text: string) => void;
  onSendPrivateMessage: (recipientId: string, text: string) => void;
  onTogglePeerMute: (clientId: string) => void;
  onTogglePeerBlock: (clientId: string) => void;
  onOpenOnlineLobby: () => void;
  onAddFriend?: (query: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveFriend?: (targetId: string) => Promise<void>;
  onToggleFriendBlock?: (targetId: string) => Promise<void>;
  onSendGift?: (
    toPlayerId: string,
    bundle: 'coins_bag' | 'diamond_box'
  ) => Promise<{ ok: boolean; error?: string }>;
  onClaimGift?: (giftId: string) => Promise<{ ok: boolean; error?: string }>;
  onSendChallenge?: (toPlayerId: string) => Promise<{ ok: boolean; error?: string }>;
  onRespondChallenge?: (
    challengeId: string,
    action: 'accepted' | 'declined',
    roomCode?: string
  ) => Promise<void>;
  onReportPlayer?: (
    targetId: string,
    targetName: string,
    reason: string,
    roomCode?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const COUNTRY_FLAG_MAP = new Map<CountryCode, string>(
  COUNTRY_OPTIONS.map((c) => [c.code, c.flag])
);
const QUICK_EMOJIS = ['😂', '🤣', '😭', '😎', '🔥', '❤️', '🤦‍♂️', '💸', '🇹🇳', '🍵'] as const;

export const FriendsChatModal: React.FC<FriendsChatModalProps> = ({
  open,
  language,
  progression,
  socialState,
  onlineRoom,
  myClientId,
  privateMessages,
  mutedPeerIds,
  blockedPeerIds,
  onClose,
  onSendRoomChat,
  onSendPrivateMessage,
  onTogglePeerMute,
  onTogglePeerBlock,
  onOpenOnlineLobby,
  onAddFriend,
  onRemoveFriend,
  onToggleFriendBlock,
  onSendGift,
  onClaimGift,
  onSendChallenge,
  onRespondChallenge,
  onReportPlayer,
}) => {
  const [tab, setTab] = useState<'friends' | 'inbox' | 'chat'>('friends');
  const [friendQuery, setFriendQuery] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('all');
  const [draft, setDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState<'invite' | 'code' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const otherPeers = (onlineRoom?.peers || []).filter((p) => p.clientId !== myClientId);
  const friends = socialState?.friends || [];
  const gifts = socialState?.incomingGifts || [];
  const challenges = socialState?.incomingChallenges || [];
  const pendingGifts = gifts.filter((g) => !g.claimed);
  const pendingChallenges = challenges.filter((c) => c.status === 'pending');
  const inboxBadge = pendingGifts.length + pendingChallenges.length;
  const directorySuggestions = (socialState?.directory || []).filter(
    (d) =>
      d.playerId !== progression?.playerId &&
      !friends.some((f) => f.id === d.playerId)
  );

  const showStatus = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleAddFriendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = friendQuery.trim();
    if (!clean || !onAddFriend) return;
    setBusyId('add_friend');
    const res = await onAddFriend(clean);
    setBusyId(null);
    if (res.ok) {
      sound.coin();
      setFriendQuery('');
      showStatus(
        isAr ? 'تمت إضافة الصديق بنجاح!' : isFr ? 'Ami ajouté !' : 'Friend added!'
      );
    } else if (res.error) {
      showStatus(res.error);
    }
  };

  const handleCopyInvite = async () => {
    const code = onlineRoom?.code || '';
    const link = code ? `${window.location.origin}/?room=${code}` : window.location.origin;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedKey('invite');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyFriendCode = async () => {
    if (!progression?.friendCode) return;
    try {
      await navigator.clipboard.writeText(progression.friendCode);
      setCopiedKey('code');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const combinedMessages = [
    ...(onlineRoom?.chatMessages || []),
    ...privateMessages,
  ]
    .filter((m) => !blockedPeerIds.includes(m.senderId))
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-60);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !onlineRoom) return;
    sound.click();
    if (selectedRecipientId === 'all') {
      onSendRoomChat(text);
    } else {
      onSendPrivateMessage(selectedRecipientId, text);
    }
    setDraft('');
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold truncate">
                {isAr ? 'الأصدقاء، الهدايا والدردشة' : isFr ? 'Amis, Cadeaux & Chat' : 'Friends, Gifts & Live Chat'}
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                {onlineRoom
                  ? `${onlineRoom.title} · ${onlineRoom.code} (${onlineRoom.peers.length}/${onlineRoom.maxPlayers})`
                  : progression?.friendCode
                  ? `${isAr ? 'كود الصداقة:' : 'Friend Code:'} ${progression.friendCode}`
                  : isAr
                  ? 'أضف أصدقاء، أرسل الهدايا والتحديات'
                  : 'Add friends by code, send gifts & duel invitations'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('friends')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'friends' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isAr ? 'الأصدقاء' : isFr ? 'Amis' : 'Friends'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'inbox' ? 'bg-[#C8102E] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>{isAr ? 'الهدايا والتحديات' : isFr ? 'Cadeaux & Défis' : 'Gifts & Challenges'}</span>
            {inboxBadge > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black tabular-nums">
                {inboxBadge}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'chat' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{isAr ? 'محادثة الغرفة' : isFr ? 'Chat Salon' : 'Room Chat'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {feedback && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-extrabold text-amber-950 text-center">
              {feedback}
            </div>
          )}

          {tab === 'friends' && (
            <>
              {/* My Friend Code + Invite Link */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                {progression?.friendCode && (
                  <button
                    type="button"
                    onClick={handleCopyFriendCode}
                    className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedKey === 'code' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#164E9F]" />
                    )}
                    <span className="tabular-nums">
                      {isAr ? 'كودك:' : 'My Code:'} {progression.friendCode}
                    </span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-extrabold text-[#164E9F] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedKey === 'invite' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === 'invite'
                        ? isAr
                          ? 'تم النسخ!'
                          : 'Copied!'
                        : onlineRoom
                        ? `${isAr ? 'نسخ رابط الغرفة' : 'Invite Link'} (${onlineRoom.code})`
                        : isAr
                        ? 'نسخ رابط اللعبة'
                        : 'Copy Game Link'}
                    </span>
                  </button>
                  {!onlineRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOnlineLobby();
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold whitespace-nowrap"
                    >
                      {isAr ? 'العب أونلاين' : isFr ? 'Salon en Ligne' : 'Online Match'}
                    </button>
                  )}
                </div>
              </div>

              {/* Add Friend Form */}
              <form onSubmit={handleAddFriendSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={friendQuery}
                  onChange={(e) => setFriendQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'أضف صديق بالاسم أو كود TN-XXXXX...'
                      : isFr
                      ? 'Ajouter par nom ou code TN-...'
                      : 'Add friend by Name or Friend Code (TN-...)'
                  }
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900"
                />
                <button
                  type="submit"
                  disabled={!friendQuery.trim() || busyId === 'add_friend'}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة صديق' : isFr ? 'Ajouter' : 'Add Friend'}</span>
                </button>
              </form>

              {/* Active Room Peers (Live Mute, Block, Report, DM) */}
              {onlineRoom && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
                    {isAr ? 'اللاعبون في الغرفة الحالية' : isFr ? 'Joueurs du Salon' : 'Room Players'}
                  </h4>
                  {otherPeers.length === 0 ? (
                    <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      {isAr ? 'في انتظار انضمام الأصدقاء لغرفتك...' : 'Waiting for friends to join your room.'}
                    </p>
                  ) : (
                    otherPeers.map((peer) => {
                      const isMuted = mutedPeerIds.includes(peer.clientId);
                      const isBlocked = blockedPeerIds.includes(peer.clientId);
                      const flag = peer.country ? COUNTRY_FLAG_MAP.get(peer.country) || '' : '';
                      return (
                        <div
                          key={peer.clientId}
                          className="p-3 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TokenAvatar token={peer.token} size="sm" language={language} />
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-slate-900 truncate">
                                {flag ? `${flag} ` : ''}
                                {peer.name}
                              </p>
                              <p className="text-[11px] font-semibold text-emerald-700">
                                {peer.connected
                                  ? peer.speaking && !peer.muted
                                    ? isAr
                                      ? 'يتحدث الآن'
                                      : 'Speaking'
                                    : isAr
                                    ? 'متصل أونلاين'
                                    : 'Online'
                                  : 'Reconnecting'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRecipientId(peer.clientId);
                                setTab('chat');
                              }}
                              className="min-h-[34px] px-2.5 rounded-xl bg-[#164E9F]/10 text-[#164E9F] text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>DM</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePeerMute(peer.clientId)}
                              className={`min-h-[34px] px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
                                isMuted
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                              <span>{isMuted ? (isAr ? 'مكتوم' : 'Muted') : (isAr ? 'كتم' : 'Mute')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePeerBlock(peer.clientId)}
                              className={`min-h-[34px] px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
                                isBlocked
                                  ? 'bg-[#C8102E] text-white'
                                  : 'bg-red-50 text-[#C8102E] border border-red-200'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>{isBlocked ? (isAr ? 'محظور' : 'Blocked') : (isAr ? 'حظر' : 'Block')}</span>
                            </button>
                            {onReportPlayer && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await onReportPlayer(
                                    peer.playerId || peer.clientId,
                                    peer.name,
                                    'In-match player report',
                                    onlineRoom.code
                                  );
                                  showStatus(
                                    res.ok
                                      ? isAr
                                        ? 'تم إرسال البلاغ بنجاح'
                                        : 'Report submitted'
                                      : res.error || 'Error'
                                  );
                                }}
                                className="min-h-[34px] px-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Flag className="w-3.5 h-3.5" />
                                <span>{isAr ? 'إبلاغ' : isFr ? 'Signaler' : 'Report'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Server Friends List */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
                  {isAr ? 'قائمة الأصدقاء' : isFr ? 'Liste d’Amis' : 'Friends Roster'}
                </h4>
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                    {isAr
                      ? 'لا يوجد أصدقاء بعد — أضف صديقاً من الأسفل أو بالكود الخاص به!'
                      : 'No friends yet — add players below or search by Friend Code!'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {friends.map((fr) => {
                      const flag = fr.country ? COUNTRY_FLAG_MAP.get(fr.country) || '🇹🇳' : '🇹🇳';
                      const titleMeta = fr.equippedTitle ? PLAYER_TITLES[fr.equippedTitle] : null;
                      return (
                        <div
                          key={fr.id}
                          className="p-3 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TokenAvatar token={fr.token} size="sm" language={language} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm">{flag}</span>
                                <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                  {fr.name}
                                </p>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold whitespace-nowrap ${
                                    fr.online
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {fr.online ? (isAr ? 'متصل' : 'Online') : (isAr ? 'غير متصل' : 'Offline')}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {titleMeta ? `${titleMeta.name[language]} · ` : ''}
                                Lv.{fr.level || 1} · {fr.wins}W
                                {fr.friendCode ? ` · ${fr.friendCode}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            {onSendGift && !fr.blocked && (
                              <button
                                type="button"
                                disabled={busyId === `gift_${fr.id}`}
                                onClick={async () => {
                                  setBusyId(`gift_${fr.id}`);
                                  const res = await onSendGift(fr.id, 'coins_bag');
                                  setBusyId(null);
                                  if (res.ok) {
                                    sound.coin();
                                    showStatus(
                                      isAr ? `تم إرسال 100 عملة إلى ${fr.name}!` : `Sent 100 Coins gift to ${fr.name}!`
                                    );
                                  } else if (res.error) {
                                    showStatus(res.error);
                                  }
                                }}
                                title={isAr ? 'إرسال هدية 100 عملة' : 'Send 100 Coins Gift'}
                                className="min-h-[34px] px-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Gift className="w-3.5 h-3.5 text-[#C58B2A]" />
                                <span>100🪙</span>
                              </button>
                            )}
                            {onSendChallenge && !fr.blocked && (
                              <button
                                type="button"
                                disabled={busyId === `chal_${fr.id}`}
                                onClick={async () => {
                                  setBusyId(`chal_${fr.id}`);
                                  const res = await onSendChallenge(fr.id);
                                  setBusyId(null);
                                  if (res.ok) {
                                    sound.oudFlourish();
                                    showStatus(
                                      isAr ? `تم إرسال تحدي إلى ${fr.name}!` : `Challenge sent to ${fr.name}!`
                                    );
                                  } else if (res.error) {
                                    showStatus(res.error);
                                  }
                                }}
                                className="min-h-[34px] px-2.5 rounded-xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Swords className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تحدي' : isFr ? 'Défier' : 'Challenge'}</span>
                              </button>
                            )}
                            {onToggleFriendBlock && (
                              <button
                                type="button"
                                onClick={() => onToggleFriendBlock(fr.id)}
                                className={`min-h-[34px] px-2 rounded-xl text-[11px] font-extrabold whitespace-nowrap ${
                                  fr.blocked
                                    ? 'bg-[#C8102E] text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                              >
                                {fr.blocked ? (isAr ? 'فك الحظر' : 'Unblock') : (isAr ? 'حظر' : 'Block')}
                              </button>
                            )}
                            {onRemoveFriend && (
                              <button
                                type="button"
                                onClick={() => onRemoveFriend(fr.id)}
                                aria-label="Remove friend"
                                className="min-w-[34px] min-h-[34px] rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-[#C8102E] flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick Suggestions from Active Tunisia Directory */}
              {directorySuggestions.length > 0 && onAddFriend && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
                    {isAr ? 'لاعبون مقترحون في تونس' : isFr ? 'Joueurs Suggérés' : 'Suggested Players'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {directorySuggestions.slice(0, 6).map((s) => (
                      <div
                        key={s.playerId}
                        className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <TokenAvatar token={s.token} size="xs" language={language} />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              {COUNTRY_FLAG_MAP.get(s.country) || '🇹🇳'} {s.name}
                            </p>
                            <p className="text-[10px] text-slate-500 tabular-nums">
                              Lv.{s.level} · {s.wins}W · {s.friendCode}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await onAddFriend(s.playerId);
                            sound.coin();
                          }}
                          className="min-h-[30px] px-2.5 rounded-lg bg-emerald-700 text-white text-[11px] font-extrabold whitespace-nowrap"
                        >
                          +{isAr ? 'إضافة' : 'Add'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'inbox' && (
            <div className="space-y-4">
              {/* Incoming Friend Challenges */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-[#C8102E]" />
                  <span>{isAr ? 'دعوات وتحديات الأصدقاء' : isFr ? 'Défis Reçus' : 'Incoming Challenges'}</span>
                </h4>
                {challenges.length === 0 ? (
                  <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    {isAr ? 'لا توجد تحديات حالياً.' : 'No friend challenges yet.'}
                  </p>
                ) : (
                  challenges.map((ch) => (
                    <div
                      key={ch.id}
                      className="p-3 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenAvatar token={ch.fromToken} size="sm" language={language} />
                        <div>
                          <p className="text-xs font-extrabold text-slate-900">
                            {ch.fromName} → Room {ch.roomCode}
                          </p>
                          <p className="text-[11px] text-slate-500 capitalize">{ch.status}</p>
                        </div>
                      </div>
                      {ch.status === 'pending' && onRespondChallenge && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onRespondChallenge(ch.id, 'accepted', ch.roomCode);
                              onClose();
                            }}
                            className="min-h-[34px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-extrabold whitespace-nowrap"
                          >
                            {isAr ? 'قبول والانضمام' : isFr ? 'Accepter' : 'Accept & Join'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondChallenge(ch.id, 'declined')}
                            className="min-h-[34px] px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap"
                          >
                            {isAr ? 'رفض' : isFr ? 'Refuser' : 'Decline'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Received Gifts */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-[#C58B2A]" />
                  <span>{isAr ? 'صندوق الهدايا' : isFr ? 'Boîte à Cadeaux' : 'Gift Inbox'}</span>
                </h4>
                {gifts.length === 0 ? (
                  <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    {isAr ? 'لم تستلم هدايا بعد.' : 'No gifts received yet.'}
                  </p>
                ) : (
                  gifts.map((g) => (
                    <div
                      key={g.id}
                      className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {isAr ? `هدية من ${g.fromName}` : `Gift from ${g.fromName}`}
                        </p>
                        <p className="text-[11px] font-bold text-[#C58B2A] tabular-nums inline-flex items-center gap-2">
                          {g.coins > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                              <Coins className="w-3.5 h-3.5" /> +{g.coins}
                            </span>
                          )}
                          {g.diamonds > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-sky-700">
                              <Gem className="w-3.5 h-3.5" /> +{g.diamonds}
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(g.claimed) || !onClaimGift}
                        onClick={async () => {
                          if (!onClaimGift) return;
                          const res = await onClaimGift(g.id);
                          if (res.ok) {
                            sound.oudFlourish();
                            showStatus(isAr ? 'تم استلام الهدية!' : 'Gift claimed!');
                          }
                        }}
                        className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold whitespace-nowrap ${
                          g.claimed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#C8102E] text-white'
                        }`}
                      >
                        {g.claimed ? (isAr ? 'مستلمة' : 'Claimed') : (isAr ? 'استلام' : 'Claim')}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'chat' && (
            <div className="space-y-3">
              {!onlineRoom ? (
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <ShieldAlert className="w-8 h-8 text-[#164E9F] mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    {isAr
                      ? 'انضم إلى غرفة أونلاين أو أنشئ غرفة للتحدث والدردشة الخاصة مع اللاعبين.'
                      : isFr
                      ? 'Rejoignez ou créez un salon en ligne pour discuter en public ou en privé.'
                      : 'Join or create an online room to send live messages and private DMs.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOnlineLobby();
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold"
                  >
                    {isAr ? 'الانتقال لغرف الأونلاين' : isFr ? 'Aller au Multijoueur' : 'Go to Online Rooms'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-600">
                      {isAr ? 'إرسال إلى:' : isFr ? 'Destinataire :' : 'Send to:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedRecipientId('all')}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-extrabold ${
                        selectedRecipientId === 'all'
                          ? 'bg-[#164E9F] text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isAr ? 'جميع لاعبي الغرفة' : isFr ? 'Tout le salon' : 'All Players'}
                    </button>
                    {otherPeers.map((peer) => (
                      <button
                        key={peer.clientId}
                        type="button"
                        onClick={() => setSelectedRecipientId(peer.clientId)}
                        className={`min-h-[32px] px-3 rounded-lg text-xs font-extrabold ${
                          selectedRecipientId === peer.clientId
                            ? 'bg-purple-700 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        DM: {peer.name}
                      </button>
                    ))}
                  </div>

                  {/* Quick Emojis & Stickers Strip */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            sound.click();
                            if (selectedRecipientId === 'all') onSendRoomChat(em);
                            else onSendPrivateMessage(selectedRecipientId, em);
                          }}
                          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-amber-100 text-base flex items-center justify-center"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {TUNISIAN_ANIMATED_STICKERS.map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          onClick={() => {
                            sound.click();
                            const text = `${stk.emoji} ${stk.title[language]} — ${stk.phrase[language]}`;
                            if (selectedRecipientId === 'all') onSendRoomChat(text);
                            else onSendPrivateMessage(selectedRecipientId, text);
                          }}
                          className={`px-2.5 py-1 rounded-lg bg-gradient-to-r ${stk.bgClass} text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0`}
                        >
                          <span>{stk.emoji}</span>
                          <span>{stk.title[language]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-56 p-3 rounded-2xl bg-slate-50 border border-slate-200 overflow-y-auto space-y-2">
                    {combinedMessages.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8">
                        {isAr ? 'لا توجد رسائل بعد — ابدأ المحادثة!' : 'No messages yet — say Marhaba!'}
                      </p>
                    ) : (
                      combinedMessages.map((m) => {
                        const isMe = m.senderId === myClientId;
                        const peer = onlineRoom.peers.find((p) => p.clientId === m.senderId);
                        return (
                          <div
                            key={m.id}
                            className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse text-end' : ''}`}
                          >
                            <TokenAvatar token={m.token} size="xs" language={language} />
                            <div
                              className={`max-w-[78%] px-3 py-1.5 rounded-xl text-xs ${
                                m.isPrivate
                                  ? 'bg-purple-700 text-white'
                                  : isMe
                                  ? 'bg-[#164E9F] text-white'
                                  : 'bg-white border border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold opacity-80">
                                  {m.isPrivate ? `[DM ${m.recipientName ? `→ ${m.recipientName}` : ''}] ` : ''}
                                  {m.senderName}
                                </span>
                                {!isMe && onReportPlayer && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onReportPlayer(
                                        peer?.playerId || m.senderId,
                                        m.senderName,
                                        `Reported chat: ${m.text.slice(0, 80)}`,
                                        onlineRoom.code
                                      );
                                      showStatus(isAr ? 'تم إرسال البلاغ' : 'Reported');
                                    }}
                                    aria-label="Report"
                                    className="text-slate-400 hover:text-[#C8102E]"
                                  >
                                    <Flag className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <span className="break-words">{m.text}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form onSubmit={handleSend} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft}
                      maxLength={800}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={
                        selectedRecipientId === 'all'
                          ? isAr
                            ? 'اكتب رسالة للغرفة...'
                            : 'Write to room...'
                          : isAr
                          ? 'اكتب رسالة خاصة...'
                          : 'Write a private DM...'
                      }
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      className="min-h-[42px] px-4 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isAr ? 'إرسال' : 'Send'}</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
