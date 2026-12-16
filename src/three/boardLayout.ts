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

export const BOARD_HALF_SPAN = 7.2;
export const CORNER_SIZE = 1.8;
export const TILE_WIDTH = 1.2;
export const BOARD_TOP_Y = 0.22;

export function getSquare3DTransform(id: number): SquareTransform3D {
  if (id === 0) {
    return {
      id,
      x: 6.3,
      z: 6.3,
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
      x: 4.8 - (id - 1) * TILE_WIDTH,
      z: 6.3,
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
      x: -6.3,
      z: 6.3,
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
      x: -6.3,
      z: 4.8 - (id - 11) * TILE_WIDTH,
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
      x: -6.3,
      z: -6.3,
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
      x: -4.8 + (id - 21) * TILE_WIDTH,
      z: -6.3,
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
      x: 6.3,
      z: -6.3,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      side: 'corner',
      walkYaw: 0,
      tileRotY: 0,
    };
  }
  return {
    id,
    x: 6.3,
    z: -4.8 + (id - 31) * TILE_WIDTH,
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
    { dx: -0.28, dz: -0.26 },
    { dx: 0.28, dz: -0.26 },
    { dx: -0.28, dz: 0.28 },
    { dx: 0.28, dz: 0.28 },
  ];
  return offsets[slotIndex % 4];
}
