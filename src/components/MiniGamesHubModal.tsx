import React, { useState } from 'react';
import { Award, Coins, Dices, Gamepad2, Sparkles, Swords, Trophy, X } from 'lucide-react';
import {
  ActivityProgressStats,
  Language,
  LeaderboardEntry,
  MiniGameSyncEnvelope,
  MiniGameType,
  RoomState,
} from '../types/game';
import { LudoGame } from './minigames/LudoGame';
import { ManqalaGame } from './minigames/ManqalaGame';
import { QuickChallengeGame } from './minigames/QuickChallengeGame';
import { sound } from '../utils/sound';

interface MiniGamesHubModalProps {
  open: boolean;
  language: Language;
  playerName: string;
  stats: ActivityProgressStats;
  onlineRoom: RoomState | null;
  myClientId: string | null;
  remoteSync: MiniGameSyncEnvelope | null;
  leaderboard?: LeaderboardEntry[];
  initialTab?: MiniGameType | 'rankings';
  onBroadcastSync?: (minigameType: MiniGameType, state: Record<string, unknown>) => void;
  onRecordWin: (kind: MiniGameType, points: number, coins: number) => void;
  onClose: () => void;
}

export const MiniGamesHubModal: React.FC<MiniGamesHubModalProps> = ({
  open,
  language,
  playerName,
  stats,
  onlineRoom,
  myClientId,
  remoteSync,
  leaderboard = [],
  initialTab = 'ludo',
  onBroadcastSync,
  onRecordWin,
  onClose,
}) => {
  const [tab, setTab] = useState<MiniGameType | 'rankings'>(initialTab);
  const [recentRewardToast, setRecentRewardToast] = useState<string | null>(null);

  if (!open) return null;

  const isAr = language === 'ar';
  const isFr = language === 'fr';

  const handleReward = (kind: MiniGameType, points: number, coins: number) => {
    onRecordWin(kind, points, coins);
    setRecentRewardToast(
      isAr
        ? `+${points} نقطة و +${coins} عملة ذهبية!`
        : `+${points} pts & +${coins} Coins earned!`
    );
    window.setTimeout(() => setRecentRewardToast(null), 3500);
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-amber-300/60 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F172A] via-[#164E9F] to-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold truncate">
                {isAr
                  ? 'ألعاب تونسية إضافية — ليدو والمنقلة'
                  : isFr
                  ? 'Mini-Jeux Tunisiens — Ludo & Manqala'
                  : 'Tunisian Mini-Games — Ludo & Manqala'}
              </h2>
              <p className="text-[11px] sm:text-xs text-blue-100 truncate">
                {onlineRoom
                  ? isAr
                    ? `غرفة ${onlineRoom.code} متصلة — العب مع أصدقائك أو ضد الذكاء الاصطناعي!`
                    : `Room ${onlineRoom.code} connected — play live with friends or vs AI!`
                  : isAr
                  ? 'العب ليدو أو المنقلة التونسية أو التحديات السريعة واجمع النقاط والمكافآت!'
                  : 'Play Ludo, Tunisian Manqala & Quick Challenges to earn Points & Coins!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[42px] min-h-[42px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              sound.click();
              setTab('ludo');
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'ludo' ? 'bg-[#C8102E] text-white shadow-sm' : 'bg-white text-slate-700'
            }`}
          >
            <Dices className="w-4 h-4" />
            <span>{isAr ? 'ليدو التونسية' : 'Ludo'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setTab('mancala');
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'mancala' ? 'bg-[#8A5A19] text-white shadow-sm' : 'bg-white text-slate-700'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'المنقلة التونسية' : 'Manqala'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setTab('challenge');
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'challenge' ? 'bg-[#164E9F] text-white shadow-sm' : 'bg-white text-slate-700'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>{isAr ? 'تحديات سريعة' : isFr ? 'Défis Rapides' : 'Quick Challenges'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setTab('rankings');
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
              tab === 'rankings' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'bg-white text-slate-700'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>{isAr ? 'النقاط والترتيب' : isFr ? 'Classement' : 'Scores & Prizes'}</span>
          </button>

          <div className="ms-auto hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 text-xs font-black tabular-nums whitespace-nowrap">
            <Award className="w-4 h-4 text-[#C58B2A]" />
            <span>{stats.miniGamePoints || 0} pts</span>
          </div>
        </div>

        {/* Reward Toast */}
        {recentRewardToast && (
          <div className="px-4 py-2 bg-emerald-600 text-white text-xs sm:text-sm font-black text-center">
            🎉 {recentRewardToast}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'ludo' && (
            <LudoGame
              language={language}
              playerName={playerName}
              onlineRoom={onlineRoom}
              myClientId={myClientId}
              remoteSync={remoteSync}
              onBroadcastState={(s) => onBroadcastSync?.('ludo', s)}
              onWin={(pts, coins) => handleReward('ludo', pts, coins)}
            />
          )}

          {tab === 'mancala' && (
            <ManqalaGame
              language={language}
              playerName={playerName}
              onlineRoom={onlineRoom}
              myClientId={myClientId}
              remoteSync={remoteSync}
              onBroadcastState={(s) => onBroadcastSync?.('mancala', s)}
              onWin={(pts, coins) => handleReward('mancala', pts, coins)}
            />
          )}

          {tab === 'challenge' && (
            <QuickChallengeGame
              language={language}
              playerName={playerName}
              onWin={(pts, coins) => handleReward('challenge', pts, coins)}
            />
          )}

          {tab === 'rankings' && (
            <div className="space-y-4">
              {/* Personal Mini-Game Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    label: isAr ? 'نقاط الألعاب' : 'Mini-Game Points',
                    val: stats.miniGamePoints || 0,
                    icon: <Sparkles className="w-4 h-4 text-amber-500" />,
                  },
                  {
                    label: isAr ? 'انتصارات ليدو' : 'Ludo Wins',
                    val: stats.ludoWins || 0,
                    icon: <Dices className="w-4 h-4 text-[#C8102E]" />,
                  },
                  {
                    label: isAr ? 'انتصارات المنقلة' : 'Manqala Wins',
                    val: stats.mancalaWins || 0,
                    icon: <Award className="w-4 h-4 text-[#8A5A19]" />,
                  },
                  {
                    label: isAr ? 'التحديات السريعة' : 'Challenge Wins',
                    val: stats.challengeWins || 0,
                    icon: <Swords className="w-4 h-4 text-[#164E9F]" />,
                  },
                ].map((c, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>{c.label}</span>
                      {c.icon}
                    </div>
                    <p className="text-2xl font-black text-slate-900 tabular-nums">{c.val}</p>
                  </div>
                ))}
              </div>

              {/* Prizes Guide */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-950">
                  <Coins className="w-5 h-5 text-[#C58B2A]" />
                  <span>
                    {isAr
                      ? 'كل فوز في الألعاب الإضافية يمنحك نقاط ترتيب + عملات ذهبية إضافية للمتجر!'
                      : 'Every mini-game victory awards Leaderboard Points + Bonus Gold Coins!'}
                  </span>
                </div>
              </div>

              {/* Leaderboard Table */}
              {leaderboard.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-700">
                    {isAr ? 'أبطال تونس المتصدرون' : isFr ? 'Meilleurs Joueurs' : 'Top Tunisia Champions'}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {leaderboard.slice(0, 8).map((entry) => (
                      <div
                        key={entry.playerId}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-slate-100 font-black text-slate-800 flex items-center justify-center tabular-nums">
                            #{entry.rank}
                          </span>
                          <span className="font-extrabold text-slate-900 truncate">{entry.name}</span>
                        </div>
                        <span className="font-black text-[#164E9F] tabular-nums">
                          {entry.tournamentPoints} pts · {entry.wins}W
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
