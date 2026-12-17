import React, { useEffect, useState } from 'react';
import {
  Coffee,
  Gamepad2,
  MessageSquare,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { TUNISIAN_ANIMATED_STICKERS } from '../data/reactionsData';
import { ChatMessage, Language, RoomState, TokenId } from '../types/game';
import { cafeAmbience } from '../utils/cafeAmbience';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

interface TunisianCafeLoungeModalProps {
  open: boolean;
  language: Language;
  playerName: string;
  playerToken: TokenId;
  onlineRoom: RoomState | null;
  myClientId: string | null;
  muted: boolean;
  onSendChat?: (text: string) => void;
  onOpenMiniGames?: () => void;
  onClose: () => void;
}

interface CafeCharacter {
  id: string;
  name: { en: string; fr: string; ar: string };
  role: { en: string; fr: string; ar: string };
  token: TokenId;
  lines: Array<{ en: string; fr: string; ar: string }>;
}

const CAFE_GUESTS: CafeCharacter[] = [
  {
    id: 'bechir',
    name: { en: 'Si Bechir', fr: 'Si Béchir', ar: 'سي البشير' },
    role: { en: 'Café Host', fr: 'Hôte du Café', ar: 'مولى القهوة' },
    token: 'chechia',
    lines: [
      {
        en: 'Marhaba! Fresh mint tea with pine nuts is on the house!',
        fr: 'Marhaba ! Thé à la menthe aux pignons tout chaud !',
        ar: 'مرحبا بيك! كاس تاي بالنعناع والسنوبر على حساب الدار!',
      },
      {
        en: 'In Tunisia, even rivals share a smile around the café table!',
        fr: 'En Tunisie, même les rivaux partagent un thé convivial !',
        ar: 'في القعدة التونسية، اللمة الحلوة تنسّينا في الكراء والضرائب!',
      },
    ],
  },
  {
    id: 'amira',
    name: { en: 'Amira Sidi Bou', fr: 'Amira Sidi Bou', ar: 'أميرة سيدي بوسعيد' },
    role: { en: 'Artisan Painter', fr: 'Peintre', ar: 'فنانة سيدي بوسعيد' },
    token: 'artist',
    lines: [
      {
        en: 'Blue doors, jasmine flowers, and sea breeze — pure Sidi Bou magic!',
        fr: 'Portes bleues, jasmin et brise marine — magie pure !',
        ar: 'الأبواب الزرقاء والياسمين ونسيم البحر… سحر سيدي بوسعيد!',
      },
      {
        en: 'Ready for a quick Ludo or Manqala match while waiting?',
        fr: 'Prêt pour une petite partie de Ludo ou Manqala ?',
        ar: 'ما رايك في طرح ليدو ولا منقلة قبل ما نرجعو للساحة؟',
      },
    ],
  },
  {
    id: 'hedi',
    name: { en: 'Uncle Hedi', fr: 'Oncle Hédi', ar: 'عمي الهادي' },
    role: { en: 'Storyteller', fr: 'Conteur', ar: 'حكواتي المدينة' },
    token: 'carthage',
    lines: [
      {
        en: 'Hannibal conquered Alps, now you must conquer Tunis Medina!',
        fr: 'Hannibal a conquis les Alpes, à vous la Médina de Tunis !',
        ar: 'حنبعل عبر الجبال، وإنت اليوم باش تسيطر على سوق المدينة!',
      },
      {
        en: 'Never mortgage Sidi Bou Said — keep the jasmine blooming!',
        fr: 'Ne lâchez jamais Sidi Bou Saïd !',
        ar: 'عمرك لا تفرط في سيدي بوسعيد، خلي الياسمين ديما منوّر!',
      },
    ],
  },
  {
    id: 'youssef',
    name: { en: 'Youssef Sahara', fr: 'Youssef Sahara', ar: 'يوسف الصحراء' },
    role: { en: 'Oasis Traveler', fr: 'Voyageur', ar: 'رحالة الواحات' },
    token: 'nomad',
    lines: [
      {
        en: 'From Tozeur palms to Djerba beaches, this tea hits the spot!',
        fr: 'Des palmeraies de Tozeur aux plages de Djerba, quel thé !',
        ar: 'من واحات توزر لشط جربة، ما فماش أحلى من قعدة التاي!',
      },
      {
        en: 'Careful — my Manqala moves are sharper than Sahara dunes!',
        fr: 'Attention à mes coups au Manqala !',
        ar: 'رد بالك من نقلاتي في المنقلة، راني بطل القوافل!',
      },
    ],
  },
];

export const TunisianCafeLoungeModal: React.FC<TunisianCafeLoungeModalProps> = ({
  open,
  language,
  playerName,
  playerToken,
  onlineRoom,
  myClientId,
  muted,
  onSendChat,
  onOpenMiniGames,
  onClose,
}) => {
  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const [cafeSoundOn, setCafeSoundOn] = useState(true);
  const [showDecorativeShisha, setShowDecorativeShisha] = useState(false);
  const [teaCupsServed, setTeaCupsServed] = useState(1);
  const [pouringTea, setPouringTea] = useState(false);
  const [activeGuestId, setActiveGuestId] = useState<string>('bechir');
  const [guestLineIdx, setGuestLineIdx] = useState<Record<string, number>>({});
  const [chatDraft, setChatDraft] = useState('');
  const [localLoungeFeed, setLocalLoungeFeed] = useState<
    Array<{ id: string; sender: string; text: string }>
  >([]);

  // Start gentle Oud ambience strictly while inside the Café modal, stop cleanly on close/unmount
  useEffect(() => {
    if (!open || muted || !cafeSoundOn) {
      cafeAmbience.stop();
      return;
    }
    cafeAmbience.start(0.32);
    return () => {
      cafeAmbience.stop();
    };
  }, [open, muted, cafeSoundOn]);

  if (!open) return null;

  const activeGuest = CAFE_GUESTS.find((g) => g.id === activeGuestId) || CAFE_GUESTS[0];
  const currentLine =
    activeGuest.lines[(guestLineIdx[activeGuest.id] ?? 0) % activeGuest.lines.length];

  const handleTapGuest = (guestId: string) => {
    sound.click();
    setActiveGuestId(guestId);
    setGuestLineIdx((prev) => ({
      ...prev,
      [guestId]: ((prev[guestId] ?? -1) + 1) % 2,
    }));
  };

  const handleServeTea = () => {
    setPouringTea(true);
    if (!muted) cafeAmbience.playTeaPour();
    setTeaCupsServed((c) => c + 1);
    setLocalLoungeFeed((prev) => [
      ...prev.slice(-15),
      {
        id: `tea_${Date.now()}`,
        sender: '🍵 Café',
        text: isAr
          ? `${playerName} قدّم كاس تاي بالنعناع واللوز!`
          : `${playerName} served fresh Mint Tea!`,
      },
    ]);
    window.setTimeout(() => setPouringTea(false), 750);
  };

  const handleSendLoungeMsg = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) return;
    sound.click();
    if (onlineRoom && onSendChat) {
      onSendChat(cleaned);
    } else {
      setLocalLoungeFeed((prev) => [
        ...prev.slice(-15),
        { id: `loc_${Date.now()}`, sender: playerName, text: cleaned },
      ]);
    }
    setChatDraft('');
  };

  const displayedMessages: Array<{ id: string; sender: string; text: string }> = onlineRoom
    ? (onlineRoom.chatMessages || []).slice(-18).map((m: ChatMessage) => ({
        id: m.id,
        sender: m.senderId === myClientId ? playerName : m.senderName,
        text: m.text,
      }))
    : localLoungeFeed;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-amber-300/70 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0C4A6E] via-[#164E9F] to-[#0C4A6E] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold truncate">
                {isAr
                  ? 'القعدة التونسية — مقهى سيدي بوسعيد'
                  : isFr
                  ? 'Salon Tunisien — Café des Nattes'
                  : 'Tunisian Café — Al-Qa’da Lounge'}
              </h2>
              <p className="text-[11px] sm:text-xs text-sky-100 truncate">
                {isAr
                  ? 'استراحة تونسية أصيلة مع التاي بالنعناع، الألعاب، والدردشة مع الأصدقاء'
                  : 'Relax with fresh Mint Tea, friendly banter, and café ambience'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCafeSoundOn((v) => !v)}
              title={isAr ? 'موسيقى العود بالمقهى فقط' : 'Café Oud Ambience'}
              className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              {cafeSoundOn && !muted ? (
                <Volume2 className="w-4 h-4 text-amber-300" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-300" />
              )}
              <span className="hidden sm:inline">
                {isAr ? 'صوت المقهى' : 'Café Oud'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Courtyard & Interactive Lounge */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Illustrated Sidi Bou Said Courtyard Scene */}
          <div className="relative rounded-3xl overflow-hidden border-2 border-sky-200 bg-gradient-to-b from-[#E0F2FE] via-[#F8FAFC] to-[#FEF3C7] p-4 sm:p-5 shadow-inner">
            {/* Zellige Top Trim */}
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold">
                  {isAr ? 'سيدي بوسعيد' : 'Sidi Bou Said'}
                </span>
                <span className="px-3 py-1 rounded-xl bg-white border border-sky-200 text-xs font-extrabold text-slate-800 tabular-nums">
                  🍵 {teaCupsServed} {isAr ? 'أكواب' : 'Teas'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    setShowDecorativeShisha((s) => !s);
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 border transition-colors ${
                    showDecorativeShisha
                      ? 'bg-amber-600 text-white border-amber-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? showDecorativeShisha
                        ? 'إخفاء الشيشة'
                        : 'شيشة تزيينية'
                      : showDecorativeShisha
                      ? 'Hide Decor Shisha'
                      : 'Decor Shisha (Optional)'}
                  </span>
                </button>

                {onOpenMiniGames && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMiniGames();
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'العب ليدو / منقلة' : 'Play Ludo / Manqala'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Character Speech Bubble */}
            <div className="mb-4 p-3.5 rounded-2xl bg-white border-2 border-[#164E9F]/25 shadow-sm flex items-start gap-3">
              <TokenAvatar token={activeGuest.token} size="sm" language={language} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-black text-[#164E9F]">
                    {activeGuest.name[language]}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800">
                    {activeGuest.role[language]}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1">
                  “{currentLine[language]}”
                </p>
              </div>
            </div>

            {/* Courtyard Table & Guests */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-4 items-center">
              {/* Interactive Tunisian Guests seated around traditional tables */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CAFE_GUESTS.map((guest) => {
                  const selected = guest.id === activeGuestId;
                  return (
                    <button
                      key={guest.id}
                      type="button"
                      onClick={() => handleTapGuest(guest.id)}
                      className={`p-3 rounded-2xl border-2 text-center transition-all flex flex-col items-center gap-1.5 ${
                        selected
                          ? 'bg-white border-[#164E9F] shadow-md -translate-y-0.5'
                          : 'bg-white/80 border-sky-200/80 hover:bg-white'
                      }`}
                    >
                      <TokenAvatar token={guest.token} size="sm" language={language} />
                      <span className="text-xs font-extrabold text-slate-900 truncate w-full">
                        {guest.name[language]}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {isAr ? 'اضغط للحديث' : 'Tap to chat'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Traditional Wooden Table Props (Mint Tea Tray + Optional Shisha) */}
              <div className="p-4 rounded-2xl bg-[#6B3E1E] text-amber-50 border-2 border-[#C58B2A] shadow-lg flex flex-col items-center text-center gap-2.5">
                <div className="flex items-center justify-center gap-3 text-3xl">
                  <span className={pouringTea ? 'animate-bounce' : ''}>🫖</span>
                  <span>🍵</span>
                  {showDecorativeShisha && <span title="Decorative Shisha">🪔💨</span>}
                </div>
                <p className="text-xs font-bold text-amber-100">
                  {isAr
                    ? 'صينية نحاس، تاي بالنعناع واللوز المحمّر'
                    : isFr
                    ? 'Plateau en cuivre & thé à la menthe'
                    : 'Brass tray with hot Mint Tea & almonds'}
                </p>
                <button
                  type="button"
                  onClick={handleServeTea}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shadow"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isAr ? 'صبّ كاس تاي بالنعناع' : isFr ? 'Servir un thé' : 'Pour Mint Tea'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Café Chat & Quick Tunisian Reactions */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <MessageSquare className="w-4 h-4 text-[#164E9F]" />
                <span>
                  {onlineRoom
                    ? isAr
                      ? `دردشة الغرفة (${onlineRoom.code})`
                      : `Room Lounge Chat (${onlineRoom.code})`
                    : isAr
                    ? 'دفتر زوار المقهى التونسي'
                    : 'Café Lounge Chatter'}
                </span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                {TUNISIAN_ANIMATED_STICKERS.slice(0, 4).map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => {
                      sound.click();
                      const text = `${stk.emoji} ${stk.title[language]}`;
                      if (onlineRoom && onSendChat) onSendChat(text);
                      else {
                        setLocalLoungeFeed((prev) => [
                          ...prev.slice(-15),
                          { id: `rx_${Date.now()}`, sender: playerName, text },
                        ]);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg bg-gradient-to-r ${stk.bgClass} text-white text-[10px] font-extrabold whitespace-nowrap`}
                  >
                    {stk.emoji} {stk.title[language]}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-36 p-3 overflow-y-auto space-y-2 bg-slate-50/60">
              {displayedMessages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  {isAr
                    ? 'شارك أصدقائك التحية في القعدة التونسية!'
                    : 'Say Marhaba in the Tunisian Café!'}
                </p>
              ) : (
                displayedMessages.map((m) => (
                  <div key={m.id} className="text-xs bg-white px-3 py-1.5 rounded-xl border border-slate-200/80">
                    <span className="font-extrabold text-[#164E9F]">{m.sender}: </span>
                    <span className="text-slate-800 break-words">{m.text}</span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendLoungeMsg} className="p-2.5 border-t border-slate-200 flex items-center gap-2">
              <TokenAvatar token={playerToken} size="xs" language={language} />
              <input
                type="text"
                value={chatDraft}
                maxLength={800}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={
                  isAr ? 'اكتب رسالة طويلة أو قصيرة لأصدقائك...' : 'Chat freely with friends...'
                }
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                className="min-h-[40px] px-4 rounded-xl bg-[#164E9F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAr ? 'إرسال' : 'Send'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
