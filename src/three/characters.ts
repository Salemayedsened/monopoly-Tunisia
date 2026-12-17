import * as THREE from 'three';
import {
  AccessoryId,
  CharacterAnimState,
  CharacterSkinId,
  NpcOutfitId,
  OutfitStyleId,
  PetCompanionId,
  PlayerAttireId,
  TokenId,
  VoiceEmotion,
} from '../types/game';

export interface CharacterRigOptions {
  outfit?: OutfitStyleId;
  pet?: PetCompanionId;
  accessory?: AccessoryId;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  phoneGroup: THREE.Group;
  capeOrTail?: THREE.Object3D;
  petGroup?: THREE.Group;
  desertAttireGroup: THREE.Group;
  coastalAttireGroup: THREE.Group;
  jailAttireGroup: THREE.Group;
  brows: THREE.Mesh[];
  mouth: THREE.Mesh;
  slapBuddy: {
    root: THREE.Group;
    arm: THREE.Group;
  };
  token: TokenId;
  skinId: CharacterSkinId;
}

export interface NpcRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  outfit: NpcOutfitId;
}

function makeMat(
  color: number,
  roughness = 0.65,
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

function addCartoonEyes(
  head: THREE.Group,
  eyeZ = 0.21,
  eyepatch = false,
  sunglasses = false
): THREE.Mesh[] {
  const whiteMat = makeMat(0xffffff, 0.3, 0);
  const pupilMat = makeMat(0x111827, 0.2, 0.1);
  const browMat = makeMat(0x291d14, 0.7, 0);
  const brows: THREE.Mesh[] = [];

  if (sunglasses) {
    const frameMat = makeMat(0x111827, 0.2, 0.7);
    const lensMat = makeMat(0x0f172a, 0.1, 0.85);
    const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), lensMat);
    leftLens.position.set(-0.09, 0.03, eyeZ + 0.02);
    const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), lensMat);
    rightLens.position.set(0.09, 0.03, eyeZ + 0.02);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.03), frameMat);
    bridge.position.set(0, 0.04, eyeZ + 0.02);
    head.add(leftLens, rightLens, bridge);
    return brows;
  }

  [-1, 1].forEach((side) => {
    if (eyepatch && side === 1) {
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 12), pupilMat);
      patch.rotation.x = Math.PI / 2;
      patch.position.set(0.085, 0.03, eyeZ + 0.01);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 20), pupilMat);
      strap.rotation.x = Math.PI / 2;
      strap.rotation.z = -0.22;
      strap.position.set(0, 0.04, 0);
      head.add(patch, strap);
      return;
    }

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), whiteMat);
    sclera.position.set(side * 0.085, 0.03, eyeZ);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), pupilMat);
    pupil.position.set(side * 0.085, 0.03, eyeZ + 0.035);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.03), browMat);
    brow.position.set(side * 0.085, 0.1, eyeZ + 0.01);
    brow.rotation.z = side * -0.12;
    brow.userData.side = side;
    brows.push(brow);
    head.add(sclera, pupil, brow);
  });
  return brows;
}

function getSkinPalette(skinId: CharacterSkinId) {
  if (skinId === 'golden_emperor') {
    return {
      armorHex: 0xfacc15,
      armorRough: 0.18,
      armorMetal: 0.94,
      trimHex: 0xfef08a,
      accentHex: 0x991b1b,
      fabricHex: 0x7f1d1d,
      auraHex: 0xfacc15,
    };
  }
  if (skinId === 'obsidian_commander') {
    return {
      armorHex: 0x1e293b,
      armorRough: 0.28,
      armorMetal: 0.85,
      trimHex: 0x06b6d4,
      accentHex: 0x0891b2,
      fabricHex: 0x0f172a,
      auraHex: 0x06b6d4,
    };
  }
  if (skinId === 'royal_purple') {
    return {
      armorHex: 0x7e22ce,
      armorRough: 0.22,
      armorMetal: 0.82,
      trimHex: 0xe2e8f0,
      accentHex: 0xa855f7,
      fabricHex: 0x581c87,
      auraHex: 0xc084fc,
    };
  }
  return {
    armorHex: 0xd99b26,
    armorRough: 0.24,
    armorMetal: 0.85,
    trimHex: 0xeab308,
    accentHex: 0xc8102e,
    fabricHex: 0x164e9f,
    auraHex: null as number | null,
  };
}

