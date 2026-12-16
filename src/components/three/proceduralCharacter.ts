import * as THREE from 'three';
import type { CharacterAnimState, LiteraryCharacterProfile } from '../../data/characters.ts';
import {
  createContactShadowMesh,
  createStyledMaterial,
  getBronzeGongTexture,
  getFabricTexture,
  getWoodTexture,
  type FabricPattern,
  type ThreeRenderStyle,
} from './proceduralTextures.ts';

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForeArm: THREE.Group;
  rightForeArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  propGroup: THREE.Group;
  skeletonOverlay: THREE.Group;
  setSkeletonVisible: (visible: boolean) => void;
  update: (elapsed: number, state: CharacterAnimState, lipSyncLevel: number) => void;
}

function resolveFabricPattern(profile: LiteraryCharacterProfile): FabricPattern {
  const { id, appearance } = profile;
  if (id === 'dam-san' || id === 'nu-than-mat-troi' || appearance.headwear === 'ede_headband') {
    return 'tho_cam_ede';
  }
  if (id === 'hec-to' || id === 'ang-dro-mac') {
    return id === 'hec-to' ? 'armor_plate' : 'greek_meander';
  }
  if (id === 'xuy-van' || appearance.headwear === 'cheo_khan_mo_qua') {
    return 'cheo_floral';
  }
  if (id === 'than-tru-troi') {
    return 'armor_plate';
  }
  if (id === 'diem-vuong' || id === 'tri-huyen' || id === 'vien-quan-nguc') {
    return 'silk_brocade';
  }
  return 'scholar_linen';
}

function hasScholarBeard(id: string): 'long' | 'goatee' | 'none' {
  if (id === 'diem-vuong' || id === 'than-tru-troi') return 'long';
  if (id === 'huan-cao' || id === 'vien-quan-nguc' || id === 'tri-huyen') return 'goatee';
  return 'none';
}

/**
 * Builds an anatomically sculpted, stylized 3D literary character following
 * the standard Mixamo / ReadyPlayerMe / UniRig node naming hierarchy:
 * Hips -> Spine -> Spine1 -> Spine2 -> Neck -> Head -> (HeadTop_End, LeftEye, RightEye)
 * LeftShoulder -> LeftArm -> LeftForeArm -> LeftHand
 * RightShoulder -> RightArm -> RightForeArm -> RightHand
 * LeftUpLeg -> LeftLeg -> LeftFoot / RightUpLeg -> RightLeg -> RightFoot
 */
