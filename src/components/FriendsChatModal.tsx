import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Copy,
  MessageSquare,
  Send,
  ShieldAlert,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChatMessage, FriendRecord, Language, RoomState, TokenId } from '../types/game';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

interface FriendsChatModalProps {
  open: boolean;
  language: Language;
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
}

const STORAGE_KEY = 'mt_friends_list_v1';

const DEFAULT_FRIENDS: FriendRecord[] = [
  { id: 'fr_amira', name: 'Amira Carthage', token: 'carthage', online: true, status: 'In Plaza Lobby', wins: 14 },
  { id: 'fr_youssef', name: 'Youssef SidiBou', token: 'chechia', online: true, status: 'Ready for 2P Duel', wins: 11 },
  { id: 'fr_mehdi', name: 'Mehdi Corsair', token: 'fennec', online: false, status: 'Offline · Djerba', wins: 9 },
  { id: 'fr_ines', name: 'Ines Artist', token: 'artist', online: true, status: 'Playing Activities', wins: 7 },
];

const TOKENS_LIST: TokenId[] = ['carthage', 'chechia', 'fennec', 'falcon', 'nomad', 'artist'];

export const FriendsChatModal: React.FC<FriendsChatModalProps> = ({
  open,
  language,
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
}) => {
  const [tab, setTab] = useState<'friends' | 'chat'>('friends');
  const [friends, setFriends] = useState<FriendRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FriendRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_FRIENDS;
  });
  const [newFriendName, setNewFriendName] = useState('');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('all');
  const [draft, setDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(friends));
    } catch {
      // ignore
    }
  }, [friends]);

  if (!open) return null;

  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const otherPeers = (onlineRoom?.peers || []).filter((p) => p.clientId !== myClientId);

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFriendName.trim().slice(0, 22);
    if (!clean) return;
    sound.click();
    const tk = TOKENS_LIST[friends.length % TOKENS_LIST.length];
    setFriends((prev) => [
      {
        id: `fr_${Date.now().toString(36)}`,
        name: clean,
        token: tk,
        online: true,
        status: isAr ? 'صديق مضاف' : isFr ? 'Ami ajouté' : 'Added Friend',
        wins: 0,
      },
      ...prev,
    ]);
    setNewFriendName('');
  };

  const handleCopyInvite = async () => {
    const code = onlineRoom?.code || '';
    const link = code
      ? `${window.location.origin}/?room=${code}`
      : window.location.origin;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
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
    .slice(-50);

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
        <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold truncate">
                {isAr ? 'الأصدقاء والمحادثة المباشرة' : isFr ? 'Amis & Chat Privé' : 'Friends & Live Chat'}
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                {onlineRoom
                  ? `${onlineRoom.title} · ${onlineRoom.code} (${onlineRoom.peers.length}/${onlineRoom.maxPlayers})`
                  : isAr
                  ? 'ادعُ أصدقاءك أو راسل اللاعبين في الغرفة'
                  : isFr
                  ? 'Invitez vos amis et discutez en direct'
                  : 'Manage friends, mute/block controls & private messages'}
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
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('friends')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'friends' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isAr ? 'الأصدقاء والتحكم' : isFr ? 'Amis & Modération' : 'Friends & Controls'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'chat' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>
              {isAr ? 'محادثة الغرفة والخاص' : isFr ? 'Chat & Messages Privés' : 'Room & Private Chat'}
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'friends' ? (
            <>
              {/* Add Friend Form + Share Invite */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <form onSubmit={handleAddFriend} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFriendName}
                    onChange={(e) => setNewFriendName(e.target.value)}
                    placeholder={isAr ? 'أضف صديق بالاسم...' : isFr ? 'Ajouter un ami...' : 'Add friend by name...'}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={!newFriendName.trim()}
                    className="min-h-[42px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isAr ? 'إضافة' : isFr ? 'Ajouter' : 'Add'}</span>
                  </button>
                </form>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-extrabold text-[#164E9F] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>
                      {copiedCode
                        ? isAr
                          ? 'تم النسخ!'
                          : 'Copied!'
                        : onlineRoom
                        ? `${isAr ? 'نسخ رابط' : 'Copy Invite'} (${onlineRoom.code})`
                        : isAr
                        ? 'نسخ رابط الدعوة'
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
                      className="min-h-[42px] px-3.5 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold whitespace-nowrap"
                    >
                      {isAr ? 'فتح غرفة' : isFr ? 'Créer Salon' : 'Online Lobby'}
                    </button>
                  )}
                </div>
              </div>

              {/* Active Room Peers (Live Mute & Block & DM Controls) */}
              {onlineRoom && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
                    {isAr ? 'اللاعبون في الغرفة الحالية' : isFr ? 'Joueurs dans le Salon' : 'Current Room Players'}
                  </h4>
                  {otherPeers.length === 0 ? (
                    <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      {isAr ? 'أنت وحدك حالياً — شارك كود الغرفة مع أصدقائك!' : 'Waiting for friends to join your room.'}
                    </p>
                  ) : (
                    otherPeers.map((peer) => {
                      const isMuted = mutedPeerIds.includes(peer.clientId);
                      const isBlocked = blockedPeerIds.includes(peer.clientId);
                      return (
                        <div
                          key={peer.clientId}
                          className="p-3 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TokenAvatar token={peer.token} size="sm" language={language} />
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-slate-900 truncate">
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

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRecipientId(peer.clientId);
                                setTab('chat');
                              }}
                              className="min-h-[36px] px-2.5 rounded-xl bg-[#164E9F]/10 text-[#164E9F] text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>DM</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePeerMute(peer.clientId)}
                              className={`min-h-[36px] px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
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
                              className={`min-h-[36px] px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 whitespace-nowrap ${
                                isBlocked
                                  ? 'bg-[#C8102E] text-white'
                                  : 'bg-red-50 text-[#C8102E] border border-red-200'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>{isBlocked ? (isAr ? 'محظور' : 'Blocked') : (isAr ? 'حظر' : 'Block')}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Saved Friends Roster */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
                  {isAr ? 'قائمة الأصدقاء' : isFr ? 'Liste d’Amis' : 'Saved Friends'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {friends.map((fr) => (
                    <div
                      key={fr.id}
                      className="p-3 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenAvatar token={fr.token} size="sm" language={language} />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                            {fr.name}
                          </p>
                          <p className={`text-[11px] font-semibold ${fr.online ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {fr.status} · {fr.wins}W
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFriends((prev) =>
                            prev.map((f) =>
                              f.id === fr.id ? { ...f, blocked: !f.blocked } : f
                            )
                          )
                        }
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap ${
                          fr.blocked
                            ? 'bg-red-100 text-[#C8102E]'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {fr.blocked
                          ? isAr
                            ? 'إلغاء الحظر'
                            : 'Unblock'
                          : isAr
                          ? 'حظر'
                          : 'Block'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Live Room + Private Messages View */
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

                  <div className="h-64 p-3 rounded-2xl bg-slate-50 border border-slate-200 overflow-y-auto space-y-2">
                    {combinedMessages.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8">
                        {isAr ? 'لا توجد رسائل بعد — ابدأ المحادثة!' : 'No messages yet — say Marhaba!'}
                      </p>
                    ) : (
                      combinedMessages.map((m) => {
                        const isMe = m.senderId === myClientId;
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
                              <span className="block text-[10px] font-extrabold opacity-80">
                                {m.isPrivate ? `[DM ${m.recipientName ? `→ ${m.recipientName}` : ''}] ` : ''}
                                {m.senderName}
                              </span>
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
                      maxLength={200}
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
