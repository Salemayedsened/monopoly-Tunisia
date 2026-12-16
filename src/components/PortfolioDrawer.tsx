import React, { useState } from 'react';
import { ArrowLeftRight, Building2, Home, Lock, X } from 'lucide-react';
import { BOARD_SQUARES, GROUP_COLORS } from '../data/boardData';
import { TRANSLATIONS } from '../data/translations';
import { Language, Player, PropertyState } from '../types/game';
import { canBuildOnSquare } from '../utils/gameHelpers';
import { TokenAvatar } from './TokenAvatar';

interface PortfolioDrawerProps {
  open: boolean;
  initialTab: 'portfolio' | 'trade';
  players: Player[];
  currentPlayer: Player;
  properties: Record<number, PropertyState>;
  canManage: boolean;
  language: Language;
  onClose: () => void;
  onSelectSquare: (squareId: number) => void;
  onBuild: (squareId: number) => void;
  onExecuteTrade: (
    partnerId: string,
    offerPropertyIds: number[],
    requestPropertyIds: number[],
    offerCash: number,
    requestCash: number
  ) => void;
}

export const PortfolioDrawer: React.FC<PortfolioDrawerProps> = ({
  open,
  initialTab,
  players,
  currentPlayer,
  properties,
  canManage,
  language,
  onClose,
  onSelectSquare,
  onBuild,
  onExecuteTrade,
}) => {
  const t = TRANSLATIONS[language];
  const [tab, setTab] = useState<'portfolio' | 'trade'>(initialTab);
  const otherPlayers = players.filter((p) => !p.bankrupt && p.id !== currentPlayer.id);
  const [partnerId, setPartnerId] = useState<string>(otherPlayers[0]?.id ?? '');
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerCash, setOfferCash] = useState<number>(0);
  const [requestCash, setRequestCash] = useState<number>(0);

  if (!open) return null;

  const mySquares = BOARD_SQUARES.filter((sq) => properties[sq.id]?.ownerId === currentPlayer.id);
  const activePartner = otherPlayers.find((p) => p.id === partnerId) ?? otherPlayers[0];
  const partnerSquares = activePartner
    ? BOARD_SQUARES.filter((sq) => properties[sq.id]?.ownerId === activePartner.id && (properties[sq.id]?.buildings ?? 0) === 0)
    : [];
  const myTradeableSquares = mySquares.filter((sq) => (properties[sq.id]?.buildings ?? 0) === 0);

  const toggleId = (list: number[], setList: React.Dispatch<React.SetStateAction<number[]>>, id: number) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmitTrade = () => {
    if (!activePartner) return;
    if (offerProps.length === 0 && requestProps.length === 0 && offerCash === 0 && requestCash === 0) {
      return;
    }
    onExecuteTrade(activePartner.id, offerProps, requestProps, offerCash, requestCash);
    setOfferProps([]);
    setRequestProps([]);
    setOfferCash(0);
    setRequestCash(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('portfolio')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                tab === 'portfolio' ? 'bg-white text-[#164E9F] shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.portfolio} ({mySquares.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('trade')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-1.5 ${
                tab === 'trade' ? 'bg-white text-[#164E9F] shadow-xs' : 'text-slate-600'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {t.trade}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {tab === 'portfolio' && (
            <>
              {mySquares.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-8">{t.noPropertiesOwned}</p>
              ) : (
                <div className="space-y-2.5">
                  {mySquares.map((sq) => {
                    const prop = properties[sq.id];
                    const groupStyle = sq.group ? GROUP_COLORS[sq.group] : null;
                    const buildable = canManage && canBuildOnSquare(sq, currentPlayer, properties);
                    return (
                      <div
                        key={sq.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectSquare(sq.id);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-start min-h-[44px]"
                        >
                          <span
                            className="w-3.5 h-10 rounded-md shrink-0"
                            style={{ backgroundColor: groupStyle?.bg ?? '#334155' }}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 truncate">
                              {sq.name[language]}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span className="tabular-nums">
                                {sq.price} {t.tnd}
                              </span>
                              {prop.mortgaged && (
                                <span className="inline-flex items-center gap-0.5 text-amber-700 font-semibold">
                                  <Lock className="w-3 h-3" /> {t.mortgaged}
                                </span>
                              )}
                              {prop.buildings > 0 && prop.buildings < 5 && (
                                <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                  <Home className="w-3 h-3" /> {prop.buildings}
                                </span>
                              )}
                              {prop.buildings === 5 && (
                                <span className="inline-flex items-center gap-0.5 text-[#C8102E] font-semibold">
                                  <Building2 className="w-3 h-3" /> {t.hotel}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                        {buildable && sq.houseCost && (
                          <button
                            type="button"
                            onClick={() => onBuild(sq.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold shrink-0 hover:bg-emerald-800"
                          >
                            + {prop.buildings === 4 ? t.hotel : t.shop} ({sq.houseCost})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'trade' && (
            <div className="space-y-4">
              {otherPlayers.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-6">{t.noPropertiesOwned}</p>
              ) : (
                <>
                  {/* Partner selection */}
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-2">
                      {t.selectPartner}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {otherPlayers.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPartnerId(p.id);
                            setRequestProps([]);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition-colors ${
                            activePartner?.id === p.id
                              ? 'border-[#164E9F] bg-blue-50 text-[#164E9F]'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <TokenAvatar token={p.token} size="xs" language={language} />
                          <span>{p.name}</span>
                          <span className="tabular-nums text-slate-500">({p.cash})</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Two columns: Offer vs Request */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
                      <h4 className="text-xs font-extrabold text-[#164E9F]">{t.yourOffer}</h4>
                      <label className="text-xs text-slate-600 block">
                        {t.cashOffer} (max {currentPlayer.cash})
                        <input
                          type="number"
                          min={0}
                          max={currentPlayer.cash}
                          value={offerCash}
                          onChange={(e) =>
                            setOfferCash(Math.max(0, Math.min(currentPlayer.cash, Number(e.target.value) || 0)))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-bold tabular-nums"
                        />
                      </label>
                      <div className="max-h-36 overflow-y-auto space-y-1">
                        {myTradeableSquares.map((sq) => (
                          <button
                            key={sq.id}
                            type="button"
                            onClick={() => toggleId(offerProps, setOfferProps, sq.id)}
                            className={`w-full text-start px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                              offerProps.includes(sq.id)
                                ? 'bg-blue-50 border-[#164E9F] text-[#164E9F]'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            {sq.name[language]} ({sq.price} {t.tnd})
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
                      <h4 className="text-xs font-extrabold text-[#C8102E]">{t.theirOffer}</h4>
                      <label className="text-xs text-slate-600 block">
                        {t.cashOffer} (max {activePartner?.cash ?? 0})
                        <input
                          type="number"
                          min={0}
                          max={activePartner?.cash ?? 0}
                          value={requestCash}
                          onChange={(e) =>
                            setRequestCash(
                              Math.max(0, Math.min(activePartner?.cash ?? 0, Number(e.target.value) || 0))
                            )
                          }
                          className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-bold tabular-nums"
                        />
                      </label>
                      <div className="max-h-36 overflow-y-auto space-y-1">
                        {partnerSquares.map((sq) => (
                          <button
                            key={sq.id}
                            type="button"
                            onClick={() => toggleId(requestProps, setRequestProps, sq.id)}
                            className={`w-full text-start px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                              requestProps.includes(sq.id)
                                ? 'bg-red-50 border-[#C8102E] text-[#C8102E]'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            {sq.name[language]} ({sq.price} {t.tnd})
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canManage}
                    onClick={handleSubmitTrade}
                    className="w-full min-h-[48px] rounded-xl bg-[#164E9F] text-white font-bold text-sm disabled:opacity-40 hover:bg-[#123d7e] active:scale-[0.98] transition-all"
                  >
                    {t.executeTrade}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