export function buildStylizedCharacterRig(
  profile: LiteraryCharacterProfile,
  style: ThreeRenderStyle = 'cinematic'
): ArticulatedCharacterRig {
  const { appearance } = profile;
  const isFemale = appearance.gender === 'female';

  const root = new THREE.Group();
  root.name = `Character_${profile.id}`;

  // Ground contact shadow disc (bottom-center grounded at y = 0)
  const contactShadow = createContactShadowMesh(0.68, 0.006);
  contactShadow.name = 'ContactShadow';
  root.add(contactShadow);

  // Rich procedural fabrics & materials
  const fabricPattern = resolveFabricPattern(profile);
  const fabricTex = getFabricTexture(fabricPattern, appearance.robeColor, appearance.trimColor, appearance.accentColor);
  const woodTex = getWoodTexture('#5B371E', '#2D190C', 1, 1);

  const skinMat = createStyledMaterial(style, {
    color: appearance.skinColor,
    roughness: 0.56,
    metalness: 0.02,
    sheen: 0.22,
    sheenColor: '#FFD6BA',
  });
  const blushMat = createStyledMaterial(style, {
    color: '#D97B6C',
    roughness: 0.72,
    metalness: 0,
  });
  const robeMat = createStyledMaterial(style, {
    color: '#FFFFFF',
    map: fabricTex,
    roughness: fabricPattern === 'armor_plate' ? 0.36 : 0.74,
    metalness: fabricPattern === 'armor_plate' ? 0.58 : 0.06,
    sheen: fabricPattern === 'armor_plate' ? 0.1 : 0.55,
    sheenColor: appearance.trimColor,
    side: THREE.DoubleSide,
  });
  const innerRobeMat = createStyledMaterial(style, {
    color: '#F5EFE2',
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.3,
  });
  const trimMat = createStyledMaterial(style, {
    color: appearance.trimColor,
    roughness: 0.26,
    metalness: 0.78,
    clearcoat: 0.3,
  });
  const accentMat = createStyledMaterial(style, {
    color: appearance.accentColor,
    roughness: 0.36,
    metalness: 0.32,
    sheen: 0.4,
  });
  const hairMat = createStyledMaterial(style, {
    color: appearance.hairColor,
    roughness: 0.62,
    metalness: 0.08,
    sheen: 0.35,
    sheenColor: '#7A7269',
  });
  const bootMat = createStyledMaterial(style, {
    color: '#291E17',
    roughness: 0.68,
    metalness: 0.12,
  });
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: '#FAF8F2', roughness: 0.14, clearcoat: 0.8 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: '#2B1B12', roughness: 0.1, clearcoat: 1.0 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0E0B09' });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const lipMat = createStyledMaterial(style, {
    color: isFemale ? '#B84B47' : '#8C433B',
    roughness: 0.42,
    metalness: 0.02,
  });

  // =========================================================
  // STANDARD HUMANOID BONE HIERARCHY (Mixamo / UniRig compatible)
  // =========================================================
  const hips = new THREE.Group();
  hips.name = 'Hips';
  hips.position.y = 0.88;
  root.add(hips);

  // --- LEGS (LeftUpLeg -> LeftLeg -> LeftFoot) ---
  const leftUpLeg = new THREE.Group();
  leftUpLeg.name = 'LeftUpLeg';
  leftUpLeg.position.set(isFemale ? -0.12 : -0.14, -0.02, 0);
  const rightUpLeg = new THREE.Group();
  rightUpLeg.name = 'RightUpLeg';
  rightUpLeg.position.set(isFemale ? 0.12 : 0.14, -0.02, 0);
  hips.add(leftUpLeg, rightUpLeg);

  const thighGeo = new THREE.CapsuleGeometry(0.075, 0.28, 8, 16);
  const calfGeo = new THREE.CapsuleGeometry(0.062, 0.28, 8, 16);

  const buildLeg = (upGroup: THREE.Group, prefix: 'Left' | 'Right') => {
    const thigh = new THREE.Mesh(thighGeo, innerRobeMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    upGroup.add(thigh);

    const knee = new THREE.Group();
    knee.name = `${prefix}Leg`;
    knee.position.y = -0.4;
    upGroup.add(knee);

    const calf = new THREE.Mesh(calfGeo, innerRobeMat);
    calf.position.y = -0.2;
    calf.castShadow = true;
    knee.add(calf);

    const foot = new THREE.Group();
    foot.name = `${prefix}Foot`;
    foot.position.set(0, -0.41, 0.02);
    knee.add(foot);

    // Sculpted traditional shoe with slightly upturned toe & gold piping
    const shoeBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.13, 6, 12), bootMat);
    shoeBase.rotation.x = Math.PI / 2;
    shoeBase.scale.set(1, 1, 0.72);
    shoeBase.position.set(0, -0.01, 0.05);
    shoeBase.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.024, 0.24), trimMat);
    sole.position.set(0, -0.042, 0.045);
    foot.add(shoeBase, sole);
  };
  buildLeg(leftUpLeg, 'Left');
  buildLeg(rightUpLeg, 'Right');

  // --- SCULPTED LOWER ROBE SKIRT (LatheGeometry bell flare) ---
  const skirtProfile: THREE.Vector2[] = [
    new THREE.Vector2(isFemale ? 0.44 : 0.37, -0.82),
    new THREE.Vector2(isFemale ? 0.38 : 0.33, -0.58),
    new THREE.Vector2(isFemale ? 0.29 : 0.27, -0.3),
    new THREE.Vector2(isFemale ? 0.21 : 0.23, -0.04),
    new THREE.Vector2(isFemale ? 0.19 : 0.22, 0.04),
  ];
  const skirtGeo = new THREE.LatheGeometry(skirtProfile, 28);
  const skirtMesh = new THREE.Mesh(skirtGeo, robeMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  hips.add(skirtMesh);

  // Embroidered lower hem piping
  const hemRing = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.435 : 0.365, 0.018, 10, 32),
    trimMat
  );
  hemRing.rotation.x = Math.PI / 2;
  hemRing.position.y = -0.81;
  hips.add(hemRing);

  // Flowing front apron / silk panel (tà áo dài / khố lễ)
  const frontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.22 : 0.24, 0.78, 0.025),
    accentMat
  );
  frontPanel.position.set(0, -0.39, isFemale ? 0.27 : 0.25);
  frontPanel.rotation.x = -0.14;
  frontPanel.castShadow = true;
  hips.add(frontPanel);

  // Hanging waist silk sash ribbons (animated sway)
  const ribbonL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.015), trimMat);
  ribbonL.geometry.translate(0, -0.28, 0);
  ribbonL.position.set(-0.08, 0.02, 0.23);
  const ribbonR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.015), trimMat);
  ribbonR.geometry.translate(0, -0.24, 0);
  ribbonR.position.set(0.07, 0.02, 0.235);
  hips.add(ribbonL, ribbonR);

  // --- SPINE & TORSO (Spine -> Spine1 -> Spine2) ---
  const spine = new THREE.Group();
  spine.name = 'Spine';
  spine.position.y = 0.04;
  hips.add(spine);

  const spine1 = new THREE.Group();
  spine1.name = 'Spine1';
  spine1.position.y = 0.22;
  spine.add(spine1);

  const spine2 = new THREE.Group();
  spine2.name = 'Spine2';
  spine2.position.y = 0.22;
  spine1.add(spine2);

  // Sculpted upper torso via LatheGeometry (natural taper at waist, broader shoulders)
  const torsoProfile: THREE.Vector2[] = [
    new THREE.Vector2(isFemale ? 0.19 : 0.22, 0.0),
    new THREE.Vector2(isFemale ? 0.175 : 0.215, 0.14),
    new THREE.Vector2(isFemale ? 0.215 : 0.255, 0.36),
    new THREE.Vector2(isFemale ? 0.235 : 0.285, 0.56),
    new THREE.Vector2(isFemale ? 0.15 : 0.17, 0.66),
    new THREE.Vector2(0.08, 0.68),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 26), robeMat);
  torsoMesh.scale.set(1.06, 1, 0.78);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  spine.add(torsoMesh);

  // Layered ornate waist belt (đai lưng) with central jade/gold buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.198 : 0.232, isFemale ? 0.215 : 0.242, 0.11, 26),
    accentMat
  );
  belt.scale.set(1.06, 1, 0.8);
  belt.position.y = 0.06;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 1), trimMat);
  buckle.scale.set(1.25, 0.9, 0.45);
  buckle.position.set(0, 0.06, isFemale ? 0.185 : 0.205);
  spine.add(belt, buckle);

  // Traditional Vietnamese Cross-Collar V-Lapels (Áo giao lĩnh)
  const lapelCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, 0.65, 0.04),
    new THREE.Vector3(-0.04, 0.52, 0.19),
    new THREE.Vector3(0.08, 0.34, 0.21),
    new THREE.Vector3(0.12, 0.12, 0.18),
  ]);
  const lapelCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.11, 0.65, 0.04),
    new THREE.Vector3(0.03, 0.53, 0.185),
    new THREE.Vector3(-0.04, 0.44, 0.19),
  ]);
  const lapelL = new THREE.Mesh(new THREE.TubeGeometry(lapelCurveL, 18, 0.024, 8, false), trimMat);
  const lapelR = new THREE.Mesh(new THREE.TubeGeometry(lapelCurveR, 14, 0.022, 8, false), innerRobeMat);
  spine.add(lapelL, lapelR);

  // --- NECK & SCULPTED HEAD ---
  const neck = new THREE.Group();
  neck.name = 'Neck';
  neck.position.set(0, 0.22, 0);
  spine2.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.14, 16), skinMat);
  neckMesh.position.y = 0.05;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.11, 0);
  neck.add(head);

  const headTopEnd = new THREE.Group();
  headTopEnd.name = 'HeadTop_End';
  headTopEnd.position.set(0, 0.42, 0);
  head.add(headTopEnd);

  // Sculpted stylized oval head with tapered chin (LatheGeometry)
  const headProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.02),
    new THREE.Vector2(0.15, 0.09),
    new THREE.Vector2(0.19, 0.19),
    new THREE.Vector2(0.195, 0.29),
    new THREE.Vector2(0.155, 0.37),
    new THREE.Vector2(0.08, 0.41),
    new THREE.Vector2(0.0, 0.42),
  ];
  const cranium = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 28), skinMat);
  cranium.scale.set(0.96, 1, 1.03);
  cranium.castShadow = true;
  head.add(cranium);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.036, 12, 12);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.45, 1.15, 0.72);
  earL.position.set(-0.185, 0.2, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.185;
  head.add(earL, earR);

  // Subtle warm cheek blush
  const blushGeo = new THREE.SphereGeometry(0.038, 12, 10);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.scale.set(1.2, 0.6, 0.25);
  blushL.position.set(-0.105, 0.165, 0.165);
  const blushR = blushL.clone();
  blushR.position.x = 0.105;
  head.add(blushL, blushR);

  // Expressive Layered Eyes (Sclera + Iris + Pupil + Specular Catchlight + Eyelid)
  const buildEye = (side: -1 | 1, name: string) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = name;
    eyeGroup.position.set(side * 0.068, 0.22, 0.172);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 14), scleraMat);
    sclera.scale.set(1.08, 0.96, 0.65);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 14), irisMat);
    iris.scale.set(1, 1, 0.45);
    iris.position.z = 0.016;

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 12), pupilMat);
    pupil.scale.set(1, 1, 0.4);
    pupil.position.z = 0.022;

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), catchlightMat);
    glint.position.set(0.007, 0.008, 0.025);

    // Upper lash arc
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0045, 6, 14, Math.PI), hairMat);
    lash.position.set(0, 0.004, 0.014);

    eyeGroup.add(sclera, iris, pupil, glint, lash);
    head.add(eyeGroup);
    return eyeGroup;
  };
  const leftEye = buildEye(-1, 'LeftEye');
  const rightEye = buildEye(1, 'RightEye');

  // Sculpted Expressive Eyebrows (animated by emotion)
  const browGeo = new THREE.CapsuleGeometry(0.0075, 0.052, 4, 8);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.rotation.z = Math.PI / 2 + 0.08;
  leftBrow.position.set(-0.07, 0.272, 0.185);
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.rotation.z = Math.PI / 2 - 0.08;
  rightBrow.position.set(0.07, 0.272, 0.185);
  head.add(leftBrow, rightBrow);

  // Delicate sculpted nose
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 6, 10), skinMat);
  nose.rotation.x = -0.35;
  nose.position.set(0, 0.182, 0.198);
  head.add(nose);

  // Articulated mouth / jaw (upper lip + animated lower lip for lip-sync)
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.044, 4, 8), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.118, 0.184);
  head.add(upperLip);

  const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), lipMat);
  jaw.rotation.z = Math.PI / 2;
  jaw.position.set(0, 0.106, 0.182);
  head.add(jaw);

  // Layered Sculpted Hair (cap + swept bangs + back locks)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.206, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.23, -0.015);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  head.add(hairCap);

  // Back hair drape
  const backHair = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, isFemale ? 0.21 : 0.16, isFemale ? 0.34 : 0.16, 18, 1, false, Math.PI * 0.55, Math.PI * 0.9),
    hairMat
  );
  backHair.position.set(0, isFemale ? 0.08 : 0.15, -0.035);
  head.add(backHair);

  // Swept front hair bangs (TubeGeometry strands)
  [-1, 1].forEach((side) => {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0.13),
      new THREE.Vector3(side * 0.11, 0.31, 0.16),
      new THREE.Vector3(side * 0.175, 0.21, 0.09),
    ]);
    const bang = new THREE.Mesh(new THREE.TubeGeometry(bangCurve, 12, 0.026, 8, false), hairMat);
    head.add(bang);
  });

  // Cultural Scholar / Mythic Beard when authentic to character
  const beardType = hasScholarBeard(profile.id);
  if (beardType !== 'none') {
    const mustacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.05, 4, 8), hairMat);
    mustacheL.rotation.z = Math.PI / 2 - 0.32;
    mustacheL.position.set(-0.04, 0.128, 0.19);
    const mustacheR = mustacheL.clone();
    mustacheR.rotation.z = Math.PI / 2 + 0.32;
    mustacheR.position.x = 0.04;
    head.add(mustacheL, mustacheR);

    const beardLen = beardType === 'long' ? 0.2 : 0.095;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.052, beardLen, 12), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.065 - beardLen * 0.35, 0.165);
    head.add(beard);
  }

  // Rich Multi-Part Cultural Headwear
  buildSculptedHeadwear(head, appearance.headwear, trimMat, accentMat, hairMat, robeMat);

  // --- ARTICULATED SHOULDERS, UPPER ARMS, FOREARMS & HANDS ---
  const buildArm = (side: -1 | 1, prefix: 'Left' | 'Right') => {
    const shoulder = new THREE.Group();
    shoulder.name = `${prefix}Shoulder`;
    shoulder.position.set(side * (isFemale ? 0.21 : 0.255), 0.16, 0);
    spine2.add(shoulder);

    // Sculpted shoulder cap / pauldron
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), robeMat);
    shoulderCap.scale.set(1.05, 0.92, 0.95);
    shoulderCap.castShadow = true;
    shoulder.add(shoulderCap);

    const arm = new THREE.Group();
    arm.name = `${prefix}Arm`;
    arm.position.set(side * 0.045, -0.02, 0);
    shoulder.add(arm);

    // Upper sleeve
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.28, 16), robeMat);
    upperSleeve.position.y = -0.14;
    upperSleeve.castShadow = true;
    arm.add(upperSleeve);

    // Elbow / ForeArm pivot
    const foreArm = new THREE.Group();
    foreArm.name = `${prefix}ForeArm`;
    foreArm.position.y = -0.28;
    arm.add(foreArm);

    // Flared traditional wide sleeve + inner white cuff
    const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.132, 0.27, 18), robeMat);
    lowerSleeve.position.y = -0.135;
    lowerSleeve.castShadow = true;
    const cuffTrim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 22), trimMat);
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.y = -0.268;
    const innerCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.08, 14), innerRobeMat);
    innerCuff.position.y = -0.26;
    foreArm.add(lowerSleeve, cuffTrim, innerCuff);

    // Articulated Hand (Palm + Thumb + Sculpted Fingers)
    const hand = new THREE.Group();
    hand.name = `${prefix}Hand`;
    hand.position.y = -0.31;
    foreArm.add(hand);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), skinMat);
    palm.scale.set(0.85, 1.05, 0.62);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 4, 8), skinMat);
    thumb.position.set(-side * 0.038, -0.01, 0.022);
    thumb.rotation.z = side * 0.5;
    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.038, 6, 10), skinMat);
    fingers.scale.set(1.15, 1, 0.55);
    fingers.position.set(0, -0.055, 0.008);
    hand.add(palm, thumb, fingers);

    return { arm, foreArm, hand };
  };

  const left = buildArm(-1, 'Left');
  const right = buildArm(1, 'Right');

  // Signature literary prop mounted on RightHand
  const propGroup = new THREE.Group();
  propGroup.name = 'LiteraryPropMount';
  propGroup.position.set(0, -0.05, 0.05);
  right.hand.add(propGroup);
  buildSculptedProp(propGroup, appearance.prop, trimMat, accentMat, robeMat, woodTex, style);

  // Optional Skeleton Inspector Overlay (visualizes Mixamo/UniRig bone structure)
  const skeletonOverlay = buildSkeletonInspectorOverlay();
  skeletonOverlay.visible = false;
  root.add(skeletonOverlay);

  root.scale.setScalar(appearance.scaleHeight);

  const update = (elapsed: number, state: CharacterAnimState, lipSyncLevel: number) => {
    // Natural eye blink every ~3.8s
    const blinkCycle = elapsed % 3.9;
    const blinkScale = blinkCycle > 3.76 ? 0.08 : 1;
    leftEye.scale.y = blinkScale;
    rightEye.scale.y = blinkScale;

    // Gentle cloth/ribbon breeze sway
    ribbonL.rotation.x = -0.1 + Math.sin(elapsed * 2.4) * 0.06;
    ribbonL.rotation.z = Math.sin(elapsed * 1.9) * 0.04;
    ribbonR.rotation.x = -0.1 + Math.cos(elapsed * 2.2) * 0.06;
    ribbonR.rotation.z = -Math.sin(elapsed * 2.1) * 0.04;

    // Base breathing & expressive targets
    let bodyBob = Math.sin(elapsed * 2.1) * 0.016;
    let spineRotY = Math.sin(elapsed * 0.9) * 0.035;
    let spineRotX = 0;
    let headRotY = Math.sin(elapsed * 1.05) * 0.075;
    let headRotX = Math.sin(elapsed * 1.55) * 0.03;
    let lArmX = 0.08;
    let lArmZ = 0.14;
    let lForeX = -0.22;
    let rArmX = -0.14;
    let rArmZ = -0.15;
    let rForeX = -0.34;
    let lLegX = 0;
    let rLegX = 0;
    let propRotZ = 0;
    let browTilt = 0.08;
    let browLift = 0.272;

    switch (state) {
      case 'Walk':
        bodyBob = Math.abs(Math.sin(elapsed * 6.2)) * 0.045;
        lLegX = Math.sin(elapsed * 6.2) * 0.44;
        rLegX = -Math.sin(elapsed * 6.2) * 0.44;
        lArmX = -Math.sin(elapsed * 6.2) * 0.38;
        rArmX = Math.sin(elapsed * 6.2) * 0.34;
        lForeX = -0.38 - Math.max(0, -lArmX) * 0.35;
        rForeX = -0.38 - Math.max(0, -rArmX) * 0.35;
        break;
      case 'Talk':
        headRotY = Math.sin(elapsed * 2.4) * 0.13;
        headRotX = Math.sin(elapsed * 4.1) * 0.06;
        rArmX = -0.45 + Math.sin(elapsed * 3.6) * 0.2;
        rForeX = -0.68 + Math.cos(elapsed * 4.0) * 0.22;
        lArmX = -0.22 + Math.cos(elapsed * 3.0) * 0.14;
        lForeX = -0.45 + Math.sin(elapsed * 3.2) * 0.15;
        browLift = 0.278 + Math.sin(elapsed * 3.5) * 0.006;
        break;
      case 'Listen':
        headRotX = 0.1;
        headRotY = 0.15;
        spineRotX = 0.05;
        lForeX = -0.42;
        rForeX = -0.42;
        break;
      case 'Think':
        headRotX = -0.07;
        headRotY = -0.18;
        rArmX = -0.82;
        rArmZ = 0.28;
        rForeX = -1.15;
        browTilt = -0.06;
        break;
      case 'Nod':
        headRotX = Math.sin(elapsed * 6.4) * 0.21;
        browLift = 0.278;
        break;
      case 'Greeting':
        // Respectful traditional chắp tay greeting bow
        spineRotX = 0.15;
        lArmX = -0.62;
        lArmZ = -0.24;
        lForeX = -0.92;
        rArmX = -0.62;
        rArmZ = 0.24;
        rForeX = -0.92;
        browLift = 0.28;
        break;
      case 'Gesture':
        spineRotY = Math.sin(elapsed * 2.2) * 0.14;
        rArmX = -0.82 + Math.sin(elapsed * 3.2) * 0.22;
        rArmZ = -0.34;
        rForeX = -0.52 + Math.cos(elapsed * 3.4) * 0.25;
        lArmX = -0.38;
        lArmZ = 0.28;
        lForeX = -0.48;
        break;
      case 'Happy':
        bodyBob = Math.abs(Math.sin(elapsed * 5.0)) * 0.055;
        lArmX = -0.78;
        lArmZ = 0.42;
        lForeX = -0.55;
        rArmX = -0.78;
        rArmZ = -0.42;
        rForeX = -0.55;
        headRotX = -0.09;
        browLift = 0.284;
        browTilt = 0.16;
        break;
      case 'Sad':
        bodyBob = Math.sin(elapsed * 1.4) * 0.008;
        spineRotX = 0.14;
        headRotX = 0.26;
        lArmX = 0.14;
        rArmX = 0.14;
        lForeX = -0.18;
        rForeX = -0.18;
        browTilt = -0.18;
        browLift = 0.266;
        break;
      case 'Special':
        bodyBob = Math.sin(elapsed * 3.5) * 0.036;
        spineRotY = Math.sin(elapsed * 2.1) * 0.26;
        rArmX = -1.12 + Math.sin(elapsed * 4.4) * 0.32;
        rArmZ = -0.32 + Math.cos(elapsed * 3.4) * 0.24;
        rForeX = -0.58 + Math.sin(elapsed * 5.2) * 0.35;
        lArmX = -0.68 + Math.cos(elapsed * 3.4) * 0.24;
        lArmZ = 0.34;
        lForeX = -0.64;
        propRotZ = Math.sin(elapsed * 5.8) * 0.38;
        browLift = 0.282;
        break;
      case 'Idle':
      default:
        break;
    }

    hips.position.y = 0.88 + bodyBob;
    spine.rotation.y = THREE.MathUtils.lerp(spine.rotation.y, spineRotY, 0.14);
    spine.rotation.x = THREE.MathUtils.lerp(spine.rotation.x, spineRotX, 0.14);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headRotY, 0.16);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, 0.16);

    left.arm.rotation.x = THREE.MathUtils.lerp(left.arm.rotation.x, lArmX, 0.15);
    left.arm.rotation.z = THREE.MathUtils.lerp(left.arm.rotation.z, lArmZ, 0.15);
    left.foreArm.rotation.x = THREE.MathUtils.lerp(left.foreArm.rotation.x, lForeX, 0.15);

    right.arm.rotation.x = THREE.MathUtils.lerp(right.arm.rotation.x, rArmX, 0.15);
    right.arm.rotation.z = THREE.MathUtils.lerp(right.arm.rotation.z, rArmZ, 0.15);
    right.foreArm.rotation.x = THREE.MathUtils.lerp(right.foreArm.rotation.x, rForeX, 0.15);

    leftUpLeg.rotation.x = THREE.MathUtils.lerp(leftUpLeg.rotation.x, lLegX, 0.16);
    rightUpLeg.rotation.x = THREE.MathUtils.lerp(rightUpLeg.rotation.x, rLegX, 0.16);
    propGroup.rotation.z = THREE.MathUtils.lerp(propGroup.rotation.z, propRotZ, 0.16);

    leftBrow.position.y = THREE.MathUtils.lerp(leftBrow.position.y, browLift, 0.14);
    rightBrow.position.y = THREE.MathUtils.lerp(rightBrow.position.y, browLift, 0.14);
    leftBrow.rotation.z = THREE.MathUtils.lerp(leftBrow.rotation.z, Math.PI / 2 + browTilt, 0.14);
    rightBrow.rotation.z = THREE.MathUtils.lerp(rightBrow.rotation.z, Math.PI / 2 - browTilt, 0.14);

    // Smooth Vietnamese viseme lip-sync
    const activeLip =
      state === 'Talk'
        ? Math.max(lipSyncLevel, 0.24 + Math.abs(Math.sin(elapsed * 13.5)) * 0.62)
        : lipSyncLevel;
    jaw.scale.y = 1 + activeLip * 2.1;
    jaw.position.y = 0.106 - activeLip * 0.015;
  };

  return {
    root,
    hips,
    torso: spine,
    head,
    jaw,
    leftEye,
    rightEye,
    leftArm: left.arm,
    rightArm: right.arm,
    leftForeArm: left.foreArm,
    rightForeArm: right.foreArm,
    leftLeg: leftUpLeg,
    rightLeg: rightUpLeg,
    propGroup,
    skeletonOverlay,
    setSkeletonVisible: (visible: boolean) => {
      skeletonOverlay.visible = visible;
    },
    update,
  };
}

