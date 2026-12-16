import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CharacterAnimState } from '../../data/characters.ts';
import { createContactShadowMesh, getToonGradientTexture, type ThreeRenderStyle } from './proceduralTextures.ts';

export interface LoadedGlbHumanRig {
  root: THREE.Group;
  boneCount: number;
  detectedBones: string[];
  hasEmbeddedAnimations: boolean;
  skeletonHelper: THREE.SkeletonHelper | null;
  setSkeletonVisible: (visible: boolean) => void;
  update: (elapsed: number, delta: number, state: CharacterAnimState, lipSyncLevel: number) => void;
  dispose: () => void;
}

interface DiscoveredBones {
  hips?: THREE.Object3D;
  spine?: THREE.Object3D;
  spine1?: THREE.Object3D;
  spine2?: THREE.Object3D;
  neck?: THREE.Object3D;
  head?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  leftForeArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  rightForeArm?: THREE.Object3D;
  leftUpLeg?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightUpLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
}

interface MorphBinding {
  mesh: THREE.Mesh;
  jawIdx?: number;
  blinkIdx?: number[];
  smileIdx?: number;
}

function matchBoneName(name: string, candidates: string[]): boolean {
  const clean = name.toLowerCase().replace(/^mixamorig[:_]?/, '').replace(/[^a-z0-9]/g, '');
  return candidates.some((c) => clean === c || clean.endsWith(c));
}

/**
 * Loads a standard Mixamo / ReadyPlayerMe / Tripo+UniRig .glb human model
 * (including hmthanh/3d-human-model TranThiNgocTham.glb / Thanh.glb or custom uploads),
 * normalizes scale to 1.72m grounded at y=0, applies chosen visual style, and binds
 * real-time procedural humanoid bone + morph-target lip-sync animation across all 11 states.
 */
