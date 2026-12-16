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
import {
  BOARD_HALF_SPAN,
  BOARD_TOP_Y,
  CORNER_CENTER,
  COURTYARD_HALF_SPAN,
  DICE_ANCHOR_Z,
  getSquare3DTransform,
} from './boardLayout';
import { createTunisianEnvironment3D } from './tunisianEnvironment3d';
import { createCenterPlaza3D } from './centerPlaza3d';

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

  // Tunisian Compass Rose & Radial Zellige Star positioned on the Front Dice Arena!
  const arenaCy = Math.round(((DICE_ANCHOR_Z / (COURTYARD_HALF_SPAN * 2)) + 0.5) * 768);
  ctx.save();
  ctx.translate(384, arenaCy);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(10, -82);
    ctx.lineTo(-10, -82);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 78, 159, 0.2)' : 'rgba(200, 16, 46, 0.18)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 122, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(197, 139, 42, 0.42)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#164E9F';
  ctx.font = '800 44px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.fillText('MONOPOLY', 384, 672);
  ctx.fillStyle = '#C8102E';
  ctx.font = '800 38px "Cinzel", serif';
  ctx.fillText('TUNISIA', 384, 718);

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

function buildSidiBouSaidVillage(nightLampMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, roughness: 0.55 });

  const h1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.65, 1.95), whiteMat);
  h1.position.set(0, 0.825, 0);
  h1.castShadow = true;
  h1.receiveShadow = true;

  // Whitewashed Koubba Dome & Blue Medina Horseshoe Entrance
  const dome1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    whiteMat
  );
  dome1.position.set(0, 1.65, 0);
  const door1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.1), blueMat);
  door1.position.set(0, 0.5, 0.99);
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 14, Math.PI), blueMat);
  archTop.position.set(0, 1.0, 0.99);

  // Mashrabiya Blue Lattice Window & Hanging Brass Fanous Lantern
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.1), blueMat);
  shutter.position.set(-0.74, 1.0, 0.99);
  const lanternBracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.36), goldMat);
  lanternBracket.position.set(0.66, 1.32, 1.12);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.22, 6), nightLampMat);
  lantern.position.set(0.66, 1.15, 1.26);

  // Minaret / Belvedere Tower with Gold Crest
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.95, 1.0), whiteMat);
  tower.position.set(1.52, 1.475, -0.2);
  tower.castShadow = true;
  const blueTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 1.06), blueMat);
  blueTrim.position.set(1.52, 2.72, -0.2);
  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), goldMat);
  spire.position.set(1.52, 3.12, -0.2);

  // Terracotta Bougainvillea Planter beside Door
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.26, 8), terracottaMat);
  pot.position.set(-0.62, 0.13, 1.18);
  const vine = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), blossomMat);
  vine.position.set(-0.62, 0.36, 1.18);

  g.add(h1, dome1, door1, archTop, shutter, lanternBracket, lantern, tower, blueTrim, spire, pot, vine);
  return g;
}

function buildElJemAmphitheatre(nightLampMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.85 });
  const darkArchMat = new THREE.MeshStandardMaterial({ color: 0x57432a, roughness: 0.9 });

  const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.52, 1.38, 22, 1, true), stoneMat);
  outerRing.position.y = 0.69;
  outerRing.castShadow = true;
  outerRing.receiveShadow = true;
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.18, 22), stoneMat);
  innerFloor.position.y = 0.09;
  const upperTier = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 8, 22), stoneMat);
  upperTier.rotation.x = Math.PI / 2;
  upperTier.position.y = 1.38;

  g.add(outerRing, innerFloor, upperTier);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.66, 0.14), darkArchMat);
    arch.position.set(Math.cos(a) * 2.42, 0.6, Math.sin(a) * 2.42);
    arch.rotation.y = -a + Math.PI / 2;
    g.add(arch);

    if (i % 2 === 0) {
      const torch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), nightLampMat);
      torch.position.set(Math.cos(a) * 2.38, 1.08, Math.sin(a) * 2.38);
      g.add(torch);
    }
  }
  return g;
}

