import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Dices, RotateCcw, Shield, Trophy, Users } from 'lucide-react';
import { Language, MiniGameSyncEnvelope, RoomState } from '../../types/game';
import { sound } from '../../utils/sound';

export interface LudoGameProps {
  language: Language;
  playerName: string;
  onlineRoom: RoomState | null;
  myClientId: string | null;
  remoteSync: MiniGameSyncEnvelope | null;
  onBroadcastState?: (state: Record<string, unknown>) => void;
  onWin: (points: number, coins: number) => void;
}

type LudoMode = 'ai_2' | 'ai_4' | 'local_4' | 'online';

interface LudoColorMeta {
  id: 'red' | 'blue' | 'gold' | 'emerald';
  hex: string;
  lightBg: string;
  borderHex: string;
  startIndex: number;
  label: { en: string; fr: string; ar: string };
}

const LUDO_COLORS: LudoColorMeta[] = [
  {
    id: 'red',
    hex: '#C8102E',
    lightBg: '#FEE2E2',
    borderHex: '#991B1B',
    startIndex: 0,
    label: { en: 'Carthage Red', fr: 'Rouge Carthage', ar: 'الأحمر التونسي' },
  },
  {
    id: 'blue',
    hex: '#164E9F',
    lightBg: '#DBEAFE',
    borderHex: '#1E3A8A',
    startIndex: 13,
    label: { en: 'Sidi Bou Blue', fr: 'Bleu Sidi Bou', ar: 'أزرق سيدي بوسعيد' },
  },
  {
    id: 'gold',
    hex: '#D97706',
    lightBg: '#FEF3C7',
    borderHex: '#92400E',
    startIndex: 26,
    label: { en: 'Sahara Gold', fr: 'Or Sahara', ar: 'ذهبي الصحراء' },
  },
  {
    id: 'emerald',
    hex: '#059669',
    lightBg: '#D1FAE5',
    borderHex: '#065F46',
    startIndex: 39,
    label: { en: 'Oasis Green', fr: 'Vert Oasis', ar: 'أخضر الواحة' },
  },
];

// 52-square outer track coordinates (row, col on 15x15 grid, 0-indexed)
const OUTER_PATH: Array<[number, number]> = [
  // 0..4 (Red start (6,1) moving right)
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // 5..10 (up into top arm left col)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // 11..12 (top turn)
  [0, 7], [0, 8],
  // 13..17 (Blue start (1,8) moving down)
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // 18..23 (right into right arm top row)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // 24..25 (right turn)
  [7, 14], [8, 14],
  // 26..30 (Gold start (8,13) moving left)
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // 31..36 (down into bottom arm right col)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // 37..38 (bottom turn)
  [14, 7], [14, 6],
  // 39..43 (Emerald start (13,6) moving up)
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // 44..49 (left into left arm bottom row)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // 50..51 (left turn back toward (6,0))
  [7, 0], [6, 0],
];

const HOME_PATHS: Array<Array<[number, number]>> = [
  // Seat 0 Red: row 7, cols 1..5
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  // Seat 1 Blue: col 7, rows 1..5
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  // Seat 2 Gold: row 7, cols 13..9
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  // Seat 3 Emerald: col 7, rows 13..9
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];

const YARD_SLOTS: Array<Array<[number, number]>> = [
  [[2, 2], [2, 3], [3, 2], [3, 3]],
  [[2, 11], [2, 12], [3, 11], [3, 12]],
  [[11, 11], [11, 12], [12, 11], [12, 12]],
  [[11, 2], [11, 3], [12, 2], [12, 3]],
];

const SAFE_OUTER_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

interface LudoSeat {
  seatIndex: number;
  name: string;
  isAI: boolean;
  tokens: number[]; // -1 = yard, 0..50 = outer steps from startIndex, 51..55 = home stretch, 56 = finished
}