function buildSkeletonInspectorOverlay(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'MixamoSkeletonOverlay';
  const jointMat = new THREE.MeshBasicMaterial({ color: '#38BDF8', depthTest: false, transparent: true, opacity: 0.88 });
  const boneMat = new THREE.LineBasicMaterial({ color: '#FDE047', depthTest: false, transparent: true, opacity: 0.9 });

  const joints: Array<[number, number, number]> = [
    [0, 0.88, 0], // Hips
    [0, 1.12, 0], // Spine
    [0, 1.38, 0], // Spine2
    [0, 1.56, 0], // Neck
    [0, 1.78, 0], // Head
    [-0.24, 1.48, 0], // LShoulder
    [-0.31, 1.2, 0], // LElbow
    [-0.31, 0.9, 0], // LHand
    [0.24, 1.48, 0], // RShoulder
    [0.31, 1.2, 0], // RElbow
    [0.31, 0.9, 0], // RHand
    [-0.14, 0.86, 0], // LUpLeg
    [-0.14, 0.46, 0], // LKnee
    [-0.14, 0.06, 0], // LFoot
    [0.14, 0.86, 0], // RUpLeg
    [0.14, 0.46, 0], // RKnee
    [0.14, 0.06, 0], // RFoot
  ];

  const sphereGeo = new THREE.SphereGeometry(0.024, 10, 10);
  joints.forEach(([x, y, z]) => {
    const m = new THREE.Mesh(sphereGeo, jointMat);
    m.position.set(x, y, z);
    m.renderOrder = 999;
    g.add(m);
  });

  const pairs: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [2, 5], [5, 6], [6, 7],
    [2, 8], [8, 9], [9, 10],
    [0, 11], [11, 12], [12, 13],
    [0, 14], [14, 15], [15, 16],
  ];
  pairs.forEach(([a, b]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...joints[a]),
      new THREE.Vector3(...joints[b]),
    ]);
    const line = new THREE.Line(geo, boneMat);
    line.renderOrder = 998;
    g.add(line);
  });

  return g;
}

