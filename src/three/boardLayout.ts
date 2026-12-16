export interface SquareTransform3D {
  id: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
  walkYaw: number;
  tileRotY: number;
}

export const BOARD_HALF_SPAN = 8.77;
export const CORNER_SIZE = 2.2;
export const TILE_WIDTH = 1.46;
export const BOARD_TOP_Y = 0.24;
export const COURTYARD_HALF_SPAN = BOARD_HALF_SPAN - CORNER_SIZE; // 6.57
export const CORNER_CENTER = BOARD_HALF_SPAN - CORNER_SIZE / 2; // 7.67
export const INNER_TILE_START = BOARD_HALF_SPAN - CORNER_SIZE - TILE_WIDTH / 2; // 5.84
export const DICE_ANCHOR_Z = 3.35;
export const DICE_SPREAD_X = 0.86;

export function getSquare3DTransform(id: number): SquareTransform3D {
  if (id === 0) {
    return {
      id,
      x: CORNER_CENTER,
      z: CORNER_CENTER,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      side: 'corner',
      walkYaw: -Math.PI / 2,
      tileRotY: 0,
    };
  }
  if (id > 0 && id < 10) {
    return {
      id,
      x: INNER_TILE_START - (id - 1) * TILE_WIDTH,
      z: CORNER_CENTER,
      width: TILE_WIDTH,
      depth: CORNER_SIZE,
      side: 'bottom',
      walkYaw: -Math.PI / 2,
      tileRotY: 0,
    };
  }
  if (id === 10) {
    return {
      id,
      x: -CORNER_CENTER,
      z: CORNER_CENTER,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      side: 'corner',
      walkYaw: Math.PI,
      tileRotY: 0,
    };
  }
  if (id > 10 && id < 20) {
    return {
      id,
      x: -CORNER_CENTER,
      z: INNER_TILE_START - (id - 11) * TILE_WIDTH,
      width: CORNER_SIZE,
      depth: TILE_WIDTH,
      side: 'left',
      walkYaw: Math.PI,
      tileRotY: -Math.PI / 2,
    };
  }
  if (id === 20) {
    return {
      id,
      x: -CORNER_CENTER,
      z: -CORNER_CENTER,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      side: 'corner',
      walkYaw: Math.PI / 2,
      tileRotY: 0,
    };
  }
  if (id > 20 && id < 30) {
    return {
      id,
      x: -INNER_TILE_START + (id - 21) * TILE_WIDTH,
      z: -CORNER_CENTER,
      width: TILE_WIDTH,
      depth: CORNER_SIZE,
      side: 'top',
      walkYaw: Math.PI / 2,
      tileRotY: Math.PI,
    };
  }
  if (id === 30) {
    return {
      id,
      x: CORNER_CENTER,
      z: -CORNER_CENTER,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      side: 'corner',
      walkYaw: 0,
      tileRotY: 0,
    };
  }
  return {
    id,
    x: CORNER_CENTER,
    z: -INNER_TILE_START + (id - 31) * TILE_WIDTH,
    width: CORNER_SIZE,
    depth: TILE_WIDTH,
    side: 'right',
    walkYaw: 0,
    tileRotY: Math.PI / 2,
  };
}

export function getCharacterSlotOffset(slotIndex: number, totalOnSquare: number): { dx: number; dz: number } {
  if (totalOnSquare <= 1) return { dx: 0, dz: 0 };
  const offsets = [
    { dx: -0.4, dz: -0.28 },
    { dx: 0, dz: -0.28 },
    { dx: 0.4, dz: -0.28 },
    { dx: -0.4, dz: 0.28 },
    { dx: 0, dz: 0.28 },
    { dx: 0.4, dz: 0.28 },
  ];
  return offsets[slotIndex % 6];
}
