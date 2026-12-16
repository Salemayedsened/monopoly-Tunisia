import React from 'react';
import { Building2, Check, Compass, Home, Lock, Store, X } from 'lucide-react';
import { GROUP_COLORS } from '../data/boardData';
import { TRANSLATIONS } from '../data/translations';
import { BoardSquare, BusinessType, Language, Player, PropertyState } from '../types/game';
import {
  BUSINESS_META,
  canBuildOnSquare,
  canMortgageSquare,
  canSellBuildingOnSquare,
  ownsFullGroup,
} from '../utils/gameHelpers';
import { TokenAvatar } from './TokenAvatar';

interface PropertyModalProps {
  square: BoardSquare | null;
  propertyState?: PropertyState;
  owner?: Player;
  currentPlayer: Player;
  allProperties: Record<number, PropertyState>;
  canManageCurrentTurn: boolean;
  language: Language;
  onClose: () => void;
  onBuild: (squareId: number) => void;
  onSellBuilding: (squareId: number) => void;
  onMortgage: (squareId: number) => void;
  onUnmortgage: (squareId: number) => void;
  onSellLandToBank: (squareId: number) => void;
  onSelectBusiness?: (squareId: number, businessType: BusinessType) => void;
  onExploreWorld?: (squareId: number) => void;
}

