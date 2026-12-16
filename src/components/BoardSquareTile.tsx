import React from 'react';
import {
  Anchor,
  ArrowUpLeft,
  Coins,
  Droplets,
  HelpCircle,
  Lock,
  Plane,
  Sparkles,
  Ticket,
  Train,
  Zap,
} from 'lucide-react';
import { GROUP_COLORS } from '../data/boardData';
import { BoardSquare, Language, Player, PropertyState } from '../types/game';
import { getSquareGridCoords } from '../utils/gameHelpers';
import { TokenAvatar } from './TokenAvatar';

interface BoardSquareTileProps {
  square: BoardSquare;
  propertyState?: PropertyState;
  owner?: Player;
  playersHere: Player[];
  language: Language;
  isCurrentTarget: boolean;
  onSelect: (squareId: number) => void;
}

export const BoardSquareTile: React.FC<BoardSquareTileProps> = ({
  square,
  propertyState,
  owner,
  playersHere,
  language,
  isCurrentTarget,
  onSelect,
}) => {
  const { row, col, side } = getSquareGridCoords(square.id);
  const groupStyle = square.group ? GROUP_COLORS[square.group] : null;
  const buildings = propertyState?.buildings ?? 0;
  const mortgaged = propertyState?.mortgaged ?? false;

  const renderSpecialIcon = () => {
    switch (square.type) {
      case 'go':
        return <ArrowUpLeft className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#C8102E]" />;
      case 'jail':
        return <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700" />;
      case 'lottery':
        return <Ticket className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#C58B2A]" />;
      case 'gotojail':
        return <Lock className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#C8102E]" />;
      case 'chance':
        return <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C8102E]" />;
      case 'community':
        return <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#164E9F]" />;
      case 'tax':
        return <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700" />;
      case 'transport':
        if (square.id === 15) return <Anchor className="w-3 h-3 sm:w-4 sm:h-4 text-slate-800" />;
        if (square.id === 25 || square.id === 35) return <Plane className="w-3 h-3 sm:w-4 sm:h-4 text-slate-800" />;
        return <Train className="w-3 h-3 sm:w-4 sm:h-4 text-slate-800" />;
      case 'utility':
        return square.id === 12 ? (
          <Zap className="w-3 h-3 sm:w-4 sm:h-4 text-amber-600" />
        ) : (
          <Droplets className="w-3 h-3 sm:w-4 sm:h-4 text-sky-600" />
        );
      default:
        return null;
    }
  };

  // Position of the color strip on property tiles facing the board center
  const colorBarPos =
    side === 'bottom'
      ? 'top-0 left-0 right-0 h-[20%]'
      : side === 'top'
      ? 'bottom-0 left-0 right-0 h-[20%]'
      : side === 'left'
      ? 'top-0 right-0 bottom-0 w-[20%]'
      : side === 'right'
      ? 'top-0 left-0 bottom-0 w-[20%]'
      : '';

  const isCorner = side === 'corner';

  return (
    <button
      type="button"
      onClick={() => onSelect(square.id)}
      style={{ gridRow: row, gridColumn: col }}
      aria-label={square.name[language]}
      className={`relative w-full h-full border-[0.5px] border-slate-300/90 flex flex-col items-center justify-between overflow-hidden select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#164E9F] ${
        isCorner ? 'bg-[#F5EFE2]' : 'bg-[#FFFDF9]'
      } ${mortgaged ? 'opacity-65' : ''} ${
        isCurrentTarget ? 'ring-2 ring-inset ring-[#C58B2A] bg-amber-50/90 z-10' : 'hover:bg-amber-50/40'
      }`}
    >
      {/* Color bar for city properties */}
      {square.type === 'property' && groupStyle && (
        <div
          className={`absolute ${colorBarPos} flex items-center justify-center gap-0.5`}
          style={{ backgroundColor: groupStyle.bg }}
        >
          {buildings > 0 && buildings < 5 && (
            <div className="flex items-center justify-center gap-[1px] flex-wrap px-0.5">
              {Array.from({ length: buildings }).map((_, i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[1px] bg-emerald-300 border border-emerald-950/60 shadow-xs"
                />
              ))}
            </div>
          )}
          {buildings === 5 && (
            <span className="w-2.5 h-1.5 sm:w-3.5 sm:h-2 rounded-[2px] bg-[#C8102E] border border-white/80 shadow-xs" />
          )}
        </div>
      )}

      {/* Owner indicator strip */}
      {owner && (
        <span
          className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ring-1 ring-white z-10"
          style={{ backgroundColor: owner.color }}
        />
      )}

      {/* Inner label layout */}
      <div
        className={`w-full h-full flex flex-col items-center justify-center text-center px-0.5 py-0.5 ${
          square.type === 'property' && side === 'bottom'
            ? 'pt-[24%]'
            : square.type === 'property' && side === 'top'
            ? 'pb-[24%]'
            : square.type === 'property' && side === 'left'
            ? 'pr-[24%]'
            : square.type === 'property' && side === 'right'
            ? 'pl-[24%]'
            : ''
        }`}
      >
        {renderSpecialIcon()}
        <span
          className={`leading-[1.05] font-bold text-slate-900 line-clamp-2 break-words w-full ${
            isCorner ? 'text-[7px] sm:text-[9px] mt-0.5' : 'text-[6px] sm:text-[8.5px]'
          }`}
        >
          {square.name[language]}
        </span>
        {square.price && (
          <span className="text-[5.5px] sm:text-[7.5px] font-semibold text-slate-600 tabular-nums mt-0.5">
            {square.price}
          </span>
        )}
        {square.taxAmount && (
          <span className="text-[5.5px] sm:text-[7.5px] font-semibold text-[#C8102E] tabular-nums mt-0.5">
            -{square.taxAmount}
          </span>
        )}
      </div>

      {/* Player Tokens on this square */}
      {playersHere.length > 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-[92%]">
            {playersHere.map((p) => (
              <div
                key={p.id}
                className="rounded-full p-[1px] shadow-md"
                style={{ backgroundColor: p.color }}
              >
                <TokenAvatar token={p.token} size="xs" language={language} className="sm:w-5 sm:h-5" />
              </div>
            ))}
          </div>
        </div>
      )}
    </button>
  );
};