function buildSculptedHeadwear(
  head: THREE.Group,
  type: LiteraryCharacterProfile['appearance']['headwear'],
  trimMat: THREE.Material,
  accentMat: THREE.Material,
  hairMat: THREE.Material,
  robeMat: THREE.Material
) {
  switch (type) {
    case 'crown_mythic': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.028, 10, 28), trimMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.35;
      head.add(band);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.14 + (i === 0 ? 0.05 : 0), 8), accentMat);
        spike.position.set(Math.cos(a) * 0.18, 0.43, Math.sin(a) * 0.18);
        head.add(spike);
      }
      break;
    }
    case 'scholar_turban': {
      // Vietnamese khăn đóng layered folds
      for (let k = 0; k < 3; k++) {
        const fold = new THREE.Mesh(new THREE.TorusGeometry(0.188 + k * 0.008, 0.028, 10, 28), robeMat);
        fold.rotation.x = Math.PI / 2;
        fold.position.y = 0.33 + k * 0.032;
        head.add(fold);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 14), hairMat);
      knot.position.set(0, 0.43, -0.06);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8), trimMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(0, 0.43, -0.06);
      head.add(knot, pin);
      break;
    }
    case 'king_crown': {
      // Mũ bình thiên with jade beads hanging in front
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.13, 20), trimMat);
      cap.position.y = 0.41;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.34), accentMat);
      board.position.y = 0.49;
      head.add(cap, board);
      for (let i = -2; i <= 2; i++) {
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), trimMat);
        string.position.set(i * 0.065, 0.42, 0.16);
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), trimMat);
        bead.position.set(i * 0.065, 0.35, 0.16);
        head.add(string, bead);
      }
      break;
    }
    case 'calligrapher_bun': {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 16), hairMat);
      bun.position.set(0, 0.43, -0.05);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 20), accentMat);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.set(0, 0.39, -0.05);
      const jadePin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.007, 0.32, 8), trimMat);
      jadePin.rotation.z = Math.PI / 2 - 0.12;
      jadePin.position.set(0, 0.43, -0.05);
      head.add(bun, ribbon, jadePin);
      break;
    }
    case 'warden_hat':
    case 'mandarin_hat': {
      // Mũ cánh chuồn (feudal mandarin winged cap)
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.17, 20), robeMat);
      cap.position.y = 0.41;
      const crest = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), trimMat);
      crest.position.set(0, 0.5, 0.06);
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.quadraticCurveTo(0.14, 0.06, 0.24, 0.02);
      wingShape.quadraticCurveTo(0.26, -0.04, 0.12, -0.04);
      wingShape.lineTo(0, -0.02);
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004 });
      const wingR = new THREE.Mesh(wingGeo, trimMat);
      wingR.position.set(0.15, 0.39, -0.04);
      const wingL = wingR.clone();
      wingL.scale.x = -1;
      wingL.position.x = -0.15;
      head.add(cap, crest, wingL, wingR);
      break;
    }
    case 'clerk_cap': {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.13, 18), robeMat);
      cap.position.y = 0.39;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.014, 8, 24), trimMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.33;
      head.add(cap, band);
      break;
    }
    case 'greek_helmet': {
      // Corinthian Bronze Helmet with sweeping horsehair plume
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), trimMat);
      dome.position.y = 0.24;
      const noseGuard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.024), trimMat);
      noseGuard.position.set(0, 0.23, 0.215);
      const plumeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.45, 0.12),
        new THREE.Vector3(0, 0.53, -0.02),
        new THREE.Vector3(0, 0.46, -0.2),
        new THREE.Vector3(0, 0.28, -0.27),
      ]);
      const plume = new THREE.Mesh(new THREE.TubeGeometry(plumeCurve, 20, 0.048, 10, false), accentMat);
      head.add(dome, noseGuard, plume);
      break;
    }
    case 'greek_diadem': {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.02, 10, 26), trimMat);
      crown.rotation.x = Math.PI / 2.25;
      crown.position.set(0, 0.36, 0.03);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), hairMat);
      bun.position.set(0, 0.27, -0.21);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), accentMat);
      gem.position.set(0, 0.39, 0.175);
      head.add(crown, bun, gem);
      break;
    }
    case 'ede_headband': {
      // Khăn vấn thổ cẩm Ê-đê + đôi lông chim đại bàng
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.028, 10, 26), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.33;
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.204, 0.01, 8, 26), trimMat);
      goldTrim.rotation.x = Math.PI / 2;
      goldTrim.position.y = 0.33;
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.28, 8), trimMat);
      f1.scale.set(1, 1, 0.35);
      f1.position.set(0.16, 0.48, -0.04);
      f1.rotation.z = -0.34;
      const f2 = f1.clone();
      f2.scale.set(0.85, 0.85, 0.35);
      f2.position.set(0.12, 0.46, -0.09);
      f2.rotation.z = -0.52;
      head.add(band, goldTrim, f1, f2);
      break;
    }
    case 'sun_halo': {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 12, 36), trimMat);
      halo.position.set(0, 0.26, -0.15);
      head.add(halo);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const ray = new THREE.Mesh(new THREE.ConeGeometry(0.02, i % 2 === 0 ? 0.15 : 0.09, 6), accentMat);
        ray.position.set(Math.cos(a) * 0.41, 0.26 + Math.sin(a) * 0.41, -0.15);
        ray.rotation.z = a - Math.PI / 2;
        head.add(ray);
      }
      break;
    }
    case 'cheo_khan_mo_qua': {
      // Khăn mỏ quạ Bắc Bộ + giải yếm viền vàng
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.22, 20), hairMat);
      hood.position.set(0, 0.39, -0.01);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 4), hairMat);
      peak.rotation.x = Math.PI;
      peak.position.set(0, 0.31, 0.175);
      const braid = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 8, 24), accentMat);
      braid.rotation.x = Math.PI / 2;
      braid.position.y = 0.32;
      head.add(hood, peak, braid);
      break;
    }
  }
}