export const PropertyModal: React.FC<PropertyModalProps> = ({
  square,
  propertyState,
  owner,
  currentPlayer,
  allProperties,
  canManageCurrentTurn,
  language,
  onClose,
  onBuild,
  onSellBuilding,
  onMortgage,
  onUnmortgage,
  onSellLandToBank,
  onSelectBusiness,
  onExploreWorld,
}) => {
  if (!square) return null;
  const activeBusiness: BusinessType = propertyState?.businessType || 'standard';
  const t = TRANSLATIONS[language];
  const groupStyle = square.group ? GROUP_COLORS[square.group] : null;
  const isOwner = owner?.id === currentPlayer.id;
  const buildings = propertyState?.buildings ?? 0;
  const mortgaged = propertyState?.mortgaged ?? false;
  const fullSet = Boolean(
    owner && square.group && square.type === 'property' && ownsFullGroup(owner.id, square.group, allProperties)
  );

  const canBuild = canManageCurrentTurn && isOwner && canBuildOnSquare(square, currentPlayer, allProperties);
  const canSellBldg = canManageCurrentTurn && isOwner && canSellBuildingOnSquare(square, currentPlayer.id, allProperties);
  const canMortgage = canManageCurrentTurn && isOwner && canMortgageSquare(square, currentPlayer.id, allProperties);
  const unmortgageCost = square.mortgage ? Math.ceil(square.mortgage * 1.1) : 0;
  const canUnmortgage =
    canManageCurrentTurn && isOwner && mortgaged && currentPlayer.cash >= unmortgageCost;
  const canSellLand =
    canManageCurrentTurn &&
    isOwner &&
    !mortgaged &&
    buildings === 0 &&
    (!square.group ||
      square.type !== 'property' ||
      canMortgageSquare(square, currentPlayer.id, allProperties));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 mb-1 sm:hidden" />

        {/* Deed Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{
            backgroundColor: groupStyle ? groupStyle.bg : '#164E9F',
            color: groupStyle ? groupStyle.text : '#FFFFFF',
          }}
        >
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold truncate">{square.name[language]}</h3>
            <p className="text-xs opacity-90 truncate">{square.subtitle[language]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-black/15 hover:bg-black/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Owner & Price Metadata */}
          <div className="flex items-center justify-between text-sm pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              {owner ? (
                <>
                  <TokenAvatar token={owner.token} size="sm" language={language} />
                  <div>
                    <span className="text-xs text-slate-500 block">{t.ownedBy}</span>
                    <span className="font-bold text-slate-900">{owner.name}</span>
                  </div>
                </>
              ) : (
                <span className="font-semibold text-emerald-700">{t.unowned}</span>
              )}
            </div>
            {square.price && (
              <div className="text-end">
                <span className="text-xs text-slate-500 block">{t.price}</span>
                <span className="font-extrabold text-base text-slate-900 tabular-nums">
                  {square.price} {t.tnd}
                </span>
              </div>
            )}
          </div>

          {mortgaged && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{t.mortgaged}</span>
            </div>
          )}

          {fullSet && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t.monopolyOwned}</span>
            </div>
          )}

          {/* Rent Schedule */}
          {square.type === 'property' && square.rent && (
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">{t.baseRent}</span>
                <span className="font-bold tabular-nums">
                  {square.rent[0]} {t.tnd}
                </span>
              </div>
              <div className="flex justify-between py-1 text-xs text-slate-500">
                <span>{t.colorSetBonus}</span>
                <span className="font-semibold tabular-nums">
                  {square.rent[0] * 2} {t.tnd}
                </span>
              </div>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className={`flex justify-between py-1 px-2 rounded-lg ${
                    buildings === n ? 'bg-emerald-50 font-bold text-emerald-900' : ''
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-emerald-600" />
                    {n} {n === 1 ? t.shop : t.shops}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {square.rent![n]} {t.tnd}
                  </span>
                </div>
              ))}
              <div
                className={`flex justify-between py-1.5 px-2 rounded-lg ${
                  buildings === 5 ? 'bg-red-50 font-bold text-[#C8102E]' : ''
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#C8102E]" />
                  {t.hotel}
                </span>
                <span className="tabular-nums font-semibold">
                  {square.rent[5]} {t.tnd}
                </span>
              </div>
              {square.houseCost && (
                <div className="flex justify-between pt-2 text-xs text-slate-500 border-t border-slate-100">
                  <span>{t.shop} / {t.hotel}</span>
                  <span className="tabular-nums font-semibold">
                    {square.houseCost} {t.tnd}
                  </span>
                </div>
              )}
            </div>
          )}

          {square.type === 'transport' && (
            <div className="space-y-1.5 text-sm">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">{n}×</span>
                  <span className="font-bold tabular-nums">
                    {25 * Math.pow(2, n - 1)} {t.tnd}
                  </span>
                </div>
              ))}
            </div>
          )}

          {square.type === 'utility' && (
            <div className="space-y-2 text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">
              <div className="flex justify-between">
                <span>1 Utility</span>
                <span className="font-bold">4× Dice</span>
              </div>
              <div className="flex justify-between">
                <span>2 Utilities</span>
                <span className="font-bold">10× Dice</span>
              </div>
            </div>
          )}

          {/* Management Actions for Owner */}
          {isOwner && canManageCurrentTurn && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {square.type === 'property' && square.houseCost && (
                <button
                  type="button"
                  disabled={!canBuild}
                  onClick={() => onBuild(square.id)}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-bold disabled:opacity-40 hover:bg-emerald-800 active:scale-[0.98] transition-all"
                >
                  {buildings === 4 ? t.buildHotel : t.buildShop} ({square.houseCost} {t.tnd})
                </button>
              )}

              {buildings > 0 && square.houseCost && (
                <button
                  type="button"
                  disabled={!canSellBldg}
                  onClick={() => onSellBuilding(square.id)}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-bold disabled:opacity-40 hover:bg-amber-700 active:scale-[0.98] transition-all"
                >
                  {t.sellBuilding} (+{Math.floor(square.houseCost / 2)} {t.tnd})
                </button>
              )}

              {!mortgaged && square.mortgage && (
                <button
                  type="button"
                  disabled={!canMortgage}
                  onClick={() => onMortgage(square.id)}
                  className="min-h-[46px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-bold disabled:opacity-40 hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  {t.mortgage} (+{square.mortgage} {t.tnd})
                </button>
              )}

              {mortgaged && (
                <button
                  type="button"
                  disabled={!canUnmortgage}
                  onClick={() => onUnmortgage(square.id)}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-[#164E9F] text-white text-sm font-bold disabled:opacity-40 hover:bg-[#123d7e] active:scale-[0.98] transition-all"
                >
                  {t.unmortgage} (-{unmortgageCost} {t.tnd})
                </button>
              )}

              {canSellLand && square.price && (
                <button
                  type="button"
                  onClick={() => onSellLandToBank(square.id)}
                  className="min-h-[46px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-[#C8102E] text-sm font-bold hover:bg-red-100 active:scale-[0.98] transition-all sm:col-span-2"
                >
                  {t.sellPropertyToBank} (+{Math.floor(square.price * 0.7)} {t.tnd})
                </button>
              )}
            </div>
          )}

          {/* Tunisian Business Upgrade (Café / Artisan / Restaurant / Resort) */}
          {isOwner && canManageCurrentTurn && square.type === 'property' && !mortgaged && onSelectBusiness && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#C58B2A]" />
                  <span>
                    {language === 'ar'
                      ? 'مشروع تجاري تونسي (مضاعف الإيجار)'
                      : language === 'fr'
                      ? 'Commerce Tunisien (Bonus Loyer)'
                      : 'Tunisian Business License'}
                  </span>
                </span>
                <span className="text-[#164E9F]">{BUSINESS_META[activeBusiness].label[language]}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['cafe', 'artisan', 'restaurant', 'resort'] as BusinessType[]).map((biz) => {
                  const meta = BUSINESS_META[biz];
                  const isCurrent = activeBusiness === biz;
                  const affordable = currentPlayer.cash >= meta.cost;
                  return (
                    <button
                      key={biz}
                      type="button"
                      disabled={isCurrent || !affordable}
                      onClick={() => onSelectBusiness(square.id, biz)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-start transition-all ${
                        isCurrent
                          ? 'bg-emerald-600 border-emerald-700 text-white font-extrabold'
                          : 'bg-white border-slate-200 hover:border-[#C58B2A] disabled:opacity-45 text-slate-800'
                      }`}
                    >
                      <span className="block text-xs font-extrabold truncate">
                        {meta.label[language]}
                      </span>
                      <span className={`block text-[11px] font-bold tabular-nums ${isCurrent ? 'text-emerald-100' : 'text-amber-700'}`}>
                        {isCurrent
                          ? language === 'ar'
                            ? 'نشط الآن'
                            : 'Active'
                          : `${meta.cost} ${t.tnd}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {onExploreWorld && (
            <button
              type="button"
              onClick={() => {
                onExploreWorld(square.id);
                onClose();
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-amber-300 text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>{t.visitWorld3D}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
