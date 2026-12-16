import React from 'react';
import { HelpCircle, Sparkles, Ticket } from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import { ActiveCardModal, Language } from '../types/game';

interface CardModalProps {
  activeCard: ActiveCardModal | null;
  language: Language;
  isAI: boolean;
  canAct?: boolean;
  onConfirm: () => void;
  onPickLotteryTicket: (index: number) => void;
}

export const CardModal: React.FC<CardModalProps> = ({
  activeCard,
  language,
  isAI,
  canAct = true,
  onConfirm,
  onPickLotteryTicket,
}) => {
  if (!activeCard) return null;
  const t = TRANSLATIONS[language];

  const isLottery = activeCard.deck === 'lottery';
  const isChance = activeCard.deck === 'chance';
  const needsTicketPick =
    isLottery && activeCard.lotteryOptions && activeCard.lotteryChosenIndex === undefined;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#FFFDF9] rounded-3xl shadow-2xl overflow-hidden border-2 border-[#C58B2A]/50">
        {/* Card Header */}
        <div
          className={`px-6 py-5 text-white flex items-center gap-3 ${
            isLottery
              ? 'bg-gradient-to-r from-[#C58B2A] to-[#B45309]'
              : isChance
              ? 'bg-gradient-to-r from-[#C8102E] to-[#991B1B]'
              : 'bg-gradient-to-r from-[#164E9F] to-[#1E3A8A]'
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            {isLottery ? (
              <Ticket className="w-6 h-6" />
            ) : isChance ? (
              <HelpCircle className="w-6 h-6" />
            ) : (
              <Sparkles className="w-6 h-6" />
            )}
          </div>
          <div>
            <span className="text-xs font-semibold opacity-85 block">
              {isLottery
                ? t.freeParkingLottery
                : isChance
                ? language === 'ar'
                  ? 'بطاقة مفاجأة'
                  : 'Chance'
                : language === 'ar'
                ? 'صندوق المدينة'
                : 'Medina Chest'}
            </span>
            <h3 className="font-display text-lg font-bold leading-snug">{activeCard.title}</h3>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-slate-700 text-sm sm:text-base leading-relaxed font-medium">
            {activeCard.description}
          </p>

          {/* Interactive 3-ticket Tunisian Lottery Scratch Draw */}
          {isLottery && activeCard.lotteryOptions && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#B45309]">{t.pickTicket}</p>
              <div className="grid grid-cols-3 gap-2.5">
                {activeCard.lotteryOptions.map((bonus, idx) => {
                  const chosen = activeCard.lotteryChosenIndex === idx;
                  const revealed = activeCard.lotteryChosenIndex !== undefined;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={revealed || isAI || !canAct}
                      onClick={() => onPickLotteryTicket(idx)}
                      className={`min-h-[72px] rounded-2xl border-2 flex flex-col items-center justify-center p-2 transition-all ${
                        chosen
                          ? 'bg-amber-100 border-[#C58B2A] scale-105 shadow-md'
                          : revealed
                          ? 'bg-slate-100 border-slate-200 opacity-50'
                          : 'bg-gradient-to-b from-amber-50 to-amber-100/70 border-amber-300 hover:border-[#C58B2A] active:scale-95'
                      }`}
                    >
                      <Ticket className="w-5 h-5 text-[#B45309] mb-1" />
                      <span className="text-xs font-extrabold tabular-nums text-slate-900">
                        {revealed ? `+${bonus}` : `#${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!needsTicketPick && !isAI && canAct && (
            <button
              type="button"
              onClick={onConfirm}
              className="w-full min-h-[48px] rounded-xl bg-[#164E9F] text-white font-bold text-sm hover:bg-[#123d7e] active:scale-[0.98] transition-all shadow-md"
            >
              {t.confirm}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