export async function loadGlbHumanRig(
  urlOrObjectUrl: string,
  style: ThreeRenderStyle = 'cinematic',
  onProgress?: (pct: number) => void
): Promise<LoadedGlbHumanRig> {
  const loader = new GLTFLoader();

  const gltf = await new Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>((resolve, reject) => {
    loader.load(
      urlOrObjectUrl,
      (res) => resolve(res),
      (evt) => {
        if (evt.total > 0 && onProgress) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      (err) => reject(err)
    );
  });

  const root = new THREE.Group();
  root.name = 'LoadedGlbHumanRoot';

  const model = gltf.scene;
  // Normalize bounding box height to ~1.72m and ground feet cleanly on y = 0
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const height = Math.max(0.01, size.y);
  const scale = 1.72 / height;
  model.scale.setScalar(scale);

  // Recompute box after scaling for exact floor contact
  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaledBox.min.y;

  root.add(model);
  root.add(createContactShadowMesh(0.62, 0.006));

  const bones: DiscoveredBones = {};
  const restRotations = new Map<THREE.Object3D, THREE.Euler>();
  const detectedBones: string[] = [];
  const morphBindings: MorphBinding[] = [];
  let totalBones = 0;

  model.traverse((obj) => {
    if ((obj as THREE.Bone).isBone || obj.type === 'Bone') {
      totalBones++;
      const n = obj.name;
      if (!bones.hips && matchBoneName(n, ['hips', 'pelvis', 'root'])) bones.hips = obj;
      else if (!bones.spine && matchBoneName(n, ['spine'])) bones.spine = obj;
      else if (!bones.spine1 && matchBoneName(n, ['spine1', 'chest'])) bones.spine1 = obj;
      else if (!bones.spine2 && matchBoneName(n, ['spine2', 'upperchest'])) bones.spine2 = obj;
      else if (!bones.neck && matchBoneName(n, ['neck'])) bones.neck = obj;
      else if (!bones.head && matchBoneName(n, ['head'])) bones.head = obj;
      else if (!bones.leftArm && matchBoneName(n, ['leftarm', 'leftupperarm', 'arm_l', 'upperarm_l'])) bones.leftArm = obj;
      else if (!bones.leftForeArm && matchBoneName(n, ['leftforearm', 'leftlowerarm', 'forearm_l'])) bones.leftForeArm = obj;
      else if (!bones.rightArm && matchBoneName(n, ['rightarm', 'rightupperarm', 'arm_r', 'upperarm_r'])) bones.rightArm = obj;
      else if (!bones.rightForeArm && matchBoneName(n, ['rightforearm', 'rightlowerarm', 'forearm_r'])) bones.rightForeArm = obj;
      else if (!bones.leftUpLeg && matchBoneName(n, ['leftupleg', 'leftthigh', 'thigh_l'])) bones.leftUpLeg = obj;
      else if (!bones.leftLeg && matchBoneName(n, ['leftleg', 'leftshin', 'calf_l'])) bones.leftLeg = obj;
      else if (!bones.rightUpLeg && matchBoneName(n, ['rightupleg', 'rightthigh', 'thigh_r'])) bones.rightUpLeg = obj;
      else if (!bones.rightLeg && matchBoneName(n, ['rightleg', 'rightshin', 'calf_r'])) bones.rightLeg = obj;
    }

    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Apply visual render style tint/shading to loaded GLB materials
      const applyStyleToMat = (m: THREE.Material): THREE.Material => {
        if (style === 'cel3d') {
          const std = m as THREE.MeshStandardMaterial;
          return new THREE.MeshToonMaterial({
            color: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
            map: std.map || undefined,
            gradientMap: getToonGradientTexture(),
          });
        }
        if (style === 'cozyclay' && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const std = m as THREE.MeshStandardMaterial;
          std.roughness = Math.max(0.76, std.roughness);
          std.metalness = Math.min(0.15, std.metalness);
          std.needsUpdate = true;
        }
        return m;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(applyStyleToMat);
      } else if (mesh.material) {
        mesh.material = applyStyleToMat(mesh.material);
      }

      // Discover blendshapes / morph targets for lip-sync & blinking (ReadyPlayerMe / ARKit)
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        const dict = mesh.morphTargetDictionary;
        const binding: MorphBinding = { mesh, blinkIdx: [] };
        for (const [key, idx] of Object.entries(dict)) {
          const k = key.toLowerCase();
          if (k.includes('mouthopen') || k.includes('jawopen') || k.includes('viseme_aa') || k.includes('viseme_o')) {
            binding.jawIdx = idx;
          }
          if (k.includes('eyeblink') || k.includes('eyesclosed')) {
            binding.blinkIdx!.push(idx);
          }
          if (k.includes('mouthsmile')) {
            binding.smileIdx = idx;
          }
        }
        if (binding.jawIdx !== undefined || (binding.blinkIdx && binding.blinkIdx.length > 0)) {
          morphBindings.push(binding);
        }
      }
    }
  });

  Object.entries(bones).forEach(([k, bone]) => {
    if (bone) {
      detectedBones.push(k);
      restRotations.set(bone, bone.rotation.clone());
    }
  });

  // Relax T-pose arms into natural A-pose baseline if arms exist
  let skeletonHelper: THREE.SkeletonHelper | null = null;
  if (totalBones > 0) {
    skeletonHelper = new THREE.SkeletonHelper(model);
    skeletonHelper.visible = false;
    root.add(skeletonHelper);
  }

  let mixer: THREE.AnimationMixer | null = null;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(gltf.animations[0]).play();
  }

  const setBoneOffset = (bone: THREE.Object3D | undefined, dx: number, dy: number, dz: number, alpha = 0.14) => {
    if (!bone) return;
    const rest = restRotations.get(bone);
    if (!rest) return;
    bone.rotation.x = THREE.MathUtils.lerp(bone.rotation.x, rest.x + dx, alpha);
    bone.rotation.y = THREE.MathUtils.lerp(bone.rotation.y, rest.y + dy, alpha);
    bone.rotation.z = THREE.MathUtils.lerp(bone.rotation.z, rest.z + dz, alpha);
  };

  const baseModelY = model.position.y;

  const update = (elapsed: number, delta: number, state: CharacterAnimState, lipSyncLevel: number) => {
    if (mixer && state === 'Walk') {
      mixer.update(delta);
    }

    // Subtle alive breathing & body motion
    let bob = Math.sin(elapsed * 2.0) * 0.012;
    let spineX = 0;
    let spineY = Math.sin(elapsed * 0.85) * 0.04;
    let headX = Math.sin(elapsed * 1.4) * 0.03;
    let headY = Math.sin(elapsed * 1.0) * 0.08;
    // Lower T-pose arms slightly downward in rest pose
    let lArmX = 0.08;
    let lArmZ = 1.05;
    let lForeX = 0.0;
    let lForeZ = 0.15;
    let rArmX = 0.08;
    let rArmZ = -1.05;
    let rForeX = 0.0;
    let rForeZ = -0.15;
    let lLegX = 0;
    let rLegX = 0;

    switch (state) {
      case 'Greeting':
        spineX = 0.14;
        lArmX = 0.45;
        lArmZ = 0.65;
        rArmX = 0.45;
        rArmZ = -0.65;
        break;
      case 'Talk':
        headY = Math.sin(elapsed * 2.4) * 0.12;
        headX = Math.sin(elapsed * 4.0) * 0.06;
        rArmX = 0.35 + Math.sin(elapsed * 3.4) * 0.2;
        rArmZ = -0.75;
        lArmX = 0.2 + Math.cos(elapsed * 2.8) * 0.15;
        lArmZ = 0.85;
        break;
      case 'Listen':
        headX = 0.1;
        headY = 0.14;
        spineX = 0.05;
        break;
      case 'Think':
        headX = -0.06;
        headY = -0.16;
        rArmX = 0.85;
        rArmZ = -0.55;
        break;
      case 'Nod':
        headX = Math.sin(elapsed * 6.0) * 0.2;
        break;
      case 'Gesture':
        spineY = Math.sin(elapsed * 2.0) * 0.14;
        rArmX = 0.6 + Math.sin(elapsed * 3.2) * 0.25;
        rArmZ = -0.55;
        lArmX = 0.35;
        lArmZ = 0.72;
        break;
      case 'Walk':
        bob = Math.abs(Math.sin(elapsed * 6)) * 0.04;
        lLegX = Math.sin(elapsed * 6) * 0.38;
        rLegX = -Math.sin(elapsed * 6) * 0.38;
        lArmX = -Math.sin(elapsed * 6) * 0.32;
        rArmX = Math.sin(elapsed * 6) * 0.32;
        break;
      case 'Happy':
        bob = Math.abs(Math.sin(elapsed * 5)) * 0.045;
        lArmZ = 0.35;
        rArmZ = -0.35;
        headX = -0.08;
        break;
      case 'Sad':
        spineX = 0.14;
        headX = 0.24;
        break;
      case 'Special':
        spineY = Math.sin(elapsed * 2.2) * 0.22;
        rArmX = 0.75 + Math.sin(elapsed * 4.2) * 0.3;
        rArmZ = -0.45;
        lArmX = 0.45 + Math.cos(elapsed * 3.2) * 0.2;
        lArmZ = 0.6;
        break;
      case 'Idle':
      default:
        break;
    }

    model.position.y = baseModelY + bob;
    setBoneOffset(bones.spine, spineX, spineY, 0);
    setBoneOffset(bones.head, headX, headY, 0);
    setBoneOffset(bones.leftArm, lArmX, 0, lArmZ);
    setBoneOffset(bones.leftForeArm, lForeX, 0, lForeZ);
    setBoneOffset(bones.rightArm, rArmX, 0, rArmZ);
    setBoneOffset(bones.rightForeArm, rForeX, 0, rForeZ);
    setBoneOffset(bones.leftUpLeg, lLegX, 0, 0);
    setBoneOffset(bones.rightUpLeg, rLegX, 0, 0);

    // Lip-sync & blink morph targets if model provides them (e.g. ReadyPlayerMe / ARKit)
    const activeLip =
      state === 'Talk'
        ? Math.max(lipSyncLevel, 0.25 + Math.abs(Math.sin(elapsed * 13.5)) * 0.65)
        : lipSyncLevel;
    const blinkVal = elapsed % 3.9 > 3.76 ? 1 : 0;

    for (const mb of morphBindings) {
      const inf = mb.mesh.morphTargetInfluences;
      if (!inf) continue;
      if (mb.jawIdx !== undefined) {
        inf[mb.jawIdx] = THREE.MathUtils.lerp(inf[mb.jawIdx] || 0, Math.min(1, activeLip), 0.35);
      }
      if (mb.blinkIdx) {
        for (const bi of mb.blinkIdx) {
          inf[bi] = THREE.MathUtils.lerp(inf[bi] || 0, blinkVal, 0.4);
        }
      }
      if (mb.smileIdx !== undefined) {
        const targetSmile = state === 'Happy' || state === 'Greeting' ? 0.65 : state === 'Sad' ? 0 : 0.18;
        inf[mb.smileIdx] = THREE.MathUtils.lerp(inf[mb.smileIdx] || 0, targetSmile, 0.15);
      }
    }
  };

  const dispose = () => {
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });
  };

  return {
    root,
    boneCount: totalBones,
    detectedBones,
    hasEmbeddedAnimations: (gltf.animations?.length || 0) > 0,
    skeletonHelper,
    setSkeletonVisible: (v: boolean) => {
      if (skeletonHelper) skeletonHelper.visible = v;
    },
    update,
    dispose,
  };
}