export function createCharacterRig(
  token: TokenId,
  accentHex: string,
  skinId: CharacterSkinId = 'classic',
  options: CharacterRigOptions = {}
): CharacterRig {
  const { outfit = 'classic', pet = 'none', accessory = 'none' } = options;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const pal = getSkinPalette(skinId);
  const skinMat = makeMat(0xe5b185, 0.65, 0.02);
  const darkHairMat = makeMat(0x271911, 0.78, 0.02);
  const bootMat = makeMat(0x3b2416, 0.65, 0.1);
  const goldMat = makeMat(pal.trimHex, 0.22, 0.88);
  const crimsonMat = makeMat(pal.accentHex, 0.5, 0.12);
  const accentMat = makeMat(new THREE.Color(accentHex).getHex(), 0.55, 0.1);

  // Grounded pedestal ring + exclusive skin aura ring
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.05, 24),
    accentMat
  );
  baseRing.position.y = 0.025;
  baseRing.receiveShadow = true;
  baseRing.castShadow = true;
  root.add(baseRing);

  if (pal.auraHex !== null) {
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.022, 8, 28),
      makeMat(pal.auraHex, 0.25, 0.6, pal.auraHex, 0.55)
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.04;
    root.add(aura);
  }

  // Legs (pivot at hip y = 0.44)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.44, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.44, 0);

  const legColor =
    token === 'carthage'
      ? makeMat(skinId === 'obsidian_commander' ? 0x0f172a : 0x92400e, 0.5, 0.3)
      : token === 'falcon' || token === 'artist'
      ? makeMat(skinId === 'royal_purple' ? 0x3b0764 : 0x1e293b, 0.65, 0.05)
      : token === 'fennec'
      ? makeMat(0x1f2937, 0.7, 0.05)
      : token === 'nomad'
      ? makeMat(0x312e81, 0.7, 0.05)
      : makeMat(0xf1f5f9, 0.75, 0.02);

  [leftLeg, rightLeg].forEach((leg) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.3, 12), legColor);
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.18), bootMat);
    boot.position.set(0, -0.34, 0.03);
    boot.castShadow = true;
    leg.add(thigh, boot);
  });
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (centered around y = 0.72)
  const torso = new THREE.Group();
  torso.position.y = 0.72;
  bodyGroup.add(torso);

  // Arms (pivot at shoulder y = 0.92)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.9, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.9, 0);
  bodyGroup.add(leftArm, rightArm);

  // Head (pivot at neck y = 1.08)
  const head = new THREE.Group();
  head.position.set(0, 1.16, 0);
  bodyGroup.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
  headMesh.castShadow = true;
  head.add(headMesh);

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.032, 0.035),
    makeMat(0x7f1d1d, 0.45, 0.05)
  );
  mouth.position.set(0, -0.095, 0.215);
  head.add(mouth);

  let capeOrTail: THREE.Object3D | undefined;
  let brows: THREE.Mesh[] = [];

  if (token === 'carthage') {
    // HANNIBAL BARCA — Ancient Carthaginian Warrior
    const bronzeMat = makeMat(pal.armorHex, pal.armorRough, pal.armorMetal);
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.44, 16), bronzeMat);
    cuirass.castShadow = true;
    torso.add(cuirass);

    // Pectoral crest & pteruges leather skirt
    const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), crimsonMat);
    chestStar.position.set(0, 0.07, 0.2);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.18, 14), makeMat(0x7c2d12, 0.65, 0.1));
    skirt.position.y = -0.24;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 16), goldMat);
    belt.position.y = -0.14;
    torso.add(chestStar, skirt, belt);

    // Flowing crimson/skin cape
    const capeGroup = new THREE.Group();
    capeGroup.position.set(0, 0.2, -0.18);
    const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.05), crimsonMat);
    capeMesh.position.set(0, -0.31, -0.04);
    capeMesh.rotation.x = 0.14;
    capeMesh.castShadow = true;
    capeGroup.add(capeMesh);
    torso.add(capeGroup);
    capeOrTail = capeGroup;

    // Shoulder pauldrons & arms
    [leftArm, rightArm].forEach((arm) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bronzeMat);
      pauldron.scale.set(1.1, 0.8, 1.1);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.34, 10), skinMat);
      sleeve.position.y = -0.18;
      sleeve.castShadow = true;
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.12, 10), bronzeMat);
      bracer.position.y = -0.28;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
      fist.position.y = -0.37;
      arm.add(pauldron, sleeve, bracer, fist);
    });

    // Round Carthaginian Shield on Left Arm
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 18), bronzeMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.1, -0.24, 0.08);
    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), crimsonMat);
    shieldBoss.position.set(-0.13, -0.24, 0.08);
    leftArm.add(shield, shieldBoss);

    // Gladius Sword on Right Arm
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), goldMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.set(0, -0.37, 0.06);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), goldMat);
    guard.position.set(0, -0.37, 0.12);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.36), makeMat(0xe2e8f0, 0.18, 0.92));
    blade.position.set(0, -0.37, 0.31);
    rightArm.add(hilt, guard, blade);

    // Crested Carthaginian Helmet & Beard
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 12), darkHairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.15, 0.09);
    const helmetDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      bronzeMat
    );
    helmetDome.position.y = 0.02;
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.34), crimsonMat);
    plume.position.set(0, 0.28, -0.02);
    plume.castShadow = true;
    head.add(beard, helmetDome, plume);
    brows = addCartoonEyes(head, 0.2);
  } else if (token === 'chechia') {
    // TRADITIONAL TUNISIAN MERCHANT
    const jebbaMat = makeMat(skinId === 'royal_purple' ? 0xf3e8ff : 0xf8fafc, 0.78, 0.02);
    const vestMat = makeMat(pal.fabricHex, 0.6, 0.12);
    const jebba = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 16), jebbaMat);
    jebba.position.y = -0.04;
    jebba.castShadow = true;
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.32, 16), vestMat);
    vest.position.y = 0.05;
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.47), goldMat);
    goldTrim.position.y = 0.05;
    torso.add(jebba, vest, goldTrim);

    // Coin pouch on belt
    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), makeMat(0x92400e, 0.6, 0.1));
    pouch.position.set(0.21, -0.14, 0.12);
    torso.add(pouch);

    [leftArm, rightArm].forEach((arm) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.32, 10), jebbaMat);
      sleeve.position.y = -0.16;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
      hand.position.y = -0.35;
      arm.add(sleeve, hand);
    });

    // Brass Medina Lantern in Right Hand
    const lantern = new THREE.Group();
    lantern.position.set(0, -0.42, 0.09);
    const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.07, 8), goldMat);
    lTop.position.y = 0.08;
    const lGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.11, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
    );
    lantern.add(lTop, lGlow);
    rightArm.add(lantern);

    // Mustache & Chechia Cap with Tassel
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), darkHairMat);
    mustache.position.set(0, -0.05, 0.21);
    const chechia = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.18, 16), crimsonMat);
    chechia.position.y = 0.22;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.18, 8), makeMat(0x111827, 0.7, 0));
    tassel.position.set(0.18, 0.18, 0);
    tassel.rotation.z = -0.35;
    head.add(mustache, chechia, tassel);
    capeOrTail = tassel;
    brows = addCartoonEyes(head, 0.2);
  } else if (token === 'fennec') {
    // TUNISIAN PIRATE (Barbary Corsair)
    const coatMat = makeMat(skinId === 'classic' ? 0x0f766e : pal.fabricHex, 0.58, 0.12);
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.5, 16), coatMat);
    coat.castShadow = true;
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.11, 16), crimsonMat);
    sash.position.y = -0.12;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.05), goldMat);
    buckle.position.set(0, -0.12, 0.23);
    torso.add(coat, sash, buckle);

    [leftArm, rightArm].forEach((arm) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), coatMat);
      sleeve.position.y = -0.17;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
      hand.position.y = -0.36;
      arm.add(sleeve, hand);
    });

    // Curved Scimitar in Right Hand
    const scimitar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14, Math.PI * 0.65), makeMat(0xe2e8f0, 0.2, 0.9));
    scimitar.position.set(0, -0.35, 0.16);
    scimitar.rotation.y = Math.PI / 2;
    const pHilt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), goldMat);
    pHilt.position.set(0, -0.35, 0.04);
    rightArm.add(scimitar, pHilt);

    // Pirate Bandana & Tricorne Hat
    const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 16), crimsonMat);
    bandana.position.y = 0.15;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 3), makeMat(0x111827, 0.55, 0.15));
    hatBrim.position.y = 0.22;
    hatBrim.rotation.y = Math.PI / 6;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 12), makeMat(0x111827, 0.55, 0.15));
    hatCrown.position.y = 0.28;
    const crescent = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), goldMat);
    crescent.position.set(0, 0.28, 0.18);
    head.add(bandana, hatBrim, hatCrown, crescent);
    brows = addCartoonEyes(head, 0.2, true, false);
  } else if (token === 'nomad') {
    // SAHARA NOMAD — Indigo Tagelmust & Star Staff
    const indigoMat = makeMat(skinId === 'classic' ? 0x4338ca : pal.fabricHex, 0.7, 0.08);
    const sandRobeMat = makeMat(0xfef3c7, 0.78, 0.03);
    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.56, 16), indigoMat);
    tunic.position.y = -0.04;
    tunic.castShadow = true;
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16), goldMat);
    sash.position.y = -0.06;
    torso.add(tunic, sash);

    const cloakGroup = new THREE.Group();
    cloakGroup.position.set(0, 0.2, -0.18);
    const cloakMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.6, 0.05), sandRobeMat);
    cloakMesh.position.set(0, -0.3, -0.04);
    cloakMesh.rotation.x = 0.12;
    cloakGroup.add(cloakMesh);
    torso.add(cloakGroup);
    capeOrTail = cloakGroup;

    [leftArm, rightArm].forEach((arm) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.32, 10), indigoMat);
      sleeve.position.y = -0.16;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
      hand.position.y = -0.35;
      arm.add(sleeve, hand);
    });

    // Nomad Compass Staff in Right Hand
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 8), makeMat(0x78350f, 0.65, 0.1));
    staff.position.set(0, -0.18, 0.1);
    const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
    starGem.position.set(0, 0.31, 0.1);
    rightArm.add(staff, starGem);

    // Indigo Tagelmust Turban
    const tagel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 20), indigoMat);
    tagel.rotation.x = Math.PI / 2 - 0.1;
    tagel.position.y = 0.2;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.15, 14), indigoMat);
    crown.position.y = 0.26;
    const veil = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.05), indigoMat);
    veil.position.set(0, -0.08, 0.2);
    head.add(tagel, crown, veil);
    brows = addCartoonEyes(head, 0.21);
  } else if (token === 'artist') {
    // SIDI BOU SAID ARTIST — Blue & White Sweater, Beret & Paint Palette
    const shirtMat = makeMat(skinId === 'classic' ? 0x059669 : pal.fabricHex, 0.68, 0.05);
    const stripeMat = makeMat(0xf8fafc, 0.72, 0.02);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.48, 16), shirtMat);
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.1, 16), stripeMat);
    stripe.position.y = 0.05;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), crimsonMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.22;
    torso.add(body, stripe, scarf);

    [leftArm, rightArm].forEach((arm) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), shirtMat);
      sleeve.position.y = -0.17;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
      hand.position.y = -0.36;
      arm.add(sleeve, hand);
    });

    // Wooden Palette on Left Arm & Brush in Right Hand
    const palette = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 14), makeMat(0xb45309, 0.6, 0.1));
    palette.rotation.x = Math.PI / 2 - 0.3;
    palette.position.set(-0.08, -0.32, 0.12);
    leftArm.add(palette);
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.34, 8), goldMat);
    brush.rotation.x = Math.PI / 2;
    brush.position.set(0, -0.36, 0.18);
    rightArm.add(brush);

    // Classic Artist Beret & Jasmine Sprig
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.1, 16), makeMat(0x164e9f, 0.55, 0.08));
    beret.position.set(0.03, 0.22, 0);
    beret.rotation.z = -0.18;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), stripeMat);
    pin.position.set(-0.18, 0.18, 0.12);
    head.add(beret, pin);
    brows = addCartoonEyes(head, 0.2);
  } else {
    // MODERN TUNISIAN BUSINESSMAN
    const suitMat = makeMat(skinId === 'classic' ? 0x1e3a8a : pal.fabricHex, 0.45, 0.15);
    const shirtMat = makeMat(0xffffff, 0.7, 0);
    const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.48, 16), suitMat);
    jacket.castShadow = true;
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.05), shirtMat);
    shirtV.position.set(0, 0.09, 0.19);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.04), crimsonMat);
    tie.position.set(0, 0.04, 0.215);
    torso.add(jacket, shirtV, tie);

    [leftArm, rightArm].forEach((arm) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), suitMat);
      sleeve.position.y = -0.17;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
      hand.position.y = -0.36;
      arm.add(sleeve, hand);
    });

    // Leather Briefcase in Right Hand
    const briefcase = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.3), makeMat(0x78350f, 0.45, 0.2));
    briefcase.position.set(0.04, -0.45, 0.02);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI), goldMat);
    handle.position.set(0.04, -0.33, 0.02);
    rightArm.add(briefcase, handle);

    // Styled Hair & Executive Sunglasses
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      darkHairMat
    );
    hair.position.y = 0.04;
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.16), darkHairMat);
    quiff.position.set(0, 0.22, 0.1);
    quiff.rotation.x = -0.25;
    head.add(hair, quiff);
    brows = addCartoonEyes(head, 0.2, false, true);
  }

  // Optional Equipped Outfit Style Overlay (Jebba / Chechia Suit / Modern)
  if (outfit === 'jebba') {
    const outerJebba = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.31, 0.46, 16),
      makeMat(0xf8fafc, 0.72, 0.04)
    );
    outerJebba.position.y = -0.04;
    const goldSash = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 16), goldMat);
    goldSash.position.y = -0.1;
    torso.add(outerJebba, goldSash);
  } else if (outfit === 'chechia_suit') {
    const vestOverlay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.34, 16),
      makeMat(0x164e9f, 0.55, 0.14)
    );
    vestOverlay.position.y = 0.04;
    const trimOverlay = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.49), goldMat);
    trimOverlay.position.y = 0.04;
    torso.add(vestOverlay, trimOverlay);
  } else if (outfit === 'modern') {
    const blazer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.238, 0.23, 0.42, 16),
      makeMat(0x0f172a, 0.42, 0.2)
    );
    blazer.position.y = 0.02;
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.48), crimsonMat);
    lapel.position.y = 0.06;
    torso.add(blazer, lapel);
  }

  // Optional Equipped Accessories (Sunglasses / Brass Lantern / Chechia Hat)
  if (accessory === 'sunglasses') {
    const glassesLens = makeMat(0x0f172a, 0.12, 0.9);
    const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), glassesLens);
    lLens.position.set(-0.09, 0.03, 0.235);
    const rLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), glassesLens);
    rLens.position.set(0.09, 0.03, 0.235);
    head.add(lLens, rLens);
  } else if (accessory === 'chechia') {
    const topChechia = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.16, 16), crimsonMat);
    topChechia.position.y = 0.26;
    head.add(topChechia);
  } else if (accessory === 'lantern') {
    const handLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.13, 8),
      makeMat(0xfef08a, 0.3, 0.2, 0xf59e0b, 0.9)
    );
    handLantern.position.set(0, -0.43, 0.14);
    leftArm.add(handLantern);
  }

  // Optional 3D Companion Pet beside Character Pedestal
  let petGroup: THREE.Group | undefined;
  if (pet !== 'none') {
    petGroup = new THREE.Group();
    petGroup.position.set(0.46, 0, 0.18);
    if (pet === 'fennec_pet') {
      const furMat = makeMat(0xf59e0b, 0.72, 0.02);
      const creamMat = makeMat(0xfef3c7, 0.8, 0.02);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), furMat);
      body.position.y = 0.12;
      const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), furMat);
      pHead.position.set(0, 0.22, 0.14);
      const lEar = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 6), creamMat);
      lEar.position.set(-0.06, 0.34, 0.12);
      const rEar = lEar.clone();
      rEar.position.x = 0.06;
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 8), creamMat);
      tail.rotation.x = -Math.PI / 3;
      tail.position.set(0, 0.16, -0.18);
      petGroup.add(body, pHead, lEar, rEar, tail);
    } else if (pet === 'falcon_pet') {
      const featherMat = makeMat(0x78350f, 0.65, 0.08);
      const breastMat = makeMat(0xfde68a, 0.7, 0.05);
      const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.42, 8), goldMat);
      perch.position.y = 0.21;
      const torsoF = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 10), featherMat);
      torsoF.rotation.x = Math.PI;
      torsoF.position.y = 0.48;
      const chestF = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), breastMat);
      chestF.position.set(0, 0.5, 0.04);
      const headF = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), featherMat);
      headF.position.set(0, 0.62, 0.03);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), goldMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.61, 0.1);
      petGroup.add(perch, torsoF, chestF, headF, beak);
    } else if (pet === 'camel_pet') {
      const sandMat = makeMat(0xd97706, 0.75, 0.03);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.34), sandMat);
      body.position.y = 0.22;
      const hump = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), sandMat);
      hump.position.y = 0.34;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.24, 8), sandMat);
      neck.rotation.x = 0.35;
      neck.position.set(0, 0.36, 0.18);
      const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.13), sandMat);
      cHead.position.set(0, 0.48, 0.24);
      const legs = [
        [-0.06, -0.11],
        [0.06, -0.11],
        [-0.06, 0.11],
        [0.06, 0.11],
      ].map(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.16, 6), sandMat);
        leg.position.set(lx, 0.08, lz);
        return leg;
      });
      petGroup.add(body, hump, neck, cHead, ...legs);
    }
    root.add(petGroup);
  }

  // Attach miniature 3D Smartphone with glowing Spotify screen to left hand
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.05, -0.37, 0.1);
  phoneGroup.rotation.set(-0.35, 0.25, 0);
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.19, 0.022),
    makeMat(0x0f172a, 0.25, 0.7)
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.09, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x1db954,
      emissive: 0x1db954,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  phoneScreen.position.z = 0.012;
  phoneGroup.add(phoneBody, phoneScreen);
  phoneGroup.visible = false;
  leftArm.add(phoneGroup);

  // Regional Costume Overlays for Interactive 3D Square Worlds
  // 1) Tunisian Desert Attire (Sahara Tagelmust turban + golden sand cloak + leather water pouch)
  const desertAttireGroup = new THREE.Group();
  desertAttireGroup.visible = false;
  const sandTurbanMat = makeMat(0xf59e0b, 0.72, 0.05);
  const creamWrapMat = makeMat(0xfef3c7, 0.8, 0.02);
  const turbanWrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 20), creamWrapMat);
  turbanWrap.rotation.x = Math.PI / 2 - 0.12;
  turbanWrap.position.y = 0.21;
  const turbanCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16), sandTurbanMat);
  turbanCrown.position.y = 0.27;
  const desertScarf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.06), creamWrapMat);
  desertScarf.position.set(0, -0.02, -0.2);
  desertScarf.rotation.x = 0.22;
  head.add(turbanWrap, turbanCrown, desertScarf);
  desertAttireGroup.add(turbanWrap, turbanCrown, desertScarf);

  // Flowing Desert Barnous Cloak around Torso
  const barnousMat = makeMat(0xd97706, 0.78, 0.04);
  const barnous = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.52, 16), barnousMat);
  barnous.position.y = 0.02;
  const waterFlask = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), makeMat(0x0ea5e9, 0.25, 0.2));
  waterFlask.position.set(0.27, -0.1, 0.1);
  torso.add(barnous, waterFlask);
  desertAttireGroup.add(barnous, waterFlask);

  // 2) Coastal / Djerba Attire (Traditional woven straw hat + Mediterranean scarf)
  const coastalAttireGroup = new THREE.Group();
  coastalAttireGroup.visible = false;
  const strawMat = makeMat(0xfde68a, 0.85, 0.02);
  const sidiBlueMat = makeMat(0x0284c7, 0.55, 0.1);
  const strawBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.035, 22), strawMat);
  strawBrim.position.y = 0.22;
  const strawCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 16), strawMat);
  strawCrown.position.y = 0.3;
  const hatRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 6, 20), sidiBlueMat);
  hatRibbon.rotation.x = Math.PI / 2;
  hatRibbon.position.y = 0.24;
  head.add(strawBrim, strawCrown, hatRibbon);
  coastalAttireGroup.add(strawBrim, strawCrown, hatRibbon);

  // 3) Bardo Prison Tunic Stripes
  const jailAttireGroup = new THREE.Group();
  jailAttireGroup.visible = false;
  const stripeWhiteMat = makeMat(0xf8fafc, 0.75, 0.02);
  const stripeDarkMat = makeMat(0x334155, 0.75, 0.05);
  [-0.14, 0, 0.14].forEach((sy, idx) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.255, 0.075, 16),
      idx % 2 === 0 ? stripeWhiteMat : stripeDarkMat
    );
    band.position.y = sy;
    torso.add(band);
    jailAttireGroup.add(band);
  });

  const applyVisibility = (grp: THREE.Group, vis: boolean) => {
    grp.visible = vis;
    grp.children.forEach((c) => {
      c.visible = vis;
    });
  };
  applyVisibility(desertAttireGroup, false);
  applyVisibility(coastalAttireGroup, false);
  applyVisibility(jailAttireGroup, false);

  // Cartoon Slap-Buddy Companion (visible only during 'slap_loss' comedic reaction)
  const slapBuddyRoot = new THREE.Group();
  slapBuddyRoot.position.set(-0.62, 0.05, 0.14);
  slapBuddyRoot.rotation.y = 0.72;
  slapBuddyRoot.visible = false;

  const buddyCoatMat = makeMat(0xf59e0b, 0.6, 0.08);
  const buddyBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 12), buddyCoatMat);
  buddyBody.position.y = 0.45;
  buddyBody.castShadow = true;
  const buddyHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), skinMat);
  buddyHead.position.y = 0.82;
  buddyHead.castShadow = true;
  const buddyChechia = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.12, 12), crimsonMat);
  buddyChechia.position.y = 0.98;
  const buddyArm = new THREE.Group();
  buddyArm.position.set(0.18, 0.65, 0.04);
  const buddySleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.34, 8), buddyCoatMat);
  buddySleeve.position.y = 0.16;
  const buddyGlove = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), makeMat(0xef4444, 0.4, 0.05));
  buddyGlove.scale.set(1.25, 0.9, 1.15);
  buddyGlove.position.y = 0.36;
  buddyArm.add(buddySleeve, buddyGlove);
  slapBuddyRoot.add(buddyBody, buddyHead, buddyChechia, buddyArm);
  root.add(slapBuddyRoot);

  return {
    root,
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    phoneGroup,
    capeOrTail,
    petGroup,
    desertAttireGroup,
    coastalAttireGroup,
    jailAttireGroup,
    brows,
    mouth,
    slapBuddy: {
      root: slapBuddyRoot,
      arm: buddyArm,
    },
    token,
    skinId,
  };
}

