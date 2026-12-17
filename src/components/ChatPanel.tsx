import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  ChevronUp,
  Flag,
  Lock,
  MessageSquare,
  Send,
  VolumeX,
} from 'lucide-react';
import { COUNTRY_OPTIONS } from '../data/rewardsData';
import { TUNISIAN_ANIMATED_STICKERS } from '../data/reactionsData';
import {
  CharacterAnimState,
  ChatMessage,
  CountryCode,
  Language,
  RoomPeer,
  StickerReactionKind,
} from '../types/game';
import { TokenAvatar } from './TokenAvatar';

interface ChatPanelProps {
  language: Language;
  messages: ChatMessage[];
  myClientId: string | null;
  onSendMessage: (text: string) => void;
  peers?: RoomPeer[];
  privateMessages?: ChatMessage[];
  blockedPeerIds?: string[];
  mutedPeerIds?: string[];
  roomCode?: string;
  onSendPrivateMessage?: (recipientId: string, text: string) => void;
  onMutePeer?: (clientId: string) => void;
  onBlockPeer?: (clientId: string) => void;
  onReportPeer?: (
    peer: { clientId: string; playerId?: string; name: string },
    reason: string
  ) => void;
  compact?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  onSendReaction?: (params: {
    kind: StickerReactionKind;
    value: string;
    label?: string;
    animState?: CharacterAnimState;
  }) => void;
}

const QUICK_EMOJIS = ['😂', '🤣', '😭', '😎', '🔥', '❤️', '🤦‍♂️', '💸', '🇹🇳', '🍵'] as const;

const COUNTRY_FLAG_MAP = new Map<CountryCode, string>(
  COUNTRY_OPTIONS.map((c) => [c.code, c.flag])
);

const LABELS: Record<
  Language,
  {
    title: string;
    placeholder: string;
    empty: string;
    send: string;
    allRoom: string;
    dmTag: string;
    collapse: string;
    expand: string;
    reported: string;
    reportTitle: string;
    reportReasonAbuse: string;
    mute: string;
    block: string;
    quickPhrases: string[];
  }
> = {
  en: {
    title: 'Room & Private Chat',
    placeholder: 'Message players...',
    empty: 'Say marhaba to your friends!',
    send: 'Send',
    allRoom: 'All Room',
    dmTag: 'Private',
    collapse: 'Minimize chat',
    expand: 'Open chat',
    reported: 'Reported',
    reportTitle: 'Report player',
    reportReasonAbuse: 'Inappropriate chat / Fair play report',
    mute: 'Mute',
    block: 'Block',
    quickPhrases: ['Marhaba!', 'Yaatik Essaha!', 'Mabrouk!'],
  },
  fr: {
    title: 'Chat Salon & Privé',
    placeholder: 'Écrire un message...',
    empty: 'Dites bonjour à vos amis !',
    send: 'Envoyer',
    allRoom: 'Tout le salon',
    dmTag: 'Privé',
    collapse: 'Réduire le chat',
    expand: 'Ouvrir le chat',
    reported: 'Signalé',
    reportTitle: 'Signaler ce joueur',
    reportReasonAbuse: 'Message inapproprié / Fair-play',
    mute: 'Muet',
    block: 'Bloquer',
    quickPhrases: ['Marhaba !', 'Yaatik Essaha !', 'Mabrouk !'],
  },
  ar: {
    title: 'المحادثة والرسائل الخاصة',
    placeholder: 'اكتب رسالة للاعبين...',
    empty: 'ألقِ التحية على أصدقائك!',
    send: 'إرسال',
    allRoom: 'كل الغرفة',
    dmTag: 'خاص',
    collapse: 'تصغير المحادثة',
    expand: 'فتح المحادثة',
    reported: 'تم الإبلاغ',
    reportTitle: 'إبلاغ عن اللاعب',
    reportReasonAbuse: 'محتوى غير لائق أو مخالفة اللعب النظيف',
    mute: 'كتم',
    block: 'حظر',
    quickPhrases: ['مرحبا!', 'يعطيك الصحة!', 'مبروك!'],
  },
};

