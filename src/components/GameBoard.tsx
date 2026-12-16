import React, { useState } from 'react';
import { Ticket, ZoomIn, ZoomOut } from 'lucide-react';
import { BOARD_SQUARES } from '../data/boardData';
import { TRANSLATIONS } from '../data/translations';
import { Language, Player, PropertyState } from '../types/game';
import { BoardSquareTile } from './BoardSquareTile';
import { DiceView } from './DiceView';

interface GameBoardProps {
  players: Player[];
  currentPlayer: Player;
  properties: Record<number, PropertyState>;
  dice: [number, number];
  isRolling: boolean;
  lotteryPot: number;
  language: Language;
  onSelectSquare: (squareId: number) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  players,
  currentPlayer,
  properties,
  dice,
  isRolling,
  lotteryPot,
  language,
  onSelectSquare,
}) => {
  const t = TRANSLATIONS[language];
  const [zoomed, setZoomed] = useState(false);
  const [bgError, setBgError] = useState(false);

  const activePlayers = players.filter((p) => !p.bankrupt);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Board Zoom Bar on Mobile */}
      <div className="w-full flex items-center justify-between mb-1.5 px-1 lg:hidden">
        <span className="text-[11px] font-medium text-slate-500 truncate">{t.tapSquareHint}</span>
        <button
          type="button"
          onClick={() => setZoomed((z) => !z)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#164E9F] shadow-xs active:scale-95 transition-transform min-h-[36px]"
        >
          {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
          <span>{zoomed ? t.fitBoard : t.zoomBoard}</span>
        </button>
      </div>

      {/* Scroll wrapper when zoomed on mobile */}
      <div
        className={`w-full ${
          zoomed ? 'overflow-auto max-h-[62vh] rounded-2xl border border-[#C58B2A]/40 shadow-inner' : 'flex justify-center'
        }`}
      >
        <div
          dir="ltr"
          className={`relative aspect-square bg-[#E8DEC8] rounded-xl sm:rounded-2xl p-[2px] sm:p-1 shadow-xl border-2 border-[#164E9F]/25 select-none transition-all duration-200 ${
            zoomed
              ? 'w-[560px] h-[560px] shrink-0'
              : 'w-full max-w-[min(96vw,540px)] lg:max-w-[650px]'
          }`}
        >
          <div className="w-full h-full grid grid-cols-11 grid-rows-11 rounded-lg sm:rounded-xl overflow-hidden bg-[#FAF7F0]">
            {/* Center 9x9 Tunisia Courtyard Artwork & Dice Hub */}
            <div
              style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
              className="relative overflow-hidden flex flex-col items-center justify-center p-2 sm:p-5 text-center"
            >
              {!bgError ? (
                <img
                  src="/src/assets/images/tunisia_board_center_1797264571848.jpg"
                  alt="Tunisian Zellige Courtyard"
                  referrerPolicy="no-referrer"
                  onError={() => setBgError(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#F4EFE4] via-[#FAF7F0] to-[#E5ECF7]" />
              )}
              <div className="absolute inset-0 bg-[#FAF7F0]/72 backdrop-blur-[1px]" />

              <div className="relative z-10 flex flex-col items-center justify-center gap-2 sm:gap-3.5 max-w-[85%]">
                {/* Monumental Brand Centerpiece */}
                <div className="bg-white/90 border border-[#C58B2A]/40 rounded-xl px-3 py-1.5 sm:px-5 sm:py-2.5 shadow-sm">
                  <h2 className="font-display text-xs sm:text-xl lg:text-2xl font-extrabold tracking-wide text-[#164E9F]">
                    {t.appTitle}
                  </h2>
                  <p className="text-[8px] sm:text-[11px] font-semibold text-[#C8102E] tracking-wider mt-0.5">
                    {t.tnd} · 40 {language === 'ar' ? 'خانة' : language === 'fr' ? 'Cases' : 'Squares'}
                  </p>
                </div>

                {/* Live Dice */}
                <div className="py-0.5">
                  <DiceView dice={dice} rolling={isRolling} size={zoomed ? 'md' : 'sm'} />
                </div>

                {/* Tunisian Lottery Pot Readout */}
                <div className="inline-flex items-center gap-1.5 bg-[#164E9F] text-white px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg shadow-sm">
                  <Ticket className="w-3 h-3 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
                  <span className="text-[9px] sm:text-xs font-medium whitespace-nowrap">
                    {t.lotteryJackpot}:
                  </span>
                  <span className="text-[10px] sm:text-sm font-extrabold tabular-nums text-amber-300 whitespace-nowrap">
                    {lotteryPot} {t.tnd}
                  </span>
                </div>
              </div>
            </div>

            {/* Perimeter 40 Squares */}
            {BOARD_SQUARES.map((sq) => {
              const prop = properties[sq.id];
              const owner = prop?.ownerId ? players.find((p) => p.id === prop.ownerId) : undefined;
              const playersHere = activePlayers.filter((p) => p.position === sq.id);
              const isCurrentTarget = currentPlayer.position === sq.id;

              return (
                <BoardSquareTile
                  key={sq.id}
                  square={sq}
                  propertyState={prop}
                  owner={owner}
                  playersHere={playersHere}
                  language={language}
                  isCurrentTarget={isCurrentTarget}
                  onSelect={onSelectSquare}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