export function setCharacterAttire(rig: CharacterRig, attire: PlayerAttireId): void {
  const showDesert = attire === 'desert';
  const showCoastal = attire === 'coastal';
  const showJail = attire === 'jail';
  rig.desertAttireGroup.children.forEach((c) => {
    c.visible = showDesert;
  });
  rig.coastalAttireGroup.children.forEach((c) => {
    c.visible = showCoastal;
  });
  rig.jailAttireGroup.children.forEach((c) => {
    c.visible = showJail;
  });
}

export function setCharacterWorried(rig: CharacterRig, worried: boolean): void {
  rig.brows.forEach((brow) => {
    const side = (brow.userData.side as number) || 1;
    brow.rotation.z = worried ? side * 0.34 : side * -0.12;
  });
}

export function setCharacterExpression(
  rig: CharacterRig,
  expr: 'neutral' | 'happy' | 'shock' | 'sad'
): void {
  rig.brows.forEach((brow) => {
    const side = (brow.userData.side as number) || 1;
    if (expr === 'sad') {
      brow.rotation.z = side * 0.38;
      brow.position.y = 0.095;
    } else if (expr === 'shock') {
      brow.rotation.z = side * -0.26;
      brow.position.y = 0.132;
    } else if (expr === 'happy') {
      brow.rotation.z = side * -0.2;
      brow.position.y = 0.112;
    } else {
      brow.rotation.z = side * -0.12;
      brow.position.y = 0.1;
    }
  });

  if (expr === 'shock') {
    rig.mouth.scale.set(0.85, 2.75, 1.2);
    rig.mouth.position.y = -0.1;
  } else if (expr === 'sad') {
    rig.mouth.scale.set(1.08, 1.15, 1.0);
    rig.mouth.position.y = -0.105;
  } else if (expr === 'happy') {
    rig.mouth.scale.set(1.35, 1.35, 1.0);
    rig.mouth.position.y = -0.09;
  } else {
    rig.mouth.scale.set(1.0, 1.0, 1.0);
    rig.mouth.position.y = -0.095;
  }
}

