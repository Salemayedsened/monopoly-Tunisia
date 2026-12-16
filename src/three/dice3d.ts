import * as THREE from 'three';
import { DiceSkinId } from '../types/game';
import { BOARD_TOP_Y, DICE_ANCHOR_Z, DICE_SPREAD_X } from './boardLayout';

// BoxGeometry material slot order:
// 0: +X (right), 1: -X (left), 2: +Y (top), 3: -Y (bottom), 4: +Z (front), 5: -Z (back)
const FACE_PIP_NUMBERS = [3, 4, 1, 6, 2, 5];

function getDiceSkinPalette(skinId: DiceSkinId) {
  if (skinId === 'golden_carthage') {
    return {
      center: '#FEF08A',
      edge: '#D97706',
      border: '#92400E',
      inset: 'rgba(120, 53, 15, 0.22)',
      pipDefault: '#0F172A',
      pipAce: '#991B1B',
      roughness: 0.16,
      metalness: 0.72,
    };
  }
  if (skinId === 'lapis_sidi') {
    return {
      center: '#2563EB',
      edge: '#164E9F',
      border: '#93C5FD',
      inset: 'rgba(255, 255, 255, 0.22)',
      pipDefault: '#FFFFFF',
      pipAce: '#FDE047',
      roughness: 0.18,
      metalness: 0.18,
    };
  }
  if (skinId === 'emerald_oasis') {
    return {
      center: '#10B981',
      edge: '#065F46',
      border: '#A7F3D0',
      inset: 'rgba(253, 224, 71, 0.25)',
      pipDefault: '#FEF08A',
      pipAce: '#FFFFFF',
      roughness: 0.15,
      metalness: 0.22,
    };
  }
  return {
    center: '#FFFFFF',
    edge: '#F3E9D2',
    border: '#D4C29E',
    inset: 'rgba(22, 78, 159, 0.12)',
    pipDefault: '#0F172A',
    pipAce: '#C8102E',
    roughness: 0.22,
    metalness: 0.04,
  };
}

function makeDieFaceTexture(
  pips: number,
  maxAnisotropy: number,
  skinId: DiceSkinId
): THREE.CanvasTexture {
  const pal = getDiceSkinPalette(skinId);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 180);
  grad.addColorStop(0, pal.center);
  grad.addColorStop(1, pal.edge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  ctx.strokeStyle = pal.inset;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 216, 216);

  const pos: Record<number, [number, number][]> = {
    1: [[128, 128]],
    2: [[74, 74], [182, 182]],
    3: [[74, 74], [128, 128], [182, 182]],
    4: [[74, 74], [182, 74], [74, 182], [182, 182]],
    5: [[74, 74], [182, 74], [128, 128], [74, 182], [182, 182]],
    6: [[74, 66], [182, 66], [74, 128], [182, 128], [74, 190], [182, 190]],
  };

  const coords = pos[pips] ?? pos[1];
  coords.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y + 2, pips === 1 ? 32 : 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, pips === 1 ? 30 : 22, 0, Math.PI * 2);
    ctx.fillStyle = pips === 1 ? pal.pipAce : pal.pipDefault;
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

const TARGET_EULER_FOR_FACE: Record<number, [number, number, number]> = {
  1: [0, 0, 0],
  2: [-Math.PI / 2, 0, 0],
  3: [0, 0, Math.PI / 2],
  4: [0, 0, -Math.PI / 2],
  5: [Math.PI / 2, 0, 0],
  6: [Math.PI, 0, 0],
};

export interface Dice3DRig {
  group: THREE.Group;
  diceMeshes: [THREE.Mesh, THREE.Mesh];
  startRoll: (d1: number, d2: number) => void;
  setSkin: (skinId: DiceSkinId) => void;
  update: (dt: number, onBounce?: (x: number, y: number, z: number) => void) => boolean;
  dispose: () => void;
}

