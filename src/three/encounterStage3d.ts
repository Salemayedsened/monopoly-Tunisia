import * as THREE from 'three';
import {
  CharacterSkinId,
  NpcOutfitId,
  SquareWorldConfig,
  TokenId,
  VoiceEmotion,
  WorldSceneTheme,
} from '../types/game';
import {
  CharacterRig,
  createCharacterRig,
  createNpcRig,
  NpcRig,
  setCharacterAttire,
  setCharacterWorried,
  updateCharacterAnimation,
  updateNpcAnimation,
} from './characters';

export const ENCOUNTER_STAGE_CENTER = new THREE.Vector3(0, 0, -48);
export const ENCOUNTER_CAM_POS = new THREE.Vector3(0.4, 3.65, -39.4);
export const ENCOUNTER_CAM_TARGET = new THREE.Vector3(0, 1.15, -48.0);

interface BuiltCamel {
  root: THREE.Group;
  body: THREE.Group;
  neck: THREE.Group;
  legs: THREE.Mesh[];
  riderSeat: THREE.Group;
}

function makeMat(
  color: number,
  roughness = 0.7,
  metalness = 0.08,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function createStageCamel(): BuiltCamel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.15;
  root.add(body);

  const furMat = makeMat(0xd99b52, 0.85, 0.02);
  const saddleMat = makeMat(0xc8102e, 0.72, 0.06);
  const goldMat = makeMat(0xfacc15, 0.3, 0.75);
  const hoofMat = makeMat(0x451a03, 0.8, 0.05);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 1.48), furMat);
  torso.castShadow = true;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), furMat);
  hump.scale.set(0.85, 1.05, 1.1);
  hump.position.set(0, 0.44, -0.05);
  hump.castShadow = true;

  // Traditional red/gold Tunisian camel saddle blanket
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.82), saddleMat);
  saddle.position.set(0, 0.56, 0.02);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.05, 0.84), goldMat);
  trim.position.set(0, 0.47, 0.02);

  body.add(torso, hump, saddle, trim);

  const riderSeat = new THREE.Group();
  riderSeat.position.set(0, 0.62, 0.04);
  body.add(riderSeat);

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.15, 0.68);
  const lowerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.76, 12), furMat);
  lowerNeck.rotation.x = 0.45;
  lowerNeck.position.set(0, 0.25, 0.2);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.46), furMat);
  head.position.set(0, 0.62, 0.46);
  const bridle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.1), saddleMat);
  bridle.position.set(0, 0.63, 0.62);
  neck.add(lowerNeck, head, bridle);
  body.add(neck);

  // 4 Articulated Legs
  const legs: THREE.Mesh[] = [];
  const legOffsets: [number, number][] = [
    [-0.24, 0.48],
    [0.24, 0.48],
    [-0.24, -0.48],
    [0.24, -0.48],
  ];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 1.05, 10), furMat);
    leg.position.set(lx, -0.52, lz);
    leg.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.1, 10), hoofMat);
    hoof.position.y = -0.52;
    leg.add(hoof);
    body.add(leg);
    legs.push(leg);
  });

  return { root, body, neck, legs, riderSeat };
}

function createPalmTree(height = 3.2): THREE.Group {
  const grp = new THREE.Group();
  const trunkMat = makeMat(0x78350f, 0.88, 0.02);
  const leafMat = makeMat(0x15803d, 0.68, 0.04);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, height, 10), trunkMat);
  trunk.position.y = height * 0.5;
  trunk.rotation.z = 0.07;
  trunk.castShadow = true;
  grp.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(-0.1, height, 0);
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 1.6), leafMat);
    const angle = (i / 6) * Math.PI * 2;
    frond.rotation.y = angle;
    frond.rotation.x = 0.34;
    frond.position.set(Math.sin(angle) * 0.68, -0.1, Math.cos(angle) * 0.68);
    crown.add(frond);
  }
  grp.add(crown);
  return grp;
}