export function createNpcRig(outfit: NpcOutfitId): NpcRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = makeMat(0xe2ad82, 0.65, 0.02);
  const bootMat = makeMat(0x1f2937, 0.55, 0.15);
  const goldMat = makeMat(0xfacc15, 0.24, 0.88);
  const whiteMat = makeMat(0xf8fafc, 0.72, 0.02);

  const outfitColors: Record<NpcOutfitId, { torso: number; legs: number; hat: number }> = {
    police: { torso: 0x1e3a8a, legs: 0x0f172a, hat: 0x1e3a8a },
    bedouin: { torso: 0xd97706, legs: 0x78350f, hat: 0xfef3c7 },
    taxi: { torso: 0xeab308, legs: 0x1e293b, hat: 0xca8a04 },
    cafe: { torso: 0x0284c7, legs: 0xf8fafc, hat: 0xc8102e },
    potter: { torso: 0xc2410c, legs: 0x78350f, hat: 0xfde68a },
    sailor: { torso: 0x0f766e, legs: 0xf8fafc, hat: 0xffffff },
    tourist: { torso: 0xec4899, legs: 0xfef08a, hat: 0xfde047 },
    merchant: { torso: 0xb45309, legs: 0xf8fafc, hat: 0xc8102e },
    historian: { torso: 0x92400e, legs: 0x451a03, hat: 0xd97706 },
    host: { torso: 0x7e22ce, legs: 0x1e293b, hat: 0xfacc15 },
    inspector: { torso: 0x334155, legs: 0x1e293b, hat: 0x1e293b },
    engineer: { torso: 0x0369a1, legs: 0x0f172a, hat: 0xfacc15 },
  };
  const pal = outfitColors[outfit];
  const torsoMat = makeMat(pal.torso, 0.58, 0.1);
  const legMat = makeMat(pal.legs, 0.65, 0.06);
  const hatMat = makeMat(pal.hat, 0.5, 0.14);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.04, 20),
    makeMat(0x0f172a, 0.5, 0.25)
  );
  ring.position.y = 0.02;
  root.add(ring);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.44, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.44, 0);
  [leftLeg, rightLeg].forEach((leg) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.3, 12), legMat);
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.18), bootMat);
    boot.position.set(0, -0.34, 0.03);
    leg.add(thigh, boot);
  });
  bodyGroup.add(leftLeg, rightLeg);

  const torso = new THREE.Group();
  torso.position.y = 0.72;
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.48, 16), torsoMat);
  jacket.castShadow = true;
  torso.add(jacket);
  bodyGroup.add(torso);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.9, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.9, 0);
  [leftArm, rightArm].forEach((arm) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), torsoMat);
    sleeve.position.y = -0.17;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
    hand.position.y = -0.36;
    arm.add(sleeve, hand);
  });
  bodyGroup.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.16, 0);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat);
  headSphere.castShadow = true;
  head.add(headSphere);
  addCartoonEyes(head, 0.195, false, outfit === 'tourist');

  // Animated Jaw / Mouth for expressive dialogue speaking
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.09, 0.185);
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.045, 0.04),
    makeMat(0x7f1d1d, 0.5, 0.05)
  );
  jaw.add(mouth);
  head.add(jaw);

  // Outfit-specific Accessories & Headgear
  if (outfit === 'police') {
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
    badge.position.set(0.1, 0.1, 0.21);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), bootMat);
    belt.position.y = -0.14;
    torso.add(badge, belt);

    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.13, 16), hatMat);
    capCrown.position.y = 0.22;
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.16), bootMat);
    capVisor.position.set(0, 0.15, 0.18);
    const capStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), goldMat);
    capStar.position.set(0, 0.22, 0.23);
    head.add(capCrown, capVisor, capStar);

    // Police baton in right hand
    const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), bootMat);
    baton.rotation.x = Math.PI / 2;
    baton.position.set(0, -0.37, 0.18);
    rightArm.add(baton);
  } else if (outfit === 'bedouin') {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.08, 10, 20), hatMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 0.19;
    const veil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.05), hatMat);
    veil.position.set(0, -0.02, -0.19);
    head.add(turban, veil);

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), makeMat(0x78350f, 0.7, 0));
    staff.position.set(0, -0.1, 0.14);
    leftArm.add(staff);
  } else if (outfit === 'cafe' || outfit === 'merchant') {
    const chechia = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 16), makeMat(0xc8102e, 0.55, 0.05));
    chechia.position.y = 0.21;
    head.add(chechia);
    if (outfit === 'cafe') {
      // Brass tray with teapot on right hand
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.025, 16), goldMat);
      tray.position.set(0, -0.34, 0.18);
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), goldMat);
      pot.position.set(0, -0.26, 0.18);
      rightArm.add(tray, pot);
    }
  } else if (outfit === 'engineer') {
    const hardHat = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hatMat
    );
    hardHat.position.y = 0.05;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.03, 18), hatMat);
    brim.position.y = 0.06;
    head.add(hardHat, brim);
  } else if (outfit === 'sailor') {
    const sailorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.11, 16), whiteMat);
    sailorCap.position.y = 0.2;
    head.add(sailorCap);
  } else {
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18), hatMat);
    hatBrim.position.y = 0.19;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 14), hatMat);
    hatCrown.position.y = 0.25;
    head.add(hatBrim, hatCrown);
  }

  bodyGroup.add(head);

  return {
    root,
    bodyGroup,
    head,
    jaw,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    outfit,
  };
}