function buildSculptedProp(
  group: THREE.Group,
  type: LiteraryCharacterProfile['appearance']['prop'],
  trimMat: THREE.Material,
  accentMat: THREE.Material,
  robeMat: THREE.Material,
  woodTex: THREE.Texture,
  style: ThreeRenderStyle
) {
  const woodMat = createStyledMaterial(style, { color: '#FFFFFF', map: woodTex, roughness: 0.72 });
  const paperMat = createStyledMaterial(style, { color: '#FBF5E6', roughness: 0.6 });
  const stoneMat = createStyledMaterial(style, { color: '#78716C', roughness: 0.88 });

  switch (type) {
    case 'stone_pillar': {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), stoneMat);
      rock.scale.set(0.85, 1.35, 0.85);
      rock.position.set(0, 0.12, 0.1);
      group.add(rock);
      break;
    }
    case 'scroll':
    case 'silk_roll': {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 16), paperMat);
      roll.rotation.z = Math.PI / 2;
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.045, 14), trimMat);
      cap1.rotation.z = Math.PI / 2;
      cap1.position.x = 0.18;
      const cap2 = cap1.clone();
      cap2.position.x = -0.18;
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 16), accentMat);
      tie.rotation.y = Math.PI / 2;
      group.add(roll, cap1, cap2, tie);
      break;
    }
    case 'gavel_seal': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.15), trimMat);
      base.position.y = 0.02;
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), accentMat);
      handle.position.y = 0.09;
      group.add(base, handle);
      break;
    }
    case 'brush': {
      // Bút lông thư pháp Huấn Cao
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 12), woodMat);
      handle.rotation.x = Math.PI / 3;
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.05, 12), trimMat);
      ferrule.position.set(0, 0.1, 0.18);
      ferrule.rotation.x = Math.PI / 3;
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.022, 0.085, 12),
        createStyledMaterial(style, { color: '#141312', roughness: 0.35 })
      );
      tip.position.set(0, 0.135, 0.24);
      tip.rotation.x = Math.PI / 3;
      group.add(handle, ferrule, tip);
      break;
    }
    case 'ink_basin': {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.08, 20), stoneMat);
      const ink = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.02, 20),
        new THREE.MeshPhysicalMaterial({ color: '#09090B', roughness: 0.08, clearcoat: 1 })
      );
      ink.position.y = 0.038;
      group.add(bowl, ink);
      break;
    }
    case 'spear_shield': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 12), woodMat);
      shaft.position.y = 0.3;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 8), trimMat);
      blade.position.y = 1.12;
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.036, 24), accentMat);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(-0.54, 0.1, 0.12);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), trimMat);
      boss.position.set(-0.54, 0.1, 0.15);
      group.add(shaft, blade, shield, boss);
      break;
    }
    case 'baby_wrap': {
      const wrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 8, 14), paperMat);
      wrap.rotation.z = Math.PI / 2.6;
      wrap.position.set(-0.18, 0.08, 0.14);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 16), accentMat);
      ribbon.position.set(-0.18, 0.08, 0.14);
      group.add(wrap, ribbon);
      break;
    }
    case 'gong_sword': {
      // Chiêng đồng Tây Nguyên embossed texture + dùi đánh chiêng
      const gongMat = createStyledMaterial(style, {
        color: '#FFFFFF',
        map: getBronzeGongTexture(),
        roughness: 0.26,
        metalness: 0.85,
      });
      const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 28), gongMat);
      gong.rotation.x = Math.PI / 2;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), trimMat);
      boss.scale.set(1, 1, 0.6);
      boss.position.z = 0.025;
      group.add(gong, boss);
      break;
    }
    case 'sun_staff': {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.32, 12), trimMat);
      staff.position.y = 0.22;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 18, 18),
        createStyledMaterial(style, { color: '#FDE047', emissive: '#F59E0B', emissiveIntensity: 1.1 })
      );
      orb.position.y = 0.92;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 24), trimMat);
      ring.position.y = 0.92;
      group.add(staff, orb, ring);
      break;
    }
    case 'paper_fan':
    case 'mandarin_fan': {
      // Quạt Chèo / Quạt quan xếp nếp
      const fan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.02, 0.015, 16, 1, false, -0.95, 1.9),
        type === 'paper_fan' ? paperMat : robeMat
      );
      fan.rotation.x = Math.PI / 2;
      fan.position.set(0, 0.14, 0.12);
      const border = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.011, 8, 20, 1.9), accentMat);
      border.rotation.z = -0.95;
      border.position.set(0, 0.14, 0.12);
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.26, 0.018), woodMat);
      rib1.position.set(-0.09, 0.12, 0.12);
      rib1.rotation.z = 0.85;
      const rib2 = rib1.clone();
      rib2.position.x = 0.09;
      rib2.rotation.z = -0.85;
      group.add(fan, border, rib1, rib2);
      break;
    }
  }
}