export function createDice3D(maxAnisotropy: number, initialSkin: DiceSkinId = 'ivory'): Dice3DRig {
  const group = new THREE.Group();
  let currentSkin = initialSkin;
  let textures = FACE_PIP_NUMBERS.map((n) => makeDieFaceTexture(n, maxAnisotropy, currentSkin));
  const initPal = getDiceSkinPalette(currentSkin);
  const materials = textures.map(
    (tex) =>
      new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: initPal.roughness,
        metalness: initPal.metalness,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
      })
  );

  const dieSize = 0.92;
  const geo = new THREE.BoxGeometry(dieSize, dieSize, dieSize);
  const dMesh1 = new THREE.Mesh(geo, materials);
  const dMesh2 = new THREE.Mesh(geo, materials);
  dMesh1.castShadow = true;
  dMesh2.castShadow = true;
  dMesh1.receiveShadow = true;
  dMesh2.receiveShadow = true;

  // Contact shadows beneath dice
  const shadowGeo = new THREE.CircleGeometry(0.64, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const s1 = new THREE.Mesh(shadowGeo, shadowMat);
  const s2 = new THREE.Mesh(shadowGeo, shadowMat);
  s1.rotation.x = -Math.PI / 2;
  s2.rotation.x = -Math.PI / 2;
  s1.position.set(-DICE_SPREAD_X, BOARD_TOP_Y + 0.015, DICE_ANCHOR_Z);
  s2.position.set(DICE_SPREAD_X, BOARD_TOP_Y + 0.015, DICE_ANCHOR_Z);

  const restY = BOARD_TOP_Y + dieSize / 2;
  dMesh1.position.set(-DICE_SPREAD_X, restY, DICE_ANCHOR_Z);
  dMesh2.position.set(DICE_SPREAD_X, restY, DICE_ANCHOR_Z);
  group.add(s1, s2, dMesh1, dMesh2);

  let rolling = false;
  let elapsed = 0;
  const duration = 0.88;
  let targets: [number, number] = [1, 1];
  let bounceFlags = [false, false, false];
  let seedAngles: [number, number] = [0.25, -0.3];

  const setSkin = (skinId: DiceSkinId) => {
    if (skinId === currentSkin) return;
    currentSkin = skinId;
    const pal = getDiceSkinPalette(skinId);
    const oldTextures = textures;
    textures = FACE_PIP_NUMBERS.map((n) => makeDieFaceTexture(n, maxAnisotropy, skinId));
    materials.forEach((mat, i) => {
      mat.map = textures[i];
      mat.roughness = pal.roughness;
      mat.metalness = pal.metalness;
      mat.needsUpdate = true;
    });
    oldTextures.forEach((t) => t.dispose());
  };

  const startRoll = (d1: number, d2: number) => {
    rolling = true;
    elapsed = 0;
    targets = [d1, d2];
    bounceFlags = [false, false, false];
    seedAngles = [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5];
  };

  const update = (dt: number, onBounce?: (x: number, y: number, z: number) => void): boolean => {
    if (!rolling) return false;
    elapsed += dt;
    const t = Math.min(1, elapsed / duration);

    let arc = 0;
    if (t < 0.54) {
      arc = Math.sin((t / 0.54) * Math.PI) * 2.85;
    } else if (t < 0.8) {
      if (!bounceFlags[0]) {
        bounceFlags[0] = true;
        onBounce?.(0, BOARD_TOP_Y + 0.05, DICE_ANCHOR_Z);
      }
      arc = Math.sin(((t - 0.54) / 0.26) * Math.PI) * 0.92;
    } else {
      if (!bounceFlags[1]) {
        bounceFlags[1] = true;
        onBounce?.(0, BOARD_TOP_Y + 0.05, DICE_ANCHOR_Z);
      }
      arc = Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.28;
    }

    const meshes: [THREE.Mesh, THREE.Mesh] = [dMesh1, dMesh2];
    const shadows: [THREE.Mesh, THREE.Mesh] = [s1, s2];

    meshes.forEach((mesh, idx) => {
      const targetRot = TARGET_EULER_FOR_FACE[targets[idx]] ?? [0, 0, 0];
      const restX = idx === 0 ? -DICE_SPREAD_X : DICE_SPREAD_X;
      const slideX = (idx === 0 ? -0.75 : 0.75) * (1 - t);
      const slideZ = DICE_ANCHOR_Z + Math.sin(t * Math.PI * 1.5) * (idx === 0 ? -0.55 : 0.55) * (1 - t);

      mesh.position.set(restX + slideX, restY + arc, slideZ);
      shadows[idx].position.set(restX + slideX, BOARD_TOP_Y + 0.015, slideZ);
      const shadowScale = Math.max(0.45, 1 - arc * 0.18);
      shadows[idx].scale.setScalar(shadowScale);

      if (t < 0.82) {
        const spin = (1 - t) * 24;
        mesh.rotation.set(
          targetRot[0] + spin * (idx === 0 ? 1.3 : -1.1),
          targetRot[1] + seedAngles[idx] + spin * 1.5,
          targetRot[2] + spin * (idx === 0 ? -0.9 : 1.2)
        );
      } else {
        const settle = (t - 0.82) / 0.18;
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetRot[0], settle);
        mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, seedAngles[idx], settle);
        mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, targetRot[2], settle);
      }
    });

    if (t >= 1) {
      rolling = false;
      if (!bounceFlags[2]) {
        bounceFlags[2] = true;
        onBounce?.(0, BOARD_TOP_Y + 0.05, DICE_ANCHOR_Z);
      }
      meshes.forEach((mesh, idx) => {
        const [rx, , rz] = TARGET_EULER_FOR_FACE[targets[idx]] ?? [0, 0, 0];
        mesh.rotation.set(rx, seedAngles[idx], rz);
        const restX = idx === 0 ? -DICE_SPREAD_X : DICE_SPREAD_X;
        mesh.position.set(restX, restY, DICE_ANCHOR_Z);
        shadows[idx].position.set(restX, BOARD_TOP_Y + 0.015, DICE_ANCHOR_Z);
        shadows[idx].scale.setScalar(1);
      });
    }
    return rolling;
  };

  const dispose = () => {
    geo.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, diceMeshes: [dMesh1, dMesh2], startRoll, setSkin, update, dispose };
}
