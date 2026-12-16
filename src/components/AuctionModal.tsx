import React from 'react';
import { Gavel } from 'lucide-react';
import { BOARD_SQUARES, GROUP_COLORS } from '../data/boardData';
import { TRANSLATIONS } from '../data/translations';
import { AuctionState, Language, Player } from '../types/game';
import { TokenAvatar } from './TokenAvatar';

interface AuctionModalProps {
  auction: AuctionState | null;
  players: Player[];
  language: Language;
  canAct?: boolean;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export const AuctionModal: React.FC<AuctionModalProps> = ({
  auction,
  players,
  language,
  canAct = true,
  onBid,
  onPass,
}) => {
  if (!auction) return null;
  const t = TRANSLATIONS[language];
  const square = BOARD_SQUARES[auction.squareId];
  const groupStyle = square.group ? GROUP_COLORS[square.group] : null;
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const currentBidder = players.find((p) => p.id === currentBidderId);
  const highestBidder = auction.highestBidderId
    ? players.find((p) => p.id === auction.highestBidderId)
    : null;

  if (!currentBidder) return null;

  const minNext10 = auction.highestBid + 10;
  const minNext50 = auction.highestBid + 50;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{
            backgroundColor: groupStyle?.bg ?? '#164E9F',
            color: groupStyle?.text ?? '#FFFFFF',
          }}
        >
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5" />
            <div>
              <h3 className="font-display text-lg font-bold">{t.auction}</h3>
              <p className="text-xs opacity-90">{square.name[language]}</p>
            </div>
          </div>
          <span className="text-xs font-bold tabular-nums opacity-90">
            {square.price} {t.tnd}
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs text-slate-500 block">{t.currentBid}</span>
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                {auction.highestBid} {t.tnd}
              </span>
            </div>
            <div className="text-end">
              <span className="text-xs text-slate-500 block">{t.leadingBidder}</span>
              {highestBidder ? (
                <div className="flex items-center gap-1.5 justify-end mt-0.5">
                  <TokenAvatar token={highestBidder.token} size="xs" language={language} />
                  <span className="text-sm font-bold text-slate-900">{highestBidder.name}</span>
                </div>
              ) : (
                <span className="text-sm font-semibold text-slate-400">{t.noBidsYet}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
            <TokenAvatar token={currentBidder.token} size="md" language={language} active />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">{currentBidder.name}</p>
              <p className="text-xs text-slate-600 tabular-nums">
                {t.cash}: {currentBidder.cash} {t.tnd}
              </p>
            </div>
          </div>

          {!currentBidder.isAI && canAct && (
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={currentBidder.cash < minNext10}
                onClick={() => onBid(minNext10)}
                className="min-h-[48px] rounded-xl bg-[#164E9F] text-white font-bold text-sm disabled:opacity-40 hover:bg-[#123d7e] active:scale-95 transition-all tabular-nums"
              >
                +10 ({minNext10})
              </button>
              <button
                type="button"
                disabled={currentBidder.cash < minNext50}
                onClick={() => onBid(minNext50)}
                className="min-h-[48px] rounded-xl bg-emerald-700 text-white font-bold text-sm disabled:opacity-40 hover:bg-emerald-800 active:scale-95 transition-all tabular-nums"
              >
                +50 ({minNext50})
              </button>
              <button
                type="button"
                onClick={onPass}
                className="min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all"
              >
                {t.passBid}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
