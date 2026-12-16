import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { ChatMessage, Language } from '../types/game';
import { TokenAvatar } from './TokenAvatar';

interface ChatPanelProps {
  language: Language;
  messages: ChatMessage[];
  myClientId: string | null;
  onSendMessage: (text: string) => void;
  compact?: boolean;
}

const LABELS: Record<Language, { title: string; placeholder: string; empty: string; send: string }> = {
  en: {
    title: 'Room Chat',
    placeholder: 'Message players...',
    empty: 'Say marhaba to your friends!',
    send: 'Send',
  },
  fr: {
    title: 'Chat du Salon',
    placeholder: 'Écrire un message...',
    empty: 'Dites bonjour à vos amis !',
    send: 'Envoyer',
  },
  ar: {
    title: 'محادثة الغرفة',
    placeholder: 'اكتب رسالة للاعبين...',
    empty: 'ألقِ التحية على أصدقائك!',
    send: 'إرسال',
  },
};

export const ChatPanel: React.FC<ChatPanelProps> = ({
  language,
  messages,
  myClientId,
  onSendMessage,
  compact = false,
}) => {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const labels = LABELS[language];

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSendMessage(cleaned);
    setDraft('');
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1.5 bg-slate-50/70">
        <MessageSquare className="w-3.5 h-3.5 text-[#164E9F]" />
        <span className="text-xs font-extrabold text-slate-800">{labels.title}</span>
      </div>

      <div
        ref={listRef}
        className={`px-3 py-2 overflow-y-auto space-y-2 ${compact ? 'max-h-28' : 'max-h-40'}`}
      >
        {messages.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-2">{labels.empty}</p>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === myClientId;
            return (
              <div
                key={m.id}
                className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse text-end' : ''}`}
              >
                <TokenAvatar token={m.token} size="xs" language={language} />
                <div
                  className={`max-w-[78%] px-2.5 py-1.5 rounded-xl text-xs ${
                    isMe
                      ? 'bg-[#164E9F] text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {!isMe && (
                    <span className="block text-[10px] font-extrabold text-[#164E9F] mb-0.5">
                      {m.senderName}
                    </span>
                  )}
                  <span className="break-words">{m.text}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-2 border-t border-slate-100 flex items-center gap-1.5">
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