function buildKairouanGate(nightLampMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe2c799, roughness: 0.82 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const archMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.75, 1.25), sandMat);
  base.position.y = 0.875;
  base.castShadow = true;
  base.receiveShadow = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
  dome.position.y = 1.75;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 8), goldMat);
  spire.position.y = 2.55;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.84, 3.05, 0.84), sandMat);
  tower.position.set(-1.55, 1.525, 0);
  tower.castShadow = true;
  const minaretCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), domeMat);
  minaretCap.position.set(-1.55, 3.12, 0);
  const gateVoid = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.1, 1.3), archMat);
  gateVoid.position.y = 0.55;

  // Crenellated Ribat battlements & hanging doorway lanterns
  for (let m = -1.2; m <= 1.2; m += 0.6) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), sandMat);
    merlon.position.set(m, 1.85, 0.5);
    g.add(merlon);
  }
  [-0.68, 0.68].forEach((lx) => {
    const lOrb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), nightLampMat);
    lOrb.position.set(lx, 1.15, 0.68);
    g.add(lOrb);
  });

  g.add(base, dome, spire, tower, minaretCap, gateVoid);
  return g;
}

// 3D Tozeur Mud-Brick Geometric Pavilion (قصور توزر والطوب الأجوري)
function buildTozeurBrickPavilion(nightLampMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xc2864f, roughness: 0.88 });
  const trimBrickMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.85 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
  const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 1.8), trimBrickMat);
  podium.position.y = 0.11;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.48, 1.38), brickMat);
  hall.position.y = 0.96;
  hall.castShadow = true;
  hall.receiveShadow = true;

  // Sculpted Tozeur geometric brick relief friezes
  for (let i = -0.9; i <= 0.9; i += 0.45) {
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.08), trimBrickMat);
    frieze.rotation.z = Math.PI / 4;
    frieze.position.set(i, 1.42, 0.72);
    g.add(frieze);
  }

  const arch = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.92, 1.42), archMat);
  arch.position.y = 0.66;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
  dome.position.y = 1.7;

  [-0.98, 0.98].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 6), trimBrickMat);
    post.position.set(lx, 0.52, 0.82);
    const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.2, 6), nightLampMat);
    orb.position.set(lx, 0.92, 0.82);
    g.add(post, orb);
  });

  g.add(podium, hall, arch, dome);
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

  // 2. Bigger Monopoly Board Base Plinth + Stepped Gold/Zellige Outer Frame
  const plinthSpan = BOARD_HALF_SPAN * 2 + 0.86; // ~18.4
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x164e9f,
    roughness: 0.36,
    metalness: 0.18,
  });
  const plinthGeo = new THREE.BoxGeometry(plinthSpan, 0.48, plinthSpan);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);
  disposables.push(plinthGeo, plinthMat);

  const rimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.24,
    metalness: 0.86,
  });
  const rimTrimGeo = new THREE.BoxGeometry(plinthSpan + 0.34, 0.14, plinthSpan + 0.34);
  const rimTrim = new THREE.Mesh(rimTrimGeo, rimGoldMat);
  rimTrim.position.y = -0.14;
  rimTrim.receiveShadow = true;
  root.add(rimTrim);
  disposables.push(rimTrimGeo, rimGoldMat);

  // Enlarged Polished Center Courtyard Floor (catches Manqala fire & moonlit shadows/reflections)
  const centerTex = makeCenterMosaicTexture(maxAnisotropy);
  const centerMat = new THREE.MeshStandardMaterial({
    map: centerTex,
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 1.25,
  });
  const centerGeo = new THREE.PlaneGeometry(COURTYARD_HALF_SPAN * 2, COURTYARD_HALF_SPAN * 2);
  const centerFloor = new THREE.Mesh(centerGeo, centerMat);
  centerFloor.rotation.x = -Math.PI / 2;
  centerFloor.position.y = BOARD_TOP_Y - 0.005;
  centerFloor.receiveShadow = true;
  root.add(centerFloor);
  disposables.push(centerTex, centerMat, centerGeo);

  // Grand Tunisian Center Plaza: Traditional Manqala + Flames + Lanterns + Carpets + Fountain + Flag + 3 Heroes
  const centerPlaza = createCenterPlaza3D(maxAnisotropy);
  root.add(centerPlaza.group);
  disposables.push(centerPlaza);

  // 3. 40 Interactive Board Squares
  const clickableTiles: THREE.Mesh[] = [];
  const tileTextures: THREE.CanvasTexture[] = [];
  const tileMaterials: THREE.MeshStandardMaterial[] = [];
  const ownerRingMeshes: Map<number, THREE.Mesh> = new Map();
  const buildingGroups: Map<number, THREE.Group> = new Map();

  const highlightGeo = new THREE.RingGeometry(0.66, 0.78, 24);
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
      roughness: 0.54,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    tileMaterials.push(mat);

    const planeW = tr.side === 'left' || tr.side === 'right' ? tr.depth : tr.width;
    const planeH = tr.side === 'left' || tr.side === 'right' ? tr.width : tr.depth;
    const geo = new THREE.PlaneGeometry(planeW - 0.05, planeH - 0.05);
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
      const ringGeo = new THREE.BoxGeometry(planeW - 0.18, 0.05, 0.15);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const ownerBar = new THREE.Mesh(ringGeo, ringMat);
      ownerBar.position.set(
        tr.x + (tr.side === 'left' ? -0.78 : tr.side === 'right' ? 0.78 : 0),
        BOARD_TOP_Y + 0.024,
        tr.z + (tr.side === 'bottom' ? 0.78 : tr.side === 'top' ? -0.78 : 0)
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
  prison.group.position.set(-CORNER_CENTER, BOARD_TOP_Y, CORNER_CENTER);
  prison.group.rotation.y = Math.PI / 4;
  prison.group.scale.setScalar(1.18);
  root.add(prison.group);

  const goArch = buildGoArchway();
  goArch.position.set(CORNER_CENTER, BOARD_TOP_Y, CORNER_CENTER);
  goArch.rotation.y = -Math.PI / 4;
  goArch.scale.setScalar(1.22);
  root.add(goArch);

  const nightLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xff8c1a,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  // 5. 3D Central Bank of Tunisia near GO (Square 0)
  const bank = buildCentralBank();
  bank.position.set(11.1, -0.14, 10.6);
  bank.rotation.y = -Math.PI / 4;
  root.add(bank);

  // 6. 3D Living Transport Props (Animated TGM Train, Moving Yellow Taxi, Airplane & Medina Pedestrians)
  const trainProp = buildTrainProp();
  trainProp.position.set(0, -0.14, 10.7);
  root.add(trainProp);

  // TGM rail sleepers along south corridor
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.45 });
  const railGeo = new THREE.BoxGeometry(15.5, 0.04, 0.07);
  const railFront = new THREE.Mesh(railGeo, railMat);
  railFront.position.set(0, -0.12, 10.92);
  const railBack = new THREE.Mesh(railGeo, railMat);
  railBack.position.set(0, -0.12, 10.48);
  root.add(railFront, railBack);
  disposables.push(railMat, railGeo);

  const taxiProp = buildTunisianTaxi();
  taxiProp.position.set(-9.75, -0.14, 0);
  root.add(taxiProp);

  // Strolling Medina & Coastal Pedestrians around the outer walkways
  const pedGeoBody = new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8);
  const pedGeoHead = new THREE.SphereGeometry(0.095, 8, 8);
  const pedHeadMat = new THREE.MeshStandardMaterial({ color: 0xe5b185, roughness: 0.65 });
  const pedConfigs = [
    { color: 0x164e9f, baseX: 10.5, baseZ: 2.0, axis: 'z' as const, phase: 0 },
    { color: 0xc8102e, baseX: 10.8, baseZ: 5.2, axis: 'z' as const, phase: 2.1 },
    { color: 0x0f766e, baseX: -2.5, baseZ: -10.5, axis: 'x' as const, phase: 4.0 },
  ];
  const pedestrians = pedConfigs.map((cfg) => {
    const grp = new THREE.Group();
    const robe = new THREE.Mesh(pedGeoBody, new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.72 }));
    robe.position.y = 0.17;
    robe.castShadow = true;
    const pHead = new THREE.Mesh(pedGeoHead, pedHeadMat);
    pHead.position.y = 0.42;
    grp.add(robe, pHead);
    grp.position.set(cfg.baseX, -0.14, cfg.baseZ);
    root.add(grp);
    return { grp, ...cfg };
  });
  disposables.push(pedGeoBody, pedGeoHead, pedHeadMat);

  const airplaneProp = buildAirplaneProp();
  airplaneProp.position.set(0, 1.55, -10.85);
  airplaneProp.rotation.z = 0.08;
  root.add(airplaneProp);

  // 7. Iconic Tunisian Landmarks Surrounding the Bigger Board
  const sidiBou = buildSidiBouSaidVillage(nightLampMat);
  sidiBou.position.set(11.6, -0.14, 4.3);
  sidiBou.rotation.y = -Math.PI * 0.65;
  root.add(sidiBou);

  const elJem = buildElJemAmphitheatre(nightLampMat);
  elJem.position.set(-12.3, -0.14, 5.4);
  root.add(elJem);

  const kairouan = buildKairouanGate(nightLampMat);
  kairouan.position.set(-5.3, -0.14, -12.0);
  root.add(kairouan);

  const darTozeur = buildTozeurBrickPavilion(nightLampMat);
  darTozeur.position.set(6.4, -0.14, -12.0);
  darTozeur.rotation.y = -0.15;
  root.add(darTozeur);

  // Traditional Tunisian Felucca Sailboats floating on the turquoise Oasis Lagoons
  const boatSpot1 = tunisianEnv.oasisBoatSpots[0];
  const boatSpot2 = tunisianEnv.oasisBoatSpots[1];
  const sailboat1 = buildSailboat();
  sailboat1.scale.setScalar(0.8);
  sailboat1.position.set(boatSpot1.x, boatSpot1.y, boatSpot1.z);
  const sailboat2 = buildSailboat();
  sailboat2.scale.setScalar(0.75);
  sailboat2.position.set(boatSpot2.x, boatSpot2.y, boatSpot2.z);
  sailboat2.rotation.y = 0.85;
  root.add(sailboat1, sailboat2);

  // Circling Desert & Oasis Birds
  const gull1 = buildSeagull();
  const gull2 = buildSeagull();
  root.add(gull1.group, gull2.group);

  // Traditional Standing Brass Tunisian Lanterns framing the Board Perimeter
  const lanternFrameMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3, metalness: 0.85 });
  const lanternPostGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.35, 8);
  const lanternCageGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.36, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.22, 0.24, 6);
  const boardPerimeterLanterns: [number, number][] = [
    [9.45, 9.45],
    [-9.45, 9.45],
    [-9.45, -9.45],
    [9.45, -9.45],
    [0, -9.55],
    [9.55, 0],
    [-9.55, 0],
    [4.4, 9.55],
  ];
  boardPerimeterLanterns.forEach(([lx, lz]) => {
    const post = new THREE.Mesh(lanternPostGeo, lanternFrameMat);
    post.position.set(lx, 0.54, lz);
    post.castShadow = true;
    const cage = new THREE.Mesh(lanternCageGeo, nightLampMat);
    cage.position.set(lx, 1.36, lz);
    const cap = new THREE.Mesh(lanternCapGeo, lanternFrameMat);
    cap.position.set(lx, 1.66, lz);
    root.add(post, cage, cap);
  });
  disposables.push(lanternFrameMat, lanternPostGeo, lanternCageGeo, lanternCapGeo);

  // 8. Authentic Miniature Tunisian Houses, Riad Hotels & Business Accents
  const houseWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const houseBlueDoorMat = new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.45 });
  const hotelBodyMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45 });
  const hotelGoldDomeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.8 });
  const resortPoolMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.35 });
  const cafeParasolMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
  const artisanTerraMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 });

  const houseGeo = new THREE.BoxGeometry(0.19, 0.19, 0.19);
  const houseDomeGeo = new THREE.SphereGeometry(0.095, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const houseDoorGeo = new THREE.BoxGeometry(0.06, 0.11, 0.03);
  const hotelGeo = new THREE.BoxGeometry(0.4, 0.36, 0.26);
  const hotelDomeGeo = new THREE.SphereGeometry(0.15, 10, 8);
  const hotelArchGeo = new THREE.BoxGeometry(0.12, 0.18, 0.04);
  const parasolGeo = new THREE.ConeGeometry(0.16, 0.1, 8);
  const poolGeo = new THREE.BoxGeometry(0.32, 0.04, 0.2);

  disposables.push(
    resortPoolMat,
    cafeParasolMat,
    artisanTerraMat,
    parasolGeo,
    poolGeo
  );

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
        const count = prop?.buildings ?? 0;
        const biz = prop?.businessType ?? 'standard';
        const stateKey = `${count}_${biz}`;
        if (bGroup.userData.stateKey === stateKey) continue;
        bGroup.userData.stateKey = stateKey;
        while (bGroup.children.length > 0) {
          bGroup.remove(bGroup.children[0]);
        }
        if (count > 0 || biz !== 'standard') {
          bGroup.scale.setScalar(0.25);
        }
        if (count > 0 && count < 5) {
          for (let i = 0; i < count; i++) {
            const xOff = -0.42 + i * 0.28;
            const house = new THREE.Mesh(houseGeo, houseWhiteMat);
            house.scale.setScalar(1.18);
            house.position.set(xOff, 0.12, -0.74);
            house.castShadow = true;
            const dome = new THREE.Mesh(houseDomeGeo, houseBlueDoorMat);
            dome.scale.setScalar(1.18);
            dome.position.set(xOff, 0.23, -0.74);
            const door = new THREE.Mesh(houseDoorGeo, houseBlueDoorMat);
            door.scale.setScalar(1.18);
            door.position.set(xOff, 0.07, -0.62);
            bGroup.add(house, dome, door);
          }
        } else if (count === 5) {
          const hotel = new THREE.Mesh(hotelGeo, hotelBodyMat);
          hotel.scale.setScalar(1.2);
          hotel.position.set(0, 0.22, -0.74);
          hotel.castShadow = true;
          const dome = new THREE.Mesh(hotelDomeGeo, hotelGoldDomeMat);
          dome.scale.setScalar(1.2);
          dome.position.set(0, 0.45, -0.74);
          const arch = new THREE.Mesh(hotelArchGeo, hotelGoldDomeMat);
          arch.scale.setScalar(1.2);
          arch.position.set(0, 0.12, -0.58);
          bGroup.add(hotel, dome, arch);
        }

        // Tunisian Business Specialization Visual Accent
        if (biz === 'cafe') {
          const parasol = new THREE.Mesh(parasolGeo, cafeParasolMat);
          parasol.position.set(0.46, 0.22, -0.52);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), hotelGoldDomeMat);
          pole.position.set(0.46, 0.11, -0.52);
          bGroup.add(parasol, pole);
        } else if (biz === 'restaurant') {
          const awning = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.18), hotelBodyMat);
          awning.position.set(0.44, 0.24, -0.52);
          const sign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.04), hotelGoldDomeMat);
          sign.position.set(0.44, 0.34, -0.52);
          bGroup.add(awning, sign);
        } else if (biz === 'artisan') {
          const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), artisanTerraMat);
          arch.position.set(0.46, 0.12, -0.52);
          const pot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), hotelGoldDomeMat);
          pot.position.set(0.46, 0.28, -0.52);
          bGroup.add(arch, pot);
        } else if (biz === 'resort') {
          const pool = new THREE.Mesh(poolGeo, resortPoolMat);
          pool.position.set(0.42, 0.025, -0.5);
          bGroup.add(pool);
        }
      }
    }
  };

  const updateEnvironment = (
    elapsed: number,
    weather: ResolvedWeather = 'clear',
    timeOfDay: ResolvedTimeOfDay = 'night',
    dt = 0.016,
    quality: GraphicsQuality = 'high'
  ) => {
    const windMul = weather === 'sandstorm' ? 2.4 : weather === 'rain' ? 1.7 : 1.0;

    sailboat1.position.y = boatSpot1.y + Math.sin(elapsed * 1.4 * windMul) * 0.045;
    sailboat1.rotation.z = Math.sin(elapsed * 1.1 * windMul) * 0.045 * windMul;
    sailboat2.position.y = boatSpot2.y + Math.cos(elapsed * 1.3 * windMul) * 0.045;
    sailboat2.rotation.z = Math.cos(elapsed * 1.0 * windMul) * 0.045 * windMul;
    airplaneProp.position.y = 1.55 + Math.sin(elapsed * 2.0) * 0.14;
    airplaneProp.rotation.x = Math.sin(elapsed * 1.2) * 0.04;

    // Living Tunisian Taxi patrolling perimeter road loop around the board
    const loopR = 9.75;
    const tCycle = (elapsed * 0.14) % 4;
    if (tCycle < 1) {
      taxiProp.position.set(-loopR + tCycle * loopR * 2, -0.14, loopR);
      taxiProp.rotation.y = Math.PI / 2;
    } else if (tCycle < 2) {
      taxiProp.position.set(loopR, -0.14, loopR - (tCycle - 1) * loopR * 2);
      taxiProp.rotation.y = Math.PI;
    } else if (tCycle < 3) {
      taxiProp.position.set(loopR - (tCycle - 2) * loopR * 2, -0.14, -loopR);
      taxiProp.rotation.y = -Math.PI / 2;
    } else {
      taxiProp.position.set(-loopR, -0.14, -loopR + (tCycle - 3) * loopR * 2);
      taxiProp.rotation.y = 0;
    }

    // Living TGM Coastal Train gliding along south rail
    trainProp.position.x = Math.sin(elapsed * 0.35) * 6.4;

    // Living Medina & Sidi Bou Said pedestrians strolling
    pedestrians.forEach((ped) => {
      const sway = Math.sin(elapsed * 0.75 + ped.phase);
      const bob = Math.abs(Math.sin(elapsed * 5.2 + ped.phase)) * 0.04;
      if (ped.axis === 'z') {
        ped.grp.position.set(ped.baseX, -0.14 + bob, ped.baseZ + sway * 1.8);
        ped.grp.rotation.y = Math.cos(elapsed * 0.75 + ped.phase) >= 0 ? 0 : Math.PI;
      } else {
        ped.grp.position.set(ped.baseX + sway * 2.1, -0.14 + bob, ped.baseZ);
        ped.grp.rotation.y = Math.cos(elapsed * 0.75 + ped.phase) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    });

    // Gentle active ring pulse, prison beacon, and building pop-in
    const pulseScale = 1 + Math.sin(elapsed * 4) * 0.05;
    activeTileRing.scale.set(pulseScale, pulseScale, 1);
    prison.sirenMat.emissiveIntensity = 0.45 + Math.abs(Math.sin(elapsed * 4.5)) * 1.1;
    buildingGroups.forEach((bg) => {
      if (bg.scale.x < 1) {
        const nextS = Math.min(1, bg.scale.x + dt * 4.8);
        bg.scale.setScalar(nextS);
      }
    });

    // Update sculpted Sahara desert, palms, Bedouin tents, walking camels, oases & sand wisps
    tunisianEnv.update(elapsed, dt, weather, timeOfDay, quality);
    centerPlaza.update(elapsed, dt, weather, timeOfDay, quality);

    // Circling oasis birds
    [gull1, gull2].forEach((g, idx) => {
      const a = elapsed * (0.42 + idx * 0.11) + idx * Math.PI;
      const rad = 16.5 + idx * 3.0;
      g.group.position.set(Math.cos(a) * rad, 4.6 + Math.sin(elapsed * 1.5 + idx) * 0.35, Math.sin(a) * rad);
      g.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 7.5 + idx * 1.3) * 0.45;
      g.leftWing.rotation.z = flap;
      g.rightWing.rotation.z = -flap;
    });

    // Night & Sunset warm flickering Tunisian lanterns
    const flicker = 0.92 + Math.sin(elapsed * 7.4) * 0.06 + Math.cos(elapsed * 11.3) * 0.04;
    const targetLamp =
      (timeOfDay === 'night' ? 2.45 : timeOfDay === 'sunset' ? 1.45 : 0.18) * flicker;
    nightLampMat.emissiveIntensity += (targetLamp - nightLampMat.emissiveIntensity) * 0.15;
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
