import * as THREE from 'three';
import { BOARD_SQUARES, GROUP_COLORS } from '../data/boardData';
import {
  BoardSquare,
  GraphicsQuality,
  Language,
  Player,
  PropertyState,
  ResolvedTimeOfDay,
  ResolvedWeather,
} from '../types/game';
import { BOARD_TOP_Y, getSquare3DTransform } from './boardLayout';
import { createTunisianEnvironment3D } from './tunisianEnvironment3d';

export interface Board3DController {
  root: THREE.Group;
  clickableTiles: THREE.Mesh[];
  updateLanguage: (lang: Language) => void;
  syncProperties: (
    properties: Record<number, PropertyState>,
    players: Player[],
    activeSquareId: number
  ) => void;
  updateEnvironment: (
    elapsed: number,
    weather?: ResolvedWeather,
    timeOfDay?: ResolvedTimeOfDay,
    dt?: number,
    quality?: GraphicsQuality
  ) => void;
  dispose: () => void;
}

function makeSquareTexture(
  square: BoardSquare,
  lang: Language,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const isCorner =
    square.type === 'go' ||
    square.type === 'jail' ||
    square.type === 'lottery' ||
    square.type === 'gotojail';

  ctx.fillStyle = isCorner ? '#F5EFE2' : '#FFFDF8';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = '#C8BDA8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 314);

  if (square.type === 'property' && square.group) {
    const g = GROUP_COLORS[square.group];
    ctx.fillStyle = g.bg;
    ctx.fillRect(6, 6, 244, 68);
  } else if (square.type === 'go') {
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(6, 6, 244, 38);
  } else if (square.type === 'lottery') {
    ctx.fillStyle = '#C58B2A';
    ctx.fillRect(6, 6, 244, 38);
  } else if (square.type === 'jail' || square.type === 'gotojail') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(6, 6, 244, 38);
  } else if (square.type === 'chance') {
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(6, 6, 244, 28);
  } else if (square.type === 'community') {
    ctx.fillStyle = '#164E9F';
    ctx.fillRect(6, 6, 244, 28);
  } else if (square.type === 'transport') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(6, 6, 244, 32);
  } else if (square.type === 'utility') {
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(6, 6, 244, 32);
  }

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const name = square.name[lang];
  const fontSize = name.length > 13 ? 28 : name.length > 9 ? 33 : 38;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Cairo", sans-serif`;

  const words = name.split(' ');
  const startY = square.type === 'property' ? 148 : 138;
  if (words.length >= 2 && name.length > 9) {
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), 128, startY - 22, 224);
    ctx.fillText(words.slice(mid).join(' '), 128, startY + 20, 224);
  } else {
    ctx.fillText(name, 128, startY, 224);
  }

  if (square.price) {
    ctx.fillStyle = '#164E9F';
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${square.price} TND`, 128, 266, 220);
  } else if (square.taxAmount) {
    ctx.fillStyle = '#C8102E';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`-${square.taxAmount} TND`, 128, 266, 220);
  } else {
    ctx.fillStyle = '#475569';
    ctx.font = '700 22px "Plus Jakarta Sans", "Cairo", sans-serif';
    ctx.fillText(square.subtitle[lang], 128, 264, 224);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeCenterMosaicTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createRadialGradient(384, 384, 40, 384, 384, 460);
  bgGrad.addColorStop(0, '#FFFDF7');
  bgGrad.addColorStop(1, '#EFE5CF');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 768, 768);

  // Vibrant Tunisian Zellige borders
  ctx.strokeStyle = '#164E9F';
  ctx.lineWidth = 28;
  ctx.strokeRect(24, 24, 720, 720);

  ctx.strokeStyle = '#C58B2A';
  ctx.lineWidth = 10;
  ctx.strokeRect(50, 50, 668, 668);

  ctx.strokeStyle = '#C8102E';
  ctx.lineWidth = 5;
  ctx.strokeRect(66, 66, 636, 636);

  const corners = [
    [98, 98],
    [670, 98],
    [98, 670],
    [670, 670],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#164E9F';
    ctx.fillRect(-24, -24, 48, 48);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(-20, -20, 40, 40);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  });

  // Tunisian Compass Rose & Radial Zellige Star
  ctx.save();
  ctx.translate(384, 384);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, -185);
    ctx.lineTo(14, -145);
    ctx.lineTo(-14, -145);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 78, 159, 0.16)' : 'rgba(200, 16, 46, 0.14)';
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(384, 384, 200, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(22, 78, 159, 0.28)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#164E9F';
  ctx.font = '800 50px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.fillText('MONOPOLY', 384, 245);
  ctx.fillStyle = '#C8102E';
  ctx.font = '800 44px "Cinzel", serif';
  ctx.fillText('TUNISIA', 384, 298);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// 3D Bardo Prison Cell Building on Square 10 (open arched front with iron bars!)
function buildPrisonCell(): { group: THREE.Group; sirenMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
  const sirenMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  // Back & side stone walls (leaving front open to view jailed character inside!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 0.14), wallMat);
  backWall.position.set(0, 0.575, -0.62);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.35), wallMat);
  leftWall.position.set(-0.64, 0.575, 0);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.35), wallMat);
  rightWall.position.set(0.64, 0.575, 0);
  rightWall.castShadow = true;

  // Flat prison roof slab with parapet
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.48), roofMat);
  roof.position.set(0, 1.22, 0);
  roof.castShadow = true;

  // Siren light on roof
  const siren = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10), sirenMat);
  siren.position.set(0, 1.37, 0);

  // Iron prison bars across front & side opening
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.12, 6), ironMat);
    bar.position.set(i * 0.24, 0.56, 0.64);
    g.add(bar);
  }
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.05), ironMat);
  crossBar.position.set(0, 0.85, 0.64);

  g.add(backWall, leftWall, rightWall, roof, siren, crossBar);
  return { group: g, sirenMat };
}

// Ornate Tunisian Intilaq GO Archway on Square 0
function buildGoArchway(): THREE.Group {
  const g = new THREE.Group();
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 });

  [-0.78, 0.78].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 10), creamMat);
    pillar.position.set(px, 0.575, 0);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), cobaltMat);
    cap.position.set(px, 1.18, 0);
    g.add(pillar, cap);
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 8, 18, Math.PI), cobaltMat);
  arch.position.set(0, 1.2, 0);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
  crest.position.set(0, 2.04, 0);
  g.add(arch, crest);
  return g;
}

// 3D Central Bank of Tunisia near Square 0 (GO)
function buildCentralBank(): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.4 });

  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 2.0), marbleMat);
  podium.position.y = 0.13;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.65), marbleMat);
  body.position.y = 0.92;
  body.castShadow = true;
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.65, 4), cobaltMat);
  pediment.rotation.y = Math.PI / 4;
  pediment.position.y = 1.92;
  const vaultCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), goldMat);
  vaultCoin.rotation.x = Math.PI / 2;
  vaultCoin.position.set(0, 1.35, 0.86);

  // 4 Front marble pillars
  [-0.85, -0.3, 0.3, 0.85].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.3, 10), goldMat);
    col.position.set(px, 0.9, 0.9);
    col.castShadow = true;
    g.add(col);
  });

  g.add(podium, body, pediment, vaultCoin);
  return g;
}

// 3D Tunisian Yellow Taxi Prop beside Square 15
function buildTunisianTaxi(): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.32, 0.58), yellowMat);
  chassis.position.y = 0.26;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.28, 0.5), glassMat);
  cabin.position.set(-0.04, 0.54, 0);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), signMat);
  sign.position.set(0, 0.72, 0);
  g.add(chassis, cabin, sign);

  [
    [-0.36, 0.3],
    [0.36, 0.3],
    [-0.36, -0.3],
    [0.36, -0.3],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.14, wz);
    g.add(w);
  });
  return g;
}

// 3D TGM Train Locomotive beside Square 5
function buildTrainProp(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.4, metalness: 0.25 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 0.64), bodyMat);
  hull.position.y = 0.42;
  hull.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.66), creamMat);
  stripe.position.y = 0.48;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.35, 10), wheelMat);
  chimney.position.set(0.6, 0.85, 0);
  g.add(hull, stripe, chimney);

  [-0.62, 0, 0.62].forEach((wx) => {
    [-0.32, 0.32].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.14, wz);
      g.add(w);
    });
  });
  return g;
}

// 3D Airplane Prop beside Square 25
function buildAirplaneProp(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.4 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.5, 12), whiteMat);
  fuselage.rotation.z = Math.PI / 2;
  fuselage.castShadow = true;
  const wings = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 1.75), whiteMat);
  wings.castShadow = true;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.06), redMat);
  tail.position.set(-0.62, 0.25, 0);
  g.add(fuselage, wings, tail);
  return g;
}

function buildSidiBouSaidVillage(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.8 });

  const h1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 1.8), whiteMat);
  h1.position.set(0, 0.75, 0);
  h1.castShadow = true;
  const dome1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    whiteMat
  );
  dome1.position.set(0, 1.5, 0);
  const door1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.1), blueMat);
  door1.position.set(0, 0.45, 0.92);
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.1), blueMat);
  shutter.position.set(-0.65, 0.9, 0.92);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.9), whiteMat);
  tower.position.set(1.35, 1.3, -0.2);
  tower.castShadow = true;
  const blueTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.25, 0.96), blueMat);
  blueTrim.position.set(1.35, 2.45, -0.2);
  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goldMat);
  spire.position.set(1.35, 2.8, -0.2);

  g.add(h1, dome1, door1, shutter, tower, blueTrim, spire);
  return g;
}

function buildElJemAmphitheatre(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.88 });
  const darkArchMat = new THREE.MeshStandardMaterial({ color: 0x57432a, roughness: 0.9 });

  const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.25, 1.2, 20, 1, true), stoneMat);
  outerRing.position.y = 0.6;
  outerRing.castShadow = true;
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.15, 20), stoneMat);
  innerFloor.position.y = 0.08;
  const upperTier = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.2, 8, 20), stoneMat);
  upperTier.rotation.x = Math.PI / 2;
  upperTier.position.y = 1.2;

  g.add(outerRing, innerFloor, upperTier);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.6, 0.12), darkArchMat);
    arch.position.set(Math.cos(a) * 2.16, 0.55, Math.sin(a) * 2.16);
    arch.rotation.y = -a + Math.PI / 2;
    g.add(arch);
  }
  return g;
}

function buildKairouanGate(): THREE.Group {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe2c799, roughness: 0.85 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const archMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.5 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.1), sandMat);
  base.position.y = 0.8;
  base.castShadow = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
  dome.position.y = 1.6;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.7, 0.75), sandMat);
  tower.position.set(-1.35, 1.35, 0);
  tower.castShadow = true;
  const gateVoid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 1.16), archMat);
  gateVoid.position.y = 0.5;

  g.add(base, dome, tower, gateVoid);
  return g;
}

function buildSailboat(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.6, side: THREE.DoubleSide });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.5 });

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.28, 1.8, 10), woodMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.65, 1, 0.8);
  hull.position.y = 0.25;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 8), woodMat);
  mast.position.y = 1.25;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 3), sailMat);
  sail.position.set(0, 1.35, 0.15);
  sail.scale.set(0.15, 1, 1);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.04), stripeMat);
  flag.position.set(0.22, 2.2, 0);

  g.add(hull, mast, sail, flag);
  return g;
}

function buildSeagull(): { group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh } {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), whiteMat);
  body.rotation.x = Math.PI / 2;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.z = 0.21;
  const wingGeo = new THREE.BoxGeometry(0.38, 0.025, 0.14);
  const leftWing = new THREE.Mesh(wingGeo, whiteMat);
  leftWing.position.set(-0.2, 0.02, 0);
  const rightWing = new THREE.Mesh(wingGeo, whiteMat);
  rightWing.position.set(0.2, 0.02, 0);
  group.add(body, beak, leftWing, rightWing);
  return { group, leftWing, rightWing };
}

export function createBoard3D(maxAnisotropy: number, initialLang: Language): Board3DController {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // 1. Rich 3D Tunisian Sahara Desert, Ornate Mergoum Carpet, Bedouin Tents, Oases & Mountains
  const tunisianEnv = createTunisianEnvironment3D(maxAnisotropy);
  root.add(tunisianEnv.group);
  disposables.push(tunisianEnv);

  // 2. Monopoly Board Base Plinth
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45, metalness: 0.15 });
  const plinthGeo = new THREE.BoxGeometry(15.1, 0.42, 15.1);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);
  disposables.push(plinthGeo, plinthMat);

  // Center Courtyard Floor
  const centerTex = makeCenterMosaicTexture(maxAnisotropy);
  const centerMat = new THREE.MeshStandardMaterial({ map: centerTex, roughness: 0.72 });
  const centerGeo = new THREE.PlaneGeometry(10.8, 10.8);
  const centerFloor = new THREE.Mesh(centerGeo, centerMat);
  centerFloor.rotation.x = -Math.PI / 2;
  centerFloor.position.y = BOARD_TOP_Y - 0.005;
  centerFloor.receiveShadow = true;
  root.add(centerFloor);
  disposables.push(centerTex, centerMat, centerGeo);

  // Center Golden Lottery Fountain
  const fountainMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.28, metalness: 0.8 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.1 });
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.28, 16), fountainMat);
  fBase.position.set(0, BOARD_TOP_Y + 0.14, -1.65);
  fBase.castShadow = true;
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 16), waterMat);
  fWater.position.set(0, BOARD_TOP_Y + 0.25, -1.65);
  const fSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 10), fountainMat);
  fSpire.position.set(0, BOARD_TOP_Y + 0.62, -1.65);
  root.add(fBase, fWater, fSpire);

  // 3. 40 Interactive Board Squares
  const clickableTiles: THREE.Mesh[] = [];
  const tileTextures: THREE.CanvasTexture[] = [];
  const tileMaterials: THREE.MeshStandardMaterial[] = [];
  const ownerRingMeshes: Map<number, THREE.Mesh> = new Map();
  const buildingGroups: Map<number, THREE.Group> = new Map();

  const highlightGeo = new THREE.RingGeometry(0.55, 0.66, 24);
  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
  });
  const activeTileRing = new THREE.Mesh(highlightGeo, highlightMat);
  activeTileRing.rotation.x = -Math.PI / 2;
  activeTileRing.position.y = BOARD_TOP_Y + 0.025;
  root.add(activeTileRing);

  for (const sq of BOARD_SQUARES) {
    const tr = getSquare3DTransform(sq.id);
    const tex = makeSquareTexture(sq, initialLang, maxAnisotropy);
    tileTextures.push(tex);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    tileMaterials.push(mat);

    const planeW = tr.side === 'left' || tr.side === 'right' ? tr.depth : tr.width;
    const planeH = tr.side === 'left' || tr.side === 'right' ? tr.width : tr.depth;
    const geo = new THREE.PlaneGeometry(planeW - 0.04, planeH - 0.04);
    const tile = new THREE.Mesh(geo, mat);
    tile.rotation.order = 'YXZ';
    tile.rotation.x = -Math.PI / 2;
    tile.rotation.z = tr.tileRotY;
    tile.position.set(tr.x, BOARD_TOP_Y, tr.z);
    tile.receiveShadow = true;
    tile.userData.squareId = sq.id;

    root.add(tile);
    clickableTiles.push(tile);
    disposables.push(geo);

    if (sq.price) {
      const ringGeo = new THREE.BoxGeometry(planeW - 0.16, 0.045, 0.13);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const ownerBar = new THREE.Mesh(ringGeo, ringMat);
      ownerBar.position.set(
        tr.x + (tr.side === 'left' ? -0.62 : tr.side === 'right' ? 0.62 : 0),
        BOARD_TOP_Y + 0.022,
        tr.z + (tr.side === 'bottom' ? 0.62 : tr.side === 'top' ? -0.62 : 0)
      );
      if (tr.side === 'left' || tr.side === 'right') ownerBar.rotation.y = Math.PI / 2;
      ownerBar.visible = false;
      root.add(ownerBar);
      ownerRingMeshes.set(sq.id, ownerBar);

      const bGroup = new THREE.Group();
      bGroup.position.set(tr.x, BOARD_TOP_Y, tr.z);
      bGroup.rotation.y = tr.tileRotY;
      root.add(bGroup);
      buildingGroups.set(sq.id, bGroup);
    }
  }

  // 4. 3D Bardo Prison Cell on Square 10 & Intilaq GO Archway on Square 0
  const prison = buildPrisonCell();
  prison.group.position.set(-6.3, BOARD_TOP_Y, 6.3);
  prison.group.rotation.y = Math.PI / 4;
  root.add(prison.group);

  const goArch = buildGoArchway();
  goArch.position.set(6.3, BOARD_TOP_Y, 6.3);
  goArch.rotation.y = -Math.PI / 4;
  root.add(goArch);

  // 5. 3D Central Bank of Tunisia near GO (Square 0)
  const bank = buildCentralBank();
  bank.position.set(8.9, -0.14, 8.6);
  bank.rotation.y = -Math.PI / 4;
  root.add(bank);

  // 6. 3D Transport Props (Train, Taxi, Airplane)
  const trainProp = buildTrainProp();
  trainProp.position.set(0, -0.14, 8.55);
  root.add(trainProp);

  const taxiProp = buildTunisianTaxi();
  taxiProp.position.set(-8.55, -0.14, 0);
  taxiProp.rotation.y = Math.PI / 2;
  root.add(taxiProp);

  const airplaneProp = buildAirplaneProp();
  airplaneProp.position.set(0, 1.35, -8.85);
  airplaneProp.rotation.z = 0.08;
  root.add(airplaneProp);

  // 7. Iconic Tunisian Landmarks Surrounding the Board (grounded on Tunisian Carpet Terrace)
  const sidiBou = buildSidiBouSaidVillage();
  sidiBou.position.set(9.4, -0.14, 3.6);
  sidiBou.rotation.y = -Math.PI * 0.65;
  root.add(sidiBou);

  const elJem = buildElJemAmphitheatre();
  elJem.position.set(-10.1, -0.14, 4.6);
  root.add(elJem);

  const kairouan = buildKairouanGate();
  kairouan.position.set(-4.2, -0.14, -9.85);
  root.add(kairouan);

  // Traditional Tunisian Felucca Sailboats floating on the turquoise Oasis Lagoons
  const boatSpot1 = tunisianEnv.oasisBoatSpots[0];
  const boatSpot2 = tunisianEnv.oasisBoatSpots[1];
  const sailboat1 = buildSailboat();
  sailboat1.scale.setScalar(0.75);
  sailboat1.position.set(boatSpot1.x, boatSpot1.y, boatSpot1.z);
  const sailboat2 = buildSailboat();
  sailboat2.scale.setScalar(0.7);
  sailboat2.position.set(boatSpot2.x, boatSpot2.y, boatSpot2.z);
  sailboat2.rotation.y = 0.85;
  root.add(sailboat1, sailboat2);

  // Circling Desert & Oasis Birds
  const gull1 = buildSeagull();
  const gull2 = buildSeagull();
  root.add(gull1.group, gull2.group);

  const nightLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const lanternPositions: [number, number, number][] = [
    [9.0, 0.96, 4.0],
    [9.4, 0.96, 2.9],
    [-4.2, 0.96, -9.1],
    [8.0, 1.15, 8.0],
  ];
  lanternPositions.forEach(([lx, ly, lz]) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), nightLampMat);
    orb.position.set(lx, ly, lz);
    root.add(orb);
  });

  // 8. Authentic Miniature Tunisian Houses & Riad Hotels
  const houseWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const houseBlueDoorMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45 });
  const hotelBodyMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45 });
  const hotelGoldDomeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.8 });

  const houseGeo = new THREE.BoxGeometry(0.19, 0.19, 0.19);
  const houseDomeGeo = new THREE.SphereGeometry(0.095, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const houseDoorGeo = new THREE.BoxGeometry(0.06, 0.11, 0.03);
  const hotelGeo = new THREE.BoxGeometry(0.4, 0.36, 0.26);
  const hotelDomeGeo = new THREE.SphereGeometry(0.15, 10, 8);
  const hotelArchGeo = new THREE.BoxGeometry(0.12, 0.18, 0.04);

  const updateLanguage = (lang: Language) => {
    BOARD_SQUARES.forEach((sq, idx) => {
      const oldTex = tileTextures[idx];
      const nextTex = makeSquareTexture(sq, lang, maxAnisotropy);
      tileTextures[idx] = nextTex;
      tileMaterials[idx].map = nextTex;
      tileMaterials[idx].needsUpdate = true;
      oldTex.dispose();
    });
  };

  const syncProperties = (
    properties: Record<number, PropertyState>,
    players: Player[],
    activeSquareId: number
  ) => {
    const activeTr = getSquare3DTransform(activeSquareId);
    activeTileRing.position.set(activeTr.x, BOARD_TOP_Y + 0.025, activeTr.z);

    for (const sq of BOARD_SQUARES) {
      const prop = properties[sq.id];
      const ownerBar = ownerRingMeshes.get(sq.id);
      const bGroup = buildingGroups.get(sq.id);

      if (ownerBar) {
        if (prop?.ownerId) {
          const owner = players.find((p) => p.id === prop.ownerId);
          if (owner) {
            ownerBar.visible = true;
            (ownerBar.material as THREE.MeshStandardMaterial).color.set(owner.color);
          }
        } else {
          ownerBar.visible = false;
        }
      }

      if (bGroup) {
        const prevCount = bGroup.userData.count ?? 0;
        const count = prop?.buildings ?? 0;
        if (prevCount === count) continue;
        bGroup.userData.count = count;
        while (bGroup.children.length > 0) {
          bGroup.remove(bGroup.children[0]);
        }
        if (count > 0) {
          bGroup.scale.setScalar(0.25);
        }
        if (count > 0 && count < 5) {
          for (let i = 0; i < count; i++) {
            const xOff = -0.34 + i * 0.225;
            const house = new THREE.Mesh(houseGeo, houseWhiteMat);
            house.position.set(xOff, 0.1, -0.58);
            house.castShadow = true;
            const dome = new THREE.Mesh(houseDomeGeo, houseBlueDoorMat);
            dome.position.set(xOff, 0.195, -0.58);
            const door = new THREE.Mesh(houseDoorGeo, houseBlueDoorMat);
            door.position.set(xOff, 0.06, -0.48);
            bGroup.add(house, dome, door);
          }
        } else if (count === 5) {
          const hotel = new THREE.Mesh(hotelGeo, hotelBodyMat);
          hotel.position.set(0, 0.19, -0.58);
          hotel.castShadow = true;
          const dome = new THREE.Mesh(hotelDomeGeo, hotelGoldDomeMat);
          dome.position.set(0, 0.39, -0.58);
          const arch = new THREE.Mesh(hotelArchGeo, hotelGoldDomeMat);
          arch.position.set(0, 0.1, -0.44);
          bGroup.add(hotel, dome, arch);
        }
      }
    }
  };

  const updateEnvironment = (
    elapsed: number,
    weather: ResolvedWeather = 'clear',
    timeOfDay: ResolvedTimeOfDay = 'sunset',
    dt = 0.016,
    quality: GraphicsQuality = 'high'
  ) => {
    const windMul = weather === 'sandstorm' ? 2.4 : weather === 'rain' ? 1.7 : 1.0;

    sailboat1.position.y = boatSpot1.y + Math.sin(elapsed * 1.4 * windMul) * 0.045;
    sailboat1.rotation.z = Math.sin(elapsed * 1.1 * windMul) * 0.045 * windMul;
    sailboat2.position.y = boatSpot2.y + Math.cos(elapsed * 1.3 * windMul) * 0.045;
    sailboat2.rotation.z = Math.cos(elapsed * 1.0 * windMul) * 0.045 * windMul;
    airplaneProp.position.y = 1.35 + Math.sin(elapsed * 2.0) * 0.14;
    airplaneProp.rotation.x = Math.sin(elapsed * 1.2) * 0.04;

    // Gentle active ring pulse, fountain shimmer, prison beacon, and building pop-in
    const pulseScale = 1 + Math.sin(elapsed * 4) * 0.05;
    activeTileRing.scale.set(pulseScale, pulseScale, 1);
    fWater.position.y = BOARD_TOP_Y + 0.25 + Math.sin(elapsed * 3.1) * 0.015;
    prison.sirenMat.emissiveIntensity = 0.45 + Math.abs(Math.sin(elapsed * 4.5)) * 1.1;
    buildingGroups.forEach((bg) => {
      if (bg.scale.x < 1) {
        const nextS = Math.min(1, bg.scale.x + dt * 4.8);
        bg.scale.setScalar(nextS);
      }
    });

    // Update sculpted Sahara desert, palms, Bedouin tents, walking camels, oases & sand wisps
    tunisianEnv.update(elapsed, dt, weather, timeOfDay, quality);

    // Circling oasis birds
    [gull1, gull2].forEach((g, idx) => {
      const a = elapsed * (0.42 + idx * 0.11) + idx * Math.PI;
      const rad = 13.4 + idx * 2.8;
      g.group.position.set(Math.cos(a) * rad, 4.2 + Math.sin(elapsed * 1.5 + idx) * 0.35, Math.sin(a) * rad);
      g.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 7.5 + idx * 1.3) * 0.45;
      g.leftWing.rotation.z = flap;
      g.rightWing.rotation.z = -flap;
    });

    // Night & Sunset glowing lanterns
    const targetLamp = timeOfDay === 'night' ? 1.9 : timeOfDay === 'sunset' ? 1.15 : 0.14;
    nightLampMat.emissiveIntensity += (targetLamp - nightLampMat.emissiveIntensity) * 0.08;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    tileTextures.forEach((t) => t.dispose());
    tileMaterials.forEach((m) => m.dispose());
    nightLampMat.dispose();
    prison.sirenMat.dispose();
    houseGeo.dispose();
    houseDomeGeo.dispose();
    houseDoorGeo.dispose();
    hotelGeo.dispose();
    hotelDomeGeo.dispose();
    hotelArchGeo.dispose();
  };

  return {
    root,
    clickableTiles,
    updateLanguage,
    syncProperties,
    updateEnvironment,
    dispose,
  };
}
