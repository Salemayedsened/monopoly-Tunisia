import React from 'react';
import { Coins, Gem, Sparkles, Trophy, X } from 'lucide-react';
import { Language } from '../types/game';

interface MatchRewardsModalProps {
  rewards: { coins: number; diamonds: number; xp: number; tournamentPoints: number } | null;
  won: boolean;
  language: Language;
  onClose: () => void;
}

const LABELS: Record<
  Language,
  {
    winTitle: string;
    matchTitle: string;
    coins: string;
    diamonds: string;
    xp: string;
    tourney: string;
    collect: string;
  }
> = {
  en: {
    winTitle: 'Champion Bonus Unlocked!',
    matchTitle: 'Match Rewards Earned',
    coins: 'Coins',
    diamonds: 'Diamonds',
    xp: 'Experience',
    tourney: 'Tournament Pts',
    collect: 'Awesome!',
  },
  fr: {
    winTitle: 'Prime de Victoire Débloquée !',
    matchTitle: 'Récompenses de Partie',
    coins: 'Pièces',
    diamonds: 'Diamants',
    xp: 'Expérience',
    tourney: 'Pts Tournoi',
    collect: 'Super !',
  },
  ar: {
    winTitle: 'مكافأة البطل الكبرى!',
    matchTitle: 'جوائز المباراة',
    coins: 'عملات',
    diamonds: 'ألماس',
    xp: 'خبرة',
    tourney: 'نقاط البطولة',
    collect: 'ممتاز!',
  },
};

export const MatchRewardsModal: React.FC<MatchRewardsModalProps> = ({
  rewards,
  won,
  language,
  onClose,
}) => {
  if (!rewards) return null;
  const copy = LABELS[language];

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#FFFDF9] rounded-3xl shadow-2xl border-2 border-[#C58B2A] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#164E9F] to-[#C8102E] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            {won ? <Trophy className="w-5 h-5 text-amber-300" /> : <Sparkles className="w-5 h-5 text-amber-300" />}
            <h3 className="font-display font-extrabold text-base">
              {won ? copy.winTitle : copy.matchTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-center">
              <Coins className="w-5 h-5 text-[#C58B2A] mx-auto mb-1" />
              <p className="text-lg font-black text-slate-900 tabular-nums">+{rewards.coins}</p>
              <p className="text-[11px] font-bold text-slate-600">{copy.coins}</p>
            </div>
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-center">
              <Gem className="w-5 h-5 text-[#0284C7] mx-auto mb-1" />
              <p className="text-lg font-black text-slate-900 tabular-nums">+{rewards.diamonds}</p>
              <p className="text-[11px] font-bold text-slate-600">{copy.diamonds}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-base font-black text-[#164E9F] tabular-nums">+{rewards.xp} XP</p>
              <p className="text-[11px] font-bold text-slate-600">{copy.xp}</p>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <p className="text-base font-black text-emerald-700 tabular-nums">
                +{rewards.tournamentPoints}
              </p>
              <p className="text-[11px] font-bold text-slate-600">{copy.tourney}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#C8102E] hover:bg-[#a60d26] text-white font-extrabold text-sm"
          >
            {copy.collect}
          </button>
        </div>
      </div>
    </div>
  );
};