export const ChatPanel: React.FC<ChatPanelProps> = ({
  language,
  messages,
  myClientId,
  onSendMessage,
  peers = [],
  privateMessages = [],
  blockedPeerIds = [],
  mutedPeerIds = [],
  onSendPrivateMessage,
  onMutePeer,
  onBlockPeer,
  onReportPeer,
  compact = false,
  collapsible = false,
  defaultCollapsed = false,
  onSendReaction,
}) => {
  const [draft, setDraft] = useState('');
  const [recipientId, setRecipientId] = useState<string>('all');
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [activePeerActionId, setActivePeerActionId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const prevSeenCountRef = useRef(0);
  const labels = LABELS[language];

  const peerById = useMemo(
    () => new Map(peers.map((p) => [p.clientId, p])),
    [peers]
  );

  const otherPeers = useMemo(
    () => peers.filter((p) => p.clientId !== myClientId && !blockedPeerIds.includes(p.clientId)),
    [peers, myClientId, blockedPeerIds]
  );

  const combinedMessages = useMemo(() => {
    const merged = [...messages, ...privateMessages].filter(
      (m) => !blockedPeerIds.includes(m.senderId)
    );
    merged.sort((a, b) => a.timestamp - b.timestamp);
    return merged;
  }, [messages, privateMessages, blockedPeerIds]);

  useEffect(() => {
    if (recipientId !== 'all' && !otherPeers.some((p) => p.clientId === recipientId)) {
      setRecipientId('all');
    }
  }, [otherPeers, recipientId]);

  useEffect(() => {
    if (collapsed) {
      const diff = combinedMessages.length - prevSeenCountRef.current;
      if (diff > 0) {
        setUnreadCount((c) => c + diff);
      }
    } else {
      setUnreadCount(0);
    }
    prevSeenCountRef.current = combinedMessages.length;
  }, [combinedMessages.length, collapsed]);

  useEffect(() => {
    if (!collapsed && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [combinedMessages.length, collapsed]);

  const sendText = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    if (recipientId !== 'all' && onSendPrivateMessage) {
      onSendPrivateMessage(recipientId, cleaned);
    } else {
      onSendMessage(cleaned);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendText(draft);
    setDraft('');
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (!next) setUnreadCount(0);
      return next;
    });
  };

  const latestIncoming = combinedMessages[combinedMessages.length - 1];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/80">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-3.5 h-3.5 text-[#164E9F] shrink-0" />
          <span className="text-xs font-extrabold text-slate-800 truncate">{labels.title}</span>
          {collapsed && unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#C8102E] text-white text-[10px] font-black tabular-nums">
              +{unreadCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!collapsed &&
            labels.quickPhrases.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => sendText(phrase)}
                className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-[#164E9F] whitespace-nowrap"
              >
                {phrase}
              </button>
            ))}
          {collapsible && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? labels.expand : labels.collapse}
              className="min-w-[30px] min-h-[28px] px-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              {collapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Collapsed Latest Message Preview */}
      {collapsed ? (
        <button
          type="button"
          onClick={toggleCollapsed}
          className="px-3 py-2 text-start text-[11px] text-slate-600 hover:bg-slate-50 flex items-center justify-between gap-2"
        >
          <span className="truncate">
            {latestIncoming ? (
              <>
                <strong className="text-slate-900">{latestIncoming.senderName}: </strong>
                {latestIncoming.text}
              </>
            ) : (
              labels.empty
            )}
          </span>
          <span className="text-[10px] font-extrabold text-[#164E9F] shrink-0 whitespace-nowrap">
            {labels.expand}
          </span>
        </button>
      ) : (
        <>
          {/* Quick Emojis & Tunisian Stickers Strip */}
          <div className="px-3 py-1.5 border-b border-slate-100 bg-white space-y-1.5">
            <div className="flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1 shrink-0">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      sendText(emoji);
                      onSendReaction?.({ kind: 'emoji', value: emoji });
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-amber-50 border border-slate-200/80 text-sm flex items-center justify-center transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="flex sm:hidden items-center gap-1 shrink-0">
                {labels.quickPhrases.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => sendText(phrase)}
                    className="px-2 py-1 rounded-md bg-slate-50 border border-slate-200 text-[10px] font-bold text-[#164E9F] whitespace-nowrap"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {TUNISIAN_ANIMATED_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => {
                    const msg = `${stk.emoji} ${stk.title[language]}`;
                    sendText(msg);
                    onSendReaction?.({
                      kind: 'sticker',
                      value: stk.id,
                      label: stk.title[language],
                      animState: stk.characterAnim,
                    });
                  }}
                  className={`px-2 py-1 rounded-lg bg-gradient-to-r ${stk.bgClass} text-white text-[10px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:opacity-95`}
                >
                  <span>{stk.emoji}</span>
                  <span>{stk.title[language]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Message Feed */}
          <div
            ref={listRef}
            className={`px-3 py-2 overflow-y-auto space-y-2 ${compact ? 'max-h-32' : 'max-h-44'}`}
          >
            {combinedMessages.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-2">{labels.empty}</p>
            ) : (
              combinedMessages.map((m) => {
                const isMe = m.senderId === myClientId;
                const senderPeer = peerById.get(m.senderId);
                const flag = senderPeer?.country ? COUNTRY_FLAG_MAP.get(senderPeer.country) || '' : '';
                const actionsOpen = activePeerActionId === m.id;
                const hasModeration = !isMe && (onMutePeer || onBlockPeer || onReportPeer);
                const isReported = Boolean(reportedIds[m.senderId]);

                return (
                  <div
                    key={m.id}
                    className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse text-end' : ''}`}
                  >
                    <TokenAvatar token={m.token} size="xs" language={language} />
                    <div
                      className={`max-w-[82%] px-2.5 py-1.5 rounded-xl text-xs ${
                        m.isPrivate
                          ? isMe
                            ? 'bg-amber-600 text-white'
                            : 'bg-amber-50 border border-amber-300 text-amber-950'
                          : isMe
                          ? 'bg-[#164E9F] text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <div className="flex items-center gap-1 min-w-0">
                          {m.isPrivate && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase tracking-wide opacity-90">
                              <Lock className="w-2.5 h-2.5" />
                              {labels.dmTag}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-extrabold truncate ${
                              isMe
                                ? m.isPrivate
                                  ? 'text-amber-100'
                                  : 'text-blue-100'
                                : m.isPrivate
                                ? 'text-amber-800'
                                : 'text-[#164E9F]'
                            }`}
                          >
                            {isMe
                              ? m.isPrivate
                                ? `→ ${m.recipientName || labels.dmTag}`
                                : m.senderName
                              : `${flag ? `${flag} ` : ''}${m.senderName}`}
                          </span>
                        </div>

                        {hasModeration && (
                          <button
                            type="button"
                            onClick={() =>
                              setActivePeerActionId((prev) => (prev === m.id ? null : m.id))
                            }
                            aria-label={labels.reportTitle}
                            className="text-slate-400 hover:text-[#C8102E] shrink-0"
                          >
                            <Flag className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>

                      <span className="break-words">{m.text}</span>

                      {actionsOpen && hasModeration && (
                        <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 flex flex-wrap items-center gap-1">
                          {onMutePeer && (
                            <button
                              type="button"
                              onClick={() => {
                                onMutePeer(m.senderId);
                                setActivePeerActionId(null);
                              }}
                              className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-bold text-slate-700 inline-flex items-center gap-0.5"
                            >
                              <VolumeX className="w-2.5 h-2.5" />
                              <span>{mutedPeerIds.includes(m.senderId) ? '✓' : labels.mute}</span>
                            </button>
                          )}
                          {onBlockPeer && (
                            <button
                              type="button"
                              onClick={() => {
                                onBlockPeer(m.senderId);
                                setActivePeerActionId(null);
                              }}
                              className="px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-[10px] font-bold text-[#C8102E] inline-flex items-center gap-0.5"
                            >
                              <Ban className="w-2.5 h-2.5" />
                              <span>{labels.block}</span>
                            </button>
                          )}
                          {onReportPeer && (
                            <button
                              type="button"
                              disabled={isReported}
                              onClick={() => {
                                onReportPeer(
                                  {
                                    clientId: m.senderId,
                                    playerId: senderPeer?.playerId,
                                    name: m.senderName,
                                  },
                                  `${labels.reportReasonAbuse}: "${m.text.slice(0, 80)}"`
                                );
                                setReportedIds((r) => ({ ...r, [m.senderId]: true }));
                                setActivePeerActionId(null);
                              }}
                              className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-950 inline-flex items-center gap-0.5 disabled:opacity-60"
                            >
                              <Flag className="w-2.5 h-2.5" />
                              <span>{isReported ? labels.reported : labels.reportTitle}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Compose Bar */}
          <form onSubmit={handleSubmit} className="p-2 border-t border-slate-100 flex items-center gap-1.5">
            {onSendPrivateMessage && otherPeers.length > 0 && (
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                aria-label="Chat target"
                className="min-h-[38px] max-w-[110px] px-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 shrink-0"
              >
                <option value="all">{labels.allRoom}</option>
                {otherPeers.map((p) => (
                  <option key={p.clientId} value={p.clientId}>
                    DM: {p.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={draft}
              maxLength={800}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={labels.placeholder}
              className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#164E9F]"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label={labels.send}
              className="min-w-[40px] min-h-[38px] rounded-xl bg-[#164E9F] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#123d7e]"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};
