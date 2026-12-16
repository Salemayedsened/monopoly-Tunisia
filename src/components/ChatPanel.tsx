import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { ChatMessage, Language, RoomPeer } from '../types/game';
import { TokenAvatar } from './TokenAvatar';

interface ChatPanelProps {
  language: Language;
  messages: ChatMessage[];
  myClientId: string | null;
  onSendMessage: (text: string) => void;
  peers?: RoomPeer[];
  privateMessages?: ChatMessage[];
  blockedPeerIds?: string[];
  onSendPrivateMessage?: (recipientId: string, text: string) => void;
  compact?: boolean;
}

const LABELS: Record<
  Language,
  {
    title: string;
    placeholder: string;
    empty: string;
    send: string;
    allRoom: string;
    dmTag: string;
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
    quickPhrases: ['Marhaba!', 'Yaatik Essaha!', 'Mabrouk!'],
  },
  fr: {
    title: 'Chat Salon & Privé',
    placeholder: 'Écrire un message...',
    empty: 'Dites bonjour à vos amis !',
    send: 'Envoyer',
    allRoom: 'Tout le salon',
    dmTag: 'Privé',
    quickPhrases: ['Marhaba !', 'Yaatik Essaha !', 'Mabrouk !'],
  },
  ar: {
    title: 'المحادثة والرسائل الخاصة',
    placeholder: 'اكتب رسالة للاعبين...',
    empty: 'ألقِ التحية على أصدقائك!',
    send: 'إرسال',
    allRoom: 'كل الغرفة',
    dmTag: 'خاص',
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
  onSendPrivateMessage,
  compact = false,
}) => {
  const [draft, setDraft] = useState('');
  const [recipientId, setRecipientId] = useState<string>('all');
  const listRef = useRef<HTMLDivElement | null>(null);
  const labels = LABELS[language];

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
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [combinedMessages.length]);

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

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap items-center justify-between gap-1.5 bg-slate-50/70">
        <div className="flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-[#164E9F]" />
          <span className="text-xs font-extrabold text-slate-800">{labels.title}</span>
        </div>
        <div className="flex items-center gap-1">
          {labels.quickPhrases.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => sendText(phrase)}
              className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-[#164E9F] whitespace-nowrap"
            >
              {phrase}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={listRef}
        className={`px-3 py-2 overflow-y-auto space-y-2 ${compact ? 'max-h-28' : 'max-h-40'}`}
      >
        {combinedMessages.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-2">{labels.empty}</p>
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
                  className={`max-w-[78%] px-2.5 py-1.5 rounded-xl text-xs ${
                    m.isPrivate
                      ? isMe
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 border border-amber-300 text-amber-950'
                      : isMe
                      ? 'bg-[#164E9F] text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {m.isPrivate && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase tracking-wide opacity-90">
                        <Lock className="w-2.5 h-2.5" />
                        {labels.dmTag}
                      </span>
                    )}
                    {(!isMe || m.isPrivate) && (
                      <span
                        className={`text-[10px] font-extrabold ${
                          m.isPrivate && isMe
                            ? 'text-amber-100'
                            : m.isPrivate
                            ? 'text-amber-800'
                            : 'text-[#164E9F]'
                        }`}
                      >
                        {isMe ? m.recipientName || labels.dmTag : m.senderName}
                      </span>
                    )}
                  </div>
                  <span className="break-words">{m.text}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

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
          maxLength={200}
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
    </div>
  );
};
