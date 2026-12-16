import { BOARD_SQUARES, COLOR_GROUP_MEMBERS } from '../data/boardData';
import { BoardSquare, Player, PropertyState } from '../types/game';
import { canBuildOnSquare, canMortgageSquare, canSellBuildingOnSquare } from './gameHelpers';

export function shouldAIBuyProperty(
  player: Player,
  square: BoardSquare,
  properties: Record<number, PropertyState>
): boolean {
  const price = square.price ?? 0;
  if (player.cash < price) return false;

  const reserve =
    player.aiDifficulty === 'tycoon' ? 80 : player.aiDifficulty === 'strategist' ? 140 : 200;

  // Always prioritize completing a color monopoly
  if (square.group) {
    const members = COLOR_GROUP_MEMBERS[square.group];
    const ownedInGroup = members.filter((id) => properties[id]?.ownerId === player.id).length;
    if (ownedInGroup >= members.length - 1 && player.cash >= price + 40) {
      return true;
    }
    if (ownedInGroup > 0 && player.cash >= price + reserve * 0.7) {
      return true;
    }
  }

  // Casual AI sometimes skips expensive late-board utilities/low-synergy properties
  if (player.aiDifficulty === 'casual' && square.type === 'utility' && player.cash < price + 280) {
    return false;
  }

  return player.cash - price >= reserve;
}

export function getAIMaxBid(
  player: Player,
  square: BoardSquare,
  properties: Record<number, PropertyState>
): number {
  const face = square.price ?? 100;
  let multiplier = player.aiDifficulty === 'tycoon' ? 1.25 : player.aiDifficulty === 'strategist' ? 1.1 : 0.9;

  if (square.group) {
    const members = COLOR_GROUP_MEMBERS[square.group];
    const owned = members.filter((id) => properties[id]?.ownerId === player.id).length;
    if (owned >= members.length - 1) multiplier += 0.45;
  }

  const maxSafe = Math.max(0, player.cash - 70);
  return Math.min(maxSafe, Math.floor(face * multiplier));
}

export function pickAIBuildTarget(
  player: Player,
  properties: Record<number, PropertyState>
): BoardSquare | null {
  const minReserve =
    player.aiDifficulty === 'tycoon' ? 150 : player.aiDifficulty === 'strategist' ? 240 : 350;

  if (player.cash <= minReserve) return null;

  // Prefer higher-rent color groups (orange, red, yellow, green, darkblue)
  const candidates = BOARD_SQUARES.filter((sq) => {
    if (!canBuildOnSquare(sq, player, properties)) return false;
    return player.cash - (sq.houseCost ?? 0) >= minReserve;
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  return candidates[0];
}

export function shouldAIPayJailBail(
  player: Player,
  properties: Record<number, PropertyState>
): boolean {
  const unownedCount = BOARD_SQUARES.filter(
    (sq) => (sq.type === 'property' || sq.type === 'transport' || sq.type === 'utility') && !properties[sq.id]?.ownerId
  ).length;

  // Early game: leave jail immediately to buy properties; late game: stay in jail to avoid rent
  if (unownedCount > 8 && player.cash > 220) return true;
  if (player.jailTurns >= 2 && player.cash >= 50) return true;
  return false;
}

export function findAILiquidationAction(
  player: Player,
  properties: Record<number, PropertyState>
): { type: 'sellBuilding'; squareId: number } | { type: 'mortgage'; squareId: number } | null {
  // First sell buildings on lowest-value properties
  const buildSquares = BOARD_SQUARES.filter((sq) =>
    canSellBuildingOnSquare(sq, player.id, properties)
  ).sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

  if (buildSquares.length > 0) {
    return { type: 'sellBuilding', squareId: buildSquares[0].id };
  }

  // Then mortgage single / non-monopoly properties first
  const mortgageSquares = BOARD_SQUARES.filter((sq) =>
    canMortgageSquare(sq, player.id, properties)
  ).sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

  if (mortgageSquares.length > 0) {
    return { type: 'mortgage', squareId: mortgageSquares[0].id };
  }

  return null;
}