interface LudoState {
  matchId: string;
  seats: LudoSeat[];
  turnSeatPos: number;
  dice: number | null;
  rolled: boolean;
  consecutiveSixes: number;
  winnerSeatIndex: number | null;
  statusMsg: { en: string; fr: string; ar: string };
}

function getTokenBoardCoords(seatIndex: number, tokenIdx: number, progress: number): [number, number] {
  if (progress < 0) return YARD_SLOTS[seatIndex][tokenIdx];
  if (progress >= 56) {
    // Center goal triangle slots
    const centers: Array<[number, number]> = [
      [7, 6.25],
      [6.25, 7],
      [7, 7.75],
      [7.75, 7],
    ];
    return centers[seatIndex];
  }
  if (progress >= 51) {
    return HOME_PATHS[seatIndex][progress - 51];
  }
  const outerIdx = (LUDO_COLORS[seatIndex].startIndex + progress) % 52;
  return OUTER_PATH[outerIdx];
}

function canMoveToken(progress: number, dice: number): boolean {
  if (progress === 56) return false;
  if (progress === -1) return dice === 6;
  return progress + dice <= 56;
}

function buildInitialLudoState(
  mode: LudoMode,
  playerName: string,
  onlineRoom: RoomState | null
): LudoState {
  let seats: LudoSeat[];
  if (mode === 'online' && onlineRoom && onlineRoom.peers.length >= 2) {
    const activePeers = onlineRoom.peers.slice(0, 4);
    const seatIndices = activePeers.length === 2 ? [0, 2] : activePeers.map((_, i) => i);
    seats = activePeers.map((p, idx) => ({
      seatIndex: seatIndices[idx],
      name: p.name,
      isAI: false,
      tokens: [-1, -1, -1, -1],
    }));
  } else if (mode === 'ai_2') {
    seats = [
      { seatIndex: 0, name: playerName || 'Player', isAI: false, tokens: [-1, -1, -1, -1] },
      { seatIndex: 2, name: 'Amira Bot', isAI: true, tokens: [-1, -1, -1, -1] },
    ];
  } else if (mode === 'local_4') {
    seats = [
      { seatIndex: 0, name: playerName || 'Player 1', isAI: false, tokens: [-1, -1, -1, -1] },
      { seatIndex: 1, name: 'Player 2', isAI: false, tokens: [-1, -1, -1, -1] },
      { seatIndex: 2, name: 'Player 3', isAI: false, tokens: [-1, -1, -1, -1] },
      { seatIndex: 3, name: 'Player 4', isAI: false, tokens: [-1, -1, -1, -1] },
    ];
  } else {
    seats = [
      { seatIndex: 0, name: playerName || 'Player', isAI: false, tokens: [-1, -1, -1, -1] },
      { seatIndex: 1, name: 'Youssef Bot', isAI: true, tokens: [-1, -1, -1, -1] },
      { seatIndex: 2, name: 'Amira Bot', isAI: true, tokens: [-1, -1, -1, -1] },
      { seatIndex: 3, name: 'Salim Bot', isAI: true, tokens: [-1, -1, -1, -1] },
    ];
  }

  return {
    matchId: `${Date.now()}`,
    seats,
    turnSeatPos: 0,
    dice: null,
    rolled: false,
    consecutiveSixes: 0,
    winnerSeatIndex: null,
    statusMsg: {
      en: 'Roll the dice to begin!',
      fr: 'Lancez le dé pour commencer !',
      ar: 'ارمِ النرد لتبدأ اللعب!',
    },
  };
}