export interface EncounterStage3DController {
  root: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  enterEncounter: (opts: {
    token: TokenId;
    color: string;
    skinId: CharacterSkinId;
    config: SquareWorldConfig;
    alreadyLockedInCell: boolean;
  }) => void;
  leaveEncounter: () => void;
  setMissionProgress: (step: number, missionDone: boolean) => void;
  setJailLocked: (locked: boolean) => void;
  update: (
    dt: number,
    elapsed: number,
    speaking: boolean,
    callbacks?: { onJailLocked?: () => void },
    speechLevel?: number
  ) => void;
  dispose: () => void;
}

export function createEncounterStage3D(): EncounterStage3DController {
  const root = new THREE.Group();
  root.position.copy(ENCOUNTER_STAGE_CENTER);
  root.visible = false;

  const interactiveMeshes: THREE.Object3D[] = [];

  // Smooth ground horizon skirt + main diorama terrain disk
  const outerSkirtMat = makeMat(0xd97706, 0.92, 0.02);
  const outerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 0.35, 36), outerSkirtMat);
  outerSkirt.position.y = -0.22;
  outerSkirt.receiveShadow = true;
  root.add(outerSkirt);

  const stageFloorMat = makeMat(0xfde68a, 0.85, 0.03);
  const stageFloor = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.16, 36), stageFloorMat);
  stageFloor.position.y = -0.04;
  stageFloor.receiveShadow = true;
  root.add(stageFloor);

  // Local warm rim light over diorama
  const stageLight = new THREE.PointLight(0xfffbeb, 1.4, 28, 1.2);
  stageLight.position.set(0, 6.5, 4);
  root.add(stageLight);

  // Dynamic Scene Prop Container + Mission Target Container
  const themeGroup = new THREE.Group();
  const actorsGroup = new THREE.Group();
  const missionPropsGroup = new THREE.Group();
  root.add(themeGroup, actorsGroup, missionPropsGroup);

  // Swirling Sand / Sparkle Atmospheric Particle System for Desert & Celebrations
  const sandCount = 260;
  const sandPositions = new Float32Array(sandCount * 3);
  for (let i = 0; i < sandCount; i++) {
    sandPositions[i * 3] = (Math.random() - 0.5) * 18;
    sandPositions[i * 3 + 1] = 0.2 + Math.random() * 3.8;
    sandPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPositions, 3));
  const sandMat = new THREE.PointsMaterial({
    color: 0xfef3c7,
    size: 0.11,
    transparent: true,
    opacity: 0.72,
  });
  const sandPoints = new THREE.Points(sandGeo, sandMat);
  sandPoints.visible = false;
  root.add(sandPoints);

  // Runtime pointers for current encounter
  let currentTheme: WorldSceneTheme = 'tunis_street';
  let currentEmotion: VoiceEmotion = 'warm';
  let heroRig: CharacterRig | null = null;
  let npcRig: NpcRig | null = null;
  let camelRig: BuiltCamel | null = null;
  let jailGateGroup: THREE.Group | null = null;
  let jailKeysGroup: THREE.Group | null = null;
  let jailBeaconMat: THREE.MeshStandardMaterial | null = null;
  let animatedPropA: THREE.Object3D | null = null;
  let animatedPropB: THREE.Object3D | null = null;
  let missionPropNodes: THREE.Group[] = [];

  let encounterTime = 0;
  let currentMissionStep = 0;
  let currentMissionDone = false;
  let jailLockedFired = false;

  const clearGroup = (grp: THREE.Group) => {
    while (grp.children.length > 0) {
      grp.remove(grp.children[0]);
    }
  };

  const buildThemeScenery = (theme: WorldSceneTheme) => {
    clearGroup(themeGroup);
    jailGateGroup = null;
    jailKeysGroup = null;
    jailBeaconMat = null;
    animatedPropA = null;
    animatedPropB = null;
    sandPoints.visible = theme === 'desert_camel' || theme === 'oasis_tozeur';

    if (theme === 'desert_camel' || theme === 'oasis_tozeur') {
      outerSkirtMat.color.setHex(0xd97706);
      stageFloorMat.color.setHex(0xfbbf24);

      const duneMat = makeMat(0xf59e0b, 0.9, 0.02);
      const duneData: [number, number, number, number][] = [
        [-5.2, -4.5, 4.4, 1.8],
        [5.4, -5.0, 5.2, 2.2],
        [0.4, -7.2, 6.0, 2.5],
      ];
      duneData.forEach(([dx, dz, r, h]) => {
        const dune = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), duneMat);
        dune.scale.set(1.2, h / r, 0.9);
        dune.position.set(dx, -0.05, dz);
        dune.receiveShadow = true;
        themeGroup.add(dune);
      });

      // Shimmering Turquoise Oasis Spring
      const oasisRim = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.5, 0.14, 24),
        makeMat(0xd97706, 0.85, 0.04)
      );
      oasisRim.position.set(3.2, 0.02, -1.6);
      const oasisWater = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.05, 0.16, 24),
        makeMat(0x06b6d4, 0.15, 0.35, 0x0891b2, 0.3)
      );
      oasisWater.position.set(3.2, 0.03, -1.6);
      themeGroup.add(oasisRim, oasisWater);

      // Date Palms (denser in Tozeur Oasis)
      const palmCoords: [number, number, number][] =
        theme === 'oasis_tozeur'
          ? [
              [4.8, -2.5, 3.6],
              [1.8, -3.5, 3.1],
              [5.1, 0.2, 2.9],
              [-4.4, -3.8, 3.4],
              [-5.8, -1.8, 2.8],
            ]
          : [
              [4.9, -2.6, 3.4],
              [2.2, -3.6, 3.0],
              [-4.8, -3.2, 3.1],
            ];
      palmCoords.forEach(([px, pz, h]) => {
        const palm = createPalmTree(h);
        palm.position.set(px, 0, pz);
        themeGroup.add(palm);
      });

      // Striped Tunisian Bedouin Tent
      const tentGroup = new THREE.Group();
      tentGroup.position.set(-4.2, 0, -2.2);
      const tentFabric = makeMat(0x991b1b, 0.85, 0.02);
      const tentStripe = makeMat(0xfef3c7, 0.85, 0.02);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.5, 4), tentFabric);
      roof.position.y = 1.05;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      const band = new THREE.Mesh(new THREE.ConeGeometry(1.72, 0.5, 4), tentStripe);
      band.position.y = 1.38;
      band.rotation.y = Math.PI / 4;
      tentGroup.add(roof, band);
      themeGroup.add(tentGroup);
    } else if (theme === 'prison_arrest') {
      outerSkirtMat.color.setHex(0x334155);
      stageFloorMat.color.setHex(0x64748b);

      const stoneMat = makeMat(0x94a3b8, 0.85, 0.05);
      const darkStoneMat = makeMat(0x475569, 0.88, 0.08);
      const ironMat = makeMat(0x1e293b, 0.35, 0.82);

      // Bardo Cell Back & Side Walls + Floor Pad
      const cellPad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 3.4), darkStoneMat);
      cellPad.position.set(-0.9, 0.04, -1.6);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.9, 0.28), stoneMat);
      backWall.position.set(-0.9, 1.45, -3.2);
      backWall.castShadow = true;
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 3.4), stoneMat);
      leftWall.position.set(-2.65, 1.45, -1.6);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.9, 0.32), stoneMat);
      rightPillar.position.set(0.85, 1.45, -0.05);
      const roofBeam = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 3.5), darkStoneMat);
      roofBeam.position.set(-0.9, 2.95, -1.6);
      themeGroup.add(cellPad, backWall, leftWall, rightPillar, roofBeam);

      // Warning Beacon Light on Prison Roof
      jailBeaconMat = makeMat(0xef4444, 0.25, 0.4, 0xef4444, 0.9);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), jailBeaconMat);
      beacon.position.set(-0.9, 3.22, 0.05);
      themeGroup.add(beacon);

      // Sliding Iron Cell Gate (starts open on x = -2.7, slams shut to x = -0.9!)
      jailGateGroup = new THREE.Group();
      jailGateGroup.position.set(-2.5, 0, -0.05);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.1), ironMat);
      topRail.position.y = 2.65;
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.1), ironMat);
      botRail.position.y = 0.2;
      jailGateGroup.add(topRail, botRail);
      for (let i = -4; i <= 4; i++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8), ironMat);
        bar.position.set(i * 0.35, 1.42, 0);
        bar.castShadow = true;
        jailGateGroup.add(bar);
      }
      themeGroup.add(jailGateGroup);

      // Hanging Brass Key Ring on Right Pillar
      jailKeysGroup = new THREE.Group();
      jailKeysGroup.position.set(0.85, 1.65, 0.18);
      const keyMat = makeMat(0xfacc15, 0.22, 0.9);
      const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), keyMat);
      const key1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.02), keyMat);
      key1.position.set(-0.03, -0.14, 0);
      const key2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.19, 0.02), keyMat);
      key2.position.set(0.04, -0.13, 0);
      jailKeysGroup.add(keyRing, key1, key2);
      themeGroup.add(jailKeysGroup);
    } else if (theme === 'sidi_bou') {
      outerSkirtMat.color.setHex(0x0284c7);
      stageFloorMat.color.setHex(0xf8fafc);

      const whiteWall = makeMat(0xffffff, 0.72, 0.02);
      const sidiBlue = makeMat(0x0369a1, 0.45, 0.12);
      const seaMat = makeMat(0x0ea5e9, 0.18, 0.35, 0x0284c7, 0.2);

      // Calm Mediterranean sea backdrop
      const sea = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 6), seaMat);
      sea.position.set(0, -0.05, -6.2);
      themeGroup.add(sea);

      // Whitewashed Sidi Bou Said wall + Studded Blue Arch Door
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 0.5), whiteWall);
      wall.position.set(0, 1.6, -2.5);
      wall.castShadow = true;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.15), sidiBlue);
      doorFrame.position.set(0, 1.15, -2.2);
      const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.16, 18), sidiBlue);
      doorArch.rotation.x = Math.PI / 2;
      doorArch.position.set(0, 2.25, -2.2);
      themeGroup.add(wall, doorFrame, doorArch);

      // Black studs on blue door
      const studMat = makeMat(0x0f172a, 0.3, 0.8);
      for (let r = 0; r < 3; r++) {
        for (let c = -1; c <= 1; c++) {
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), studMat);
          stud.position.set(c * 0.34, 0.65 + r * 0.55, -2.11);
          themeGroup.add(stud);
        }
      }

      // Blue wrought-iron balcony window
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.14), sidiBlue);
      win.position.set(-2.0, 1.8, -2.2);
      themeGroup.add(win);
    } else if (theme === 'tunis_street' || theme === 'station_hub') {
      outerSkirtMat.color.setHex(0x475569);
      stageFloorMat.color.setHex(0x94a3b8);

      const road = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.08, 3.6),
        makeMat(0x1e293b, 0.85, 0.05)
      );
      road.position.set(0, 0.03, -2.1);
      themeGroup.add(road);

      // Avenue Clock Tower Landmark / Station Canopy
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.45, 4.2, 8),
        makeMat(0xe2e8f0, 0.4, 0.35)
      );
      tower.position.set(-3.4, 2.1, -4.4);
      const clockFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.25, 16),
        makeMat(0xfef08a, 0.3, 0.4, 0xf59e0b, 0.4)
      );
      clockFace.rotation.x = Math.PI / 2;
      clockFace.position.set(-3.4, 3.4, -4.1);
      themeGroup.add(tower, clockFace);

      // Animated Yellow Tunisian Taxi
      const taxi = new THREE.Group();
      taxi.position.set(-4, 0.36, -1.6);
      const taxiBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 0.78), makeMat(0xeab308, 0.32, 0.45));
      const taxiCab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.36, 0.7), makeMat(0xfacc15, 0.32, 0.4));
      taxiCab.position.y = 0.36;
      const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.22), makeMat(0xffffff, 0.3, 0.1, 0xfef08a, 0.5));
      taxiSign.position.y = 0.6;
      taxi.add(taxiBody, taxiCab, taxiSign);
      [-0.48, 0.48].forEach((wx) => {
        [-0.38, 0.38].forEach((wz) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), makeMat(0x0f172a, 0.7, 0.1));
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, -0.2, wz);
          taxi.add(wheel);
        });
      });
      themeGroup.add(taxi);
      animatedPropA = taxi;

      // Animated Red & Cream Tunisian TGM Tramway / Express Train
      const tram = new THREE.Group();
      tram.position.set(4, 0.5, -2.9);
      const tramBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.85), makeMat(0xc8102e, 0.4, 0.3));
      const tramStripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.24, 0.87), makeMat(0xf8fafc, 0.5, 0.1));
      tramStripe.position.y = 0.15;
      tram.add(tramBody, tramStripe);
      themeGroup.add(tram);
      animatedPropB = tram;
    } else if (theme === 'djerba_beach' || theme === 'hammamet_resort') {
      outerSkirtMat.color.setHex(0x0ea5e9);
      stageFloorMat.color.setHex(0xfef3c7);

      const sea = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.16, 5.2),
        makeMat(0x06b6d4, 0.18, 0.35, 0x0891b2, 0.25)
      );
      sea.position.set(0, -0.02, -5.2);
      themeGroup.add(sea);

      // White Djerbian Domed Menzel or Resort Pavilion
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 2.0), makeMat(0xffffff, 0.78, 0.02));
      wall.position.set(-3.4, 0.75, -2.6);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        makeMat(0xf8fafc, 0.7, 0.05)
      );
      dome.position.set(-3.4, 1.5, -2.6);
      themeGroup.add(wall, dome);

      // Striped Beach Parasols + Palm
      const palm = createPalmTree(3.0);
      palm.position.set(4.1, 0, -2.4);
      themeGroup.add(palm);

      [-1.1, 2.1].forEach((ux, i) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), makeMat(0x78350f));
        pole.position.set(ux, 0.8, -2.1);
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, 0.45, 8),
          makeMat(i === 0 ? 0xeab308 : 0xc8102e, 0.65, 0.05)
        );
        canopy.position.set(ux, 1.65, -2.1);
        themeGroup.add(pole, canopy);
      });

      // Bobbing Sailboat in the Sea
      const boat = new THREE.Group();
      boat.position.set(1.6, 0.15, -4.3);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.65), makeMat(0x78350f, 0.7, 0.1));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 3), makeMat(0xffffff, 0.6, 0.02));
      sail.position.set(0, 0.95, 0);
      boat.add(hull, sail);
      themeGroup.add(boat);
      animatedPropA = boat;
    } else if (theme === 'sfax_port') {
      outerSkirtMat.color.setHex(0x0369a1);
      stageFloorMat.color.setHex(0xcbd5e1);

      const sea = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.2, 5.2),
        makeMat(0x0284c7, 0.2, 0.35)
      );
      sea.position.set(0, -0.05, -4.8);
      // Stone Bab Diwan Archway
      const archWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 0.6), makeMat(0xd6b48c, 0.82, 0.04));
      archWall.position.set(-3.2, 1.25, -2.2);
      themeGroup.add(sea, archWall);

      // Bobbing Harbor Ship
      const ship = new THREE.Group();
      ship.position.set(2.2, 0.25, -4.0);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 1.0), makeMat(0x7c2d12, 0.68, 0.1));
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.75), makeMat(0xf8fafc, 0.5, 0.1));
      cabin.position.set(-0.6, 0.58, 0);
      ship.add(hull, cabin);
      themeGroup.add(ship);
      animatedPropA = ship;
    } else if (theme === 'kairouan_souk' || theme === 'carthage_ruins') {
      outerSkirtMat.color.setHex(0xb45309);
      stageFloorMat.color.setHex(0xfde68a);

      const stoneMat = makeMat(theme === 'carthage_ruins' ? 0xf5f5f4 : 0xd9a066, 0.8, 0.06);
      [-2.2, 0, 2.2].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.8, 12), stoneMat);
        col.position.set(px, 1.4, -2.8);
        col.castShadow = true;
        themeGroup.add(col);
      });
      if (theme === 'kairouan_souk') {
        // Hanging Mergoum woven carpet banner
        const carpet = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.8, 0.08),
          makeMat(0xb91c1c, 0.88, 0.04)
        );
        carpet.position.set(0, 1.65, -2.6);
        const motif = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.1), makeMat(0xfacc15, 0.7, 0.1));
        motif.position.set(0, 1.65, -2.58);
        themeGroup.add(carpet, motif);
      }
    } else {
      // 'medina_loto': Tiled Mosaic Plaza + Golden Loto / Treasure Chest Centerpiece
      outerSkirtMat.color.setHex(0x1e3a8a);
      stageFloorMat.color.setHex(0xfef3c7);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 10, 24, Math.PI), makeMat(0xd97706, 0.35, 0.65));
      arch.position.set(0, 0.8, -2.8);
      const chest = new THREE.Group();
      chest.position.set(0, 0.4, -1.6);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.8), makeMat(0x78350f, 0.65, 0.2));
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 0.84), makeMat(0xfacc15, 0.25, 0.85));
      goldBand.position.y = 0.2;
      chest.add(box, goldBand);
      themeGroup.add(arch, chest);
      animatedPropA = chest;
    }
  };

  const buildMissionProps = (config: SquareWorldConfig) => {
    clearGroup(missionPropsGroup);
    interactiveMeshes.length = 0;
    missionPropNodes = [];

    if (config.missionKind === 'jail_arrest') return;

    const count = Math.max(1, config.missionTarget);
    const propColor =
      config.missionKind === 'collect_water'
        ? 0x0ea5e9
        : config.missionKind === 'pour_tea'
        ? 0x10b981
        : config.missionKind === 'load_crates'
        ? 0xd97706
        : config.missionKind === 'catch_taxi'
        ? 0xfacc15
        : config.missionKind === 'tourist_greet'
        ? 0xf43f5e
        : 0xf59e0b;

    const ringMat = makeMat(0xfef08a, 0.3, 0.5, 0xf59e0b, 0.6);
    const itemMat = makeMat(propColor, 0.3, 0.35, propColor, 0.35);

    for (let i = 0; i < count; i++) {
      const grp = new THREE.Group();
      const spreadX = count === 1 ? 0 : (i - (count - 1) / 2) * 1.85;
      const zPos = 1.65 + (i % 2) * 0.45;
      grp.position.set(spreadX, 0.48, zPos);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 16), ringMat);
      pedestal.position.y = -0.38;

      let mesh: THREE.Mesh;
      if (config.missionKind === 'collect_water') {
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), itemMat);
        mesh.scale.set(0.85, 1.25, 0.85);
      } else if (config.missionKind === 'load_crates') {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.52), itemMat);
      } else {
        mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), itemMat);
      }
      mesh.castShadow = true;
      mesh.userData.missionPropIndex = i;
      pedestal.userData.missionPropIndex = i;

      grp.add(pedestal, mesh);
      missionPropsGroup.add(grp);
      missionPropNodes.push(grp);
      interactiveMeshes.push(mesh, pedestal);
    }
  };

  return {
    root,
    interactiveMeshes,

    enterEncounter({ token, color, skinId, config, alreadyLockedInCell }) {
      currentTheme = config.theme;
      currentEmotion = config.emotion;
      encounterTime = 0;
      currentMissionStep = 0;
      currentMissionDone = false;
      jailLockedFired = alreadyLockedInCell;

      buildThemeScenery(config.theme);
      buildMissionProps(config);

      clearGroup(actorsGroup);
      camelRig = null;

      heroRig = createCharacterRig(token, color, skinId);
      setCharacterAttire(heroRig, config.playerOutfit);

      npcRig = createNpcRig(config.npcOutfit as NpcOutfitId);

      if (config.theme === 'desert_camel' || config.theme === 'oasis_tozeur') {
        camelRig = createStageCamel();
        camelRig.root.position.set(-0.6, 0, 0.2);
        camelRig.root.rotation.y = 0.45;
        actorsGroup.add(camelRig.root);

        heroRig.root.position.set(0, 0, 0);
        heroRig.root.rotation.y = 0;
        camelRig.riderSeat.add(heroRig.root);

        npcRig.root.position.set(1.9, 0, 0.4);
        npcRig.root.rotation.y = -0.5;
        actorsGroup.add(npcRig.root);
      } else if (config.theme === 'prison_arrest') {
        if (alreadyLockedInCell) {
          heroRig.root.position.set(-0.9, 0.1, -1.2);
          heroRig.root.rotation.y = 0;
          npcRig.root.position.set(1.25, 0, 0.35);
          npcRig.root.rotation.y = -0.65;
          if (jailGateGroup) jailGateGroup.position.x = -0.9;
        } else {
          // Arrest intro: player outside cell, officer striding up from right!
          heroRig.root.position.set(-0.5, 0, 1.35);
          heroRig.root.rotation.y = 0.25;
          npcRig.root.position.set(2.5, 0, 1.55);
          npcRig.root.rotation.y = -Math.PI / 2;
          if (jailGateGroup) jailGateGroup.position.x = -2.6;
        }
        actorsGroup.add(heroRig.root, npcRig.root);
      } else {
        heroRig.root.position.set(-1.15, 0, 0.55);
        heroRig.root.rotation.y = 0.42;
        npcRig.root.position.set(1.25, 0, 0.35);
        npcRig.root.rotation.y = -0.45;
        actorsGroup.add(heroRig.root, npcRig.root);
      }

      root.visible = true;
    },

    leaveEncounter() {
      root.visible = false;
      clearGroup(themeGroup);
      clearGroup(actorsGroup);
      clearGroup(missionPropsGroup);
      interactiveMeshes.length = 0;
      missionPropNodes = [];
      heroRig = null;
      npcRig = null;
      camelRig = null;
    },

    setMissionProgress(step, missionDone) {
      currentMissionStep = step;
      currentMissionDone = missionDone;
      missionPropNodes.forEach((node, idx) => {
        node.visible = idx >= step && !missionDone;
      });
    },

    setJailLocked(locked) {
      jailLockedFired = locked;
      if (locked && jailGateGroup) {
        jailGateGroup.position.x = -0.9;
      }
      if (locked && heroRig) {
        heroRig.root.position.set(-0.9, 0.1, -1.2);
        heroRig.root.rotation.y = 0;
      }
    },

    update(dt, elapsed, speaking, callbacks, speechLevel = 0) {
      if (!root.visible || !heroRig || !npcRig) return;
      encounterTime += dt;

      // Animate floating mission items
      missionPropNodes.forEach((node, idx) => {
        if (!node.visible) return;
        node.position.y = 0.48 + Math.sin(elapsed * 3.1 + idx * 1.4) * 0.11;
        node.rotation.y = elapsed * 1.4 + idx;
      });

      // Swirling desert sand particles
      if (sandPoints.visible) {
        const attr = sandGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < sandCount; i++) {
          let x = attr.getX(i) + dt * (2.6 + (i % 3) * 0.6);
          let y = attr.getY(i) + Math.sin(elapsed * 2 + i) * dt * 0.22;
          if (x > 9) x = -9;
          if (y < 0.15) y = 2.6;
          attr.setXY(i, x, y);
        }
        attr.needsUpdate = true;
      }

      if ((currentTheme === 'desert_camel' || currentTheme === 'oasis_tozeur') && camelRig) {
        // Walk camel gently along a loop in the dunes
        const rideT = elapsed * 0.65;
        camelRig.root.position.x = -0.7 + Math.sin(rideT) * 1.5;
        camelRig.root.position.z = 0.25 + Math.cos(rideT * 0.7) * 0.65;
        camelRig.root.rotation.y = Math.cos(rideT) * 0.38;

        const stride = Math.sin(elapsed * 5.2);
        camelRig.body.position.y = 1.15 + Math.abs(Math.cos(elapsed * 5.2)) * 0.06;
        camelRig.neck.rotation.x = Math.sin(elapsed * 5.2) * 0.09;
        camelRig.legs[0].rotation.x = stride * 0.42;
        camelRig.legs[1].rotation.x = -stride * 0.42;
        camelRig.legs[2].rotation.x = -stride * 0.42;
        camelRig.legs[3].rotation.x = stride * 0.42;

        updateCharacterAnimation(heroRig, currentMissionDone ? 'victory' : 'idle', elapsed, false, false);
        updateNpcAnimation(npcRig, {
          state: currentMissionDone ? 'celebrate' : 'idle',
          speaking,
          speechLevel,
          emotion: currentEmotion,
          elapsed,
        });
        return;
      }

      if (currentTheme === 'prison_arrest') {
        if (jailBeaconMat) {
          jailBeaconMat.emissiveIntensity = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 5));
        }

        if (!jailLockedFired && encounterTime < 1.35) {
          const p = Math.min(1, encounterTime / 1.35);
          npcRig.root.position.x = THREE.MathUtils.lerp(2.4, 0.55, p);
          npcRig.root.position.z = THREE.MathUtils.lerp(1.55, 1.3, p);
          npcRig.root.rotation.y = -Math.PI / 2;
          updateNpcAnimation(npcRig, {
            state: p < 0.9 ? 'walk' : 'point',
            speaking,
            speechLevel,
            emotion: currentEmotion,
            elapsed,
          });
          updateCharacterAnimation(heroRig, 'react', elapsed, false, false);
        } else if (!jailLockedFired && encounterTime < 2.65) {
          const p = Math.min(1, (encounterTime - 1.35) / 1.3);
          heroRig.root.position.x = THREE.MathUtils.lerp(-0.5, -0.9, p);
          heroRig.root.position.z = THREE.MathUtils.lerp(1.35, -1.2, p);
          heroRig.root.rotation.y = p * 0.2;
          npcRig.root.position.x = THREE.MathUtils.lerp(0.55, 1.25, p);
          npcRig.root.position.z = THREE.MathUtils.lerp(1.3, 0.35, p);
          npcRig.root.rotation.y = -0.65;
          if (jailGateGroup && p > 0.55) {
            const gateT = (p - 0.55) / 0.45;
            jailGateGroup.position.x = THREE.MathUtils.lerp(-2.5, -0.9, gateT);
          }
          updateNpcAnimation(npcRig, {
            state: 'walk',
            speaking,
            speechLevel,
            emotion: currentEmotion,
            elapsed,
          });
          updateCharacterAnimation(heroRig, 'walk', elapsed, false, false);
        } else {
          if (!jailLockedFired) {
            jailLockedFired = true;
            if (jailGateGroup) jailGateGroup.position.x = -0.9;
            heroRig.root.position.set(-0.9, 0.1, -1.2);
            heroRig.root.rotation.y = 0;
            callbacks?.onJailLocked?.();
          }
          if (jailKeysGroup) {
            jailKeysGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.18;
          }
          updateNpcAnimation(npcRig, {
            state: 'idle',
            speaking,
            speechLevel,
            emotion: currentEmotion,
            elapsed,
          });
          updateCharacterAnimation(heroRig, 'idle', elapsed, true, false);
        }
        return;
      }

      // Animated theme props (Taxi/Tram, Sailboats, Cargo Ships, Treasure Chest)
      if (currentTheme === 'tunis_street' || currentTheme === 'station_hub') {
        if (animatedPropA) {
          const tx = ((elapsed * 2.8) % 14) - 7;
          animatedPropA.position.x = tx;
        }
        if (animatedPropB) {
          const rx = 7 - ((elapsed * 1.9) % 14);
          animatedPropB.position.x = rx;
        }
      } else if (
        currentTheme === 'djerba_beach' ||
        currentTheme === 'hammamet_resort' ||
        currentTheme === 'sfax_port'
      ) {
        if (animatedPropA) {
          animatedPropA.position.y = 0.18 + Math.sin(elapsed * 2.1) * 0.08;
          animatedPropA.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
        }
      } else if (animatedPropA) {
        animatedPropA.rotation.y = Math.sin(elapsed * 1.2) * 0.2;
        animatedPropA.position.y = 0.4 + Math.abs(Math.sin(elapsed * 2.5)) * (currentMissionDone ? 0.15 : 0.04);
      }

      setCharacterWorried(heroRig, false);
      updateCharacterAnimation(heroRig, currentMissionDone ? 'victory' : 'idle', elapsed, false, false);
      updateNpcAnimation(npcRig, {
        state: currentMissionDone ? 'celebrate' : 'idle',
        speaking,
        speechLevel,
        emotion: currentEmotion,
        elapsed,
      });
    },

    dispose() {
      clearGroup(themeGroup);
      clearGroup(actorsGroup);
      clearGroup(missionPropsGroup);
      sandGeo.dispose();
      sandMat.dispose();
      interactiveMeshes.length = 0;
    },
  };
}
