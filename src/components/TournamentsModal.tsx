import React, { useState } from 'react';
import { Crown, Dice5, Flame, Gem, Play, Swords, Trophy, X } from 'lucide-react';
import { Language, LeaderboardEntry, PlayerProgression } from '../types/game';
import { sound } from '../utils/sound';
import { TokenAvatar } from './TokenAvatar';

interface TournamentsModalProps {
  open: boolean;
  language: Language;
  progression: PlayerProgression | null;
  leaderboard: {
    weekId: string;
    weekEndsAt: number;
    entries: LeaderboardEntry[];
    myEntry: LeaderboardEntry | null;
  } | null;
  onClose: () => void;
  onStartLocalDuel: () => void;
  onStartOnlineDuel: () => void;
  onRecordCupWin: (kind: 'duelWin' | 'cupWin') => Promise<void>;
}

const CUP_ROUNDS = [
  {
    round: 1,
    opponent: { en: 'Gafsa Caravan Master', fr: 'Maître de Gafsa', ar: 'زعيم قافلة قفصة' },
    targetDiff: 0,
  },
  {
    round: 2,
    opponent: { en: 'Djerba Corsair Captain', fr: 'Corsaire de Djerba', ar: 'قبطان جربة' },
    targetDiff: 1,
  },
  {
    round: 3,
    opponent: { en: 'Carthage Grand Bey', fr: 'Grand Bey de Carthage', ar: 'باي قرطاج الأعظم' },
    targetDiff: 1,
  },
];