export const LudoGame: React.FC<LudoGameProps> = ({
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
  const [mode, setMode] = useState<LudoMode>(canOnline ? 'online' : 'ai_4');
  const [state, setState] = useState<LudoState>(() =>
    buildInitialLudoState(canOnline ? 'online' : 'ai_4', playerName, onlineRoom)
  );
  const rewardedMatchRef = useRef<string | null>(null);

  const myOnlineSeatPos = useMemo(() => {
    if (mode !== 'online' || !onlineRoom || !myClientId) return 0;
    const idx = onlineRoom.peers.slice(0, 4).findIndex((p) => p.clientId === myClientId);
    return idx >= 0 ? idx : 0;
  }, [mode, onlineRoom, myClientId]);

  useEffect(() => {
    if (remoteSync && remoteSync.minigameType === 'ludo' && remoteSync.state) {
      const incoming = remoteSync.state as unknown as LudoState;
      if (Array.isArray(incoming.seats) && incoming.seats.length >= 2) {
        setMode('online');
        setState(incoming);
      }
    }
  }, [remoteSync]);

  const commitState = useCallback(
    (next: LudoState) => {
      setState(next);
      if (mode === 'online' && onBroadcastState) {
        onBroadcastState(next as unknown as Record<string, unknown>);
      }
    },
    [mode, onBroadcastState]
  );

  const handleRestart = (nextMode: LudoMode = mode) => {
    sound.click();
    setMode(nextMode);
    rewardedMatchRef.current = null;
    commitState(buildInitialLudoState(nextMode, playerName, onlineRoom));
  };

  const currentSeat = state.seats[state.turnSeatPos] || state.seats[0];
  const isMyTurn =
    state.winnerSeatIndex === null &&
    !currentSeat.isAI &&
    (mode !== 'online' || state.turnSeatPos === myOnlineSeatPos);

  const legalTokenIndices = useMemo(() => {
    if (!state.rolled || state.dice === null) return [];
    return currentSeat.tokens
      .map((prog, idx) => (canMoveToken(prog, state.dice!) ? idx : -1))
      .filter((idx) => idx >= 0);
  }, [currentSeat.tokens, state.dice, state.rolled]);

  const executeRoll = useCallback(() => {
    if (state.winnerSeatIndex !== null || state.rolled) return;
    sound.dice();
    const val = 1 + Math.floor(Math.random() * 6);
    const nextSixes = val === 6 ? state.consecutiveSixes + 1 : 0;

    if (nextSixes >= 3) {
      sound.grumble();
      const nextPos = (state.turnSeatPos + 1) % state.seats.length;
      commitState({
        ...state,
        dice: val,
        rolled: false,
        consecutiveSixes: 0,
        turnSeatPos: nextPos,
        statusMsg: {
          en: `${currentSeat.name} rolled three 6s — turn passed!`,
          fr: `${currentSeat.name} a fait trois 6 — tour passé !`,
          ar: `${currentSeat.name} رمى 6 ثلاث مرات — انتقل الدور!`,
        },
      });
      return;
    }

    const movable = currentSeat.tokens.some((p) => canMoveToken(p, val));
    if (!movable) {
      sound.step();
      const nextPos = (state.turnSeatPos + 1) % state.seats.length;
      commitState({
        ...state,
        dice: val,
        rolled: false,
        consecutiveSixes: 0,
        turnSeatPos: nextPos,
        statusMsg: {
          en: `${currentSeat.name} rolled ${val} — no moves available.`,
          fr: `${currentSeat.name} a fait ${val} — aucun coup possible.`,
          ar: `${currentSeat.name} حصل على ${val} — لا توجد نقلة متاحة.`,
        },
      });
      return;
    }

    sound.click();
    commitState({
      ...state,
      dice: val,
      rolled: true,
      consecutiveSixes: nextSixes,
      statusMsg: {
        en: `${currentSeat.name} rolled ${val}! Pick a piece.`,
        fr: `${currentSeat.name} a fait ${val} ! Choisissez un pion.`,
        ar: `${currentSeat.name} حصل على ${val}! اختر قطعة للتحريك.`,
      },
    });
  }, [commitState, currentSeat, state]);

  const executeMoveToken = useCallback(
    (tokenIdx: number) => {
      if (!state.rolled || state.dice === null || state.winnerSeatIndex !== null) return;
      const diceVal = state.dice;
      const activeSeat = state.seats[state.turnSeatPos];
      const prog = activeSeat.tokens[tokenIdx];
      if (!canMoveToken(prog, diceVal)) return;

      const nextProg = prog === -1 ? 0 : prog + diceVal;
      let captured = false;

      const nextSeats = state.seats.map((seat, sPos) => {
        if (sPos === state.turnSeatPos) {
          const updated = [...seat.tokens];
          updated[tokenIdx] = nextProg;
          return { ...seat, tokens: updated };
        }
        return { ...seat, tokens: [...seat.tokens] };
      });

      // Capture check on outer track (progress 0..50)
      if (nextProg >= 0 && nextProg <= 50) {
        const myOuterIdx = (LUDO_COLORS[activeSeat.seatIndex].startIndex + nextProg) % 52;
        if (!SAFE_OUTER_INDICES.has(myOuterIdx)) {
          nextSeats.forEach((otherSeat, oPos) => {
            if (oPos === state.turnSeatPos) return;
            otherSeat.tokens.forEach((opProg, opTokenIdx) => {
              if (opProg >= 0 && opProg <= 50) {
                const opOuter = (LUDO_COLORS[otherSeat.seatIndex].startIndex + opProg) % 52;
                if (opOuter === myOuterIdx) {
                  otherSeat.tokens[opTokenIdx] = -1;
                  captured = true;
                }
              }
            });
          });
        }
      }

      const updatedActive = nextSeats[state.turnSeatPos];
      const didWin = updatedActive.tokens.every((t) => t === 56);

      if (didWin) {
        sound.win();
        const nextState: LudoState = {
          ...state,
          seats: nextSeats,
          rolled: false,
          winnerSeatIndex: updatedActive.seatIndex,
          statusMsg: {
            en: `${updatedActive.name} won Tunisian Ludo!`,
            fr: `${updatedActive.name} a gagné le Ludo !`,
            ar: `${updatedActive.name} فاز بلعبة ليدو التونسية!`,
          },
        };
        commitState(nextState);
        if (
          rewardedMatchRef.current !== state.matchId &&
          !updatedActive.isAI &&
          (mode !== 'online' || state.turnSeatPos === myOnlineSeatPos)
        ) {
          rewardedMatchRef.current = state.matchId;
          onWin(120, 95);
        }
        return;
      }

      if (captured) sound.coin();
      else if (nextProg === 56) sound.build();
      else sound.step();

      const bonusTurn = diceVal === 6 || captured || nextProg === 56;
      const nextTurnPos = bonusTurn ? state.turnSeatPos : (state.turnSeatPos + 1) % nextSeats.length;

      commitState({
        ...state,
        seats: nextSeats,
        dice: bonusTurn ? diceVal : null,
        rolled: false,
        consecutiveSixes: bonusTurn && diceVal === 6 ? state.consecutiveSixes : 0,
        turnSeatPos: nextTurnPos,
        statusMsg: captured
          ? {
              en: `${activeSeat.name} captured an opponent & gets a bonus roll!`,
              fr: `${activeSeat.name} capture un pion et rejoue !`,
              ar: `${activeSeat.name} أكل قطعة خصم وحصل على رمية إضافية!`,
            }
          : nextProg === 56
          ? {
              en: `${activeSeat.name} reached the Golden Home! Bonus roll!`,
              fr: `${activeSeat.name} arrive au centre ! Rejouez !`,
              ar: `${activeSeat.name} أوصل قطعة للبيت! رمية إضافية!`,
            }
          : bonusTurn
          ? {
              en: `Rolled a 6 — ${activeSeat.name} rolls again!`,
              fr: `Un 6 — ${activeSeat.name} rejoue !`,
              ar: `رقم 6 — ${activeSeat.name} يرمي مجدداً!`,
            }
          : {
              en: `${nextSeats[nextTurnPos].name}'s turn`,
              fr: `Tour de ${nextSeats[nextTurnPos].name}`,
              ar: `دور ${nextSeats[nextTurnPos].name}`,
            },
      });
    },
    [commitState, mode, myOnlineSeatPos, onWin, state]
  );

  // AI Automation
  useEffect(() => {
    if (state.winnerSeatIndex !== null || !currentSeat.isAI) return;
    const timer = window.setTimeout(() => {
      if (!state.rolled) {
        executeRoll();
      } else if (state.dice !== null) {
        // Smart AI priority: finish > capture > deploy from yard > advance furthest piece
        const movable = currentSeat.tokens
          .map((prog, idx) => ({ prog, idx }))
          .filter(({ prog }) => canMoveToken(prog, state.dice!));
        if (movable.length === 0) return;

        let chosen = movable[0];
        let bestScore = -999;
        for (const item of movable) {
          let score = item.prog;
          const np = item.prog === -1 ? 0 : item.prog + state.dice!;
          if (np === 56) score += 200;
          if (item.prog === -1) score += 80;
          if (np >= 0 && np <= 50) {
            const myOuter = (LUDO_COLORS[currentSeat.seatIndex].startIndex + np) % 52;
            if (SAFE_OUTER_INDICES.has(myOuter)) score += 35;
            const canCapture = state.seats.some(
              (s, sPos) =>
                sPos !== state.turnSeatPos &&
                s.tokens.some(
                  (op) => op >= 0 && op <= 50 && (LUDO_COLORS[s.seatIndex].startIndex + op) % 52 === myOuter
                )
            );
            if (canCapture && !SAFE_OUTER_INDICES.has(myOuter)) score += 160;
          }
          if (score > bestScore) {
            bestScore = score;
            chosen = item;
          }
        }
        executeMoveToken(chosen.idx);
      }
    }, 520);
    return () => window.clearTimeout(timer);
  }, [currentSeat, executeMoveToken, executeRoll, state]);

  // Precompute grid cell background classes for the 15x15 Ludo board
  const gridCells = useMemo(() => {
    const outerMap = new Map<string, number>();
    OUTER_PATH.forEach(([r, c], idx) => outerMap.set(`${r},${c}`, idx));
    const homeMap = new Map<string, number>();
    HOME_PATHS.forEach((arr, seatIdx) =>
      arr.forEach(([r, c]) => homeMap.set(`${r},${c}`, seatIdx))
    );

    const cells: Array<{
      r: number;
      c: number;
      bg: string;
      isStar: boolean;
      yardSeat: number | null;
      isCenter: boolean;
    }> = [];

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        let yardSeat: number | null = null;
        if (r < 6 && c < 6) yardSeat = 0;
        else if (r < 6 && c > 8) yardSeat = 1;
        else if (r > 8 && c > 8) yardSeat = 2;
        else if (r > 8 && c < 6) yardSeat = 3;

        const isCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
        const key = `${r},${c}`;
        const outerIdx = outerMap.get(key);
        const homeSeat = homeMap.get(key);

        let bg = '#FFFDF9';
        if (yardSeat !== null) bg = LUDO_COLORS[yardSeat].lightBg;
        else if (isCenter) bg = '#FEF3C7';
        else if (homeSeat !== undefined) bg = LUDO_COLORS[homeSeat].lightBg;
        else if (outerIdx === 0) bg = '#FCA5A5';
        else if (outerIdx === 13) bg = '#93C5FD';
        else if (outerIdx === 26) bg = '#FCD34D';
        else if (outerIdx === 39) bg = '#6EE7B7';

        const isStar = outerIdx !== undefined && SAFE_OUTER_INDICES.has(outerIdx);
        cells.push({ r, c, bg, isStar, yardSeat, isCenter });
      }
    }
    return cells;
  }, []);

  // Group all tokens with pixel coordinates so overlapping tokens offset cleanly
  const renderedTokens = useMemo(() => {
    const posCount = new Map<string, number>();
    const list: Array<{
      seatPos: number;
      seatIndex: number;
      tokenIdx: number;
      r: number;
      c: number;
      colorHex: string;
      borderHex: string;
      canMove: boolean;
      finished: boolean;
    }> = [];

    state.seats.forEach((seat, seatPos) => {
      const meta = LUDO_COLORS[seat.seatIndex];
      seat.tokens.forEach((prog, tokenIdx) => {
        const [baseR, baseC] = getTokenBoardCoords(seat.seatIndex, tokenIdx, prog);
        const k = `${baseR.toFixed(2)},${baseC.toFixed(2)}`;
        const count = posCount.get(k) ?? 0;
        posCount.set(k, count + 1);
        const offsetAngles = [
          [0, 0],
          [0.14, 0.14],
          [-0.14, -0.14],
          [0.14, -0.14],
          [-0.14, 0.14],
        ];
        const [dr, dc] = count === 0 ? [0, 0] : offsetAngles[count % offsetAngles.length];
        list.push({
          seatPos,
          seatIndex: seat.seatIndex,
          tokenIdx,
          r: baseR + dr,
          c: baseC + dc,
          colorHex: meta.hex,
          borderHex: meta.borderHex,
          canMove:
            isMyTurn &&
            seatPos === state.turnSeatPos &&
            legalTokenIndices.includes(tokenIdx),
          finished: prog === 56,
        });
      });
    });

    return list;
  }, [isMyTurn, legalTokenIndices, state.seats, state.turnSeatPos]);

  return (
    <div className="space-y-4">
      {/* Mode selector & controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ai_4', icon: <Bot className="w-3.5 h-3.5" />, label: isAr ? '4 لاعبين (AI)' : isFr ? '4 Joueurs (IA)' : '4P vs AI' },
              { id: 'ai_2', icon: <Bot className="w-3.5 h-3.5" />, label: isAr ? 'ثنائي (AI)' : isFr ? '1v1 IA' : '1v1 vs AI' },
              { id: 'local_4', icon: <Users className="w-3.5 h-3.5" />, label: isAr ? 'محلي 4 لاعبين' : isFr ? 'Local 4P' : 'Local 4P' },
              ...(canOnline
                ? [{ id: 'online' as const, icon: <Users className="w-3.5 h-3.5" />, label: isAr ? 'أونلاين مع الغرفة' : 'Online Room' }]
                : []),
            ] as Array<{ id: LudoMode; icon: React.ReactNode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleRestart(m.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                mode === m.id
                  ? 'bg-[#164E9F] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleRestart(mode)}
          className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isAr ? 'إعادة' : isFr ? 'Rejouer' : 'Reset'}</span>
        </button>
      </div>

      {/* Main Split: 15x15 Board + Turn/Dice Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
        {/* 15x15 Ludo Board */}
        <div className="relative w-full max-w-[460px] mx-auto aspect-square rounded-2xl overflow-hidden border-4 border-[#8A5A19] bg-[#FFFDF9] shadow-xl select-none">
          <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] w-full h-full">
            {gridCells.map((cell) => (
              <div
                key={`${cell.r}-${cell.c}`}
                style={{ backgroundColor: cell.bg }}
                className="border-[0.5px] border-slate-300/60 flex items-center justify-center relative"
              >
                {cell.isStar && (
                  <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600/80" />
                )}
              </div>
            ))}
          </div>

          {/* Yard Inner White Cards */}
          {[
            { top: '6.6%', left: '6.6%', seat: 0 },
            { top: '6.6%', left: '66.6%', seat: 1 },
            { top: '66.6%', left: '66.6%', seat: 2 },
            { top: '66.6%', left: '6.6%', seat: 3 },
          ].map((y) => (
            <div
              key={y.seat}
              style={{
                top: y.top,
                left: y.left,
                width: '26.6%',
                height: '26.6%',
                borderColor: LUDO_COLORS[y.seat].hex,
              }}
              className="absolute rounded-2xl bg-white/90 border-2 pointer-events-none shadow-inner"
            />
          ))}

          {/* Center Tunisian Zellige Crown */}
          <div
            style={{ top: '40%', left: '40%', width: '20%', height: '20%' }}
            className="absolute bg-gradient-to-br from-amber-300 via-amber-500 to-rose-600 border-2 border-amber-900/40 flex items-center justify-center pointer-events-none shadow-inner"
          >
            <Trophy className="w-6 h-6 text-white drop-shadow" />
          </div>

          {/* Tokens Overlay */}
          {renderedTokens.map((tk) => {
            const topPct = ((tk.r + 0.5) / 15) * 100;
            const leftPct = ((tk.c + 0.5) / 15) * 100;
            return (
              <button
                key={`${tk.seatPos}-${tk.tokenIdx}`}
                type="button"
                disabled={!tk.canMove}
                onClick={() => executeMoveToken(tk.tokenIdx)}
                style={{
                  top: `${topPct}%`,
                  left: `${leftPct}%`,
                  backgroundColor: tk.colorHex,
                  borderColor: tk.canMove ? '#FACC15' : '#FFFFFF',
                  transform: 'translate(-50%, -50%)',
                }}
                aria-label={`Token ${tk.tokenIdx + 1}`}
                className={`absolute w-[6.1%] h-[6.1%] min-w-[20px] min-h-[20px] rounded-full border-2 shadow-md transition-all duration-200 flex items-center justify-center ${
                  tk.canMove
                    ? 'z-30 ring-4 ring-amber-400/80 scale-125 cursor-pointer animate-bounce'
                    : 'z-10 cursor-default'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-white/80" />
              </button>
            );
          })}
        </div>

        {/* Side Controls & Seats */}
        <div className="space-y-3">
          {/* Status Banner */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-2 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wide text-amber-300">
                {isAr ? 'حالة الدور' : isFr ? 'Tour actuel' : 'Turn Status'}
              </span>
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-black text-white"
                style={{ backgroundColor: LUDO_COLORS[currentSeat.seatIndex].hex }}
              >
                {currentSeat.name}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
              {state.statusMsg[language]}
            </p>

            {/* Dice Roll Button */}
            <div className="pt-1 flex items-center gap-3">
              <button
                type="button"
                disabled={!isMyTurn || state.rolled || state.winnerSeatIndex !== null}
                onClick={executeRoll}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow disabled:opacity-45 transition-all"
              >
                <Dices className="w-5 h-5" />
                <span>
                  {state.winnerSeatIndex !== null
                    ? isAr
                      ? 'انتهت اللعبة!'
                      : 'Finished!'
                    : state.rolled
                    ? isAr
                      ? 'اختر قطعة!'
                      : isFr
                      ? 'Choisissez un pion !'
                      : 'Pick a Token!'
                    : isAr
                    ? 'ارمِ النرد'
                    : isFr
                    ? 'Lancer le dé'
                    : 'Roll Dice'}
                </span>
              </button>

              <div className="w-12 h-12 rounded-xl bg-white text-slate-950 border-2 border-amber-400 flex items-center justify-center font-black text-xl tabular-nums shrink-0 shadow-inner">
                {state.dice ?? '🎲'}
              </div>
            </div>
          </div>

          {/* Seat Roster */}
          <div className="space-y-2">
            {state.seats.map((seat, idx) => {
              const meta = LUDO_COLORS[seat.seatIndex];
              const doneCount = seat.tokens.filter((t) => t === 56).length;
              const isTurn = idx === state.turnSeatPos && state.winnerSeatIndex === null;
              return (
                <div
                  key={seat.seatIndex}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                    isTurn
                      ? 'bg-amber-50 border-amber-400 shadow-sm'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-white shadow"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {seat.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {meta.label[language]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-black text-slate-800 tabular-nums shrink-0">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    <span>{doneCount}/4</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
