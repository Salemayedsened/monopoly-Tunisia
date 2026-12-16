import * as THREE from 'three';
import { GraphicsQuality, ResolvedTimeOfDay, ResolvedWeather } from '../types/game';
import { BOARD_TOP_Y } from './boardLayout';

export interface CenterPlaza3DController {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    weather: ResolvedWeather,
    timeOfDay: ResolvedTimeOfDay,
    quality: GraphicsQuality
  ) => void;
  dispose: () => void;
}

function makeZelligeBandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F4C81';
  ctx.fillRect(0, 0, 512, 128);

  const cell = 64;
  for (let x = 0; x < 512; x += cell) {
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(x + 4, 8, cell - 8, 112);

    ctx.save();
    ctx.translate(x + cell / 2, 64);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#14B8A6';
    ctx.fillRect(-18, -18, 36, 36);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  ctx.fillStyle = '#EAB308';
  ctx.fillRect(0, 0, 512, 7);
  ctx.fillRect(0, 121, 512, 7);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeRoundMergoumCarpetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7c191e';
  ctx.fillRect(0, 0, s, s);

  // Subtle woven threads
  for (let i = 0; i < s; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(255,235,195,0.05)' : 'rgba(20,5,5,0.07)';
    ctx.fillRect(0, i, s, 2);
  }

  const cx = s / 2;
  const cy = s / 2;

  const ring = (r: number, color: string, width: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  ring(240, '#f3d078', 14);
  ring(222, '#17366e', 24);
  ring(196, '#f6e7c1', 8);
  ring(176, '#d97706', 14);
  ring(146, '#0f5c57', 12);

  // Berber geometric sawtooth triangles around the border
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.moveTo(-14, -205);
    ctx.lineTo(0, -182);
    ctx.lineTo(14, -205);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#f6e7c1' : '#e59a24';
    ctx.fill();

    // Inner medallion petals
    ctx.beginPath();
    ctx.moveTo(0, -135);
    ctx.lineTo(14, -95);
    ctx.lineTo(0, -68);
    ctx.lineTo(-14, -95);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#f3d078' : '#17366e';
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeCharcoalEmberTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, '#ffedd5');
  grad.addColorStop(0.32, '#ff7b00');
  grad.addColorStop(0.7, '#991b1b');
  grad.addColorStop(1, '#1c1917');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Charred ember chunks & glowing fissures
  for (let i = 0; i < 95; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const r = Math.sqrt((i + 1) / 96) * 108;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const sz = 6 + (i % 5) * 3;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(20, 14, 12, 0.85)' : 'rgba(41, 28, 22, 0.7)';
    ctx.beginPath();
    ctx.arc(x, y, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTunisianFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#E70013';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  const cx = w / 2;
  const cy = h / 2;
  const diskR = h * 0.255;

  ctx.beginPath();
  ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, diskR * 0.75, 0, Math.PI * 2);
  ctx.fillStyle = '#E70013';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + diskR * 0.2, cy, diskR * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  const starX = cx + diskR * 0.24;
  const starY = cy;
  const outerR = diskR * 0.34;
  const innerR = outerR * 0.39;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5 - Math.PI / 10;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = starX + Math.cos(angle) * rad;
    const py = starY + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#E70013';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSoftParticleTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.5, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FLAME_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWind;
  uniform float uSeed;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float h = clamp(uv.y, 0.0, 1.0);
    float swayX = sin(uTime * 6.5 + h * 5.2 + uSeed) * 0.095 * h * uWind;
    float swayZ = cos(uTime * 5.4 + h * 4.6 + uSeed * 1.7) * 0.075 * h * uWind;
    float pinch = 1.0 - smoothstep(0.35, 1.0, h) * 0.25;
    pos.x = pos.x * pinch + swayX;
    pos.z = pos.z * pinch + swayZ;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLAME_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uSeed;
  uniform float uIntensity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float h = vUv.y;
    float xDist = abs(vUv.x - 0.5) * 2.0;

    float n1 = noise(vec2(vUv.x * 4.5 + uSeed, h * 5.0 - uTime * 3.8));
    float n2 = noise(vec2(vUv.x * 9.0 - uSeed, h * 9.0 - uTime * 6.2));
    float turb = n1 * 0.65 + n2 * 0.35;

    float shape = (1.0 - h * 0.92) - xDist * (0.72 + h * 0.48) + (turb - 0.42) * 0.45;
    float alpha = smoothstep(0.06, 0.34, shape) * (1.0 - smoothstep(0.75, 1.0, h));

    vec3 deepOrange = vec3(0.95, 0.25, 0.02);
    vec3 brightAmber = vec3(1.0, 0.62, 0.08);
    vec3 goldenCore = vec3(1.0, 0.94, 0.62);

    vec3 col = mix(deepOrange, brightAmber, smoothstep(0.1, 0.55, shape));
    col = mix(col, goldenCore, smoothstep(0.5, 0.88, shape) * (1.0 - h * 0.65));

    gl_FragColor = vec4(col * uIntensity, clamp(alpha * 0.92, 0.0, 1.0));
  }
`;

export function createCenterPlaza3D(maxAnisotropy: number): CenterPlaza3DController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared materials
  const zelligeTex = track(makeZelligeBandTexture(maxAnisotropy));
  const marbleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.36, metalness: 0.1 })
  );
  const zelligeMat = track(
    new THREE.MeshStandardMaterial({ map: zelligeTex, roughness: 0.3, metalness: 0.12 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.88, envMapIntensity: 1.4 })
  );
  const wroughtIronMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.85 })
  );

  // =========================================================================
  // 1. TRADITIONAL TUNISIAN MANQALA (منقلة) WITH ANIMATED FLAMES & CARPET
  //    Hero Centerpiece at (0, BOARD_TOP_Y, 0.25)
  // =========================================================================
  const manqalaCenter = new THREE.Group();
  manqalaCenter.position.set(0, BOARD_TOP_Y, 0.25);
  group.add(manqalaCenter);

  // Embroidered circular Tunisian Mergoum Carpet underneath the Manqala
  const roundCarpetTex = track(makeRoundMergoumCarpetTexture(maxAnisotropy));
  const roundCarpetMat = track(
    new THREE.MeshStandardMaterial({ map: roundCarpetTex, roughness: 0.88, metalness: 0.02 })
  );
  const roundCarpet = new THREE.Mesh(track(new THREE.CylinderGeometry(1.64, 1.66, 0.028, 36)), roundCarpetMat);
  roundCarpet.position.y = 0.014;
  roundCarpet.receiveShadow = true;
  manqalaCenter.add(roundCarpet);

  // Carved Marble Hearth Pad protecting the carpet
  const hearthPad = new THREE.Mesh(track(new THREE.CylinderGeometry(0.86, 0.94, 0.06, 16)), marbleMat);
  hearthPad.position.y = 0.05;
  hearthPad.receiveShadow = true;
  hearthPad.castShadow = true;
  manqalaCenter.add(hearthPad);

  // Sculpted Brass & Wrought-Iron Manqala Brazier (LatheGeometry silhouette + 4 forged legs)
  const bowlPts = [
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.46, 0.26),
    new THREE.Vector2(0.68, 0.44),
    new THREE.Vector2(0.76, 0.52),
    new THREE.Vector2(0.66, 0.54),
    new THREE.Vector2(0.54, 0.38),
    new THREE.Vector2(0.01, 0.34),
  ];
  const brazierGeo = track(new THREE.LatheGeometry(bowlPts, 16));
  const brazierMesh = new THREE.Mesh(brazierGeo, brassMat);
  brazierMesh.castShadow = true;
  brazierMesh.receiveShadow = true;
  manqalaCenter.add(brazierMesh);

  // Forged iron scroll legs + ornamental side ring handles
  const legGeo = track(new THREE.CylinderGeometry(0.045, 0.06, 0.3, 8));
  const ringHandleGeo = track(new THREE.TorusGeometry(0.095, 0.02, 8, 14));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(legGeo, wroughtIronMat);
    leg.position.set(Math.cos(a) * 0.48, 0.18, Math.sin(a) * 0.48);
    leg.rotation.z = Math.cos(a) * 0.25;
    leg.rotation.x = -Math.sin(a) * 0.25;
    leg.castShadow = true;
    manqalaCenter.add(leg);

    const handle = new THREE.Mesh(ringHandleGeo, brassMat);
    handle.position.set(Math.cos(a) * 0.78, 0.46, Math.sin(a) * 0.78);
    handle.rotation.y = -a + Math.PI / 2;
    manqalaCenter.add(handle);
  }

  // Ornamental Zellige collar ring around hearth pedestal
  const brazierCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.72, 0.74, 0.05, 16)), zelligeMat);
  brazierCollar.position.y = 0.09;
  manqalaCenter.add(brazierCollar);

  // Glowing Olive-Wood Coals & Charred Logs
  const emberTex = track(makeCharcoalEmberTexture());
  const emberBedMat = track(
    new THREE.MeshStandardMaterial({
      map: emberTex,
      emissive: 0xff5e00,
      emissiveMap: emberTex,
      emissiveIntensity: 1.85,
      roughness: 0.7,
    })
  );
  const emberBed = new THREE.Mesh(track(new THREE.SphereGeometry(0.56, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)), emberBedMat);
  emberBed.scale.set(1, 0.34, 1);
  emberBed.position.y = 0.36;
  manqalaCenter.add(emberBed);

  const charredWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x291a12,
      emissive: 0xea580c,
      emissiveIntensity: 0.45,
      roughness: 0.9,
    })
  );
  const logGeo = track(new THREE.CylinderGeometry(0.055, 0.068, 0.56, 7));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const log = new THREE.Mesh(logGeo, charredWoodMat);
    log.position.set(Math.cos(a) * 0.16, 0.44, Math.sin(a) * 0.16);
    log.rotation.z = Math.PI / 2 - 0.32;
    log.rotation.y = a;
    manqalaCenter.add(log);
  }

  // Multi-Layered Volumetric GLSL Animated Flame Plumes (Golden Core + Swirling Orange Tongues)
  const flameUniformsOuter = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uSeed: { value: 0.5 },
    uIntensity: { value: 1.35 },
  };
  const flameUniformsInner = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uSeed: { value: 3.1 },
    uIntensity: { value: 1.85 },
  };
  const flameMatOuter = track(
    new THREE.ShaderMaterial({
      uniforms: flameUniformsOuter,
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  const flameMatInner = track(
    new THREE.ShaderMaterial({
      uniforms: flameUniformsInner,
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const flamePlaneGeo = track(new THREE.PlaneGeometry(0.76, 1.08, 8, 14));
  flamePlaneGeo.translate(0, 0.52, 0);
  const flameInnerGeo = track(new THREE.PlaneGeometry(0.48, 0.78, 8, 12));
  flameInnerGeo.translate(0, 0.38, 0);

  // Intersecting star arrangement of volumetric shader flame cards
  for (let i = 0; i < 3; i++) {
    const fOuter = new THREE.Mesh(flamePlaneGeo, flameMatOuter);
    fOuter.position.y = 0.42;
    fOuter.rotation.y = (i / 3) * Math.PI;
    manqalaCenter.add(fOuter);

    const fInner = new THREE.Mesh(flameInnerGeo, flameMatInner);
    fInner.position.y = 0.43;
    fInner.rotation.y = (i / 3) * Math.PI + Math.PI / 6;
    manqalaCenter.add(fInner);
  }

  // Rising Golden Ember Sparks from the Manqala
  const sparkCount = 44;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkPhase = new Float32Array(sparkCount);
  const sparkAngle = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    sparkPhase[i] = Math.random();
    sparkAngle[i] = Math.random() * Math.PI * 2;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkTex = track(
    makeSoftParticleTexture('rgba(255,248,214,1)', 'rgba(251,146,60,0.85)', 'rgba(234,88,12,0)')
  );
  const sparkMat = track(
    new THREE.PointsMaterial({
      color: 0xffb347,
      size: 0.16,
      map: sparkTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  manqalaCenter.add(sparkPoints);

  // Primary Warm Golden-Orange Manqala Fire Light (casts dancing fire shadows!)
  const manqalaFireLight = new THREE.PointLight(0xff8c1a, 5.2, 16.5, 1.35);
  manqalaFireLight.position.set(0, 1.05, 0);
  manqalaFireLight.castShadow = true;
  manqalaFireLight.shadow.mapSize.width = 512;
  manqalaFireLight.shadow.mapSize.height = 512;
  manqalaFireLight.shadow.camera.near = 0.35;
  manqalaFireLight.shadow.camera.far = 11.5;
  manqalaFireLight.shadow.bias = -0.002;
  manqalaCenter.add(manqalaFireLight);

  const manqalaCoreLight = new THREE.PointLight(0xffd269, 3.0, 8.2, 1.5);
  manqalaCoreLight.position.set(0, 0.72, 0);
  manqalaCenter.add(manqalaCoreLight);

  // Cozy Pouf Cushions & Tunisian Brass Mint Tea Set on the Manqala Carpet
  const cushionRedMat = track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 }));
  const cushionGoldMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 }));
  const cushionTealMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 }));
  const poufGeo = track(new THREE.CylinderGeometry(0.24, 0.27, 0.14, 12));
  [
    [-1.12, 0.55, cushionRedMat],
    [1.12, 0.55, cushionGoldMat],
    [-1.08, -0.78, cushionTealMat],
    [1.08, -0.78, cushionRedMat],
  ].forEach(([px, pz, mat]) => {
    const pouf = new THREE.Mesh(poufGeo, mat as THREE.Material);
    pouf.position.set(px as number, 0.095, pz as number);
    pouf.castShadow = true;
    pouf.receiveShadow = true;
    manqalaCenter.add(pouf);
  });

  const teaTray = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.19, 0.035, 14)), brassMat);
  teaTray.position.set(0.74, 0.05, 0.88);
  const teapot = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 10, 8)), brassMat);
  teapot.position.set(0.74, 0.14, 0.88);
  manqalaCenter.add(teaTray, teapot);

  // Traditional Perforated Tunisian Brass Fanous Lanterns around the Manqala Carpet
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    })
  );
  const fanousDomeGeo = track(new THREE.ConeGeometry(0.14, 0.15, 6));
  const fanousCoreGeo = track(new THREE.CylinderGeometry(0.095, 0.075, 0.22, 6));
  const fanousBaseGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 6));

  [
    [-1.36, -1.08],
    [1.36, -1.08],
    [-1.36, 1.08],
    [1.36, 1.08],
  ].forEach(([lx, lz]) => {
    const fGroup = new THREE.Group();
    const base = new THREE.Mesh(fanousBaseGeo, brassMat);
    base.position.y = 0.05;
    const core = new THREE.Mesh(fanousCoreGeo, lanternGlowMat);
    core.position.y = 0.19;
    const dome = new THREE.Mesh(fanousDomeGeo, brassMat);
    dome.position.y = 0.37;
    fGroup.add(base, core, dome);
    fGroup.position.set(lx, 0.015, lz);
    manqalaCenter.add(fGroup);
  });

  // =========================================================================
  // 2. DECORATIVE TUNISIAN KILIM CARPET RUNNER TOWARD FRONT ARENA
  // =========================================================================
  const runnerMat = track(
    new THREE.MeshStandardMaterial({ map: zelligeTex, roughness: 0.72, metalness: 0.06 })
  );
  const northRunner = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.02, 1.4)), runnerMat);
  northRunner.position.set(0, BOARD_TOP_Y + 0.01, -1.55);
  northRunner.receiveShadow = true;
  group.add(northRunner);

  // =========================================================================
  // 3. GRAND TUNISIAN ZELLIGE FOUNTAIN + ANIMATED WATER + SWIMMING DUCKS
  //    (Positioned in North Plaza at z = -2.95, clear of Promenade R = 4.95!)
  // =========================================================================
  const fCenter = new THREE.Vector3(0, BOARD_TOP_Y, -2.95);
  const fountainGroup = new THREE.Group();
  fountainGroup.position.copy(fCenter);
  fountainGroup.scale.setScalar(0.84);
  group.add(fountainGroup);

  const waterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.05,
      metalness: 0.45,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.9,
    })
  );
  const foamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const stepBase = new THREE.Mesh(track(new THREE.CylinderGeometry(1.36, 1.46, 0.1, 16)), marbleMat);
  stepBase.position.y = 0.05;
  stepBase.receiveShadow = true;
  stepBase.castShadow = true;

  const basinWall = new THREE.Mesh(track(new THREE.CylinderGeometry(1.26, 1.3, 0.32, 16)), zelligeMat);
  basinWall.position.y = 0.24;
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;

  const basinRim = new THREE.Mesh(track(new THREE.TorusGeometry(1.22, 0.075, 10, 24)), marbleMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.41;
  basinRim.castShadow = true;

  const poolFloorMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
  const poolFloor = new THREE.Mesh(track(new THREE.CircleGeometry(1.18, 24)), poolFloorMat);
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.y = 0.15;

  const waterGeo = track(new THREE.CircleGeometry(1.17, 28));
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.33;
  waterMesh.receiveShadow = true;

  const rippleGeo = track(new THREE.RingGeometry(0.18, 0.24, 24));
  const ripple1 = new THREE.Mesh(rippleGeo, foamMat);
  ripple1.rotation.x = -Math.PI / 2;
  ripple1.position.y = 0.342;
  const ripple2 = new THREE.Mesh(rippleGeo, foamMat);
  ripple2.rotation.x = -Math.PI / 2;
  ripple2.position.y = 0.342;

  const midPillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.28, 0.65, 12)), marbleMat);
  midPillar.position.y = 0.48;
  midPillar.castShadow = true;

  const midBowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.54, 0.22, 0.18, 16)), marbleMat);
  midBowl.position.y = 0.8;
  midBowl.castShadow = true;

  const midWater = new THREE.Mesh(track(new THREE.CircleGeometry(0.48, 18)), waterMat);
  midWater.rotation.x = -Math.PI / 2;
  midWater.position.y = 0.895;

  const topPillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.46, 10)), brassMat);
  topPillar.position.y = 1.08;
  topPillar.castShadow = true;

  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 10, 8)), brassMat);
  finial.position.y = 1.34;

  const jetCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
    })
  );
  const jetCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.06, 0.45, 8)), jetCoreMat);
  jetCore.position.y = 1.56;

  const fountainGlow = new THREE.PointLight(0x38bdf8, 0.9, 5.4, 1.8);
  fountainGlow.position.set(0, 0.65, 0);

  fountainGroup.add(
    stepBase,
    basinWall,
    basinRim,
    poolFloor,
    waterMesh,
    ripple1,
    ripple2,
    midPillar,
    midBowl,
    midWater,
    topPillar,
    finial,
    jetCore,
    fountainGlow
  );

  const dropCount = 72;
  const dropPos = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  const dropAngle = new Float32Array(dropCount);
  const dropTier = new Uint8Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = Math.random();
    dropAngle[i] = (i / dropCount) * Math.PI * 2 + Math.random() * 0.35;
    dropTier[i] = i % 3 === 0 ? 1 : 0;
  }
  const dropGeo = track(new THREE.BufferGeometry());
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropTex = track(
    makeSoftParticleTexture('rgba(224,242,254,1)', 'rgba(125,211,252,0.7)', 'rgba(56,189,248,0)')
  );
  const dropMat = track(
    new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.14,
      map: dropTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  const dropPoints = new THREE.Points(dropGeo, dropMat);
  fountainGroup.add(dropPoints);

  // Swimming Ducks inside the Fountain
  const duckCreamMat = track(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.55 }));
  const duckMallardMat = track(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.42 }));
  const duckBrownMat = track(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58 }));
  const duckBeakMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
  const duckEyeMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));

  const duckBodyGeo = track(new THREE.SphereGeometry(0.11, 10, 8));
  const duckHeadGeo = track(new THREE.SphereGeometry(0.062, 10, 8));
  const duckBeakGeo = track(new THREE.ConeGeometry(0.025, 0.065, 6));
  const duckTailGeo = track(new THREE.ConeGeometry(0.04, 0.09, 5));
  const duckWingGeo = track(new THREE.SphereGeometry(0.068, 8, 6));
  const duckEyeGeo = track(new THREE.SphereGeometry(0.012, 6, 6));

  interface SwimmingDuck {
    root: THREE.Group;
    head: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    orbitRadius: number;
    speed: number;
    phase: number;
    dir: 1 | -1;
  }

  const ducks: SwimmingDuck[] = [];
  for (let i = 0; i < 3; i++) {
    const duckRoot = new THREE.Group();
    const isMallard = i === 0;
    const bodyMat = i === 1 ? duckBrownMat : duckCreamMat;

    const body = new THREE.Mesh(duckBodyGeo, bodyMat);
    body.scale.set(0.85, 0.72, 1.32);
    body.position.y = 0.02;
    body.castShadow = true;

    const tail = new THREE.Mesh(duckTailGeo, bodyMat);
    tail.rotation.x = -Math.PI * 0.36;
    tail.position.set(0, 0.055, -0.13);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.1, 0.11);
    const head = new THREE.Mesh(duckHeadGeo, isMallard ? duckMallardMat : bodyMat);
    const beak = new THREE.Mesh(duckBeakGeo, duckBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.scale.set(1.2, 1, 0.55);
    beak.position.set(0, -0.01, 0.072);
    const eyeL = new THREE.Mesh(duckEyeGeo, duckEyeMat);
    eyeL.position.set(-0.04, 0.018, 0.042);
    const eyeR = new THREE.Mesh(duckEyeGeo, duckEyeMat);
    eyeR.position.set(0.04, 0.018, 0.042);
    headGroup.add(head, beak, eyeL, eyeR);

    const leftWing = new THREE.Mesh(duckWingGeo, isMallard ? duckBrownMat : bodyMat);
    leftWing.scale.set(0.35, 0.7, 1.25);
    leftWing.position.set(-0.085, 0.035, 0);
    const rightWing = new THREE.Mesh(duckWingGeo, isMallard ? duckBrownMat : bodyMat);
    rightWing.scale.set(0.35, 0.7, 1.25);
    rightWing.position.set(0.085, 0.035, 0);

    duckRoot.add(body, tail, headGroup, leftWing, rightWing);
    fountainGroup.add(duckRoot);
    ducks.push({
      root: duckRoot,
      head: headGroup,
      leftWing,
      rightWing,
      orbitRadius: 0.64 + i * 0.18,
      speed: 0.55 + i * 0.12,
      phase: i * ((Math.PI * 2) / 3),
      dir: i === 1 ? -1 : 1,
    });
  }

  // =========================================================================
  // 4. TALL ILLUMINATED TUNISIAN FLAG (🇹🇳) NEXT TO THE FOUNTAIN
  // =========================================================================
  const flagGroup = new THREE.Group();
  flagGroup.position.set(2.25, BOARD_TOP_Y, -2.85);
  group.add(flagGroup);

  const flagBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.4, 0.22, 8)), marbleMat);
  flagBase.position.y = 0.11;
  flagBase.castShadow = true;

  const flagPlinthRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12)), zelligeMat);
  flagPlinthRing.position.y = 0.28;

  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9, envMapIntensity: 1.4 })
  );
  const poleHeight = 4.4;
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.058, poleHeight, 12)), poleMat);
  pole.position.y = 0.3 + poleHeight / 2;
  pole.castShadow = true;

  const poleFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), brassMat);
  poleFinial.position.y = 0.3 + poleHeight + 0.08;

  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const poleBeacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 8, 8)), beaconMat);
  poleBeacon.position.y = 0.3 + poleHeight + 0.22;

  const flagTex = track(makeTunisianFlagTexture(maxAnisotropy));
  const flagW = 1.78;
  const flagH = 1.18;
  const flagGeo = track(new THREE.PlaneGeometry(flagW, flagH, 22, 12));
  flagGeo.translate(flagW / 2 + 0.045, 0, 0);
  const flagBasePos = new Float32Array(
    (flagGeo.getAttribute('position') as THREE.BufferAttribute).array as Float32Array
  );

  const flagMat = track(
    new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.45,
      metalness: 0.02,
      side: THREE.DoubleSide,
      emissive: 0x3b0409,
      emissiveIntensity: 0.28,
    })
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 0.3 + poleHeight - flagH / 2 - 0.12, 0);
  flagMesh.castShadow = true;

  const flagSpotTarget = new THREE.Object3D();
  flagSpotTarget.position.set(0.88, 0.3 + poleHeight - flagH / 2 - 0.1, 0);
  const flagSpot = new THREE.SpotLight(0xfff1c9, 3.8, 9.2, Math.PI * 0.34, 0.55, 1.2);
  flagSpot.position.set(-0.25, 0.5, 0.9);
  flagSpot.target = flagSpotTarget;

  const flagPointHalo = new THREE.PointLight(0xffebd6, 1.0, 5.5, 1.5);
  flagPointHalo.position.set(0.7, 0.3 + poleHeight - 0.4, 0.45);

  flagGroup.add(flagBase, flagPlinthRing, pole, poleFinial, poleBeacon, flagMesh, flagSpotTarget, flagSpot, flagPointHalo);

  // =========================================================================
  // 5. PLAZA BENCHES, TREES, FLOWERS, TRADITIONAL LANTERNS & FLYING BIRDS
  // =========================================================================
  const woodBenchMat = track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 }));
  const terracottaMat = track(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 }));
  const leafDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.78 }));
  const oliveLeafMat = track(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.76 }));
  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));

  const flowerMats = [
    track(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 })),
    track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 })),
    track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })),
    track(new THREE.MeshStandardMaterial({ color: 0xd946ef, roughness: 0.5 })),
  ];

  const seatGeo = track(new THREE.BoxGeometry(0.82, 0.055, 0.28));
  const backGeo = track(new THREE.BoxGeometry(0.82, 0.24, 0.045));
  const legBenchGeo = track(new THREE.BoxGeometry(0.05, 0.22, 0.26));
  const potGeo = track(new THREE.CylinderGeometry(0.24, 0.17, 0.22, 10));
  const bushGeo = track(new THREE.DodecahedronGeometry(0.22, 1));
  const blossomGeo = track(new THREE.SphereGeometry(0.052, 6, 5));

  const buildPlazaBench = (x: number, z: number, rotY: number) => {
    const b = new THREE.Group();
    const seat = new THREE.Mesh(seatGeo, woodBenchMat);
    seat.position.y = 0.21;
    seat.castShadow = true;
    const back = new THREE.Mesh(backGeo, woodBenchMat);
    back.position.set(0, 0.34, -0.12);
    back.rotation.x = -0.15;
    back.castShadow = true;
    const l1 = new THREE.Mesh(legBenchGeo, wroughtIronMat);
    l1.position.set(-0.34, 0.11, 0);
    const l2 = new THREE.Mesh(legBenchGeo, wroughtIronMat);
    l2.position.set(0.34, 0.11, 0);
    b.add(seat, back, l1, l2);
    b.position.set(x, BOARD_TOP_Y, z);
    b.rotation.y = rotY;
    group.add(b);
  };

  buildPlazaBench(-2.35, -2.6, Math.PI * 0.68);
  buildPlazaBench(-2.55, 0.35, Math.PI / 2);
  buildPlazaBench(2.55, 0.35, -Math.PI / 2);
  buildPlazaBench(-2.2, 2.3, Math.PI * 0.25);

  const flowerHeads: THREE.Mesh[] = [];
  const buildFlowerPlanter = (x: number, z: number, scale = 1) => {
    const p = new THREE.Group();
    const pot = new THREE.Mesh(potGeo, terracottaMat);
    pot.position.y = 0.11;
    pot.castShadow = true;
    const bush = new THREE.Mesh(bushGeo, leafDarkMat);
    bush.position.y = 0.29;
    bush.scale.set(1.15, 0.85, 1.15);
    bush.castShadow = true;
    p.add(pot, bush);
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(blossomGeo, flowerMats[f % flowerMats.length]);
      fl.position.set(Math.cos(ang) * 0.14, 0.36 + (f % 2) * 0.06, Math.sin(ang) * 0.14);
      p.add(fl);
      flowerHeads.push(fl);
    }
    p.position.set(x, BOARD_TOP_Y, z);
    p.scale.setScalar(scale);
    group.add(p);
  };

  [
    [-1.9, -3.1],
    [1.45, -3.55],
    [-2.5, -1.2],
    [2.5, -1.2],
    [-5.65, -4.2],
    [5.65, -4.2],
    [-5.65, 4.2],
    [5.65, 4.2],
  ].forEach(([px, pz], idx) => buildFlowerPlanter(px, pz, idx < 4 ? 0.95 : 1.18));

  // Swaying Plaza Olive Trees & Courtyard Palms in the 4 garden corners (outside Promenade R = 4.95)
  const treeCanopies: { node: THREE.Object3D; phase: number; baseRotZ: number }[] = [];
  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.16, 1.4, 8));
  const oliveCrownGeo = track(new THREE.DodecahedronGeometry(0.68, 1));
  const palmCrownGeo = track(new THREE.ConeGeometry(0.78, 0.38, 7));

  const buildPlazaOliveTree = (x: number, z: number, scale: number, phase: number) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.7;
    trunk.castShadow = true;
    const canopy = new THREE.Group();
    canopy.position.y = 1.45;

    const c1 = new THREE.Mesh(oliveCrownGeo, oliveLeafMat);
    c1.scale.set(1.15, 0.72, 1.15);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(oliveCrownGeo, leafDarkMat);
    c2.scale.set(0.75, 0.55, 0.75);
    c2.position.set(0.28, 0.25, 0.16);
    c2.castShadow = true;
    canopy.add(c1, c2);

    t.add(trunk, canopy);
    t.position.set(x, BOARD_TOP_Y, z);
    t.scale.setScalar(scale);
    group.add(t);
    treeCanopies.push({ node: canopy, phase, baseRotZ: 0 });
  };

  const buildCourtyardPalm = (x: number, z: number, scale: number, phase: number) => {
    const t = new THREE.Group();
    const palmTrunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.14, 1.95, 8)), barkMat);
    palmTrunk.position.y = 0.97;
    palmTrunk.castShadow = true;
    const crown = new THREE.Group();
    crown.position.y = 1.98;
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(palmCrownGeo, oliveLeafMat);
      const ang = (f / 6) * Math.PI * 2;
      frond.scale.set(0.32, 1.0, 0.9);
      frond.rotation.y = ang;
      frond.rotation.x = 1.15;
      frond.position.set(Math.sin(ang) * 0.35, -0.05, Math.cos(ang) * 0.35);
      crown.add(frond);
    }
    t.add(palmTrunk, crown);
    t.position.set(x, BOARD_TOP_Y, z);
    t.scale.setScalar(scale);
    group.add(t);
    treeCanopies.push({ node: crown, phase, baseRotZ: 0 });
  };

  buildCourtyardPalm(-5.65, -5.65, 1.12, 0.2);
  buildCourtyardPalm(5.65, -5.65, 1.06, 1.3);
  buildPlazaOliveTree(-5.6, 5.6, 1.08, 2.1);
  buildPlazaOliveTree(5.6, 5.6, 1.04, 3.0);
  buildPlazaOliveTree(-5.7, -2.7, 0.88, 3.9);
  buildPlazaOliveTree(5.7, -2.7, 0.88, 4.7);

  // Traditional Standing Brass Tunisian Lamp Posts in Courtyard Corners + Warm Corner Glows
  const lampPostGeo = track(new THREE.CylinderGeometry(0.04, 0.06, 1.45, 8));
  const cornerLanternCoords: [number, number][] = [
    [-2.75, -3.55],
    [2.75, -3.55],
    [-2.75, 2.55],
    [2.75, 2.55],
  ];
  cornerLanternCoords.forEach(([lx, lz]) => {
    const post = new THREE.Mesh(lampPostGeo, wroughtIronMat);
    post.position.set(lx, BOARD_TOP_Y + 0.725, lz);
    post.castShadow = true;
    const cage = new THREE.Mesh(fanousCoreGeo, lanternGlowMat);
    cage.scale.setScalar(1.35);
    cage.position.set(lx, BOARD_TOP_Y + 1.56, lz);
    const roof = new THREE.Mesh(fanousDomeGeo, brassMat);
    roof.scale.setScalar(1.35);
    roof.position.set(lx, BOARD_TOP_Y + 1.78, lz);
    group.add(post, cage, roof);
  });

  // Two subtle ambient warm corner lights reflecting off the courtyard corners at night
  const cornerWarmLight1 = new THREE.PointLight(0xffa94d, 1.35, 9.5, 1.6);
  cornerWarmLight1.position.set(-2.75, BOARD_TOP_Y + 1.65, 2.55);
  const cornerWarmLight2 = new THREE.PointLight(0xffa94d, 1.35, 9.5, 1.6);
  cornerWarmLight2.position.set(2.75, BOARD_TOP_Y + 1.65, 2.55);
  group.add(cornerWarmLight1, cornerWarmLight2);

  // Courtyard Flying Birds circling above the Plaza
  const birdMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
  const birdBodyGeo = track(new THREE.ConeGeometry(0.055, 0.26, 6));
  const birdWingGeo = track(new THREE.BoxGeometry(0.28, 0.018, 0.1));
  const birds: { group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; phase: number; r: number; h: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const bBody = new THREE.Mesh(birdBodyGeo, birdMat);
    bBody.rotation.x = Math.PI / 2;
    const lw = new THREE.Mesh(birdWingGeo, birdMat);
    lw.position.set(-0.14, 0.01, 0);
    const rw = new THREE.Mesh(birdWingGeo, birdMat);
    rw.position.set(0.14, 0.01, 0);
    bg.add(bBody, lw, rw);
    group.add(bg);
    birds.push({ group: bg, leftWing: lw, rightWing: rw, phase: i * 1.57, r: 2.75 + i * 0.55, h: 3.45 + (i % 2) * 0.55 });
  }

  // =========================================================================
  // 6. THREE HERO ANIMATED CHARACTERS IN THE PLAZA PROMENADE (R = 4.95)
  // =========================================================================
  const PROMENADE_R = 4.95;

  // --- HERO A: HANNIBAL BARCA ON HUGE MAJESTIC AFRICAN ELEPHANT ---
  const elephantSkinMat = track(new THREE.MeshStandardMaterial({ color: 0x5b6472, roughness: 0.78 }));
  const elephantEarMat = track(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.72, side: THREE.DoubleSide }));
  const ivoryMat = track(new THREE.MeshStandardMaterial({ color: 0xfef9e7, roughness: 0.28, metalness: 0.05 }));
  const royalPurpleMat = track(new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.42 }));
  const crimsonCapeMat = track(new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.45, side: THREE.DoubleSide }));
  const bronzeMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.24, metalness: 0.86 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.62 }));

  const hannibalGroup = new THREE.Group();
  const eleBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.46, 14, 10)), elephantSkinMat);
  eleBody.scale.set(0.86, 0.92, 1.38);
  eleBody.position.set(0, 0.88, 0);
  eleBody.castShadow = true;

  const eleBlanket = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.28, 0.72)), royalPurpleMat);
  eleBlanket.position.set(0, 1.05, -0.02);
  eleBlanket.castShadow = true;
  const eleTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.89, 0.06, 0.75)), bronzeMat);
  eleTrim.position.set(0, 0.92, -0.02);

  const eleHeadGroup = new THREE.Group();
  eleHeadGroup.position.set(0, 1.1, 0.56);
  const eleSkull = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 12, 10)), elephantSkinMat);
  eleSkull.castShadow = true;

  const earGeo = track(new THREE.CircleGeometry(0.28, 10));
  const eleEarL = new THREE.Mesh(earGeo, elephantEarMat);
  eleEarL.position.set(-0.3, 0.04, -0.06);
  eleEarL.rotation.y = -Math.PI * 0.35;
  const eleEarR = new THREE.Mesh(earGeo, elephantEarMat);
  eleEarR.position.set(0.3, 0.04, -0.06);
  eleEarR.rotation.y = Math.PI * 0.35;

  const tuskGeo = track(new THREE.ConeGeometry(0.042, 0.44, 8));
  const tuskL = new THREE.Mesh(tuskGeo, ivoryMat);
  tuskL.position.set(-0.14, -0.14, 0.28);
  tuskL.rotation.x = Math.PI * 0.42;
  tuskL.rotation.z = 0.22;
  const tuskR = new THREE.Mesh(tuskGeo, ivoryMat);
  tuskR.position.set(0.14, -0.14, 0.28);
  tuskR.rotation.x = Math.PI * 0.42;
  tuskR.rotation.z = -0.22;

  const trunkRoot = new THREE.Group();
  trunkRoot.position.set(0, -0.06, 0.26);
  const trunkUpper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.058, 0.36, 8)), elephantSkinMat);
  trunkUpper.position.set(0, -0.16, 0.06);
  trunkUpper.rotation.x = -0.25;
  const trunkTipGroup = new THREE.Group();
  trunkTipGroup.position.set(0, -0.32, 0.1);
  const trunkLower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.036, 0.3, 8)), elephantSkinMat);
  trunkLower.position.set(0, -0.13, 0.04);
  trunkLower.rotation.x = -0.35;
  trunkTipGroup.add(trunkLower);
  trunkRoot.add(trunkUpper, trunkTipGroup);

  eleHeadGroup.add(eleSkull, eleEarL, eleEarR, tuskL, tuskR, trunkRoot);

  const eleLegGeo = track(new THREE.CylinderGeometry(0.12, 0.105, 0.56, 9));
  const eleLegs: THREE.Mesh[] = [];
  const eleLegCoords: [number, number, number][] = [
    [-0.24, 0.28, 0.36],
    [0.24, 0.28, 0.36],
    [-0.24, 0.28, -0.36],
    [0.24, 0.28, -0.36],
  ];
  eleLegCoords.forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(eleLegGeo, elephantSkinMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    eleLegs.push(leg);
    hannibalGroup.add(leg);
  });

  const hannibalRider = new THREE.Group();
  hannibalRider.position.set(0, 1.24, 0.02);
  const hTorso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 8)), bronzeMat);
  hTorso.position.y = 0.22;
  hTorso.castShadow = true;
  const hHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 10, 8)), skinMat);
  hHead.position.y = 0.46;
  const hHelmet = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), bronzeMat);
  hHelmet.position.y = 0.48;
  const hPlume = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.14, 0.22)), crimsonCapeMat);
  hPlume.position.set(0, 0.6, -0.02);
  const hCape = new THREE.Mesh(track(new THREE.PlaneGeometry(0.32, 0.42)), crimsonCapeMat);
  hCape.position.set(0, 0.22, -0.15);
  hCape.rotation.x = 0.32;
  const hArmR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.034, 0.26, 6)), skinMat);
  hArmR.position.set(0.16, 0.32, 0.08);
  hArmR.rotation.x = -0.75;
  const hSpear = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6)), bronzeMat);
  hSpear.position.set(0.2, 0.48, 0.14);
  hSpear.rotation.x = 0.2;

  hannibalRider.add(hTorso, hHead, hHelmet, hPlume, hCape, hArmR, hSpear);
  hannibalGroup.add(eleBody, eleBlanket, eleTrim, eleHeadGroup, hannibalRider);
  hannibalGroup.scale.setScalar(1.0);
  group.add(hannibalGroup);

  // --- HERO B: RIDER ON ARABIAN CAMEL ---
  const camelFurMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.78 }));
  const camelHumpMat = track(new THREE.MeshStandardMaterial({ color: 0xb47b38, roughness: 0.82 }));
  const camelBlanketMat = track(new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.6 }));
  const jebbaWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }));
  const chechiaRedMat = track(new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.48 }));

  const camelGroup = new THREE.Group();
  const cBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 12, 8)), camelFurMat);
  cBody.scale.set(0.8, 0.88, 1.55);
  cBody.position.set(0, 0.68, 0);
  cBody.castShadow = true;

  const cHump = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 10, 8)), camelHumpMat);
  cHump.scale.set(0.8, 1.15, 1.0);
  cHump.position.set(0, 0.9, -0.02);

  const cBlanket = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.14, 0.5)), camelBlanketMat);
  cBlanket.position.set(0, 0.86, 0);

  const cNeckPivot = new THREE.Group();
  cNeckPivot.position.set(0, 0.72, 0.36);
  const cNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.095, 0.48, 8)), camelFurMat);
  cNeck.position.set(0, 0.18, 0.12);
  cNeck.rotation.x = 0.48;
  const cHead = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.13, 0.24)), camelFurMat);
  cHead.position.set(0, 0.38, 0.28);
  cNeckPivot.add(cNeck, cHead);

  const cLegGeo = track(new THREE.CylinderGeometry(0.045, 0.036, 0.62, 7));
  const cLegs: THREE.Mesh[] = [];
  [
    [-0.14, 0.31, 0.28],
    [0.14, 0.31, 0.28],
    [-0.14, 0.31, -0.28],
    [0.14, 0.31, -0.28],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(cLegGeo, camelFurMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    cLegs.push(leg);
    camelGroup.add(leg);
  });

  const camelRider = new THREE.Group();
  camelRider.position.set(0, 0.98, 0.02);
  const rBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 8)), jebbaWhiteMat);
  rBody.position.y = 0.2;
  rBody.castShadow = true;
  const rHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.088, 10, 8)), skinMat);
  rHead.position.y = 0.44;
  const rChechia = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.09, 0.07, 10)), chechiaRedMat);
  rChechia.position.y = 0.51;
  camelRider.add(rBody, rHead, rChechia);

  camelGroup.add(cBody, cHump, cBlanket, cNeckPivot, camelRider);
  group.add(camelGroup);

  // --- HERO C: PEDESTRIAN CHARACTER WALKING ON FOOT ---
  const walkerTunicMat = track(new THREE.MeshStandardMaterial({ color: 0x164e9f, roughness: 0.55 }));
  const walkerTrouserMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 }));

  const walkerGroup = new THREE.Group();
  const wTorsoPivot = new THREE.Group();
  wTorsoPivot.position.y = 0.44;
  const wTorso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.125, 0.34, 8)), walkerTunicMat);
  wTorso.position.y = 0.16;
  wTorso.castShadow = true;
  const wHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 10, 8)), skinMat);
  wHead.position.y = 0.41;
  const wHat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.095, 0.068, 10)), chechiaRedMat);
  wHat.position.y = 0.49;

  const wArmGeo = track(new THREE.CylinderGeometry(0.036, 0.03, 0.28, 7));
  const wArmL = new THREE.Mesh(wArmGeo, walkerTunicMat);
  wArmL.position.set(-0.15, 0.16, 0);
  const wArmR = new THREE.Mesh(wArmGeo, walkerTunicMat);
  wArmR.position.set(0.15, 0.16, 0);
  wTorsoPivot.add(wTorso, wHead, wHat, wArmL, wArmR);

  const wLegGeo = track(new THREE.CylinderGeometry(0.046, 0.038, 0.38, 7));
  const wLegL = new THREE.Mesh(wLegGeo, walkerTrouserMat);
  wLegL.position.set(-0.07, 0.2, 0);
  wLegL.castShadow = true;
  const wLegR = new THREE.Mesh(wLegGeo, walkerTrouserMat);
  wLegR.position.set(0.07, 0.2, 0);
  wLegR.castShadow = true;

  walkerGroup.add(wTorsoPivot, wLegL, wLegR);
  group.add(walkerGroup);

  // =========================================================================
  // 7. ANIMATION UPDATE LOOP (Zero per-frame allocations)
  // =========================================================================
  const update: CenterPlaza3DController['update'] = (
    elapsed,
    _dt,
    weather,
    timeOfDay,
    quality
  ) => {
    const windMul = weather === 'sandstorm' ? 2.35 : weather === 'rain' ? 1.55 : 1.0;

    // 1) Animated Tunisian Manqala Flames, Embers, Sparks & Warm Fire Lighting
    flameUniformsOuter.uTime.value = elapsed;
    flameUniformsOuter.uWind.value = windMul;
    flameUniformsInner.uTime.value = elapsed * 1.12;
    flameUniformsInner.uWind.value = windMul;

    const fireBoost = timeOfDay === 'night' ? 1.35 : timeOfDay === 'sunset' ? 1.15 : 0.85;
    const flickerA = 0.88 + Math.sin(elapsed * 9.5) * 0.08 + Math.sin(elapsed * 16.3) * 0.05;
    const flickerB = 0.9 + Math.cos(elapsed * 11.2) * 0.09 + Math.sin(elapsed * 21.1) * 0.04;

    flameUniformsOuter.uIntensity.value = 1.28 * fireBoost * flickerA;
    flameUniformsInner.uIntensity.value = 1.82 * fireBoost * flickerB;
    emberBedMat.emissiveIntensity = (1.65 + Math.sin(elapsed * 4.5) * 0.35) * fireBoost;

    manqalaFireLight.intensity = 5.4 * fireBoost * flickerA;
    manqalaFireLight.position.set(
      Math.sin(elapsed * 11.0) * 0.06,
      1.06 + Math.sin(elapsed * 14.5) * 0.05,
      Math.cos(elapsed * 9.3) * 0.06
    );
    manqalaCoreLight.intensity = 3.1 * fireBoost * flickerB;

    const activeSparks = quality === 'battery' ? 16 : quality === 'medium' ? 28 : sparkCount;
    sparkGeo.setDrawRange(0, activeSparks);
    const sAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
    const sArr = sAttr.array as Float32Array;
    for (let i = 0; i < activeSparks; i++) {
      const p = (elapsed * 0.65 + sparkPhase[i]) % 1;
      const spiral = sparkAngle[i] + p * 3.8 + elapsed * 1.4;
      const rad = 0.08 + p * 0.44 * (0.8 + 0.35 * windMul);
      sArr[i * 3] = Math.cos(spiral) * rad + Math.sin(elapsed * 2 + i) * 0.04;
      sArr[i * 3 + 1] = 0.46 + p * 1.75;
      sArr[i * 3 + 2] = Math.sin(spiral) * rad;
    }
    sAttr.needsUpdate = true;

    // Traditional Tunisian Lanterns glow & flicker
    lanternGlowMat.emissiveIntensity =
      (timeOfDay === 'night' ? 2.6 : timeOfDay === 'sunset' ? 1.7 : 0.45) * flickerA;
    cornerWarmLight1.intensity = (timeOfDay === 'night' ? 1.85 : timeOfDay === 'sunset' ? 1.05 : 0.25) * flickerA;
    cornerWarmLight2.intensity = (timeOfDay === 'night' ? 1.85 : timeOfDay === 'sunset' ? 1.05 : 0.25) * flickerB;

    // 2) Fountain shimmer, ripples & night/sunset aqua glow
    waterMesh.position.y = 0.33 + Math.sin(elapsed * 3.4) * 0.01;
    midWater.position.y = 0.895 + Math.cos(elapsed * 3.8) * 0.008;
    const r1 = (elapsed * 0.65) % 1;
    const r2 = (elapsed * 0.65 + 0.5) % 1;
    ripple1.scale.setScalar(1 + r1 * 4.0);
    ripple2.scale.setScalar(1 + r2 * 4.0);
    foamMat.opacity = 0.52 * (1 - r1 * 0.65);

    jetCore.scale.y = 0.88 + Math.sin(elapsed * 9.5) * 0.14;
    jetCore.position.y = 1.52 + Math.sin(elapsed * 9.5) * 0.03;

    fountainGlow.intensity =
      timeOfDay === 'night' ? 1.85 : timeOfDay === 'sunset' ? 1.15 : 0.35;

    const activeDrops = quality === 'battery' ? 32 : quality === 'medium' ? 54 : dropCount;
    dropGeo.setDrawRange(0, activeDrops);
    const dAttr = dropGeo.getAttribute('position') as THREE.BufferAttribute;
    const dArr = dAttr.array as Float32Array;
    for (let i = 0; i < activeDrops; i++) {
      const p = (elapsed * 1.15 + dropPhase[i]) % 1;
      const a = dropAngle[i] + elapsed * 0.25;
      if (dropTier[i] === 0) {
        const r = 0.06 + p * 0.42;
        const y = 1.66 + Math.sin(p * Math.PI) * 0.34 - p * 0.76;
        dArr[i * 3] = Math.cos(a) * r;
        dArr[i * 3 + 1] = y;
        dArr[i * 3 + 2] = Math.sin(a) * r;
      } else {
        const r = 0.48 + p * 0.56;
        const y = 0.88 + Math.sin(p * Math.PI) * 0.12 - p * 0.56;
        dArr[i * 3] = Math.cos(a) * r;
        dArr[i * 3 + 1] = y;
        dArr[i * 3 + 2] = Math.sin(a) * r;
      }
    }
    dAttr.needsUpdate = true;

    // 3) Swimming Ducks
    for (let i = 0; i < ducks.length; i++) {
      const d = ducks[i];
      const theta = elapsed * d.speed * d.dir + d.phase;
      const wobble = Math.sin(elapsed * 2.2 + i) * 0.05;
      const rad = d.orbitRadius + wobble;
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;
      d.root.position.set(x, 0.335 + Math.sin(elapsed * 4.2 + i * 2) * 0.008, z);

      const tx = -Math.sin(theta) * d.dir;
      const tz = Math.cos(theta) * d.dir;
      d.root.rotation.y = Math.atan2(tx, tz);
      d.root.rotation.z = Math.sin(elapsed * 3.8 + i) * 0.06;
      d.head.rotation.x = Math.sin(elapsed * 3.1 + i * 1.4) * 0.14;
      const paddle = Math.sin(elapsed * 6.5 + i) * 0.08;
      d.leftWing.rotation.z = paddle;
      d.rightWing.rotation.z = -paddle;
    }

    // 4) Waving & Illuminated Tunisian Flag
    const fAttr = flagGeo.getAttribute('position') as THREE.BufferAttribute;
    const fArr = fAttr.array as Float32Array;
    const waveSpeed = 4.6 * windMul;
    for (let i = 0; i < fArr.length; i += 3) {
      const bx = flagBasePos[i];
      const by = flagBasePos[i + 1];
      const u = Math.max(0, (bx - 0.04) / flagW);
      const wave1 = Math.sin(u * 5.2 - elapsed * waveSpeed) * 0.15;
      const wave2 = Math.cos(u * 8.4 + by * 2.5 - elapsed * waveSpeed * 1.45) * 0.045;
      fArr[i + 2] = u * (wave1 + wave2) * (0.85 + 0.25 * windMul);
      fArr[i + 1] = by + Math.sin(u * 3.6 - elapsed * waveSpeed * 0.8) * 0.028 * u;
    }
    fAttr.needsUpdate = true;
    flagGeo.computeVertexNormals();

    beaconMat.emissiveIntensity = timeOfDay === 'night' ? 2.6 : timeOfDay === 'sunset' ? 1.8 : 0.75;
    flagMat.emissiveIntensity = timeOfDay === 'night' ? 0.48 : timeOfDay === 'sunset' ? 0.3 : 0.12;
    flagSpot.intensity = timeOfDay === 'night' ? 6.8 : timeOfDay === 'sunset' ? 4.6 : 1.6;
    flagPointHalo.intensity = timeOfDay === 'night' ? 1.85 : timeOfDay === 'sunset' ? 1.25 : 0.35;

    // 5) Trees, Flowers & Birds
    for (let i = 0; i < treeCanopies.length; i++) {
      const c = treeCanopies[i];
      c.node.rotation.z = c.baseRotZ + Math.sin(elapsed * 1.8 * windMul + c.phase) * 0.055 * windMul;
      c.node.rotation.x = Math.cos(elapsed * 1.45 * windMul + c.phase) * 0.04 * windMul;
    }
    for (let i = 0; i < flowerHeads.length; i++) {
      flowerHeads[i].rotation.z = Math.sin(elapsed * 2.5 * windMul + i) * 0.12;
    }

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const ang = elapsed * (0.62 + i * 0.08) + b.phase;
      b.group.position.set(
        Math.cos(ang) * b.r,
        BOARD_TOP_Y + b.h + Math.sin(elapsed * 1.8 + i) * 0.24,
        -0.75 + Math.sin(ang) * (b.r * 0.85)
      );
      b.group.rotation.y = -ang;
      const flap = Math.sin(elapsed * 9.5 + i * 1.1) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // 6) Three Hero Animated Characters Strolling Around Promenade Circle (R = 4.95)
    const hAngle = elapsed * 0.24;
    const hx = Math.cos(hAngle) * PROMENADE_R;
    const hz = Math.sin(hAngle) * PROMENADE_R;
    const eleStep = elapsed * 4.2;
    hannibalGroup.position.set(hx, BOARD_TOP_Y + Math.abs(Math.sin(eleStep)) * 0.032, hz);
    hannibalGroup.rotation.y = Math.atan2(-Math.sin(hAngle), Math.cos(hAngle));

    eleLegs[0].rotation.x = Math.sin(eleStep) * 0.34;
    eleLegs[3].rotation.x = Math.sin(eleStep) * 0.34;
    eleLegs[1].rotation.x = -Math.sin(eleStep) * 0.34;
    eleLegs[2].rotation.x = -Math.sin(eleStep) * 0.34;
    eleEarL.rotation.y = -Math.PI * 0.35 + Math.sin(elapsed * 2.4) * 0.22;
    eleEarR.rotation.y = Math.PI * 0.35 - Math.sin(elapsed * 2.4) * 0.22;
    trunkRoot.rotation.x = Math.sin(elapsed * 2.1) * 0.24;
    trunkTipGroup.rotation.x = Math.cos(elapsed * 2.6) * 0.32;
    hannibalRider.rotation.z = Math.sin(eleStep) * 0.04;
    hCape.rotation.x = 0.32 + Math.sin(elapsed * 5.2 * windMul) * 0.12;

    const cAngle = hAngle + (Math.PI * 2) / 3;
    const cx = Math.cos(cAngle) * PROMENADE_R;
    const cz = Math.sin(cAngle) * PROMENADE_R;
    const camStep = elapsed * 5.2;
    camelGroup.position.set(cx, BOARD_TOP_Y + Math.abs(Math.sin(camStep)) * 0.038, cz);
    camelGroup.rotation.y = Math.atan2(-Math.sin(cAngle), Math.cos(cAngle));
    cLegs[0].rotation.x = Math.sin(camStep) * 0.42;
    cLegs[2].rotation.x = Math.sin(camStep) * 0.42;
    cLegs[1].rotation.x = -Math.sin(camStep) * 0.42;
    cLegs[3].rotation.x = -Math.sin(camStep) * 0.42;
    cNeckPivot.rotation.x = Math.sin(camStep * 0.5) * 0.1;
    camelRider.rotation.x = Math.sin(camStep) * 0.05;

    const wAngle = hAngle + (Math.PI * 4) / 3;
    const wx = Math.cos(wAngle) * PROMENADE_R;
    const wz = Math.sin(wAngle) * PROMENADE_R;
    const walkStep = elapsed * 6.8;
    walkerGroup.position.set(wx, BOARD_TOP_Y + Math.abs(Math.sin(walkStep)) * 0.042, wz);
    walkerGroup.rotation.y = Math.atan2(-Math.sin(wAngle), Math.cos(wAngle));
    wLegL.rotation.x = Math.sin(walkStep) * 0.55;
    wLegR.rotation.x = -Math.sin(walkStep) * 0.55;
    wArmL.rotation.x = -Math.sin(walkStep) * 0.46;
    wArmR.rotation.x = Math.sin(walkStep) * 0.46;
    wTorsoPivot.rotation.y = Math.sin(walkStep) * 0.1;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
