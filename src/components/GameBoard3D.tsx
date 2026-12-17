import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  CloudFog,
  CloudLightning,
  Compass,
  Eye,
  KeyRound,
  Languages,
  Lock,
  Moon,
  Sparkles,
  Sun,
  Sunset,
  Ticket,
  Video,
  Wind,
} from 'lucide-react';
import { BOARD_SQUARES } from '../data/boardData';
import { getDialectForSquare } from '../data/tunisianSystems';
import { TOKEN_META, TRANSLATIONS } from '../data/translations';
import {
  ActiveSquareEncounter,
  CharacterAnimState,
  DiceSkinId,
  GraphicsQuality,
  Language,
  Player,
  PropertyState,
  ReactionBubble,
  RegionId,
  ResolvedTimeOfDay,
  ResolvedWeather,
  SquareWorldConfig,
  TimeOfDayMode,
  WeatherMode,
} from '../types/game';
import { createBoard3D, Board3DController } from '../three/board3d';
import { BOARD_TOP_Y, getCharacterSlotOffset, getSquare3DTransform } from '../three/boardLayout';
import { CharacterRig, createCharacterRig, updateCharacterAnimation } from '../three/characters';
import { createDice3D, Dice3DRig } from '../three/dice3d';
import {
  createEncounterStage3D,
  ENCOUNTER_CAM_POS,
  ENCOUNTER_CAM_TARGET,
  EncounterStage3DController,
} from '../three/encounterStage3d';
import { createParticles3D, ParticleBurstKind, Particles3DSystem } from '../three/particles3d';
import {
  createWeather3D,
  getSquareRegion,
  resolveTimeOfDay,
  resolveWeatherForSquare,
  Weather3DController,
} from '../three/weather3d';
import { sound } from '../utils/sound';

export interface BoardParticleEvent {
  id: number;
  playerId: string;
  kind: ParticleBurstKind;
}

export interface CashToast {
  id: number;
  text: string;
  positive: boolean;
}

interface GameBoard3DProps {
  players: Player[];
  currentPlayer: Player;
  properties: Record<number, PropertyState>;
  dice: [number, number];
  diceRollSeq: number;
  diceSkin?: DiceSkinId;
  isRolling: boolean;
  lotteryPot: number;
  turnNumber: number;
  language: Language;
  weatherMode: WeatherMode;
  timeOfDayMode: TimeOfDayMode;
  graphicsQuality: GraphicsQuality;
  isPhoneOpen: boolean;
  isMusicPlaying: boolean;
  reactionBubble: ReactionBubble | null;
  activeAnimOverrides: Record<string, { state: CharacterAnimState; until: number }>;
  particleEvent?: BoardParticleEvent | null;
  cashToast?: CashToast | null;
  onSelectSquare: (squareId: number) => void;
  onEnvironmentChange?: (
    region: RegionId,
    weather: ResolvedWeather,
    timeOfDay: ResolvedTimeOfDay
  ) => void;
  activeEncounter?: ActiveSquareEncounter | null;
  encounterConfig?: SquareWorldConfig | null;
  onEncounterTapProp?: () => void;
  onEncounterAnswerRiddle?: (optionIndex: 0 | 1) => void;
  onEncounterJailLocked?: () => void;
  onEncounterPayBail?: () => void;
  onEncounterUseJailCard?: () => void;
  onEncounterClose?: () => void;
  winnerId?: string | null;
  comedicAnimationsEnabled?: boolean;
}

interface ActorRuntime {
  playerId: string;
  rig: CharacterRig;
  rigKey: string;
  logicalSquare: number;
  visualX: number;
  visualZ: number;
  visualYaw: number;
  stepQueue: number[];
  stepFromX: number;
  stepFromZ: number;
  stepToX: number;
  stepToZ: number;
  stepProgress: number;
  isMoving: boolean;
}

function buildRigKey(p: Player): string {
  return `${p.token}|${p.characterSkin || 'classic'}|${p.outfit || 'classic'}|${p.pet || 'none'}|${p.accessory || 'none'}|${p.color}`;
}

