import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, RotateCcw, Sparkles, Trophy, Users } from 'lucide-react';
import { Language, MiniGameSyncEnvelope, RoomState } from '../../types/game';
import { sound } from '../../utils/sound';

export interface ManqalaGameProps {
  language: Language;
  playerName: string;
  onlineRoom: RoomState | null;
  myClientId: string | null;
  remoteSync: MiniGameSyncEnvelope | null;
  onBroadcastState?: (state: Record<string, unknown>) => void;
  onWin: (points: number, coins: number) => void;
}

interface ManqalaSyncState {
  matchId: string;
  pits: number[];
  turn: 0 | 1; // 0 = bottom (pits 0..5, treasury 6), 1 = top (pits 7..12, treasury 13)
  lastNote: string;
  gameOver: boolean;
}

function sowManqalaMove(
  pits: number[],
  pitIdx: number,
  playerTurn: 0 | 1
): { nextPits: number[]; nextTurn: 0 | 1; extraTurn: boolean; captured: number; finished: boolean } {
  const b = [...pits];
  let seeds = b[pitIdx];
  b[pitIdx] = 0;
  let idx = pitIdx;
  const ownTreasury = playerTurn === 0 ? 6 : 13;
  const oppTreasury = playerTurn === 0 ? 13 : 6;

  while (seeds > 0) {
    idx = (idx + 1) % 14;
    if (idx === oppTreasury) continue;
    b[idx] += 1;
    seeds -= 1;
  }

  let captured = 0;
  const landedOnOwnSide =
    playerTurn === 0 ? idx >= 0 && idx <= 5 : idx >= 7 && idx <= 12;
  if (landedOnOwnSide && b[idx] === 1) {
    const oppositeIdx = 12 - idx;
    if (b[oppositeIdx] > 0) {
      captured = b[oppositeIdx] + 1;
      b[ownTreasury] += captured;
      b[idx] = 0;
      b[oppositeIdx] = 0;
    }
  }

  const extraTurn = idx === ownTreasury;
  const p0Sum = b.slice(0, 6).reduce((s, v) => s + v, 0);
  const p1Sum = b.slice(7, 13).reduce((s, v) => s + v, 0);
  let finished = false;
  if (p0Sum === 0 || p1Sum === 0) {
    b[6] += p0Sum;
    b[13] += p1Sum;
    for (let i = 0; i < 6; i++) b[i] = 0;
    for (let i = 7; i < 13; i++) b[i] = 0;
    finished = true;
  }

  const nextTurn: 0 | 1 = finished ? playerTurn : extraTurn ? playerTurn : playerTurn === 0 ? 1 : 0;
  return { nextPits: b, nextTurn, extraTurn, captured, finished };
}

function initialManqalaState(): ManqalaSyncState {
  return {
    matchId: `${Date.now()}`,
    pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
    turn: 0,
    lastNote: '',
    gameOver: false,
  };
}

