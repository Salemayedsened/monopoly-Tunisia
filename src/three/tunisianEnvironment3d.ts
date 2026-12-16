import * as THREE from 'three';
import { GraphicsQuality, ResolvedTimeOfDay, ResolvedWeather } from '../types/game';

export interface TunisianEnvironmentController {
  group: THREE.Group;
  oasisBoatSpots: { x: number; y: number; z: number }[];
  getGroundY: (x: number, z: number) => number;
  update: (
    elapsed: number,
    dt: number,
    weather: ResolvedWeather,
    timeOfDay: ResolvedTimeOfDay,
    quality: GraphicsQuality
  ) => void;
  dispose: () => void;
}

const OASIS_POOLS = [
  { x: 18.2, z: -12.6, rx: 4.4, rz: 3.4, rot: 0.32, depth: 0.5 },
  { x: -18.5, z: -11.8, rx: 3.9, rz: 3.1, rot: -0.28, depth: 0.46 },
  { x: -17.6, z: 13.8, rx: 3.7, rz: 2.9, rot: 0.45, depth: 0.44 },
];

export function getDesertGroundY(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const plateauY = -0.21;

  // Keep the expanded ceremonial carpet & board terrace level
  const blend = THREE.MathUtils.smoothstep(r, 13.4, 21.8);

  // Sweeping barchan Sahara sand dunes outside the board
  const ridge1 = Math.sin(x * 0.13 + z * 0.075) * 1.25;
  const ridge2 = Math.cos(z * 0.145 - x * 0.085) * 1.05;
  const wave3 = Math.sin((x + z) * 0.22) * 0.45;
  const outerLift = THREE.MathUtils.smoothstep(r, 26, 52) * 2.35;
  let y = plateauY + blend * (0.58 + ridge1 + ridge2 + wave3 + outerLift);

  // Smoothly carve oasis basins for turquoise desert lagoons
  for (const pool of OASIS_POOLS) {
    const dx = x - pool.x;
    const dz = z - pool.z;
    const c = Math.cos(-pool.rot);
    const s = Math.sin(-pool.rot);
    const lx = (dx * c - dz * s) / pool.rx;
    const lz = (dx * s + dz * c) / pool.rz;
    const distSq = lx * lx + lz * lz;
    if (distSq < 2.4) {
      const basin = Math.exp(-distSq * 1.75);
      const targetBedY = plateauY - pool.depth;
      y = THREE.MathUtils.lerp(y, targetBedY, Math.min(1, basin * 1.15));
    }
  }

  return y;
}

function makeGoldenSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#e6ae56');
  grad.addColorStop(0.5, '#dc9b42');
  grad.addColorStop(1, '#ecc174');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Wind-blown sand ripple bands
  for (let y = 0; y < 512; y += 8) {
    const wave = Math.sin((y / 512) * Math.PI * 12) * 0.5 + 0.5;
    ctx.strokeStyle = `rgba(255, 237, 194, ${0.08 + wave * 0.14})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + Math.sin((x / 512) * Math.PI * 4 + y * 0.05) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();

    ctx.strokeStyle = `rgba(146, 64, 14, ${0.06 + (1 - wave) * 0.08})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + 3 + Math.sin((x / 512) * Math.PI * 4 + y * 0.05) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 3200; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 197 + Math.floor(i / 7) * 31) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,248,220,0.16)' : 'rgba(120,53,15,0.1)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeTunisianCarpetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Rich crimson Kairouan / Mergoum wool field
  ctx.fillStyle = '#8f1d22';
  ctx.fillRect(0, 0, 1024, 1024);

  // Woven textile warp/weft grain
  for (let i = 0; i < 1024; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(255,235,195,0.045)' : 'rgba(25,10,8,0.06)';
    ctx.fillRect(0, i, 1024, 2);
    ctx.fillRect(i, 0, 2, 1024);
  }

  // Outer indigo border frame
  ctx.strokeStyle = '#17366e';
  ctx.lineWidth = 76;
  ctx.strokeRect(42, 42, 940, 940);

  // Cream & saffron double inner bands
  ctx.strokeStyle = '#f6e7c1';
  ctx.lineWidth = 14;
  ctx.strokeRect(92, 92, 840, 840);
  ctx.strokeStyle = '#d9821e';
  ctx.lineWidth = 18;
  ctx.strokeRect(118, 118, 788, 788);
  ctx.strokeStyle = '#0f5c57';
  ctx.lineWidth = 10;
  ctx.strokeRect(142, 142, 740, 740);

  // Geometric Berber zigzag chevrons along outer border
  ctx.fillStyle = '#f3d078';
  for (let p = 52; p < 972; p += 40) {
    // Top & bottom triangles
    [
      [p, 26, 20, 34],
      [p, 998, 20, -34],
    ].forEach(([tx, ty, w, h]) => {
      ctx.beginPath();
      ctx.moveTo(tx - w, ty);
      ctx.lineTo(tx, ty + h);
      ctx.lineTo(tx + w, ty);
      ctx.closePath();
      ctx.fill();
    });
    // Left & right triangles
    [
      [26, p, 34, 20],
      [998, p, -34, 20],
    ].forEach(([tx, ty, w, h]) => {
      ctx.beginPath();
      ctx.moveTo(tx, ty - h);
      ctx.lineTo(tx + w, ty);
      ctx.lineTo(tx, ty + h);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Helper to draw authentic Tunisian stepped diamond lozenge
  const drawLozenge = (cx: number, cy: number, r: number, outer: string, mid: string, core: string) => {
    const drawDiamond = (rad: number, color: string) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx + rad, cy);
      ctx.lineTo(cx, cy + rad);
      ctx.lineTo(cx - rad, cy);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    drawDiamond(r, outer);
    drawDiamond(r * 0.72, mid);
    drawDiamond(r * 0.44, core);
    drawDiamond(r * 0.2, '#8f1d22');
  };

  // Large central ceremonial medallion
  drawLozenge(512, 512, 275, '#f6e7c1', '#17366e', '#e59a24');

  // Four corner diamond medallions & side Berber stars visible outside the board footprint!
  const sideCenters = [
    [220, 220],
    [804, 220],
    [220, 804],
    [804, 804],
    [512, 195],
    [512, 829],
    [195, 512],
    [829, 512],
  ];
  sideCenters.forEach(([lx, ly]) => {
    drawLozenge(lx, ly, 58, '#f6e7c1', '#0f5c57', '#e59a24');
  });

  // Fine stepped lattice lines along outer exposed ring
  ctx.strokeStyle = 'rgba(246, 231, 193, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(166, 166, 692, 692);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeBedouinTentFabricTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const stripes: [number, string][] = [
    [56, '#231915'],
    [22, '#9f2320'],
    [14, '#f3e3c3'],
    [20, '#d28624'],
    [48, '#2b201b'],
    [16, '#f3e3c3'],
    [24, '#9f2320'],
    [56, '#1f1713'],
  ];

  let y = 0;
  let idx = 0;
  while (y < 512) {
    const [h, col] = stripes[idx % stripes.length];
    ctx.fillStyle = col;
    ctx.fillRect(0, y, 512, h);
    if (col === '#f3e3c3' || col === '#d28624') {
      ctx.fillStyle = '#5c1d18';
      for (let x = 8; x < 512; x += 24) {
        ctx.fillRect(x, y + h * 0.35, 10, h * 0.3);
      }
    }
    y += h;
    idx++;
  }

  // Coarse camel-hair weave grain
  for (let i = 0; i < 512; i += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(i, 0, 1, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface AnimatedPalm {
  group: THREE.Group;
  phase: number;
  baseRotZ: number;
  baseRotX: number;
}

interface AnimatedCamel {
  group: THREE.Group;
  neckPivot: THREE.Group;
  legs: THREE.Group[];
  tailPivot: THREE.Group;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
}

export function createTunisianEnvironment3D(maxAnisotropy: number): TunisianEnvironmentController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // 1. Sculpted Golden Sahara Terrain
  const sandTex = makeGoldenSandTexture(maxAnisotropy);
  const terrainGeo = new THREE.PlaneGeometry(210, 210, 100, 100);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const colLow = new THREE.Color('#c77b2e');
  const colHigh = new THREE.Color('#f7d086');
  const colOasis = new THREE.Color('#9c7b46');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getDesertGroundY(x, z);
    posAttr.setY(i, y);

    const hT = THREE.MathUtils.clamp((y + 0.35) / 2.8, 0, 1);
    tmpCol.copy(colLow).lerp(colHigh, hT);
    if (y < -0.32) {
      tmpCol.lerp(colOasis, 0.72);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: sandTex,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(sandTex, terrainGeo, terrainMat);

  // 2. Ceremonial Ornate Tunisian Carpet (زربية تونسية / Mergoum) beneath the bigger Board!
  const carpetTex = makeTunisianCarpetTexture(maxAnisotropy);
  const carpetMat = new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.86,
    metalness: 0.03,
  });
  const carpetGeo = new THREE.BoxGeometry(24.2, 0.08, 24.2);
  const mainCarpet = new THREE.Mesh(carpetGeo, carpetMat);
  mainCarpet.position.set(0, -0.175, 0);
  mainCarpet.receiveShadow = true;
  mainCarpet.castShadow = true;
  group.add(mainCarpet);
  disposables.push(carpetTex, carpetGeo, carpetMat);

  // Braided wool tassels on East & West edges of the grand Tunisian carpet (InstancedMesh = 1 draw call)
  const fringeGeo = new THREE.BoxGeometry(0.48, 0.025, 0.14);
  const fringeMat = new THREE.MeshStandardMaterial({ color: 0xf7edd2, roughness: 0.9 });
  const fringePerSide = 54;
  const fringeInst = new THREE.InstancedMesh(fringeGeo, fringeMat, fringePerSide * 2);
  const dummy = new THREE.Object3D();
  let fIdx = 0;
  for (let i = 0; i < fringePerSide; i++) {
    const zPos = -11.75 + (i / (fringePerSide - 1)) * 23.5;
    [-12.32, 12.32].forEach((xSide) => {
      dummy.position.set(xSide, -0.195, zPos);
      dummy.rotation.set(0, (i % 2 === 0 ? 1 : -1) * 0.05, 0);
      dummy.updateMatrix();
      fringeInst.setMatrixAt(fIdx++, dummy.matrix);
    });
  }
  fringeInst.instanceMatrix.needsUpdate = true;
  fringeInst.computeBoundingSphere();
  group.add(fringeInst);
  disposables.push(fringeGeo, fringeMat);

  // 3. Shimmering Reflective Turquoise Desert Oasis Lagoons
  const oasisMeshes: THREE.Mesh[] = [];
  const waterGeo = new THREE.CircleGeometry(1, 32);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
    roughness: 0.06,
    metalness: 0.45,
    envMapIntensity: 1.55,
    transparent: true,
    opacity: 0.92,
  });
  const shoreFoamMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    roughness: 0.4,
    transparent: true,
    opacity: 0.48,
  });
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a6b42, roughness: 0.9 });
  const reedGeo = new THREE.ConeGeometry(0.06, 0.72, 4);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.8 });

  const rockTransforms: { pos: THREE.Vector3; scale: THREE.Vector3; rot: THREE.Euler }[] = [];
  const reedTransforms: { pos: THREE.Vector3; scale: number; rot: THREE.Euler }[] = [];

  OASIS_POOLS.forEach((pool, pIdx) => {
    const waterY = -0.34;
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.rotation.z = pool.rot;
    water.scale.set(pool.rx, pool.rz, 1);
    water.position.set(pool.x, waterY, pool.z);
    water.receiveShadow = true;
    oasisMeshes.push(water);
    group.add(water);

    const foam = new THREE.Mesh(waterGeo, shoreFoamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = pool.rot;
    foam.scale.set(pool.rx * 1.07, pool.rz * 1.07, 1);
    foam.position.set(pool.x, waterY - 0.015, pool.z);
    group.add(foam);

    // Rocks & desert reeds around oasis shore
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + pIdx * 0.4;
      const cosR = Math.cos(pool.rot);
      const sinR = Math.sin(pool.rot);
      const lx = Math.cos(a) * (pool.rx * 0.96);
      const lz = Math.sin(a) * (pool.rz * 0.96);
      const wx = pool.x + lx * cosR - lz * sinR;
      const wz = pool.z + lx * sinR + lz * cosR;
      const wy = getDesertGroundY(wx, wz);

      if (i % 2 === 0) {
        rockTransforms.push({
          pos: new THREE.Vector3(wx, wy + 0.06, wz),
          scale: new THREE.Vector3(0.7 + (i % 3) * 0.35, 0.55 + (i % 2) * 0.25, 0.8 + (i % 3) * 0.25),
          rot: new THREE.Euler(i * 0.5, a, i * 0.3),
        });
      } else {
        for (let t = 0; t < 2; t++) {
          reedTransforms.push({
            pos: new THREE.Vector3(wx + (t - 0.5) * 0.22, wy + 0.25, wz + (t - 0.5) * 0.18),
            scale: 0.75 + ((i + t) % 3) * 0.25,
            rot: new THREE.Euler((t - 0.5) * 0.2, a, (i % 2 === 0 ? 1 : -1) * 0.18),
          });
        }
      }
    }
  });

  if (rockTransforms.length > 0) {
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockTransforms.length);
    rockTransforms.forEach((rt, idx) => {
      dummy.position.copy(rt.pos);
      dummy.scale.copy(rt.scale);
      dummy.rotation.copy(rt.rot);
      dummy.updateMatrix();
      rockInst.setMatrixAt(idx, dummy.matrix);
    });
    rockInst.instanceMatrix.needsUpdate = true;
    rockInst.computeBoundingSphere();
    rockInst.receiveShadow = true;
    group.add(rockInst);
  }

  if (reedTransforms.length > 0) {
    const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedTransforms.length);
    reedTransforms.forEach((rt, idx) => {
      dummy.position.copy(rt.pos);
      dummy.scale.setScalar(rt.scale);
      dummy.rotation.copy(rt.rot);
      dummy.updateMatrix();
      reedInst.setMatrixAt(idx, dummy.matrix);
    });
    reedInst.instanceMatrix.needsUpdate = true;
    reedInst.computeBoundingSphere();
    group.add(reedInst);
  }
  disposables.push(waterGeo, waterMat, shoreFoamMat, rockGeo, rockMat, reedGeo, reedMat);

  // 4. Lush Curved Date Palm Groves (shared geometries/materials for crisp mobile speed!)
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, side: THREE.DoubleSide });
  const datesMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
  const trunkSegGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.78, 7);
  const frondGeo = new THREE.ConeGeometry(0.24, 1.75, 4);
  const datesGeo = new THREE.SphereGeometry(0.14, 7, 6);
  disposables.push(palmTrunkMat, palmFrondMat, datesMat, trunkSegGeo, frondGeo, datesGeo);

  const animatedPalms: AnimatedPalm[] = [];
  const spawnPalm = (x: number, z: number, scale: number, leanYaw: number) => {
    const g = new THREE.Group();
    const y = getDesertGroundY(x, z);
    g.position.set(x, y - 0.04, z);

    // 4-segment slightly curved trunk
    let curY = 0.35;
    let curX = 0;
    for (let s = 0; s < 4; s++) {
      const seg = new THREE.Mesh(trunkSegGeo, palmTrunkMat);
      const t = s / 3;
      seg.position.set(curX, curY, 0);
      seg.rotation.z = -0.05 - t * 0.12;
      seg.scale.setScalar(1 - t * 0.24);
      seg.castShadow = true;
      g.add(seg);
      curY += 0.68;
      curX += 0.08 + t * 0.08;
    }

    // Golden date clusters
    for (let d = 0; d < 3; d++) {
      const da = (d / 3) * Math.PI * 2;
      const dates = new THREE.Mesh(datesGeo, datesMat);
      dates.position.set(curX + Math.cos(da) * 0.18, curY - 0.22, Math.sin(da) * 0.18);
      dates.scale.set(0.9, 1.35, 0.9);
      g.add(dates);
    }

    // 8 arching fronds
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, palmFrondMat);
      const dist = f % 2 === 0 ? 0.62 : 0.48;
      frond.position.set(curX + Math.cos(fa) * dist, curY - (f % 2 === 0 ? 0.05 : -0.14), Math.sin(fa) * dist);
      frond.rotation.z = -Math.cos(fa) * (f % 2 === 0 ? 1.24 : 0.92);
      frond.rotation.x = Math.sin(fa) * (f % 2 === 0 ? 1.24 : 0.92);
      frond.scale.set(1.15, 1, 0.45);
      frond.castShadow = true;
      g.add(frond);
    }

    g.rotation.y = leanYaw;
    g.scale.setScalar(scale);
    group.add(g);
    animatedPalms.push({
      group: g,
      phase: x * 0.37 + z * 0.29,
      baseRotZ: g.rotation.z,
      baseRotX: g.rotation.x,
    });
  };

  const palmPlacements: [number, number, number, number][] = [
    // NE Oasis grove
    [14.8, -15.4, 1.08, 0.4],
    [21.4, -15.2, 1.24, 2.2],
    [22.2, -10.2, 0.95, 3.6],
    [13.8, -9.8, 0.9, 1.2],
    // NW Oasis grove
    [-15.0, -15.0, 1.15, 1.9],
    [-21.8, -14.2, 1.02, 4.1],
    [-21.2, -8.8, 0.92, 0.8],
    // SW Oasis grove
    [-14.5, 16.8, 1.1, 2.7],
    [-20.6, 16.2, 1.26, 5.1],
    [-21.0, 11.4, 0.92, 1.4],
    // Perimeter dunes & oasis borders
    [13.8, 14.0, 1.04, 0.6],
    [16.8, 16.6, 0.9, 3.3],
    [-5.8, 13.8, 0.98, 2.0],
    [5.8, -14.0, 0.96, 4.5],
  ];
  palmPlacements.forEach(([px, pz, sc, rot]) => spawnPalm(px, pz, sc, rot));

  // 5. Three Authentic Striped Bedouin Tents (خيام بدوية) with Carpets, Lanterns & Amphorae
  const tentTex = makeBedouinTentFabricTexture(maxAnisotropy);
  const tentMat = new THREE.MeshStandardMaterial({
    map: tentTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.85 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.9 });
  const cushionRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 });
  const cushionGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.85 });
  const tentLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Curved tensile Bedouin roof canopy
  const canopyGeo = new THREE.PlaneGeometry(3.8, 2.9, 12, 10);
  canopyGeo.rotateX(-Math.PI / 2);
  const cPos = canopyGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const cx = cPos.getX(i);
    const cz = cPos.getZ(i);
    const nx = cx / 1.9;
    const nz = cz / 1.45;
    // Two tent ridge peaks with realistic sagging edges & raised front entrance flap
    const ridge = Math.cos(nx * Math.PI * 0.5) * 0.62 + Math.cos(nx * Math.PI * 1.5) * 0.14;
    const slope = (1 - Math.abs(nz)) * 0.85;
    const frontLift = nz > 0.35 ? (nz - 0.35) * 0.55 : 0;
    const sag = -0.14 * (nx * nx + nz * nz);
    cPos.setY(i, 0.72 + ridge * 0.7 + slope * 0.75 + frontLift + sag);
  }
  canopyGeo.computeVertexNormals();

  // LatheGeometry Tunisian ceramic amphora
  const amphoraPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.11, 0.03),
    new THREE.Vector2(0.19, 0.22),
    new THREE.Vector2(0.14, 0.38),
    new THREE.Vector2(0.07, 0.48),
    new THREE.Vector2(0.1, 0.56),
    new THREE.Vector2(0.08, 0.56),
  ];
  const amphoraGeo = new THREE.LatheGeometry(amphoraPts, 12);
  const poleGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.75, 7);
  const cornerPoleGeo = new THREE.CylinderGeometry(0.032, 0.038, 1.05, 6);
  const ropeGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.45, 4);
  const tentRugGeo = new THREE.BoxGeometry(2.7, 0.04, 2.2);
  const cushionGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.13, 10);
  const teaTrayGeo = new THREE.CylinderGeometry(0.26, 0.22, 0.04, 14);
  const teapotGeo = new THREE.SphereGeometry(0.1, 8, 8);
  const lanternBodyGeo = new THREE.CylinderGeometry(0.09, 0.07, 0.24, 6);

  disposables.push(
    tentTex,
    tentMat,
    poleMat,
    ropeMat,
    cushionRedMat,
    cushionGoldMat,
    clayMat,
    brassMat,
    tentLanternMat,
    canopyGeo,
    amphoraGeo,
    poleGeo,
    cornerPoleGeo,
    ropeGeo,
    tentRugGeo,
    cushionGeo,
    teaTrayGeo,
    teapotGeo,
    lanternBodyGeo
  );

  const buildBedouinTent = (x: number, z: number, rotY: number, scale = 1) => {
    const tGroup = new THREE.Group();
    const y = getDesertGroundY(x, z);
    tGroup.position.set(x, y, z);
    tGroup.rotation.y = rotY;
    tGroup.scale.setScalar(scale);

    const canopy = new THREE.Mesh(canopyGeo, tentMat);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    tGroup.add(canopy);

    // Center & corner wooden support poles
    [-0.65, 0.65].forEach((px) => {
      const cPole = new THREE.Mesh(poleGeo, poleMat);
      cPole.position.set(px, 0.86, 0);
      cPole.castShadow = true;
      tGroup.add(cPole);
    });

    [
      [-1.72, -1.25],
      [1.72, -1.25],
      [-1.72, 1.25],
      [1.72, 1.25],
    ].forEach(([cx, cz]) => {
      const cp = new THREE.Mesh(cornerPoleGeo, poleMat);
      cp.position.set(cx, 0.5, cz);
      cp.castShadow = true;
      tGroup.add(cp);

      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.position.set(cx * 1.25, 0.48, cz * 1.25);
      rope.rotation.z = cx > 0 ? -0.62 : 0.62;
      rope.rotation.x = cz > 0 ? 0.45 : -0.45;
      tGroup.add(rope);
    });

    // Ornate Tunisian Mergoum carpet inside & extending outside the tent!
    const rug = new THREE.Mesh(tentRugGeo, carpetMat);
    rug.position.set(0, 0.03, 0.55);
    rug.receiveShadow = true;
    tGroup.add(rug);

    // Cushions & traditional Tunisian mint tea tray
    const c1 = new THREE.Mesh(cushionGeo, cushionRedMat);
    c1.position.set(-0.68, 0.1, 0.45);
    const c2 = new THREE.Mesh(cushionGeo, cushionGoldMat);
    c2.position.set(0.68, 0.1, 0.55);
    const tray = new THREE.Mesh(teaTrayGeo, brassMat);
    tray.position.set(0, 0.1, 0.62);
    const teapot = new THREE.Mesh(teapotGeo, brassMat);
    teapot.position.set(0, 0.21, 0.62);
    tGroup.add(c1, c2, tray, teapot);

    // Glowing Tunisian brass lantern & clay amphora beside entrance
    const lantern = new THREE.Mesh(lanternBodyGeo, tentLanternMat);
    lantern.position.set(1.25, 1.05, 1.08);
    const amphora1 = new THREE.Mesh(amphoraGeo, clayMat);
    amphora1.position.set(-1.35, 0.02, 1.15);
    amphora1.castShadow = true;
    const amphora2 = new THREE.Mesh(amphoraGeo, clayMat);
    amphora2.position.set(-1.02, 0.02, 1.32);
    amphora2.scale.setScalar(0.76);
    amphora2.castShadow = true;
    tGroup.add(lantern, amphora1, amphora2);

    group.add(tGroup);
  };

  buildBedouinTent(18.6, 6.2, -Math.PI * 0.62, 1.12);
  buildBedouinTent(-19.0, 2.8, Math.PI * 0.46, 1.06);
  buildBedouinTent(3.4, 19.2, -Math.PI * 0.92, 1.16);

  // Decorative Woven Tunisian Carpet Lounges along the Terrace Corners
  const sideCarpetGeo = new THREE.BoxGeometry(3.4, 0.045, 2.1);
  disposables.push(sideCarpetGeo);
  [
    [10.6, 10.6, -Math.PI / 4],
    [-10.6, -10.6, -Math.PI / 4],
  ].forEach(([rx, rz, rot]) => {
    const lounge = new THREE.Group();
    const rug = new THREE.Mesh(sideCarpetGeo, carpetMat);
    rug.position.y = 0.025;
    rug.receiveShadow = true;
    const c1 = new THREE.Mesh(cushionGeo, cushionRedMat);
    c1.position.set(-0.9, 0.1, -0.35);
    const c2 = new THREE.Mesh(cushionGeo, cushionGoldMat);
    c2.position.set(0.9, 0.1, 0.35);
    const tray = new THREE.Mesh(teaTrayGeo, brassMat);
    tray.position.set(0, 0.09, 0);
    const teapot = new THREE.Mesh(teapotGeo, brassMat);
    teapot.position.set(0, 0.2, 0);
    const lan = new THREE.Mesh(lanternBodyGeo, tentLanternMat);
    lan.position.set(1.25, 0.16, -0.58);
    lounge.add(rug, c1, c2, tray, teapot, lan);
    lounge.position.set(rx, -0.14, rz);
    lounge.rotation.y = rot;
    group.add(lounge);
  });

  // 6. Berber Desert Arch / Well (بئر الصحراء) & Pottery Cluster
  const wellGroup = new THREE.Group();
  const wellX = -4.6;
  const wellZ = 17.6;
  wellGroup.position.set(wellX, getDesertGroundY(wellX, wellZ), wellZ);
  const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, 0.65, 14, 1, true), rockMat);
  wellRing.position.y = 0.32;
  wellRing.castShadow = true;
  const wellWater = new THREE.Mesh(new THREE.CircleGeometry(0.68, 14), waterMat);
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.28;
  const wellPostL = new THREE.Mesh(cornerPoleGeo, poleMat);
  wellPostL.position.set(-0.72, 0.72, 0);
  const wellPostR = new THREE.Mesh(cornerPoleGeo, poleMat);
  wellPostR.position.set(0.72, 0.72, 0);
  const wellBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), poleMat);
  wellBeam.rotation.z = Math.PI / 2;
  wellBeam.position.set(0, 1.24, 0);
  const wellJar = new THREE.Mesh(amphoraGeo, clayMat);
  wellJar.position.set(1.05, 0, 0.35);
  wellGroup.add(wellRing, wellWater, wellPostL, wellPostR, wellBeam, wellJar);
  group.add(wellGroup);

  // 7. Articulated Walking Camels Caravan (جمال تمشي في الصحراء)
  const camelFurMat = new THREE.MeshStandardMaterial({ color: 0xc98b4b, roughness: 0.86 });
  const camelDarkFurMat = new THREE.MeshStandardMaterial({ color: 0x8a5425, roughness: 0.88 });
  const saddleClothMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.75 });
  const bridleMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });

  const camelBodyGeo = new THREE.CapsuleGeometry(0.24, 0.44, 6, 10);
  const camelHumpGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const camelSaddleGeo = new THREE.BoxGeometry(0.54, 0.14, 0.44);
  const camelNeckLowerGeo = new THREE.CylinderGeometry(0.085, 0.125, 0.42, 8);
  const camelHeadGeo = new THREE.BoxGeometry(0.17, 0.15, 0.3);
  const camelEarGeo = new THREE.ConeGeometry(0.04, 0.09, 5);
  const camelLegGeo = new THREE.CylinderGeometry(0.052, 0.04, 0.56, 7);
  const camelHoofGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.07, 7);
  const camelTailGeo = new THREE.CylinderGeometry(0.02, 0.014, 0.32, 5);

  disposables.push(
    camelFurMat,
    camelDarkFurMat,
    saddleClothMat,
    bridleMat,
    camelBodyGeo,
    camelHumpGeo,
    camelSaddleGeo,
    camelNeckLowerGeo,
    camelHeadGeo,
    camelEarGeo,
    camelLegGeo,
    camelHoofGeo,
    camelTailGeo
  );

  const buildArticulatedCamel = (scale: number): Omit<AnimatedCamel, 'centerX' | 'centerZ' | 'radiusX' | 'radiusZ' | 'speed' | 'phase'> => {
    const g = new THREE.Group();

    const body = new THREE.Mesh(camelBodyGeo, camelFurMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.62;
    body.castShadow = true;

    const hump = new THREE.Mesh(camelHumpGeo, camelFurMat);
    hump.position.set(0, 0.86, -0.02);
    hump.scale.set(0.9, 1.15, 1.1);
    hump.castShadow = true;

    const saddle = new THREE.Mesh(camelSaddleGeo, saddleClothMat);
    saddle.position.set(0, 0.8, 0);
    saddle.castShadow = true;

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.68, 0.32);
    const neck = new THREE.Mesh(camelNeckLowerGeo, camelFurMat);
    neck.position.set(0, 0.18, 0.14);
    neck.rotation.x = 0.55;
    neck.castShadow = true;

    const head = new THREE.Mesh(camelHeadGeo, camelFurMat);
    head.position.set(0, 0.39, 0.34);
    head.castShadow = true;

    const harness = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.05, 0.12), bridleMat);
    harness.position.set(0, 0.39, 0.38);

    const earL = new THREE.Mesh(camelEarGeo, camelDarkFurMat);
    earL.position.set(-0.06, 0.49, 0.25);
    const earR = new THREE.Mesh(camelEarGeo, camelDarkFurMat);
    earR.position.set(0.06, 0.49, 0.25);

    neckPivot.add(neck, head, harness, earL, earR);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.64, -0.4);
    const tail = new THREE.Mesh(camelTailGeo, camelDarkFurMat);
    tail.position.set(0, -0.15, -0.05);
    tail.rotation.x = 0.25;
    tailPivot.add(tail);

    const legs: THREE.Group[] = [];
    const legCoords: [number, number][] = [
      [-0.14, 0.24], // frontLeft
      [0.14, 0.24],  // frontRight
      [-0.14, -0.24], // backLeft
      [0.14, -0.24],  // backRight
    ];
    legCoords.forEach(([lx, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.56, lz);
      const legMesh = new THREE.Mesh(camelLegGeo, camelFurMat);
      legMesh.position.y = -0.26;
      legMesh.castShadow = true;
      const hoof = new THREE.Mesh(camelHoofGeo, camelDarkFurMat);
      hoof.position.y = -0.53;
      legPivot.add(legMesh, hoof);
      g.add(legPivot);
      legs.push(legPivot);
    });

    g.add(body, hump, saddle, neckPivot, tailPivot);
    g.scale.setScalar(scale);
    group.add(g);

    return { group: g, neckPivot, legs, tailPivot };
  };

  const camels: AnimatedCamel[] = [
    {
      ...buildArticulatedCamel(1.16),
      centerX: 17.8,
      centerZ: 13.8,
      radiusX: 4.5,
      radiusZ: 2.9,
      speed: 0.24,
      phase: 0.2,
    },
    {
      ...buildArticulatedCamel(1.02),
      centerX: 17.8,
      centerZ: 13.8,
      radiusX: 4.5,
      radiusZ: 2.9,
      speed: 0.24,
      phase: 0.85,
    },
    {
      ...buildArticulatedCamel(1.1),
      centerX: -18.0,
      centerZ: -2.8,
      radiusX: 3.3,
      radiusZ: 5.2,
      speed: 0.2,
      phase: 2.4,
    },
  ];

  // 8. Distant 3D Atlas & Sahara Mountain Range (جبال بعيدة)
  const mountainGeo = new THREE.ConeGeometry(1, 1, 7, 2);
  const mPos = mountainGeo.getAttribute('position') as THREE.BufferAttribute;
  const mCol = new Float32Array(mPos.count * 3);
  const mBaseCol = new THREE.Color('#c57b42');
  const mPeakCol = new THREE.Color('#5a354e');
  for (let i = 0; i < mPos.count; i++) {
    const py = mPos.getY(i);
    // Subtle asymmetric rocky crag offset
    const px = mPos.getX(i);
    const pz = mPos.getZ(i);
    const jitter = 1 + Math.sin(px * 7.1 + pz * 5.3) * 0.16;
    mPos.setX(i, px * jitter);
    mPos.setZ(i, pz * jitter);

    const t = THREE.MathUtils.clamp(py + 0.5, 0, 1);
    tmpCol.copy(mBaseCol).lerp(mPeakCol, t);
    mCol[i * 3] = tmpCol.r;
    mCol[i * 3 + 1] = tmpCol.g;
    mCol[i * 3 + 2] = tmpCol.b;
  }
  mountainGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  mountainGeo.computeVertexNormals();

  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
    flatShading: true,
  });

  const mountainCount = 28;
  const mountainInst = new THREE.InstancedMesh(mountainGeo, mountainMat, mountainCount);
  for (let i = 0; i < mountainCount; i++) {
    const a = (i / mountainCount) * Math.PI * 2 + (i % 2) * 0.08;
    const dist = 58 + (i % 4) * 6.0;
    const mx = Math.cos(a) * dist;
    const mz = Math.sin(a) * dist;
    const width = 10.5 + (i % 5) * 3.6;
    const height = 8.2 + ((i * 3) % 7) * 2.2;
    dummy.position.set(mx, height * 0.42 - 0.6, mz);
    dummy.rotation.set(0, a * 1.7, 0);
    dummy.scale.set(width, height, width * 0.85);
    dummy.updateMatrix();
    mountainInst.setMatrixAt(i, dummy.matrix);
  }
  mountainInst.instanceMatrix.needsUpdate = true;
  mountainInst.computeBoundingSphere();
  group.add(mountainInst);
  disposables.push(mountainGeo, mountainMat);

  // 9. Animated Wind-Swept Sand Wisps Skimming Across Dunes
  const wispCount = 90;
  const wispPos = new Float32Array(wispCount * 3);
  const wispSpeeds = new Float32Array(wispCount);
  for (let i = 0; i < wispCount; i++) {
    const a = (i / wispCount) * Math.PI * 2;
    const r = 12 + (i % 15) * 1.4;
    wispPos[i * 3] = Math.cos(a) * r;
    wispPos[i * 3 + 2] = Math.sin(a) * r;
    wispPos[i * 3 + 1] = getDesertGroundY(wispPos[i * 3], wispPos[i * 3 + 2]) + 0.16 + (i % 4) * 0.12;
    wispSpeeds[i] = 1.6 + (i % 6) * 0.45;
  }
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3));

  const wispCanvas = document.createElement('canvas');
  wispCanvas.width = 64;
  wispCanvas.height = 64;
  const wCtx = wispCanvas.getContext('2d')!;
  const wGrad = wCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  wGrad.addColorStop(0, 'rgba(254, 240, 199, 0.9)');
  wGrad.addColorStop(1, 'rgba(254, 240, 199, 0)');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 64, 64);
  const wispTex = new THREE.CanvasTexture(wispCanvas);
  wispTex.colorSpace = THREE.SRGBColorSpace;

  const wispMat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.72,
    map: wispTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const sandWisps = new THREE.Points(wispGeo, wispMat);
  sandWisps.frustumCulled = false;
  group.add(sandWisps);
  disposables.push(wispGeo, wispTex, wispMat);

  const oasisBoatSpots = [
    { x: OASIS_POOLS[0].x + 0.4, y: -0.35, z: OASIS_POOLS[0].z - 0.15 },
    { x: OASIS_POOLS[1].x - 0.3, y: -0.35, z: OASIS_POOLS[1].z + 0.2 },
  ];

  const update: TunisianEnvironmentController['update'] = (
    elapsed,
    dt,
    weather,
    timeOfDay,
    quality
  ) => {
    const windMul = weather === 'sandstorm' ? 2.6 : weather === 'rain' ? 1.8 : 1.0;

    // 1. Swaying date palm fronds
    for (let i = 0; i < animatedPalms.length; i++) {
      const p = animatedPalms[i];
      p.group.rotation.z = p.baseRotZ + Math.sin(elapsed * 1.45 * windMul + p.phase) * 0.036 * windMul;
      p.group.rotation.x = p.baseRotX + Math.cos(elapsed * 1.1 * windMul + p.phase) * 0.022 * windMul;
    }

    // 2. Articulated walking camel caravan with ambling ipsilateral gait
    for (let i = 0; i < camels.length; i++) {
      const c = camels[i];
      const angle = elapsed * c.speed + c.phase;
      const nx = c.centerX + Math.cos(angle) * c.radiusX;
      const nz = c.centerZ + Math.sin(angle) * c.radiusZ;
      const dx = -Math.sin(angle) * c.radiusX;
      const dz = Math.cos(angle) * c.radiusZ;
      const groundY = getDesertGroundY(nx, nz);

      const stride = elapsed * 4.4 + c.phase * 2;
      const bob = Math.abs(Math.sin(stride)) * 0.035;
      c.group.position.set(nx, groundY + bob, nz);
      c.group.rotation.y = Math.atan2(dx, dz);

      // Pacing gait: left side swings opposite right side
      const swingL = Math.sin(stride) * 0.34;
      const swingR = -Math.sin(stride) * 0.34;
      c.legs[0].rotation.x = swingL;
      c.legs[2].rotation.x = swingL * 0.92;
      c.legs[1].rotation.x = swingR;
      c.legs[3].rotation.x = swingR * 0.92;

      c.neckPivot.rotation.x = Math.sin(stride * 2) * 0.05;
      c.tailPivot.rotation.z = Math.sin(elapsed * 3.2 + i) * 0.14;
    }

    // 3. Oasis turquoise water shimmer & time-of-day tint
    if (timeOfDay === 'night') {
      waterMat.color.setHex(0x0c4a6e);
      waterMat.emissive.setHex(0x075985);
      waterMat.emissiveIntensity = 0.25;
      tentLanternMat.emissiveIntensity = 1.9;
    } else if (timeOfDay === 'sunset') {
      waterMat.color.setHex(0x0891b2);
      waterMat.emissive.setHex(0xea580c);
      waterMat.emissiveIntensity = 0.16;
      tentLanternMat.emissiveIntensity = 1.25;
    } else {
      waterMat.color.setHex(0x06b6d4);
      waterMat.emissive.setHex(0x0284c7);
      waterMat.emissiveIntensity = 0.14;
      tentLanternMat.emissiveIntensity = 0.35;
    }

    for (let i = 0; i < oasisMeshes.length; i++) {
      oasisMeshes[i].position.y = -0.34 + Math.sin(elapsed * 1.8 + i) * 0.012;
    }

    // 4. Wind-blown sand wisps skimming over the Sahara dunes
    const wispRatio = quality === 'battery' ? 0.35 : quality === 'medium' ? 0.7 : 1;
    const activeWisps = Math.floor(wispCount * wispRatio);
    wispGeo.setDrawRange(0, activeWisps);
    wispMat.opacity =
      weather === 'sandstorm' ? 0.65 : weather === 'rain' ? 0.08 : timeOfDay === 'night' ? 0.18 : 0.32;

    if (dt > 0) {
      const attr = wispGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < activeWisps; i++) {
        const sp = wispSpeeds[i] * windMul;
        arr[i * 3] += sp * dt;
        arr[i * 3 + 2] += sp * 0.28 * dt;
        if (arr[i * 3] > 32) arr[i * 3] = -32;
        if (arr[i * 3 + 2] > 32) arr[i * 3 + 2] = -32;
        arr[i * 3 + 1] =
          getDesertGroundY(arr[i * 3], arr[i * 3 + 2]) + 0.15 + Math.sin(elapsed * 2.4 + i) * 0.08;
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    oasisBoatSpots,
    getGroundY: getDesertGroundY,
    update,
    dispose,
  };
}
