import { BOARD_SQUARES, COLOR_GROUP_MEMBERS } from '../data/boardData';
import { BoardSquare, ColorGroup, Player, PropertyState } from '../types/game';

/**
 * Returns 1-indexed CSS grid row & col on an 11x11 board for square ID 0..39.
 * Square 0 (GO) is bottom-right (row 11, col 11).
 * 1..9 go left along row 11. 10 (Jail) is bottom-left (row 11, col 1).
 * 11..19 go up along col 1. 20 (Lottery) is top-left (row 1, col 1).
 * 21..29 go right along row 1. 30 (Go To Jail) is top-right (row 1, col 11).
 * 31..39 go down along col 11.
 */
export function getSquareGridCoords(id: number): { row: number; col: number; side: 'bottom' | 'left' | 'top' | 'right' | 'corner' } {
  if (id === 0) return { row: 11, col: 11, side: 'corner' };
  if (id > 0 && id < 10) return { row: 11, col: 11 - id, side: 'bottom' };
  if (id === 10) return { row: 11, col: 1, side: 'corner' };
  if (id > 10 && id < 20) return { row: 11 - (id - 10), col: 1, side: 'left' };
  if (id === 20) return { row: 1, col: 1, side: 'corner' };
  if (id > 20 && id < 30) return { row: 1, col: 1 + (id - 20), side: 'top' };
  if (id === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (id - 30), col: 11, side: 'right' };
}

export function ownsFullGroup(
  playerId: string,
  group: ColorGroup,
  properties: Record<number, PropertyState>
): boolean {
  const members = COLOR_GROUP_MEMBERS[group];
  return members.every((sqId) => properties[sqId]?.ownerId === playerId);
}

export function canBuildOnSquare(
  square: BoardSquare,
  player: Player,
  properties: Record<number, PropertyState>
): boolean {
  if (square.type !== 'property' || !square.group || !square.houseCost) return false;
  const prop = properties[square.id];
  if (!prop || prop.ownerId !== player.id || prop.mortgaged) return false;
  if (prop.buildings >= 5) return false;
  if (player.cash < square.houseCost) return false;

  const groupIds = COLOR_GROUP_MEMBERS[square.group];
  if (!groupIds.every((id) => properties[id]?.ownerId === player.id && !properties[id]?.mortgaged)) {
    return false;
  }

  // Even-building rule: cannot build if this property already has more buildings than any sibling in group
  const minBuildings = Math.min(...groupIds.map((id) => properties[id]?.buildings ?? 0));
  return prop.buildings <= minBuildings;
}

export function canSellBuildingOnSquare(
  square: BoardSquare,
  playerId: string,
  properties: Record<number, PropertyState>
): boolean {
  if (square.type !== 'property' || !square.group) return false;
  const prop = properties[square.id];
  if (!prop || prop.ownerId !== playerId || prop.buildings <= 0) return false;
  const groupIds = COLOR_GROUP_MEMBERS[square.group];
  const maxBuildings = Math.max(...groupIds.map((id) => properties[id]?.buildings ?? 0));
  return prop.buildings >= maxBuildings;
}

export function canMortgageSquare(
  square: BoardSquare,
  playerId: string,
  properties: Record<number, PropertyState>
): boolean {
  const prop = properties[square.id];
  if (!prop || prop.ownerId !== playerId || prop.mortgaged) return false;
  if (square.group && square.type === 'property') {
    const groupIds = COLOR_GROUP_MEMBERS[square.group];
    const hasAnyBuildings = groupIds.some((id) => (properties[id]?.buildings ?? 0) > 0);
    if (hasAnyBuildings) return false;
  }
  return true;
}

export function calculateRent(
  square: BoardSquare,
  properties: Record<number, PropertyState>,
  diceTotal: number
): number {
  const prop = properties[square.id];
  if (!prop || !prop.ownerId || prop.mortgaged) return 0;

  if (square.type === 'transport') {
    const ownedCount = COLOR_GROUP_MEMBERS.transport.filter(
      (id) => properties[id]?.ownerId === prop.ownerId && !properties[id]?.mortgaged
    ).length;
    const tiers = square.rent ?? [25, 50, 100, 200];
    return tiers[Math.max(0, ownedCount - 1)] ?? 25;
  }

  if (square.type === 'utility') {
    const ownedCount = COLOR_GROUP_MEMBERS.utility.filter(
      (id) => properties[id]?.ownerId === prop.ownerId && !properties[id]?.mortgaged
    ).length;
    return diceTotal * (ownedCount >= 2 ? 10 : 4);
  }

  if (square.type === 'property' && square.rent && square.group) {
    if (prop.buildings > 0) {
      return square.rent[prop.buildings] ?? square.rent[0];
    }
    const base = square.rent[0];
    return ownsFullGroup(prop.ownerId, square.group, properties) ? base * 2 : base;
  }

  return 0;
}

export function calculateNetWorth(
  player: Player,
  properties: Record<number, PropertyState>
): number {
  let total = player.cash;
  for (const sq of BOARD_SQUARES) {
    const prop = properties[sq.id];
    if (prop?.ownerId === player.id) {
      if (prop.mortgaged) {
        total += sq.mortgage ?? Math.floor((sq.price ?? 0) / 2);
      } else {
        total += sq.price ?? 0;
      }
      if (prop.buildings > 0 && sq.houseCost) {
        total += prop.buildings * sq.houseCost;
      }
    }
  }
  return total;
}

export function getLiquidableValue(
  player: Player,
  properties: Record<number, PropertyState>
): number {
  let cash = player.cash;
  for (const sq of BOARD_SQUARES) {
    const prop = properties[sq.id];
    if (prop?.ownerId === player.id) {
      if (prop.buildings > 0 && sq.houseCost) {
        cash += Math.floor((prop.buildings * sq.houseCost) / 2);
      }
      if (!prop.mortgaged && sq.mortgage) {
        cash += sq.mortgage;
      }
    }
  }
  return cash;
}