export function updateNpcAnimation(
  npc: NpcRig,
  opts: {
    state: 'idle' | 'walk' | 'point' | 'celebrate';
    speaking: boolean;
    speechLevel?: number;
    emotion?: VoiceEmotion;
    elapsed: number;
  }
): void {
  const { bodyGroup, head, jaw, leftArm, rightArm, leftLeg, rightLeg } = npc;
  const { state, speaking, speechLevel = 0, emotion = 'warm', elapsed } = opts;

  if (state === 'walk') {
    const s = Math.sin(elapsed * 9.5);
    bodyGroup.position.y = Math.abs(Math.cos(elapsed * 4.75)) * 0.1;
    leftLeg.rotation.x = s * 0.6;
    rightLeg.rotation.x = -s * 0.6;
    leftArm.rotation.x = -s * 0.55;
    rightArm.rotation.x = s * 0.55;
    head.rotation.y = Math.sin(elapsed * 3) * 0.1;
  } else if (state === 'point') {
    bodyGroup.position.y = Math.sin(elapsed * 3.2) * 0.02;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    rightArm.rotation.x = -1.25 + Math.sin(elapsed * 7) * 0.12;
    rightArm.rotation.z = -0.1;
    leftArm.rotation.x = speaking ? -0.4 + Math.sin(elapsed * 8) * 0.2 : 0.1;
    head.rotation.y = Math.sin(elapsed * 2.6) * 0.12;
  } else if (state === 'celebrate') {
    bodyGroup.position.y = Math.abs(Math.sin(elapsed * 7)) * 0.3;
    leftArm.rotation.x = -2.4;
    rightArm.rotation.x = -2.4;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.z = Math.sin(elapsed * 7) * 0.12;
  } else {
    const breathe = Math.sin(elapsed * 2.5);
    bodyGroup.position.y = breathe * 0.025;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    if (speaking) {
      const level = Math.max(0.1, speechLevel);
      if (emotion === 'laughing') {
        bodyGroup.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.09 * (0.5 + level);
        rightArm.rotation.x = -0.55 + Math.sin(elapsed * 10) * 0.25;
        leftArm.rotation.x = -0.45 + Math.cos(elapsed * 10) * 0.2;
        head.rotation.x = -0.1 + Math.sin(elapsed * 13) * 0.12;
        head.rotation.y = Math.sin(elapsed * 4.5) * 0.16;
      } else if (emotion === 'shouting' || emotion === 'anger') {
        rightArm.rotation.x = -1.15 - level * 0.45 + Math.sin(elapsed * 11) * 0.22;
        leftArm.rotation.x = -0.5 + Math.cos(elapsed * 9) * 0.2;
        head.rotation.y = Math.sin(elapsed * 5.2) * 0.22;
        head.rotation.x = 0.08;
      } else if (emotion === 'surprise') {
        rightArm.rotation.x = -0.95;
        leftArm.rotation.x = -0.95;
        head.rotation.x = -0.14;
        head.rotation.y = Math.sin(elapsed * 4) * 0.15;
      } else {
        rightArm.rotation.x = -0.65 + Math.sin(elapsed * 8.5) * (0.2 + level * 0.25);
        leftArm.rotation.x = -0.4 + Math.cos(elapsed * 7.5) * (0.16 + level * 0.2);
        head.rotation.y = Math.sin(elapsed * 4.2) * 0.18;
        head.rotation.x = Math.sin(elapsed * 6.5) * 0.08;
      }
    } else {
      rightArm.rotation.x = breathe * 0.08;
      leftArm.rotation.x = -breathe * 0.08;
      head.rotation.y = Math.sin(elapsed * 1.4) * 0.14;
      head.rotation.x = 0;
    }
    head.rotation.z = 0;
  }

  // Real recorded audio-synchronized jaw/mouth movement (no flapping when silent)
  if (speaking && speechLevel > 0.015) {
    const syllableDetail = 0.85 + 0.15 * Math.sin(elapsed * 26);
    const talk = Math.min(1, speechLevel * syllableDetail);
    jaw.scale.y = 0.65 + talk * 2.1;
    jaw.position.y = -0.09 - talk * 0.028;
  } else {
    jaw.scale.y = 0.65;
    jaw.position.y = -0.09;
  }
}