const _vec3Target = new THREE.Vector3();
const _camGoal = new THREE.Vector3();

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const GameBoard3D: React.FC<GameBoard3DProps> = ({
  players,
  currentPlayer,
  properties,
  dice,
  diceRollSeq,
  diceSkin = 'ivory',
  isRolling,
  lotteryPot,
  turnNumber,
  language,
  weatherMode,
  timeOfDayMode,
  graphicsQuality,
  isPhoneOpen,
  isMusicPlaying,
  reactionBubble,
  activeAnimOverrides,
  particleEvent,
  cashToast,
  onSelectSquare,
  onEnvironmentChange,
  activeEncounter = null,
  encounterConfig = null,
  onEncounterTapProp,
  onEncounterAnswerRiddle,
  onEncounterJailLocked,
  onEncounterPayBail,
  onEncounterUseJailCard,
  onEncounterClose,
  winnerId = null,
  comedicAnimationsEnabled = true,
}) => {
  const t = TRANSLATIONS[language];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraMode, setCameraMode] = useState<'overview' | 'follow'>('overview');
  const [webglLost, setWebglLost] = useState(false);
  const [showAllSubtitles, setShowAllSubtitles] = useState(false);

  const currentRegion = getSquareRegion(currentPlayer.position);
  const resolvedWeather = resolveWeatherForSquare(weatherMode, currentPlayer.position, turnNumber);
  const resolvedTimeOfDay = resolveTimeOfDay(timeOfDayMode, turnNumber);

  useEffect(() => {
    onEnvironmentChange?.(currentRegion, resolvedWeather, resolvedTimeOfDay);
  }, [currentRegion, resolvedWeather, resolvedTimeOfDay, onEnvironmentChange]);

  // Mutable refs for zero-teardown Three.js render loop
  const propsRef = useRef({
    players,
    currentPlayer,
    properties,
    dice,
    diceSkin,
    language,
    activeAnimOverrides,
    cameraMode,
    resolvedWeather,
    resolvedTimeOfDay,
    graphicsQuality,
    isPhoneOpen,
    isMusicPlaying,
    onSelectSquare,
    activeEncounter,
    encounterConfig,
    onEncounterTapProp,
    onEncounterJailLocked,
    winnerId,
    comedicAnimationsEnabled,
  });
  propsRef.current = {
    players,
    currentPlayer,
    properties,
    dice,
    diceSkin,
    language,
    activeAnimOverrides,
    cameraMode,
    resolvedWeather,
    resolvedTimeOfDay,
    graphicsQuality,
    isPhoneOpen,
    isMusicPlaying,
    onSelectSquare,
    activeEncounter,
    encounterConfig,
    onEncounterTapProp,
    onEncounterJailLocked,
    winnerId,
    comedicAnimationsEnabled,
  };

  const boardCtrlRef = useRef<Board3DController | null>(null);
  const encounterStageRef = useRef<EncounterStage3DController | null>(null);
  const diceCtrlRef = useRef<Dice3DRig | null>(null);
  const particlesRef = useRef<Particles3DSystem | null>(null);
  const weatherCtrlRef = useRef<Weather3DController | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const isSoftwareGlRef = useRef(false);
  const actorsRef = useRef<Map<string, ActorRuntime>>(new Map());
  const sceneRef = useRef<THREE.Scene | null>(null);
  const lastRollSeqRef = useRef<number>(diceRollSeq);
  const lastLangRef = useRef<Language>(language);
  const lastParticleIdRef = useRef<number>(0);
  const lastEncounterIdRef = useRef<number | null>(null);
  const returningFromEncounterRef = useRef(false);
  const userInteractingRef = useRef(false);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    const initQuality = propsRef.current.graphicsQuality;
    const maxDpr = initQuality === 'battery' ? 1 : initQuality === 'medium' ? 1.5 : 2;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && initQuality !== 'battery',
      powerPreference: initQuality === 'battery' ? 'low-power' : 'high-performance',
    });
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    renderer.shadowMap.enabled = !isSoftwareGl && initQuality !== 'battery';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0xfb923c);
    scene.fog = new THREE.FogExp2(0xfb923c, 0.012);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 240);
    camera.position.set(0, 15.8, 19.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 8.0;
    controls.maxDistance = 38;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.24;
    controls.target.set(0, 0.35, 0);
    controls.update();

    controls.addEventListener('start', () => {
      userInteractingRef.current = true;
    });
    controls.addEventListener('end', () => {
      userInteractingRef.current = false;
    });

    // Warm Sahara sunset sun + desert sky hemisphere fill
    const hemi = new THREE.HemisphereLight(0xfdba74, 0x9a3412, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xff8e47, 1.8);
    sun.position.set(-16, 6.2, -20);
    sun.castShadow = !isSoftwareGl && initQuality !== 'battery';
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 64;
    sun.shadow.camera.left = -18.5;
    sun.shadow.camera.right = 18.5;
    sun.shadow.camera.top = 18.5;
    sun.shadow.camera.bottom = -18.5;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    sunLightRef.current = sun;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 0.7);
    rimLight.position.set(12, 8, 12);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const boardCtrl = createBoard3D(maxAniso, propsRef.current.language);
    boardCtrlRef.current = boardCtrl;
    scene.add(boardCtrl.root);

    const diceCtrl = createDice3D(maxAniso, propsRef.current.diceSkin || 'ivory');
    diceCtrlRef.current = diceCtrl;
    scene.add(diceCtrl.group);

    const particles = createParticles3D();
    particlesRef.current = particles;
    scene.add(particles.group);

    const weatherCtrl = createWeather3D();
    weatherCtrlRef.current = weatherCtrl;
    scene.add(weatherCtrl.group);

    const encounterStage = createEncounterStage3D();
    encounterStageRef.current = encounterStage;
    scene.add(encounterStage.root);

    // Golden Victory Celebration Spotlight & Halo Rings (active on match win)
    const victoryGroup = new THREE.Group();
    victoryGroup.visible = false;
    const victoryBeamGeo = new THREE.CylinderGeometry(0.65, 1.38, 7.2, 24, 1, true);
    const victoryBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const victoryBeam = new THREE.Mesh(victoryBeamGeo, victoryBeamMat);
    victoryBeam.position.y = 3.6;
    victoryGroup.add(victoryBeam);

    const victoryRingGeo = new THREE.TorusGeometry(1.08, 0.055, 10, 40);
    const victoryRingMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.9,
    });
    const victoryRingOuter = new THREE.Mesh(victoryRingGeo, victoryRingMat);
    victoryRingOuter.rotation.x = Math.PI / 2;
    victoryRingOuter.position.y = 0.12;
    victoryGroup.add(victoryRingOuter);

    const victoryRingHaloGeo = new THREE.TorusGeometry(0.76, 0.04, 8, 32);
    const victoryRingHalo = new THREE.Mesh(victoryRingHaloGeo, victoryRingMat);
    victoryRingHalo.position.y = 2.05;
    victoryGroup.add(victoryRingHalo);

    const victoryLight = new THREE.PointLight(0xfacc15, 0, 9.5, 1.5);
    victoryLight.position.set(0, 2.4, 0);
    victoryGroup.add(victoryLight);
    scene.add(victoryGroup);
    let fireworkCooldown = 0;

    // Spawn 3D character rigs for each player (2-6 players)
    const actors = new Map<string, ActorRuntime>();
    propsRef.current.players.forEach((p) => {
      const rig = createCharacterRig(p.token, p.color, p.characterSkin || 'classic', {
        outfit: p.outfit,
        pet: p.pet,
        accessory: p.accessory,
      });
      const tr = getSquare3DTransform(p.position);
      const sameSq = propsRef.current.players.filter((pl) => !pl.bankrupt && pl.position === p.position);
      const slot = sameSq.findIndex((pl) => pl.id === p.id);
      const off = getCharacterSlotOffset(Math.max(0, slot), sameSq.length);
      rig.root.position.set(tr.x + off.dx, BOARD_TOP_Y, tr.z + off.dz);
      rig.root.rotation.y = tr.walkYaw;
      rig.root.visible = !p.bankrupt;
      scene.add(rig.root);

      actors.set(p.id, {
        playerId: p.id,
        rig,
        rigKey: buildRigKey(p),
        logicalSquare: p.position,
        visualX: tr.x + off.dx,
        visualZ: tr.z + off.dz,
        visualYaw: tr.walkYaw,
        stepQueue: [],
        stepFromX: tr.x + off.dx,
        stepFromZ: tr.z + off.dz,
        stepToX: tr.x + off.dx,
        stepToZ: tr.z + off.dz,
        stepProgress: 1,
        isMoving: false,
      });
    });
    actorsRef.current = actors;

    boardCtrl.syncProperties(
      propsRef.current.properties,
      propsRef.current.players,
      propsRef.current.currentPlayer.position
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast tap/click on 3D board squares
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 8) return; // Dragging camera, not tapping square
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (propsRef.current.activeEncounter) {
        const stageHits = raycaster.intersectObjects(encounterStage.interactiveMeshes, false);
        if (stageHits.length > 0) {
          propsRef.current.onEncounterTapProp?.();
        }
        return;
      }

      const hits = raycaster.intersectObjects(boardCtrl.clickableTiles, false);
      if (hits.length > 0) {
        const sqId = hits[0].object.userData.squareId;
        if (typeof sqId === 'number') {
          propsRef.current.onSelectSquare(sqId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for mobile portrait/landscape & desktop splits
    const handleResize = () => {
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Main animation loop with mobile battery frame-pacing & visibility pause
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastFramePerf = performance.now();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        clock.getDelta();
        lastFramePerf = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      if (document.hidden) {
        if (isSoftwareGl) frameId = window.setTimeout(tick, 200);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      const nowPerf = performance.now();
      const currentQuality = propsRef.current.graphicsQuality;
      if (!isSoftwareGl && currentQuality === 'battery' && nowPerf - lastFramePerf < 32) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastFramePerf = nowPerf;

      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const {
        players: currPlayers,
        currentPlayer: currPlayer,
        activeAnimOverrides: overrides,
        cameraMode: camMode,
        resolvedWeather: rWeather,
        resolvedTimeOfDay: rTime,
        isPhoneOpen: phoneOpen,
        isMusicPlaying: musicPlaying,
      } = propsRef.current;

      // Update 3D dice physics & bounce dust bursts
      diceCtrl.update(dt, (bx, by, bz) => {
        sound.diceBounce();
        particles.burst(bx, by, bz, 'dust', 7);
      });

      // Update 3D coin / alert / dust particles
      particles.update(dt);

      // Update living Tunisian desert, Bedouin tents, camels, oases, carpets, boats & lanterns
      boardCtrl.updateEnvironment(elapsed, rWeather, rTime, dt, currentQuality);

      // Animate all character rigs (2-6 players) & step-by-step path walking
      const nowMs = Date.now();
      const allowComedic = propsRef.current.comedicAnimationsEnabled;
      currPlayers.forEach((p) => {
        const actor = actors.get(p.id);
        if (!actor) return;
        const activeOverride = overrides[p.id];
        const showBankruptShock =
          p.bankrupt &&
          allowComedic &&
          Boolean(
            activeOverride &&
              activeOverride.state === 'bankrupt_shock' &&
              activeOverride.until > nowMs
          );
        actor.rig.root.visible = !p.bankrupt || showBankruptShock;
        if (p.bankrupt && !showBankruptShock) return;

        // Start next step if queued
        if (!actor.isMoving && actor.stepQueue.length > 0 && !p.bankrupt) {
          const nextSq = actor.stepQueue.shift()!;
          const tr = getSquare3DTransform(nextSq);
          const isFinal = actor.stepQueue.length === 0;
          let off = { dx: 0, dz: 0 };
          if (isFinal) {
            const sameSq = currPlayers.filter((pl) => !pl.bankrupt && pl.position === nextSq);
            const slot = sameSq.findIndex((pl) => pl.id === p.id);
            off = getCharacterSlotOffset(Math.max(0, slot), sameSq.length);
          }
          actor.stepFromX = actor.visualX;
          actor.stepFromZ = actor.visualZ;
          actor.stepToX = tr.x + off.dx;
          actor.stepToZ = tr.z + off.dz;
          actor.stepProgress = 0;
          actor.isMoving = true;
          actor.logicalSquare = nextSq;
        }

        let animState: CharacterAnimState = 'idle';

        if (actor.isMoving) {
          const fast = actor.stepQueue.length >= 4;
          const stepSpeed = fast ? 6.2 : 4.6;
          actor.stepProgress = Math.min(1, actor.stepProgress + dt * stepSpeed);
          const ease = actor.stepProgress;
          actor.visualX = THREE.MathUtils.lerp(actor.stepFromX, actor.stepToX, ease);
          actor.visualZ = THREE.MathUtils.lerp(actor.stepFromZ, actor.stepToZ, ease);

          const dx = actor.stepToX - actor.stepFromX;
          const dz = actor.stepToZ - actor.stepFromZ;
          if (Math.hypot(dx, dz) > 0.01) {
            const targetYaw = Math.atan2(dx, dz);
            actor.visualYaw += shortestAngleDiff(actor.visualYaw, targetYaw) * Math.min(1, dt * 14);
          }

          actor.rig.root.position.set(actor.visualX, BOARD_TOP_Y, actor.visualZ);
          actor.rig.root.rotation.y = actor.visualYaw;
          animState = fast ? 'run' : 'walk';

          if (actor.stepProgress >= 1) {
            actor.isMoving = false;
          }
        } else {
          // Ensure standing neatly in assigned slot (or inside Bardo Prison bars if jailed)
          const tr = getSquare3DTransform(p.position);
          const sameSq = currPlayers.filter((pl) => !pl.bankrupt && pl.position === p.position);
          const slot = sameSq.findIndex((pl) => pl.id === p.id);
          const off = getCharacterSlotOffset(Math.max(0, slot), sameSq.length);
          const isJailed = p.inJail && p.position === 10;
          const slotScale = isJailed ? 0.55 : 1;
          const targetYaw = isJailed ? Math.PI / 4 : tr.walkYaw;
          actor.visualX = THREE.MathUtils.damp(actor.visualX, tr.x + off.dx * slotScale, 8, dt);
          actor.visualZ = THREE.MathUtils.damp(actor.visualZ, tr.z + off.dz * slotScale, 8, dt);
          actor.visualYaw += shortestAngleDiff(actor.visualYaw, targetYaw) * Math.min(1, dt * 8);
          actor.rig.root.position.set(actor.visualX, BOARD_TOP_Y, actor.visualZ);
          actor.rig.root.rotation.y = actor.visualYaw;

          if (activeOverride && activeOverride.until > nowMs) {
            if (
              !allowComedic &&
              (activeOverride.state === 'slap_loss' || activeOverride.state === 'bankrupt_shock')
            ) {
              animState = 'react';
            } else {
              animState = activeOverride.state;
            }
          }
        }

        const isUsingPhone = p.id === currPlayer.id && (phoneOpen || musicPlaying);
        const winnerDance: CharacterAnimState =
          Math.floor(elapsed / 2.6) % 2 === 0 ? 'victory' : 'tunisian_dance';
        const effectiveAnim: CharacterAnimState =
          propsRef.current.winnerId === p.id ? winnerDance : animState;
        updateCharacterAnimation(actor.rig, effectiveAnim, elapsed, p.inJail && !actor.isMoving, isUsingPhone);
      });

      // Golden Victory Celebration 3D Spotlight & Firework Bursts
      const activeWinnerId = propsRef.current.winnerId;
      const winnerActor = activeWinnerId ? actors.get(activeWinnerId) : undefined;
      if (winnerActor && !propsRef.current.activeEncounter) {
        victoryGroup.visible = true;
        victoryGroup.position.set(winnerActor.visualX, BOARD_TOP_Y, winnerActor.visualZ);
        victoryBeamMat.opacity = 0.18 + Math.sin(elapsed * 4.2) * 0.07;
        victoryRingOuter.rotation.z = elapsed * 1.4;
        victoryRingHalo.rotation.y = elapsed * 2.2;
        victoryRingHalo.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2.0) * 0.25;
        victoryLight.intensity = 3.2 + Math.sin(elapsed * 5.0) * 0.9;

        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0) {
          fireworkCooldown = 0.85;
          particles.burst(
            winnerActor.visualX,
            BOARD_TOP_Y + 1.3,
            winnerActor.visualZ,
            'firework',
            18
          );
          particles.burst(
            (Math.random() - 0.5) * 4.5,
            BOARD_TOP_Y + 2.4 + Math.random() * 1.2,
            (Math.random() - 0.5) * 4.5,
            'gold',
            14
          );
        }
      } else {
        victoryGroup.visible = false;
        victoryLight.intensity = 0;
        fireworkCooldown = 0;
      }

      // Update dynamic weather (Sahara sandstorms, rain, lightning, fog, sunbeams, night stars)
      const heroActor = actors.get(currPlayer.id);
      weatherCtrl.update({
        dt,
        elapsed,
        weather: rWeather,
        timeOfDay: rTime,
        heroX: heroActor?.visualX ?? 0,
        heroZ: heroActor?.visualZ ?? 0,
        quality: currentQuality,
        sunLight: sun,
        hemiLight: hemi,
        rimLight,
        scene,
        onLightning: () => {
          window.setTimeout(() => sound.thunder(), 260);
        },
      });

      // Smooth Camera Flight into 3D Square World Encounter OR Main Board View
      const currEncounter = propsRef.current.activeEncounter;
      encounterStage.update(
        dt,
        elapsed,
        false,
        {
          onJailLocked: () => propsRef.current.onEncounterJailLocked?.(),
        },
        0
      );

      if (currEncounter) {
        controls.maxDistance = 60;
        if (!userInteractingRef.current) {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, ENCOUNTER_CAM_TARGET.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, ENCOUNTER_CAM_TARGET.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, ENCOUNTER_CAM_TARGET.z, 5.5, dt);

          const camDrift = Math.sin(elapsed * 0.45) * 0.55;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, ENCOUNTER_CAM_POS.x + camDrift, 4.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, ENCOUNTER_CAM_POS.y, 4.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, ENCOUNTER_CAM_POS.z, 4.5, dt);
        }
      } else {
        if (returningFromEncounterRef.current) {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.35, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 5.5, dt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5.0, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 15.8, 5.0, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, 19.2, 5.0, dt);
          if (Math.abs(camera.position.z - 19.2) < 0.35) {
            returningFromEncounterRef.current = false;
            controls.maxDistance = 38;
          }
        } else if (!userInteractingRef.current) {
          controls.maxDistance = 38;
          if (camMode === 'follow') {
            const activeActor = actors.get(currPlayer.id);
            if (activeActor) {
              _vec3Target.set(activeActor.visualX, BOARD_TOP_Y + 0.7, activeActor.visualZ);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _vec3Target.x, 5.5, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _vec3Target.y, 5.5, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _vec3Target.z, 5.5, dt);

              _camGoal.set(
                activeActor.visualX * 1.15 + 3.8,
                6.6,
                activeActor.visualZ * 1.15 + 5.2
              );
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4.2, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4.2, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4.2, dt);
            }
          } else {
            controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 4.5, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.3, 4.5, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 4.5, dt);
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      boardCtrl.dispose();
      encounterStage.dispose();
      encounterStageRef.current = null;
      victoryBeamGeo.dispose();
      victoryBeamMat.dispose();
      victoryRingGeo.dispose();
      victoryRingHaloGeo.dispose();
      victoryRingMat.dispose();
      diceCtrl.dispose();
      particles.dispose();
      weatherCtrl.dispose();
      envRT.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sunLightRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Apply runtime Graphics Quality (pixelRatio & shadows) without recreating WebGL context
  useEffect(() => {
    const renderer = rendererRef.current;
    const sun = sunLightRef.current;
    if (!renderer) return;
    const isSoft = isSoftwareGlRef.current;
    const maxDpr = graphicsQuality === 'battery' ? 1 : graphicsQuality === 'medium' ? 1.5 : 2;
    renderer.setPixelRatio(isSoft ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    const shadowsEnabled = !isSoft && graphicsQuality !== 'battery';
    renderer.shadowMap.enabled = shadowsEnabled;
    if (sun) sun.castShadow = shadowsEnabled;
  }, [graphicsQuality]);

  // Sync player positions, 2-6 player roster, & equipped character customization cleanly
  useEffect(() => {
    const scene = sceneRef.current;
    const activeIds = new Set(players.map((p) => p.id));
    actorsRef.current.forEach((actor, id) => {
      if (!activeIds.has(id)) {
        if (scene) scene.remove(actor.rig.root);
        actorsRef.current.delete(id);
      }
    });

    players.forEach((p) => {
      let actor = actorsRef.current.get(p.id);
      const wantedKey = buildRigKey(p);
      if (!actor && scene) {
        const rig = createCharacterRig(p.token, p.color, p.characterSkin || 'classic', {
          outfit: p.outfit,
          pet: p.pet,
          accessory: p.accessory,
        });
        const tr = getSquare3DTransform(p.position);
        const sameSq = players.filter((pl) => !pl.bankrupt && pl.position === p.position);
        const slot = sameSq.findIndex((pl) => pl.id === p.id);
        const off = getCharacterSlotOffset(Math.max(0, slot), sameSq.length);
        rig.root.position.set(tr.x + off.dx, BOARD_TOP_Y, tr.z + off.dz);
        rig.root.rotation.y = tr.walkYaw;
        rig.root.visible = !p.bankrupt;
        scene.add(rig.root);
        actor = {
          playerId: p.id,
          rig,
          rigKey: wantedKey,
          logicalSquare: p.position,
          visualX: tr.x + off.dx,
          visualZ: tr.z + off.dz,
          visualYaw: tr.walkYaw,
          stepQueue: [],
          stepFromX: tr.x + off.dx,
          stepFromZ: tr.z + off.dz,
          stepToX: tr.x + off.dx,
          stepToZ: tr.z + off.dz,
          stepProgress: 1,
          isMoving: false,
        };
        actorsRef.current.set(p.id, actor);
      }
      if (!actor) return;

      if (scene && actor.rigKey !== wantedKey) {
        const prevPos = actor.rig.root.position.clone();
        const prevRotY = actor.rig.root.rotation.y;
        const prevVis = actor.rig.root.visible;
        scene.remove(actor.rig.root);
        const nextRig = createCharacterRig(p.token, p.color, p.characterSkin || 'classic', {
          outfit: p.outfit,
          pet: p.pet,
          accessory: p.accessory,
        });
        nextRig.root.position.copy(prevPos);
        nextRig.root.rotation.y = prevRotY;
        nextRig.root.visible = prevVis;
        scene.add(nextRig.root);
        actor.rig = nextRig;
        actor.rigKey = wantedKey;
      }

      const lastQueued =
        actor.stepQueue.length > 0
          ? actor.stepQueue[actor.stepQueue.length - 1]
          : actor.logicalSquare;

      if (p.position !== lastQueued) {
        const diff = (p.position - lastQueued + 40) % 40;
        if (diff > 0 && diff <= 12) {
          for (let s = 1; s <= diff; s++) {
            actor.stepQueue.push((lastQueued + s) % 40);
          }
        } else {
          // Teleport (e.g. Go To Jail or card move > 12)
          actor.stepQueue = [p.position];
        }
      }
    });
  }, [players]);

  // Sync equipped 3D dice skin
  useEffect(() => {
    diceCtrlRef.current?.setSkin(diceSkin || 'ivory');
  }, [diceSkin]);

  // Trigger 3D dice physics animation on new roll
  useEffect(() => {
    if (diceRollSeq !== lastRollSeqRef.current) {
      lastRollSeqRef.current = diceRollSeq;
      diceCtrlRef.current?.startRoll(dice[0], dice[1]);
    }
  }, [dice, diceRollSeq]);

  // Sync board textures when language switches
  useEffect(() => {
    if (language !== lastLangRef.current) {
      lastLangRef.current = language;
      boardCtrlRef.current?.updateLanguage(language);
    }
  }, [language]);

  // Sync ownership bars, 3D shops/hotels, and active highlight ring
  useEffect(() => {
    boardCtrlRef.current?.syncProperties(properties, players, currentPlayer.position);
  }, [properties, players, currentPlayer.position]);

  // Trigger 3D particle bursts on buy / GO / win / rent / jail events
  useEffect(() => {
    if (!particleEvent || particleEvent.id === lastParticleIdRef.current) return;
    lastParticleIdRef.current = particleEvent.id;
    const actor = actorsRef.current.get(particleEvent.playerId);
    if (!actor) return;
    particlesRef.current?.burst(
      actor.visualX,
      BOARD_TOP_Y + 0.85,
      actor.visualZ,
      particleEvent.kind,
      particleEvent.kind === 'gold' ? 18 : 14
    );
  }, [particleEvent]);

  // Enter / Update / Leave 3D Interactive Square World Stage
  useEffect(() => {
    const stage = encounterStageRef.current;
    if (!stage) return;

    if (!activeEncounter || !encounterConfig) {
      if (lastEncounterIdRef.current !== null) {
        lastEncounterIdRef.current = null;
        returningFromEncounterRef.current = true;
        stage.leaveEncounter();
      }
      return;
    }

    if (lastEncounterIdRef.current !== activeEncounter.id) {
      lastEncounterIdRef.current = activeEncounter.id;
      returningFromEncounterRef.current = false;
      const actorPlayer = players.find((p) => p.id === activeEncounter.playerId) || currentPlayer;
      stage.enterEncounter({
        token: actorPlayer.token,
        color: actorPlayer.color,
        skinId: actorPlayer.characterSkin || 'classic',
        config: encounterConfig,
        alreadyLockedInCell: activeEncounter.lockedInCell,
      });
    }

    stage.setMissionProgress(activeEncounter.missionStep, activeEncounter.missionDone);
    if (activeEncounter.lockedInCell) {
      stage.setJailLocked(true);
    }
  }, [activeEncounter, encounterConfig, players, currentPlayer]);

  const diceSum = dice[0] + dice[1];
  const reactionSpeaker = reactionBubble
    ? players.find((p) => p.id === reactionBubble.playerId)
    : null;
  const encounterSquare = activeEncounter ? BOARD_SQUARES[activeEncounter.squareId] : null;
  const encounterPlayer = activeEncounter
    ? players.find((p) => p.id === activeEncounter.playerId) || currentPlayer
    : null;
  const encounterDialect = activeEncounter ? getDialectForSquare(activeEncounter.squareId) : null;

  return (
    <div className="relative w-full h-[50vh] min-h-[320px] sm:h-[58vh] lg:h-[680px] rounded-2xl overflow-hidden border-2 border-[#164E9F]/25 shadow-lg bg-amber-950">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglLost && (
        <div className="absolute inset-0 bg-[#FAF7F0] flex items-center justify-center p-4 text-center">
          <p className="text-sm font-bold text-slate-700">{t.appTitle}</p>
        </div>
      )}

      {/* Top HUD: Live 3D Dice Result, Lottery Pot & Cash Toast (No backdrop-blur over WebGL) */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-start justify-between gap-2 pointer-events-none">
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0F172A]/90 text-white shadow-md border border-white/15">
            <span className="w-5 h-5 rounded-md bg-white text-[#0F172A] text-xs font-black flex items-center justify-center tabular-nums">
              {isRolling ? '·' : dice[0]}
            </span>
            <span className="w-5 h-5 rounded-md bg-white text-[#C8102E] text-xs font-black flex items-center justify-center tabular-nums">
              {isRolling ? '·' : dice[1]}
            </span>
            <span className="text-xs font-extrabold tabular-nums text-amber-300">
              {isRolling ? t.rolling : `= ${diceSum}`}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#164E9F]/95 text-white shadow-sm text-[11px] font-bold">
            <Ticket className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="tabular-nums">
              {lotteryPot} {t.tnd}
            </span>
          </div>
        </div>

        {/* Floating Cash Delta Toast */}
        {cashToast && (
          <div
            key={cashToast.id}
            className={`px-3 py-1.5 rounded-xl shadow-lg border text-xs sm:text-sm font-black tabular-nums ${
              cashToast.positive
                ? 'bg-emerald-600 text-white border-emerald-300'
                : 'bg-[#C8102E] text-white border-rose-300'
            }`}
          >
            {cashToast.text}
          </div>
        )}

        {/* Top-Right Weather Badge + Camera Mode Toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#0F172A]/85 text-white border border-white/15 shadow-md text-[11px] font-bold inline-flex items-center gap-1.5">
            {resolvedWeather === 'sandstorm' ? (
              <Wind className="w-3.5 h-3.5 text-amber-300" />
            ) : resolvedWeather === 'rain' ? (
              <CloudLightning className="w-3.5 h-3.5 text-sky-300" />
            ) : resolvedWeather === 'fog' ? (
              <CloudFog className="w-3.5 h-3.5 text-slate-300" />
            ) : resolvedTimeOfDay === 'night' ? (
              <Moon className="w-3.5 h-3.5 text-indigo-300" />
            ) : resolvedTimeOfDay === 'sunset' ? (
              <Sunset className="w-3.5 h-3.5 text-orange-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className="hidden sm:inline">
              {resolvedWeather === 'sandstorm'
                ? t.sandstorm
                : resolvedWeather === 'rain'
                ? t.rainThunder
                : resolvedWeather === 'fog'
                ? t.foggy
                : resolvedTimeOfDay === 'night'
                ? t.nightTime
                : resolvedTimeOfDay === 'sunset'
                ? t.sunsetTime
                : t.sunny}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.click();
              setCameraMode((m) => (m === 'overview' ? 'follow' : 'overview'));
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/95 text-[#164E9F] border border-slate-200 shadow-md text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            {cameraMode === 'follow' ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>{t.fitBoard}</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5" />
                <span>{TOKEN_META[currentPlayer.token].name[language].split(' ')[0]}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Funny Character Reaction Speech Bubble */}
      {!activeEncounter && reactionBubble && reactionSpeaker && (
        <div className="absolute bottom-3 left-3 right-3 z-10 flex justify-center pointer-events-none">
          <div
            className={`max-w-sm px-3.5 py-2 rounded-2xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 ${
              reactionBubble.mood === 'grumpy'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            <span className="font-extrabold shrink-0">{reactionSpeaker.name}:</span>
            <span className="truncate">“{reactionBubble.text}”</span>
          </div>
        </div>
      )}

      {/* Interactive 3D Square World Encounter HUD (No backdrop-blur over WebGL) */}
      {activeEncounter && encounterConfig && encounterSquare && (
        <div
          dir={language === 'ar' ? 'rtl' : 'ltr'}
          className="absolute bottom-2.5 left-2.5 right-2.5 z-20 rounded-2xl bg-[#0F172A]/95 border border-amber-400/35 text-white p-3 sm:p-3.5 shadow-2xl space-y-2.5"
        >
          {/* Encounter Header: Square & NPC Badge + Voice Recording Status + Subtitles Toggle */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-extrabold text-amber-300">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{encounterSquare.name[language]}</span>
                {encounterDialect && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-[10px] text-amber-200 border border-amber-300/30">
                    {encounterDialect.dialectName[language]}
                  </span>
                )}
                {activeEncounter.mode === 'explore' && (
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-sky-200">
                    {t.exploreModeHint}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-black text-white truncate">
                {encounterConfig.npcName[language]} ·{' '}
                <span className="text-slate-300 font-semibold">{encounterConfig.npcRole[language]}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setShowAllSubtitles((prev) => !prev);
                }}
                className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 ${
                  showAllSubtitles
                    ? 'bg-[#164E9F] border-sky-400 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{t.allSubtitlesToggle}</span>
              </button>
            </div>
          </div>

          {/* Spoken Dialogue + Subtitles (Arabic / French / English) */}
          <div className="px-3 py-2 rounded-xl bg-slate-800/95 border border-white/10 space-y-1.5">
            <p className="text-xs sm:text-sm font-bold text-amber-50 leading-relaxed">
              “{encounterConfig.dialogue[language]}”
            </p>
            {showAllSubtitles && (
              <div className="pt-1.5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                <div dir="rtl" className="px-2 py-1 rounded-lg bg-slate-900/80 text-amber-200 font-semibold">
                  <span className="text-[9px] font-black text-slate-400 ml-1">AR</span>
                  {encounterConfig.dialogue.ar}
                </div>
                <div dir="ltr" className="px-2 py-1 rounded-lg bg-slate-900/80 text-sky-100 font-semibold">
                  <span className="text-[9px] font-black text-slate-400 mr-1">FR</span>
                  {encounterConfig.dialogue.fr}
                </div>
                <div dir="ltr" className="px-2 py-1 rounded-lg bg-slate-900/80 text-slate-100 font-semibold">
                  <span className="text-[9px] font-black text-slate-400 mr-1">EN</span>
                  {encounterConfig.dialogue.en}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Prison / Riddle / Mission Actions */}
          {encounterConfig.missionKind === 'jail_arrest' ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-rose-200 font-bold">
                <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {activeEncounter.lockedInCell
                    ? encounterConfig.missionPrompt[language]
                    : t.jailCellWaitHint}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeEncounter.isJailPenalty && encounterPlayer && onEncounterPayBail && (
                  <button
                    type="button"
                    disabled={encounterPlayer.cash < 50}
                    onClick={onEncounterPayBail}
                    className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{t.payBail}</span>
                  </button>
                )}
                {activeEncounter.isJailPenalty &&
                  encounterPlayer &&
                  encounterPlayer.getOutOfJailCards > 0 &&
                  onEncounterUseJailCard && (
                    <button
                      type="button"
                      onClick={onEncounterUseJailCard}
                      className="min-h-[44px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold"
                    >
                      {t.useJailCard}
                    </button>
                  )}
                {onEncounterClose && (
                  <button
                    type="button"
                    onClick={onEncounterClose}
                    className="min-h-[44px] px-4 rounded-xl bg-[#164E9F] hover:bg-[#1e5ec0] text-white text-xs sm:text-sm font-extrabold ml-auto"
                  >
                    {t.continueJourney}
                  </button>
                )}
              </div>
            </div>
          ) : encounterConfig.riddle && !activeEncounter.riddleAnswered ? (
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-sky-200">
                {encounterConfig.riddle.question[language]}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {encounterConfig.riddle.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onEncounterAnswerRiddle?.(idx as 0 | 1)}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-[#164E9F] border border-white/15 text-xs sm:text-sm font-bold text-white text-start"
                  >
                    {opt[language]}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  {activeEncounter.missionDone ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      {t.missionCompleted}
                      {activeEncounter.mode === 'landing' && encounterConfig.missionRewardTnd > 0
                        ? ` (+${encounterConfig.missionRewardTnd} ${t.tnd})`
                        : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      {encounterConfig.missionTitle[language]} ({activeEncounter.missionStep}/
                      {activeEncounter.missionTarget})
                    </span>
                  )}
                </div>
                {!activeEncounter.missionDone && (
                  <p className="text-[11px] text-slate-300 truncate">{t.tap3dPropsHint}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!activeEncounter.missionDone && onEncounterTapProp && (
                  <button
                    type="button"
                    onClick={onEncounterTapProp}
                    className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold"
                  >
                    {encounterConfig.missionActionLabel[language]} ({activeEncounter.missionStep}/
                    {activeEncounter.missionTarget})
                  </button>
                )}
                {onEncounterClose && (
                  <button
                    type="button"
                    onClick={onEncounterClose}
                    className="min-h-[44px] px-4 rounded-xl bg-[#164E9F] hover:bg-[#1e5ec0] text-white text-xs sm:text-sm font-extrabold"
                  >
                    {t.continueJourney}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
