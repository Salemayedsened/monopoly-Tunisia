import * as THREE from 'three';
import {
  GraphicsQuality,
  RegionId,
  ResolvedTimeOfDay,
  ResolvedWeather,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';
import { BOARD_TOP_Y } from './boardLayout';

const DESERT_SQUARES = new Set([1, 2, 3, 4, 19, 23]);
const COAST_SQUARES = new Set([11, 13, 14, 16, 18, 24, 26, 27, 29, 31, 32, 37, 39]);
const HISTORIC_SQUARES = new Set([6, 7, 8, 9, 10, 17, 22, 30, 33, 36]);

export function getSquareRegion(squareId: number): RegionId {
  if (DESERT_SQUARES.has(squareId)) return 'desert';
  if (COAST_SQUARES.has(squareId)) return 'coast';
  if (HISTORIC_SQUARES.has(squareId)) return 'historic';
  return 'urban';
}

export function resolveWeatherForSquare(
  mode: WeatherMode,
  squareId: number,
  turnNumber: number
): ResolvedWeather {
  if (mode !== 'auto') return mode;
  const region = getSquareRegion(squareId);
  if (region === 'desert') return 'sandstorm';
  if (squareId === 10 || squareId === 30) return 'rain';
  if (region === 'historic') return turnNumber % 3 === 0 ? 'rain' : 'fog';
  if (region === 'coast') return turnNumber % 5 === 0 ? 'fog' : 'clear';
  return turnNumber % 4 === 0 ? 'rain' : 'clear';
}

export function resolveTimeOfDay(mode: TimeOfDayMode, turnNumber: number): ResolvedTimeOfDay {
  if (mode !== 'auto') return mode;
  const cycle = (turnNumber - 1) % 8;
  if (cycle < 4) return 'night';
  if (cycle < 6) return 'sunset';
  return 'day';
}

export interface Weather3DController {
  group: THREE.Group;
  update: (params: {
    dt: number;
    elapsed: number;
    weather: ResolvedWeather;
    timeOfDay: ResolvedTimeOfDay;
    heroX: number;
    heroZ: number;
    quality: GraphicsQuality;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    scene: THREE.Scene;
    onLightning?: () => void;
  }) => void;
  dispose: () => void;
}

function makeSoftParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _skyColor = new THREE.Color();
const _targetSky = new THREE.Color();
const _targetZenith = new THREE.Color();
const _targetMidSky = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _tempWeatherTint = new THREE.Color();
const _sunDir = new THREE.Vector3();

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uSunGlow;
  uniform float uNightFactor;
  uniform float uTime;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, -0.05, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
    col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 12.0) * 0.55 * uSunGlow;
    float corona = pow(sunDot, 72.0) * 0.85 * uSunGlow;
    float disc = smoothstep(0.9968, 0.9986, sunDot) * 1.15 * uSunGlow;
    col += uSunColor * (halo + corona + disc);

    // Tunisian Nights Crescent Moon & Silver Halo
    if (uNightFactor > 0.02) {
      vec3 moonDir = normalize(vec3(-0.38, 0.44, -0.81));
      vec3 cutoutDir = normalize(moonDir + vec3(0.022, 0.012, 0.0));
      float mDot = dot(dir, moonDir);
      float cDot = dot(dir, cutoutDir);
      float moonGlow = pow(max(mDot, 0.0), 18.0) * 0.32 + pow(max(mDot, 0.0), 140.0) * 0.55;
      float outerDisc = smoothstep(0.9986, 0.9992, mDot);
      float innerCut = smoothstep(0.9987, 0.9992, cDot);
      float crescent = max(0.0, outerDisc - innerCut * 0.96);
      float twinkle = 0.88 + 0.12 * sin(uTime * 1.8 + dir.x * 12.0);
      col += vec3(0.88, 0.93, 1.0) * (moonGlow + crescent * 1.35 * twinkle) * uNightFactor;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createWeather3D(): Weather3DController {
  const group = new THREE.Group();
  const softTex = makeSoftParticleTexture();

  // 0. 3D Atmospheric Gradient Sky Dome + Sun / Tunisian Nights Crescent Moon
  const skyGeo = new THREE.SphereGeometry(96, 32, 20);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x03071a) },
    uMidColor: { value: new THREE.Color(0x0d1c42) },
    uHorizonColor: { value: new THREE.Color(0x132652) },
    uSunColor: { value: new THREE.Color(0x9dc2ff) },
    uSunDir: { value: new THREE.Vector3(-0.5, 0.68, -0.54).normalize() },
    uSunGlow: { value: 0.42 },
    uNightFactor: { value: 1.0 },
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  group.add(skyDome);

  // 1. Starfield for Night & Dusk Zenith
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 76;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = 13 + Math.cos(phi) * r * 0.62;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfef9c3,
    size: 0.68,
    map: softTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // 2. Diagonal Golden Sunbeams (visible in Clear Day & Sunset)
  const sunbeamGroup = new THREE.Group();
  const beamGeo = new THREE.ConeGeometry(3.1, 18, 12, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.065,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  [
    [-4.5, 8.2, -3.5],
    [3.8, 8.6, 2.2],
    [0.5, 8.4, -6.2],
  ].forEach(([bx, by, bz]) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, by, bz);
    beam.rotation.z = -0.42;
    beam.rotation.x = 0.24;
    sunbeamGroup.add(beam);
  });
  group.add(sunbeamGroup);

  // 3. Desert Sand & Wind Particles (Gentle Ambient Sahara Drift + Sandstorm Gusts)
  const sandCount = 340;
  const sandPos = new Float32Array(sandCount * 3);
  const sandSpeeds = new Float32Array(sandCount);
  for (let i = 0; i < sandCount; i++) {
    sandPos[i * 3] = (Math.random() - 0.5) * 32;
    sandPos[i * 3 + 1] = 0.25 + Math.random() * 5.2;
    sandPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    sandSpeeds[i] = 4.2 + Math.random() * 5.5;
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
  const sandMat = new THREE.PointsMaterial({
    color: 0xf5cc86,
    size: 0.34,
    map: softTex,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const sandPoints = new THREE.Points(sandGeo, sandMat);
  sandPoints.frustumCulled = false;
  group.add(sandPoints);

  // Swirling Sand Vortex directly around the active player in Sahara!
  const vortexCount = 64;
  const vortexPos = new Float32Array(vortexCount * 3);
  const vortexAngles = new Float32Array(vortexCount);
  const vortexRadii = new Float32Array(vortexCount);
  const vortexHeights = new Float32Array(vortexCount);
  for (let i = 0; i < vortexCount; i++) {
    vortexAngles[i] = (i / vortexCount) * Math.PI * 2 + Math.random() * 0.4;
    vortexRadii[i] = 0.45 + Math.random() * 1.1;
    vortexHeights[i] = 0.1 + Math.random() * 1.7;
  }
  const vortexGeo = new THREE.BufferGeometry();
  vortexGeo.setAttribute('position', new THREE.BufferAttribute(vortexPos, 3));
  const vortexMat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.26,
    map: softTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const vortexPoints = new THREE.Points(vortexGeo, vortexMat);
  vortexPoints.frustumCulled = false;
  group.add(vortexPoints);

  // 4. Rain Streaks (LineSegments, single draw call)
  const rainCount = 420;
  const rainPos = new Float32Array(rainCount * 6);
  const rainSpeeds = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 26;
    const y = Math.random() * 14;
    const z = (Math.random() - 0.5) * 26;
    rainPos[i * 6] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x - 0.08;
    rainPos[i * 6 + 4] = y - 0.55;
    rainPos[i * 6 + 5] = z - 0.04;
    rainSpeeds[i] = 13 + Math.random() * 6;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbe7ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // 5. Drifting Fog Sheets
  const fogSheets: THREE.Mesh[] = [];
  const fogGeo = new THREE.PlaneGeometry(18, 18);
  const fogMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    map: softTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(fogGeo, fogMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((i - 1.5) * 5, 0.85 + i * 0.32, (i % 2 === 0 ? -1 : 1) * 3);
    fogSheets.push(m);
    group.add(m);
  }

  // 6. Lightning flash light
  const lightningLight = new THREE.DirectionalLight(0xe0f2fe, 0);
  lightningLight.position.set(-8, 22, -6);
  group.add(lightningLight);

  let lightningTimer = 3.5;
  let lightningFlash = 0;
  let initializedSky = false;

  const update: Weather3DController['update'] = ({
    dt,
    elapsed,
    weather,
    timeOfDay,
    heroX,
    heroZ,
    quality,
    sunLight,
    hemiLight,
    rimLight,
    scene,
    onLightning,
  }) => {
    const densityMul = quality === 'battery' ? 0.35 : quality === 'medium' ? 0.65 : 1.0;

    // Target atmosphere & sky gradient palette
    let targetSunInt = 1.85;
    let targetHemiInt = 0.72;
    let targetFogDensity = 0.011;
    let targetSunPos: [number, number, number] = [-16, 7.2, -18];
    let targetStarOpacity = 0;
    let targetBeamOpacity = 0;
    let targetSunGlow = 1.0;
    let targetNightFactor = 0.0;

    if (timeOfDay === 'day') {
      _targetSky.setHex(0xfde68a);
      _targetZenith.setHex(0x0284c7);
      _targetMidSky.setHex(0x7dd3fc);
      _targetSunColor.setHex(0xfff4d6);
      _targetHemiSky.setHex(0xe0f2fe);
      _targetHemiGround.setHex(0xd97706);
      targetSunInt = 1.95;
      targetHemiInt = 0.78;
      targetSunPos = [12, 20, -10];
      targetBeamOpacity = weather === 'clear' ? 0.06 : 0;
      targetSunGlow = 0.75;
      targetNightFactor = 0.0;
    } else if (timeOfDay === 'sunset') {
      _targetSky.setHex(0xfb923c);
      _targetZenith.setHex(0x3b1f5e);
      _targetMidSky.setHex(0xc2410c);
      _targetSunColor.setHex(0xff8e47);
      _targetHemiSky.setHex(0xfdba74);
      _targetHemiGround.setHex(0x9a3412);
      targetSunInt = 1.8;
      targetHemiInt = 0.72;
      targetSunPos = [-16, 6.2, -20];
      targetFogDensity = 0.0125;
      targetStarOpacity = 0.38;
      targetBeamOpacity = weather === 'clear' ? 0.085 : 0;
      targetSunGlow = 1.25;
      targetNightFactor = 0.25;
    } else {
      // Tunisian Nights — silver-blue moonlight + warm Sahara fire bounce
      _targetSky.setHex(0x132652);
      _targetZenith.setHex(0x03071a);
      _targetMidSky.setHex(0x0d1c42);
      _targetSunColor.setHex(0x9dc2ff);
      _targetHemiSky.setHex(0x284b96);
      _targetHemiGround.setHex(0x4a2511);
      targetSunInt = 0.94;
      targetHemiInt = 0.54;
      targetSunPos = [-13, 19, -15];
      targetFogDensity = 0.0115;
      targetStarOpacity = 0.96;
      targetBeamOpacity = 0;
      targetSunGlow = 0.38;
      targetNightFactor = 1.0;
    }

    // Weather overrides
    if (weather === 'sandstorm') {
      _tempWeatherTint.setHex(0xd99b4e);
      _targetSky.lerp(_tempWeatherTint, timeOfDay === 'night' ? 0.42 : 0.76);
      _targetMidSky.lerp(_tempWeatherTint, timeOfDay === 'night' ? 0.36 : 0.72);
      _targetZenith.lerp(_tempWeatherTint, timeOfDay === 'night' ? 0.24 : 0.55);
      targetFogDensity = 0.025;
      targetSunInt *= 0.86;
      targetStarOpacity *= 0.25;
      targetBeamOpacity = 0;
      targetSunGlow *= 0.55;
      targetNightFactor *= 0.4;
    } else if (weather === 'rain') {
      _tempWeatherTint.setHex(0x334155);
      _targetSky.lerp(_tempWeatherTint, timeOfDay === 'night' ? 0.55 : 0.8);
      _targetMidSky.lerp(_tempWeatherTint, 0.82);
      _targetZenith.lerp(_tempWeatherTint, 0.85);
      targetFogDensity = 0.022;
      targetSunInt *= 0.58;
      targetHemiInt *= 0.72;
      targetStarOpacity = 0;
      targetBeamOpacity = 0;
      targetSunGlow = 0.15;
      targetNightFactor *= 0.15;
    } else if (weather === 'fog') {
      _tempWeatherTint.setHex(0xcbd5e1);
      _targetSky.lerp(_tempWeatherTint, timeOfDay === 'night' ? 0.4 : 0.75);
      _targetMidSky.lerp(_tempWeatherTint, 0.65);
      targetFogDensity = 0.03;
      targetSunInt *= 0.7;
      targetStarOpacity *= 0.2;
      targetBeamOpacity = 0;
      targetSunGlow *= 0.35;
      targetNightFactor *= 0.35;
    }

    if (!initializedSky) {
      _skyColor.copy(_targetSky);
      skyUniforms.uTopColor.value.copy(_targetZenith);
      skyUniforms.uMidColor.value.copy(_targetMidSky);
      skyUniforms.uHorizonColor.value.copy(_targetSky);
      skyUniforms.uSunColor.value.copy(_targetSunColor);
      skyUniforms.uNightFactor.value = targetNightFactor;
      initializedSky = true;
    } else {
      const k = Math.min(1, dt * 2.2);
      _skyColor.lerp(_targetSky, k);
      skyUniforms.uTopColor.value.lerp(_targetZenith, k);
      skyUniforms.uMidColor.value.lerp(_targetMidSky, k);
      skyUniforms.uHorizonColor.value.lerp(_targetSky, k);
      skyUniforms.uSunColor.value.lerp(_targetSunColor, k);
      skyUniforms.uNightFactor.value = THREE.MathUtils.damp(
        skyUniforms.uNightFactor.value,
        targetNightFactor,
        2.2,
        dt
      );
    }

    skyUniforms.uTime.value = elapsed;
    _sunDir.set(targetSunPos[0], targetSunPos[1], targetSunPos[2]).normalize();
    skyUniforms.uSunDir.value.lerp(_sunDir, Math.min(1, dt * 2.0));
    skyUniforms.uSunGlow.value = THREE.MathUtils.damp(skyUniforms.uSunGlow.value, targetSunGlow, 2.5, dt);

    // Lightning during rain
    if (weather === 'rain') {
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 4.2 + Math.random() * 6.5;
        lightningFlash = 1.0;
        onLightning?.();
      }
    } else {
      lightningFlash = Math.max(0, lightningFlash - dt * 5);
    }

    if (lightningFlash > 0) {
      lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
      lightningLight.intensity = lightningFlash * 4.5;
      _tempWeatherTint.setHex(0xe0f2fe);
      _skyColor.lerp(_tempWeatherTint, lightningFlash * 0.55);
    } else {
      lightningLight.intensity = 0;
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_skyColor);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_skyColor);
      scene.fog.density = THREE.MathUtils.damp(scene.fog.density, targetFogDensity, 2.5, dt);
    }

    sunLight.color.lerp(_targetSunColor, Math.min(1, dt * 2.5));
    sunLight.intensity = THREE.MathUtils.damp(sunLight.intensity, targetSunInt, 2.5, dt);
    sunLight.position.x = THREE.MathUtils.damp(sunLight.position.x, targetSunPos[0], 2, dt);
    sunLight.position.y = THREE.MathUtils.damp(sunLight.position.y, targetSunPos[1], 2, dt);
    sunLight.position.z = THREE.MathUtils.damp(sunLight.position.z, targetSunPos[2], 2, dt);

    hemiLight.color.lerp(_targetHemiSky, Math.min(1, dt * 2.5));
    hemiLight.groundColor.lerp(_targetHemiGround, Math.min(1, dt * 2.5));
    hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, targetHemiInt, 2.5, dt);
    rimLight.intensity = THREE.MathUtils.damp(
      rimLight.intensity,
      timeOfDay === 'night' ? 0.85 : timeOfDay === 'sunset' ? 0.72 : 0.55,
      2.5,
      dt
    );

    // Stars & Sunbeams
    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, targetStarOpacity, 2.2, dt);
    stars.visible = starMat.opacity > 0.02;
    stars.rotation.y = elapsed * 0.008;
    if (stars.visible) {
      starMat.size = 0.68 + Math.sin(elapsed * 2.1) * 0.07;
    }

    beamMat.opacity = THREE.MathUtils.damp(beamMat.opacity, targetBeamOpacity, 2.5, dt);
    sunbeamGroup.visible = beamMat.opacity > 0.005 && quality !== 'battery';
    if (sunbeamGroup.visible) {
      sunbeamGroup.rotation.y = Math.sin(elapsed * 0.2) * 0.08;
    }

    // Continuous Sahara Desert Breeze + Intense Sandstorm + Hero Vortex
    const isSandstorm = weather === 'sandstorm';
    const targetSandOpacity = isSandstorm ? 0.78 : weather === 'rain' ? 0 : 0.22;
    const sandSpeedMul = isSandstorm ? 1.15 : 0.32;
    sandMat.opacity = THREE.MathUtils.damp(sandMat.opacity, targetSandOpacity, 3.2, dt);
    vortexMat.opacity = THREE.MathUtils.damp(vortexMat.opacity, isSandstorm ? 0.88 : 0, 3.5, dt);
    sandPoints.visible = sandMat.opacity > 0.02;
    vortexPoints.visible = vortexMat.opacity > 0.02;

    if (sandPoints.visible) {
      const ratio = isSandstorm ? 1 : 0.45;
      const activeSandCount = Math.floor(sandCount * densityMul * ratio);
      sandGeo.setDrawRange(0, activeSandCount);
      const attr = sandGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < activeSandCount; i++) {
        const sp = sandSpeeds[i] * sandSpeedMul;
        arr[i * 3] += sp * dt;
        arr[i * 3 + 1] += Math.sin(elapsed * 2.8 + i) * 0.35 * dt;
        arr[i * 3 + 2] += sp * 0.32 * dt;
        if (arr[i * 3] > 16) arr[i * 3] = -16;
        if (arr[i * 3 + 2] > 16) arr[i * 3 + 2] = -16;
        if (arr[i * 3 + 1] < 0.22) arr[i * 3 + 1] = 2.8;
        if (arr[i * 3 + 1] > 5.5) arr[i * 3 + 1] = 0.35;
      }
      attr.needsUpdate = true;
    }

    if (vortexPoints.visible) {
      const activeVortex = Math.floor(vortexCount * densityMul);
      vortexGeo.setDrawRange(0, activeVortex);
      const attr = vortexGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < activeVortex; i++) {
        vortexAngles[i] += dt * (4.2 + (i % 5) * 0.45);
        const rad = vortexRadii[i] + Math.sin(elapsed * 3 + i) * 0.14;
        arr[i * 3] = heroX + Math.cos(vortexAngles[i]) * rad;
        arr[i * 3 + 1] = BOARD_TOP_Y + vortexHeights[i] + Math.sin(elapsed * 4 + i) * 0.12;
        arr[i * 3 + 2] = heroZ + Math.sin(vortexAngles[i]) * rad;
      }
      attr.needsUpdate = true;
    }

    // Rain streaks
    rainMat.opacity = THREE.MathUtils.damp(rainMat.opacity, weather === 'rain' ? 0.58 : 0, 3.5, dt);
    rainLines.visible = rainMat.opacity > 0.02;
    if (rainLines.visible) {
      const activeRain = Math.floor(rainCount * densityMul);
      rainGeo.setDrawRange(0, activeRain * 2);
      const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < activeRain; i++) {
        const sp = rainSpeeds[i];
        arr[i * 6] -= sp * 0.12 * dt;
        arr[i * 6 + 1] -= sp * dt;
        arr[i * 6 + 2] -= sp * 0.06 * dt;
        if (arr[i * 6 + 1] < 0.15) {
          arr[i * 6] = (Math.random() - 0.5) * 26;
          arr[i * 6 + 1] = 12 + Math.random() * 3;
          arr[i * 6 + 2] = (Math.random() - 0.5) * 26;
        }
        arr[i * 6 + 3] = arr[i * 6] - 0.08;
        arr[i * 6 + 4] = arr[i * 6 + 1] - 0.55;
        arr[i * 6 + 5] = arr[i * 6 + 2] - 0.04;
      }
      attr.needsUpdate = true;
    }

    // Fog drift sheets
    fogMat.opacity = THREE.MathUtils.damp(fogMat.opacity, weather === 'fog' ? 0.36 : 0, 2.5, dt);
    fogSheets.forEach((m, idx) => {
      m.visible = fogMat.opacity > 0.015;
      if (m.visible) {
        m.position.x = Math.sin(elapsed * 0.25 + idx * 1.6) * 5.5;
        m.position.z = Math.cos(elapsed * 0.2 + idx * 1.2) * 4.5;
      }
    });
  };

  const dispose = () => {
    softTex.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    beamGeo.dispose();
    beamMat.dispose();
    sandGeo.dispose();
    sandMat.dispose();
    vortexGeo.dispose();
    vortexMat.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    fogGeo.dispose();
    fogMat.dispose();
  };

  return { group, update, dispose };
}