export const TournamentsModal: React.FC<TournamentsModalProps> = ({
  open,
  language,
  progression,
  leaderboard,
  onClose,
  onStartLocalDuel,
  onStartOnlineDuel,
  onRecordCupWin,
}) => {
  const [tab, setTab] = useState<'duel' | 'cup' | 'rankings'>('duel');
  const [cupStage, setCupStage] = useState<0 | 1 | 2 | 3>(0); // 3 = Champion!
  const [duelRollMsg, setDuelRollMsg] = useState<string>('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const isAr = language === 'ar';
  const isFr = language === 'fr';

  const handlePlayCupRound = async () => {
    if (busy || cupStage >= 3) return;
    sound.click();
    const myDie1 = 1 + Math.floor(Math.random() * 6);
    const myDie2 = 1 + Math.floor(Math.random() * 6);
    const oppBonus = CUP_ROUNDS[cupStage].targetDiff;
    const oppDie1 = 1 + Math.floor(Math.random() * 6);
    const oppDie2 = Math.min(6, 1 + Math.floor(Math.random() * 6) + oppBonus);
    const myTotal = myDie1 + myDie2 + (progression?.level ? Math.min(2, Math.floor(progression.level / 4)) : 0);
    const oppTotal = oppDie1 + oppDie2;

    if (myTotal >= oppTotal) {
      sound.coin();
      const nextStage = (cupStage + 1) as 0 | 1 | 2 | 3;
      setCupStage(nextStage);
      if (nextStage === 3) {
        setBusy(true);
        await onRecordCupWin('cupWin');
        setBusy(false);
        sound.victoryGoldenFanfare();
        setDuelRollMsg(
          isAr
            ? `بطل كأس تونس! فزت (${myTotal} مقابل ${oppTotal}) وحصلت على +650 عملة و +16 جوهرة!`
            : `Tunisian Cup Champion! Won (${myTotal} vs ${oppTotal}) · +650 Coins & +16 💎!`
        );
      } else {
        setDuelRollMsg(
          isAr
            ? `تأهلت للدور التالي! (${myTotal} مقابل ${oppTotal})`
            : `Advanced to Round ${nextStage + 1}! (${myTotal} vs ${oppTotal})`
        );
      }
    } else {
      sound.grumble();
      setDuelRollMsg(
        isAr
          ? `خسارة متقاربة (${myTotal} مقابل ${oppTotal}) — حاول مجدداً!`
          : `Close defeat (${myTotal} vs ${oppTotal}) — challenge this round again!`
      );
    }
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border-2 border-[#C58B2A] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#164E9F] to-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold truncate">
                {isAr
                  ? 'بطولات تونس وتحديات 1 ضد 1'
                  : isFr
                  ? 'Tournois & Défis 1v1'
                  : 'Tournaments & 1v1 Challenges'}
              </h3>
              <p className="text-[11px] text-amber-200 tabular-nums">
                {isAr ? 'بطولات متوّجة' : 'Cups'}: {progression?.tournamentsWon || 0} ·{' '}
                {isAr ? 'نقاط الأسبوع' : 'Weekly Pts'}: {progression?.tournamentPoints || 0}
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

        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('duel')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'duel' ? 'bg-[#C8102E] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>{isAr ? 'تحدي 1 ضد 1' : isFr ? 'Défi 1v1' : '1v1 Quick Duel'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('cup')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'cup' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>{isAr ? 'كأس تونس الإقصائي' : isFr ? 'Coupe de Tunisie' : 'Tunisian Cup'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('rankings')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'rankings' ? 'bg-[#164E9F] text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>{isAr ? 'الترتيب الأسبوعي' : isFr ? 'Classement' : 'Leaderboard'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'duel' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#C8102E] to-[#991B1B] text-white space-y-2">
                <h4 className="font-display font-extrabold text-base flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-300" />
                  <span>
                    {isAr ? 'مواجهة 1 ضد 1 السريعة' : isFr ? 'Duel 1v1 Instantané' : 'Head-to-Head 1v1 Duel'}
                  </span>
                </h4>
                <p className="text-xs text-rose-100 leading-relaxed">
                  {isAr
                    ? 'نافس لاعباً آخر أونلاين أو البوت الاستراتيجي في لوحة سريعة لتربح نقاط البطولة والعملات.'
                    : isFr
                    ? 'Affrontez un rival en ligne ou l’IA Tycoon dans un duel rapide.'
                    : 'Challenge an online opponent or Tycoon AI in a fast-paced 2-player board showdown.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartOnlineDuel();
                  }}
                  className="p-4 rounded-2xl bg-[#164E9F] hover:bg-[#123d7e] text-white text-start space-y-1.5 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-extrabold text-sm">
                      {isAr ? 'دخول مباراة 1v1 أونلاين' : isFr ? 'Duel 1v1 En Ligne' : 'Online 1v1 Quick Match'}
                    </span>
                    <Play className="w-4 h-4 fill-current text-amber-300" />
                  </div>
                  <p className="text-[11px] text-blue-100">
                    {isAr ? 'غرفة خاصة بلاعبين + صوت مباشر' : '2-player live matchmaking + voice chat'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartLocalDuel();
                  }}
                  className="p-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-start space-y-1.5 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-extrabold text-sm">
                      {isAr ? 'مبارزة 1v1 ضد زعيم الذكاء' : isFr ? 'Duel 1v1 vs IA Tycoon' : '1v1 Board Duel vs Tycoon AI'}
                    </span>
                    <Swords className="w-4 h-4 text-amber-200" />
                  </div>
                  <p className="text-[11px] text-amber-100">
                    {isAr ? 'ابدأ فوراً على الخريطة ثلاثية الأبعاد' : 'Launch 2P Monopoly match immediately'}
                  </p>
                </button>
              </div>
            </div>
          )}

          {tab === 'cup' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-display font-extrabold text-sm sm:text-base text-amber-300">
                    {isAr ? 'شجرة كأس قرطاج (3 جولات)' : isFr ? 'Arbre Coupe de Carthage' : 'Carthage Knockout Ladder'}
                  </h4>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'اربح 3 جولات متتالية للفوز بالكأس و +650 عملة + 16 جوهرة'
                      : 'Win 3 consecutive rounds to lift the Trophy (+650 Coins · +16 💎)'}
                  </p>
                </div>
                {cupStage === 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCupStage(0);
                      setDuelRollMsg('');
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
                  >
                    {isAr ? 'بطولة جديدة' : 'New Cup'}
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {CUP_ROUNDS.map((r, idx) => {
                  const passed = cupStage > idx;
                  const active = cupStage === idx;
                  return (
                    <div
                      key={r.round}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                        passed
                          ? 'bg-emerald-50 border-emerald-400'
                          : active
                          ? 'bg-amber-50 border-[#C58B2A] ring-1 ring-[#C58B2A]'
                          : 'bg-slate-50 border-slate-200 opacity-65'
                      }`}
                    >
                      <div>
                        <p className="text-[11px] font-extrabold text-[#164E9F]">
                          {idx === 0
                            ? isAr
                              ? 'ربع النهائي'
                              : 'Quarterfinal'
                            : idx === 1
                            ? isAr
                              ? 'نصف النهائي'
                              : 'Semifinal'
                            : isAr
                            ? 'النهائي الكبير'
                            : 'Grand Final'}
                        </p>
                        <p className="text-sm font-extrabold text-slate-900">
                          vs {r.opponent[language]}
                        </p>
                      </div>

                      {passed ? (
                        <span className="text-xs font-extrabold text-emerald-700">
                          {isAr ? 'فوز ✓' : 'Won ✓'}
                        </span>
                      ) : active ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handlePlayCupRound}
                          className="min-h-[40px] px-4 rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Dice5 className="w-4 h-4" />
                          <span>{isAr ? 'العب الجولة' : isFr ? 'Jouer' : 'Play Match'}</span>
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-slate-400">
                          {isAr ? 'مغلق' : 'Locked'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {duelRollMsg && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs sm:text-sm font-extrabold text-[#164E9F] flex items-center gap-2">
                  <Gem className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{duelRollMsg}</span>
                </div>
              )}
            </div>
          )}

          {tab === 'rankings' && (
            <div className="space-y-2">
              {(leaderboard?.entries || []).map((entry) => {
                const isMe = entry.playerId === progression?.playerId;
                return (
                  <div
                    key={entry.playerId}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                      isMe ? 'bg-amber-50 border-[#C58B2A]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#164E9F]/10 text-[#164E9F] text-xs font-black flex items-center justify-center tabular-nums shrink-0">
                        #{entry.rank}
                      </span>
                      <TokenAvatar token={entry.token} size="sm" language={language} />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{entry.name}</p>
                        <p className="text-[10px] text-slate-500 tabular-nums">
                          {entry.wins}W · {entry.highestNetWorth} TND
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#164E9F] tabular-nums shrink-0">
                      {entry.tournamentPoints} pts
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