export function updateCharacterAnimation(
  rig: CharacterRig,
  state: CharacterAnimState,
  elapsed: number,
  inJail = false,
  usingPhone = false
) {
  const {
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    phoneGroup,
    capeOrTail,
    petGroup,
    slapBuddy,
    token,
  } = rig;
  phoneGroup.visible =
    usingPhone &&
    !inJail &&
    state !== 'victory' &&
    state !== 'react' &&
    state !== 'dance' &&
    state !== 'tunisian_dance' &&
    state !== 'slap_loss' &&
    state !== 'bankrupt_shock';

  slapBuddy.root.visible = state === 'slap_loss';

  if (state === 'bankrupt_shock' || state === 'react') {
    setCharacterExpression(rig, 'shock');
  } else if (state === 'slap_loss' || inJail) {
    setCharacterExpression(rig, 'sad');
  } else if (
    state === 'victory' ||
    state === 'dance' ||
    state === 'tunisian_dance' ||
    state === 'laugh' ||
    state === 'wave'
  ) {
    setCharacterExpression(rig, 'happy');
  } else {
    setCharacterExpression(rig, 'neutral');
  }

  if (petGroup) {
    const moving =
      state === 'walk' ||
      state === 'run' ||
      state === 'dance' ||
      state === 'tunisian_dance' ||
      state === 'victory';
    petGroup.position.y = moving
      ? Math.abs(Math.sin(elapsed * 8)) * 0.12
      : Math.sin(elapsed * 2.6) * 0.03;
    petGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.18;
  }

  if (inJail && state === 'idle') {
    // Comical shivering behind prison bars
    const shiver = Math.sin(elapsed * 16);
    bodyGroup.position.y = 0;
    bodyGroup.rotation.x = 0.06;
    bodyGroup.rotation.y = 0;
    bodyGroup.rotation.z = shiver * 0.03;
    leftArm.rotation.x = -1.35;
    rightArm.rotation.x = -1.35;
    leftArm.rotation.z = 0.15;
    rightArm.rotation.z = -0.15;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.y = Math.sin(elapsed * 2.5) * 0.35;
    head.rotation.z = shiver * 0.04;
    return;
  }

  if (state === 'dance') {
    // Joyful Tunisian Mezoued celebration dance
    const beat = elapsed * 10.5;
    bodyGroup.position.y = Math.abs(Math.sin(beat)) * 0.2;
    bodyGroup.rotation.x = 0;
    bodyGroup.rotation.y = Math.sin(beat * 0.5) * 0.48;
    bodyGroup.rotation.z = Math.cos(beat * 0.5) * 0.12;
    leftArm.rotation.x = -1.7 + Math.sin(beat) * 0.55;
    rightArm.rotation.x = -1.7 - Math.sin(beat) * 0.55;
    leftArm.rotation.z = 0.45 + Math.cos(beat) * 0.25;
    rightArm.rotation.z = -0.45 - Math.cos(beat) * 0.25;
    leftLeg.rotation.x = Math.sin(beat) * 0.35;
    rightLeg.rotation.x = -Math.sin(beat) * 0.35;
    head.rotation.y = Math.sin(beat * 0.5) * 0.24;
    head.rotation.z = Math.sin(beat) * 0.14;
    return;
  }

  if (state === 'laugh') {
    const chuck = elapsed * 14;
    bodyGroup.position.y = Math.abs(Math.sin(chuck)) * 0.1;
    bodyGroup.rotation.x = -0.1 + Math.sin(chuck) * 0.08;
    bodyGroup.rotation.y = Math.sin(chuck * 0.35) * 0.15;
    bodyGroup.rotation.z = 0;
    leftArm.rotation.x = -0.7 + Math.sin(chuck) * 0.22;
    rightArm.rotation.x = -0.7 - Math.sin(chuck) * 0.22;
    leftArm.rotation.z = 0.25;
    rightArm.rotation.z = -0.25;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.x = -0.18 + Math.sin(chuck) * 0.12;
    head.rotation.y = Math.sin(chuck * 0.5) * 0.2;
    return;
  }

  if (state === 'wave') {
    const wave = elapsed * 9.5;
    bodyGroup.position.y = Math.sin(elapsed * 3) * 0.04;
    bodyGroup.rotation.set(0, 0, 0);
    leftArm.rotation.x = 0.1;
    leftArm.rotation.z = 0.15;
    rightArm.rotation.x = -2.45;
    rightArm.rotation.z = -0.35 + Math.sin(wave) * 0.42;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.y = Math.sin(elapsed * 3.5) * 0.22;
    head.rotation.z = 0.1;
    return;
  }

  if (state === 'idle' || state === 'phone') {
    const phase =
      elapsed * 2.4 +
      (token === 'carthage' ? 0 : token === 'chechia' ? 1.1 : token === 'fennec' ? 2.2 : 3.3);
    bodyGroup.position.y = usingPhone
      ? Math.abs(Math.sin(elapsed * 4.2)) * 0.04
      : Math.sin(phase) * 0.03;
    bodyGroup.rotation.x = 0;
    bodyGroup.rotation.y = 0;
    bodyGroup.rotation.z = token === 'fennec' ? Math.sin(phase * 0.7) * 0.05 : 0;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    if (usingPhone) {
      // Raise smartphone to view while vibing gently to Spotify!
      leftArm.rotation.x = -1.25 + Math.sin(elapsed * 4) * 0.05;
      leftArm.rotation.z = -0.35;
      rightArm.rotation.x = Math.sin(elapsed * 4.2) * 0.14;
      rightArm.rotation.z = -0.12;
      head.rotation.x = 0.24;
      head.rotation.y = 0.18 + Math.sin(elapsed * 1.8) * 0.06;
    } else {
      leftArm.rotation.x = Math.sin(phase) * 0.08;
      rightArm.rotation.x = -Math.sin(phase) * 0.08;
      leftArm.rotation.z = 0.08;
      rightArm.rotation.z = -0.08;
      head.rotation.x = 0;
      head.rotation.y = Math.sin(phase * 0.6) * 0.14;
    }
    head.rotation.z = 0;
    if (capeOrTail) capeOrTail.rotation.x = 0.08 + Math.sin(phase * 1.4) * 0.08;
    return;
  }

  if (state === 'walk' || state === 'run') {
    const speed = state === 'run' ? 14.5 : 10.5;
    const amp = state === 'run' ? 0.92 : 0.68;
    const s = Math.sin(elapsed * speed);
    const hop = Math.abs(Math.cos(elapsed * speed * 0.5)) * (state === 'run' ? 0.24 : 0.16);
    bodyGroup.position.y = hop;
    bodyGroup.rotation.x = state === 'run' ? 0.2 : 0.09;
    bodyGroup.rotation.y = s * 0.1;
    bodyGroup.rotation.z = s * 0.08;

    leftLeg.rotation.x = s * amp;
    rightLeg.rotation.x = -s * amp;
    if (usingPhone) {
      leftArm.rotation.x = -1.18;
      leftArm.rotation.z = -0.28;
    } else {
      leftArm.rotation.x = -s * amp * 0.95;
      leftArm.rotation.z = 0.18;
    }
    rightArm.rotation.x = s * amp * 0.95;
    rightArm.rotation.z = -0.18;
    head.rotation.x = usingPhone ? 0.16 : 0;
    head.rotation.y = -s * 0.14;
    head.rotation.z = Math.cos(elapsed * speed) * 0.08;
    if (capeOrTail) capeOrTail.rotation.x = (state === 'run' ? 0.5 : 0.3) + Math.sin(elapsed * speed * 1.4) * 0.18;
    return;
  }

  if (state === 'victory') {
    const jump = Math.abs(Math.sin(elapsed * 7.8)) * 0.54;
    bodyGroup.position.y = jump;
    bodyGroup.rotation.x = 0;
    bodyGroup.rotation.y = elapsed * 4.2;
    bodyGroup.rotation.z = Math.sin(elapsed * 8) * 0.08;
    leftLeg.rotation.x = -Math.sin(elapsed * 7.8) * 0.45;
    rightLeg.rotation.x = Math.sin(elapsed * 7.8) * 0.45;
    // Raise weapon / lantern / fist skyward!
    rightArm.rotation.x = -2.7 + Math.sin(elapsed * 11) * 0.25;
    leftArm.rotation.x = -2.3 - Math.sin(elapsed * 11) * 0.25;
    leftArm.rotation.z = 0.42;
    rightArm.rotation.z = -0.42;
    head.rotation.z = Math.sin(elapsed * 7) * 0.14;
    return;
  }

  if (state === 'tunisian_dance') {
    // Festive Tunisian Rboukh / Mezoued shoulder-pop & celebratory steps
    const beat = elapsed * 11.5;
    bodyGroup.position.y = Math.abs(Math.sin(beat)) * 0.22;
    bodyGroup.rotation.x = Math.sin(beat * 0.5) * 0.08;
    bodyGroup.rotation.y = Math.sin(beat * 0.5) * 0.52;
    bodyGroup.rotation.z = Math.cos(beat) * 0.14;
    leftArm.rotation.x = -2.0 + Math.sin(beat * 2) * 0.35;
    rightArm.rotation.x = -2.0 - Math.sin(beat * 2) * 0.35;
    leftArm.rotation.z = 0.55 + Math.cos(beat) * 0.28;
    rightArm.rotation.z = -0.55 - Math.cos(beat) * 0.28;
    leftLeg.rotation.x = Math.sin(beat) * 0.38;
    rightLeg.rotation.x = -Math.sin(beat) * 0.38;
    head.rotation.y = Math.sin(beat * 0.5) * 0.28;
    head.rotation.z = Math.sin(beat) * 0.18;
    return;
  }

  if (state === 'slap_loss') {
    // Comedic cartoon head-tap by Tunisian slapBuddy + dizzy dramatic loser recoil
    const swing = Math.sin(elapsed * 6.8);
    const impact = Math.max(0, swing);
    slapBuddy.root.position.y = 0.05 + Math.abs(Math.sin(elapsed * 3.4)) * 0.06;
    slapBuddy.arm.rotation.z = -0.25 - swing * 0.88;
    slapBuddy.arm.rotation.x = -0.45 + impact * 0.4;

    bodyGroup.position.y = Math.abs(Math.sin(elapsed * 6.8)) * 0.06;
    bodyGroup.rotation.x = 0.1 * impact;
    bodyGroup.rotation.y = -0.18 + Math.sin(elapsed * 12) * 0.14;
    bodyGroup.rotation.z = -0.18 * impact + Math.sin(elapsed * 14) * 0.08;
    leftArm.rotation.x = -1.65;
    rightArm.rotation.x = -1.65;
    leftArm.rotation.z = -0.3;
    rightArm.rotation.z = 0.3;
    leftLeg.rotation.x = Math.sin(elapsed * 10) * 0.14;
    rightLeg.rotation.x = -Math.sin(elapsed * 10) * 0.14;
    head.rotation.z = -0.34 * impact + Math.sin(elapsed * 16) * 0.12;
    head.rotation.y = Math.sin(elapsed * 13) * 0.32;
    head.rotation.x = 0.14 * impact;
    return;
  }

  if (state === 'bankrupt_shock') {
    // Dramatic hands-on-head bankruptcy shock ("يا حسرة!")
    const shake = Math.sin(elapsed * 19);
    const kneel = Math.sin(elapsed * 5.5) * 0.05;
    bodyGroup.position.y = Math.max(0, kneel);
    bodyGroup.rotation.x = -0.16;
    bodyGroup.rotation.y = Math.sin(elapsed * 4.5) * 0.18;
    bodyGroup.rotation.z = shake * 0.1;
    leftArm.rotation.x = -2.42 + shake * 0.08;
    rightArm.rotation.x = -2.42 - shake * 0.08;
    leftArm.rotation.z = -0.42;
    rightArm.rotation.z = 0.42;
    leftLeg.rotation.x = shake * 0.09;
    rightLeg.rotation.x = -shake * 0.09;
    head.rotation.x = -0.18 + Math.sin(elapsed * 8) * 0.08;
    head.rotation.y = shake * 0.25;
    head.rotation.z = shake * 0.08;
    return;
  }

  // 'react' (tax / rent / jail shock wobble)
  const wobble = Math.sin(elapsed * 18);
  bodyGroup.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.12;
  bodyGroup.rotation.z = wobble * 0.18;
  bodyGroup.rotation.x = -0.12;
  bodyGroup.rotation.y = 0;
  leftArm.rotation.x = -1.45 + wobble * 0.3;
  rightArm.rotation.x = -1.45 - wobble * 0.3;
  head.rotation.y = wobble * 0.34;
}