export const ManqalaGame: React.FC<ManqalaGameProps> = ({
  language,
  playerName,
  onlineRoom,
  myClientId,
  remoteSync,
  onBroadcastState,
  onWin,
}) => {
  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const canOnline = Boolean(onlineRoom && onlineRoom.peers.length >= 2);
  const [vsOnline, setVsOnline] = useState(canOnline);
  const [state, setState] = useState<ManqalaSyncState>(() => initialManqalaState());
  const rewardedMatchRef = useRef<string | null>(null);

  const mySide: 0 | 1 = (() => {
    if (!vsOnline || !onlineRoom || !myClientId) return 0;
    const idx = onlineRoom.peers.findIndex((p) => p.clientId === myClientId);
    return idx === 1 ? 1 : 0;
  })();

  const opponentName = (() => {
    if (vsOnline && onlineRoom) {
      const opp = onlineRoom.peers.find((p) => p.clientId !== myClientId);
      return opp?.name || (isAr ? 'منافس أونلاين' : 'Online Rival');
    }
    return isAr ? 'شيخ المنقلة (AI)' : isFr ? 'Maître Manqala (IA)' : 'Medina Master (AI)';
  })();

  useEffect(() => {
    if (remoteSync && remoteSync.minigameType === 'mancala' && remoteSync.state) {
      const inc = remoteSync.state as unknown as ManqalaSyncState;
      if (Array.isArray(inc.pits) && inc.pits.length === 14) {
        setVsOnline(true);
        setState(inc);
      }
    }
  }, [remoteSync]);

  const commitState = useCallback(
    (next: ManqalaSyncState) => {
      setState(next);
      if (vsOnline && onBroadcastState) {
        onBroadcastState(next as unknown as Record<string, unknown>);
      }
    },
    [onBroadcastState, vsOnline]
  );

  const resetBoard = (onlineMode: boolean) => {
    sound.click();
    setVsOnline(onlineMode);
    rewardedMatchRef.current = null;
    commitState(initialManqalaState());
  };

  const applyMove = useCallback(
    (pitIdx: number, side: 0 | 1) => {
      if (state.gameOver || state.turn !== side || state.pits[pitIdx] <= 0) return;
      const res = sowManqalaMove(state.pits, pitIdx, side);

      if (res.finished) {
        const myTreasury = vsOnline && mySide === 1 ? res.nextPits[13] : res.nextPits[6];
        const oppTreasury = vsOnline && mySide === 1 ? res.nextPits[6] : res.nextPits[13];
        if (myTreasury >= oppTreasury) sound.win();
        else sound.grumble();

        if (rewardedMatchRef.current !== state.matchId && myTreasury > oppTreasury) {
          rewardedMatchRef.current = state.matchId;
          onWin(100, 75);
        }
      } else if (res.captured > 0 || res.extraTurn) {
        sound.coin();
      } else {
        sound.step();
      }

      const note = res.finished
        ? isAr
          ? `انتهت الجولة! النتيجة: ${res.nextPits[6]} - ${res.nextPits[13]}`
          : `Match finished! ${res.nextPits[6]} - ${res.nextPits[13]}`
        : res.captured > 0
        ? isAr
          ? `صيد رائع! تم جمع ${res.captured} أحجار`
          : `Captured ${res.captured} stones!`
        : res.extraTurn
        ? isAr
          ? 'حجر في الخزينة — دور إضافي!'
          : 'Extra turn!'
        : '';

      commitState({
        ...state,
        pits: res.nextPits,
        turn: res.nextTurn,
        gameOver: res.finished,
        lastNote: note,
      });
    },
    [commitState, isAr, mySide, onWin, state, vsOnline]
  );

  // AI opponent moves when not online
  useEffect(() => {
    if (vsOnline || state.gameOver || state.turn !== 1) return;
    const timer = window.setTimeout(() => {
      const valid = [7, 8, 9, 10, 11, 12].filter((idx) => state.pits[idx] > 0);
      if (valid.length === 0) return;
      let chosen = valid[0];
      let bestScore = -999;
      for (const idx of valid) {
        const sim = sowManqalaMove(state.pits, idx, 1);
        let score = sim.nextPits[13] - state.pits[13];
        if (sim.extraTurn) score += 2;
        if (score > bestScore) {
          bestScore = score;
          chosen = idx;
        }
      }
      applyMove(chosen, 1);
    }, 620);
    return () => window.clearTimeout(timer);
  }, [applyMove, state.gameOver, state.pits, state.turn, vsOnline]);

  const isMyTurn = !state.gameOver && (!vsOnline ? state.turn === 0 : state.turn === mySide);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetBoard(false)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
              !vsOnline ? 'bg-[#164E9F] text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{isAr ? 'ضد الذكاء الاصطناعي' : isFr ? 'Contre IA' : 'Solo vs AI'}</span>
          </button>
          {canOnline && (
            <button
              type="button"
              onClick={() => resetBoard(true)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
                vsOnline ? 'bg-[#C8102E] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isAr ? 'تحدي أونلاين 1v1' : 'Online 1v1'}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => resetBoard(vsOnline)}
          className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isAr ? 'جولة جديدة' : isFr ? 'Nouvelle partie' : 'New Board'}</span>
        </button>
      </div>

      {/* Status Header */}
      <div className="p-3 rounded-2xl bg-amber-950/95 text-amber-50 border border-amber-700/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="text-xs sm:text-sm font-extrabold">
            {state.gameOver
              ? state.pits[6] > state.pits[13]
                ? `${playerName}: ${state.pits[6]} 🏆`
                : `${opponentName}: ${state.pits[13]} 🏆`
              : isMyTurn
              ? isAr
                ? 'دورك — اختر حفرة من صفك!'
                : isFr
                ? 'Votre tour — choisissez un trou !'
                : 'Your Turn — Pick one of your pits!'
              : isAr
              ? `دور ${opponentName}...`
              : `${opponentName}'s turn...`}
          </span>
        </div>
        {state.lastNote && (
          <span className="text-[11px] font-bold text-amber-200">{state.lastNote}</span>
        )}
      </div>

      {/* Traditional Olive-Wood & Brass Manqala Board */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-b from-[#6B3E1E] via-[#4A2810] to-[#3A1E0B] border-4 border-[#C58B2A]/80 shadow-2xl">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-200/90 mb-2 px-2">
          <span>{opponentName}</span>
          <span className="tabular-nums">{state.pits[13]} 🏺</span>
        </div>

        <div className="grid grid-cols-[62px_1fr_62px] sm:grid-cols-[78px_1fr_78px] gap-2.5 sm:gap-3 items-stretch">
          {/* Left Treasury (Side 1) */}
          <div className="rounded-2xl bg-[#261306] border-2 border-[#C58B2A]/60 flex flex-col items-center justify-center p-2 shadow-inner">
            <span className="text-[10px] font-bold text-amber-300/80 mb-1">
              {isAr ? 'خزينة 2' : 'Pot 2'}
            </span>
            <span className="text-2xl sm:text-3xl font-black text-amber-200 tabular-nums">
              {state.pits[13]}
            </span>
          </div>

          {/* 2x6 Pits */}
          <div className="space-y-3">
            {/* Top row: pits 12 down to 7 */}
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {[12, 11, 10, 9, 8, 7].map((idx) => {
                const clickable = vsOnline && mySide === 1 && state.turn === 1 && state.pits[idx] > 0 && !state.gameOver;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!clickable}
                    onClick={() => applyMove(idx, 1)}
                    className={`min-h-[58px] sm:min-h-[68px] rounded-2xl bg-[#261306] border-2 flex flex-col items-center justify-center transition-all shadow-inner ${
                      clickable
                        ? 'border-amber-400 hover:bg-[#331B0B] cursor-pointer ring-2 ring-amber-400/50'
                        : 'border-[#8A5A19]/60 cursor-default'
                    }`}
                  >
                    <span className="text-base sm:text-lg font-black text-amber-100 tabular-nums">
                      {state.pits[idx]}
                    </span>
                    <span className="flex flex-wrap justify-center gap-0.5 max-w-[34px] mt-1">
                      {Array.from({ length: Math.min(6, state.pits[idx]) }).map((_, k) => (
                        <span key={k} className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom row: pits 0..5 */}
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const clickable =
                  (!vsOnline || mySide === 0) &&
                  state.turn === 0 &&
                  state.pits[idx] > 0 &&
                  !state.gameOver;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!clickable}
                    onClick={() => applyMove(idx, 0)}
                    className={`min-h-[58px] sm:min-h-[68px] rounded-2xl bg-[#261306] border-2 flex flex-col items-center justify-center transition-all shadow-inner ${
                      clickable
                        ? 'border-amber-400 hover:bg-[#331B0B] cursor-pointer ring-2 ring-amber-400/60'
                        : 'border-[#8A5A19]/60 cursor-default opacity-85'
                    }`}
                  >
                    <span className="text-base sm:text-lg font-black text-amber-100 tabular-nums">
                      {state.pits[idx]}
                    </span>
                    <span className="flex flex-wrap justify-center gap-0.5 max-w-[34px] mt-1">
                      {Array.from({ length: Math.min(6, state.pits[idx]) }).map((_, k) => (
                        <span key={k} className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Treasury (Side 0) */}
          <div className="rounded-2xl bg-[#261306] border-2 border-[#C58B2A]/60 flex flex-col items-center justify-center p-2 shadow-inner">
            <span className="text-[10px] font-bold text-amber-300/80 mb-1">
              {isAr ? 'خزينتك' : 'Your Pot'}
            </span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-300 tabular-nums">
              {state.pits[6]}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-300 mt-2 px-2">
          <span className="inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            {playerName}
          </span>
          <span className="tabular-nums">{state.pits[6]} 🏺</span>
        </div>
      </div>
    </div>
  );
};
