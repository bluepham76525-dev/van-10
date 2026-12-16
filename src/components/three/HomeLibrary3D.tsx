import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Volume2, VolumeX, Sparkles, Compass, Eye, BookOpen } from 'lucide-react';
import { CURRICULUM_UNITS } from '../../data/curriculum.ts';
import { MAIN_12_CHARACTERS } from '../../data/characters.ts';
import { buildStylizedCharacterRig } from './proceduralCharacter.ts';
import {
  configureRenderer,
  getParchmentCalligraphyTexture,
  getWoodTexture,
  scheduleNextFrame,
} from './proceduralTextures.ts';

interface HomeLibrary3DProps {
  onEnterUnitPortal: (unitId: number) => void;
  onQuickNavigate: (tab: string) => void;
}

const GUIDE_GREETING =
  'Chào mừng em đến với Văn học sống 10. Tại đây, mỗi trang sách sẽ mở ra một thế giới mới. Hãy cùng đọc, khám phá, trò chuyện với nhân vật và tự mình cảm nhận vẻ đẹp của văn chương nhé!';

export const HomeLibrary3D: React.FC<HomeLibrary3DProps> = ({ onEnterUnitPortal, onQuickNavigate }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredUnitId, setHoveredUnitId] = useState<number | null>(null);
  const [glidingUnitId, setGlidingUnitId] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mode2D, setMode2D] = useState(false);
  const glideTargetRef = useRef<{ unitId: number; pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);
  const speakingRef = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopGreetingAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    speakingRef.current = false;
  };

  const speakBrowserFallback = () => {
    if (!('speechSynthesis' in window)) {
      stopGreetingAudio();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(GUIDE_GREETING);
    utter.lang = 'vi-VN';
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) {
      utter.voice = viVoice;
    }
    utter.rate = 0.96;
    utter.pitch = 1.04;
    utter.onstart = () => {
      setIsSpeaking(true);
      speakingRef.current = true;
    };
    utter.onend = () => stopGreetingAudio();
    utter.onerror = () => stopGreetingAudio();
    window.speechSynthesis.speak(utter);
  };

  const speakGreeting = async (enable: boolean) => {
    setSoundEnabled(enable);
    if (!enable) {
      stopGreetingAudio();
      return;
    }
    stopGreetingAudio();
    setIsSpeaking(true);
    speakingRef.current = true;
    try {
      const resp = await fetch('/api/ai/tts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: GUIDE_GREETING,
          characterId: 'guide-librarian',
          vieneuVoice: 'Doan',
          voiceStyle: 'Warm, gentle Vietnamese female literary librarian',
          voiceName: 'Kore',
          engine: 'auto',
        }),
      });
      if (!resp.ok) throw new Error('TTS unavailable');
      const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) throw new Error('Empty audio');
      const audio = new Audio(`data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => stopGreetingAudio();
      audio.onerror = () => speakBrowserFallback();
      await audio.play();
    } catch {
      speakBrowserFallback();
    }
  };

  useEffect(() => {
    return () => {
      stopGreetingAudio();
    };
  }, []);

  useEffect(() => {
    if (mode2D) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setMode2D(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;
    const isSoft = configureRenderer(renderer, width, height, 1.08);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setMode2D(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#13241E');
    scene.fog = new THREE.FogExp2('#13241E', 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 4.6, 11.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoft;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.8, -0.5);
    controls.minDistance = 5.5;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.35;

    // Warm cinematic 3-point lighting
    const hemi = new THREE.HemisphereLight('#FFF5DF', '#1B2E26', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFE4B5', 1.65);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = !isSoft;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const warmCenterGlow = new THREE.PointLight('#F5B841', 3.4, 16);
    warmCenterGlow.position.set(0, 3.3, 0.5);
    scene.add(warmCenterGlow);

    // Classic walnut, velvet & calligraphy parchment PBR materials
    const walnutTex = getWoodTexture('#4A2E1B', '#27150A', 2, 2);
    const floorWoodTex = getWoodTexture('#352216', '#1E120A', 4, 4);
    const calligraphyTex = getParchmentCalligraphyTexture();

    const floorMat = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', map: floorWoodTex, roughness: 0.62, clearcoat: 0.18 });
    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#D4A847', roughness: 0.24, metalness: 0.88, clearcoat: 0.25 });
    const walnutMat = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', map: walnutTex, roughness: 0.68, clearcoat: 0.12 });
    const parchmentMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: calligraphyTex, roughness: 0.56, metalness: 0.02 });
    const greenVelvetMat = new THREE.MeshPhysicalMaterial({
      color: '#16382E',
      roughness: 0.84,
      sheen: 0.7,
      sheenColor: new THREE.Color('#347862'),
    });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.3, 48), floorMat);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    scene.add(floor);

    // Circular library carpet & stepped pedestal
    const carpet = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.9, 0.06, 44), greenVelvetMat);
    carpet.position.y = 0.03;
    carpet.receiveShadow = true;
    scene.add(carpet);

    const carpetRing = new THREE.Mesh(new THREE.TorusGeometry(6.75, 0.06, 10, 56), brassMat);
    carpetRing.rotation.x = Math.PI / 2;
    carpetRing.position.y = 0.065;
    scene.add(carpetRing);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.95, 0.34, 36), walnutMat);
    dais.position.set(0, 0.17, 0.6);
    dais.receiveShadow = true;
    scene.add(dais);

    // GIANT OPEN ANIMATED BOOK WITH CALLIGRAPHY PAGES ON LECTERN
    const bookGroup = new THREE.Group();
    bookGroup.position.set(0, 0.92, 0.7);
    scene.add(bookGroup);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 0.62, 18), walnutMat);
    pedestal.position.y = -0.28;
    const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.03, 8, 24), brassMat);
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = -0.54;
    bookGroup.add(pedestal, pedestalRing);

    const coverMat = new THREE.MeshPhysicalMaterial({ color: '#6E261E', roughness: 0.48, metalness: 0.15, clearcoat: 0.35 });
    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 2.2), coverMat);
    leftCover.position.set(-0.82, 0.08, 0);
    leftCover.rotation.z = 0.15;
    leftCover.castShadow = true;
    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 2.2), coverMat);
    rightCover.position.set(0.82, 0.08, 0);
    rightCover.rotation.z = -0.15;
    rightCover.castShadow = true;
    bookGroup.add(leftCover, rightCover);

    const leftPages = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 2.02), parchmentMat);
    leftPages.position.set(-0.77, 0.17, 0);
    leftPages.rotation.z = 0.15;
    const rightPages = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 2.02), parchmentMat);
    rightPages.position.set(0.77, 0.17, 0);
    rightPages.rotation.z = -0.15;
    bookGroup.add(leftPages, rightPages);

    // Animated turning pages
    const turningPages: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const pagePivot = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.015, 1.94), parchmentMat);
      pagePivot.geometry.translate(0.72, 0, 0);
      pagePivot.position.set(0, 0.25 + i * 0.012, 0);
      bookGroup.add(pagePivot);
      turningPages.push(pagePivot);
    }

    // 3D GUIDE CHARACTER standing beside the giant book
    const guideProfile = {
      ...MAIN_12_CHARACTERS[1], // Friendly Vietnamese literary guide silhouette based on scholar proportions
      id: 'guide-librarian',
      appearance: {
        ...MAIN_12_CHARACTERS[1].appearance,
        robeColor: '#16382E',
        trimColor: '#C89B3C',
        accentColor: '#E5B957',
        scaleHeight: 1.02,
      },
    };
    const guideRig = buildStylizedCharacterRig(guideProfile);
    guideRig.root.position.set(-2.3, 0.05, 1.55);
    guideRig.root.rotation.y = 0.48;
    scene.add(guideRig.root);

    // Curved Library Bookshelves & Lanterns in background
    const shelfGroup = new THREE.Group();
    scene.add(shelfGroup);
    const bookColors = ['#8C3B2B', '#1F4D3E', '#7A5424', '#3E4C5E', '#6B2D38', '#A67B33'];
    for (let s = 0; s < 8; s++) {
      const angle = Math.PI + (s - 3.5) * 0.34;
      const dist = 10.6;
      const bx = Math.sin(angle) * dist;
      const bz = Math.cos(angle) * dist;
      const unitShelf = new THREE.Group();
      unitShelf.position.set(bx, 0, bz);
      unitShelf.lookAt(0, 0, 0);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.4, 0.55), walnutMat);
      frame.position.y = 2.7;
      unitShelf.add(frame);

      for (let row = 0; row < 4; row++) {
        for (let b = 0; b < 7; b++) {
          const bh = 0.45 + ((row + b) % 3) * 0.1;
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, bh, 0.34),
            new THREE.MeshStandardMaterial({ color: bookColors[(s + row + b) % bookColors.length], roughness: 0.72 })
          );
          book.position.set(-0.95 + b * 0.31, 0.85 + row * 1.15, 0.18);
          unitShelf.add(book);
        }
      }
      shelfGroup.add(unitShelf);
    }

    // Floating warm library lanterns
    const lanterns: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lg = new THREE.Group();
      lg.position.set(Math.cos(a) * 6.4, 4.6 + (i % 2) * 0.6, Math.sin(a) * 5.2 - 1.2);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6), brassMat);
      cord.position.y = 1.1;
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#FFE8A3', emissive: '#E59F28', emissiveIntensity: 1.4 })
      );
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 12), brassMat);
      cap.position.y = 0.22;
      lg.add(cord, globe, cap);
      scene.add(lg);
      lanterns.push(lg);
    }

    // 5 GLOWING LITERARY PORTALS IN AN ARC BEHIND THE GIANT BOOK
    interface PortalItem {
      unitId: number;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      ring: THREE.Mesh;
      worldPos: THREE.Vector3;
    }
    const portals: PortalItem[] = [];

    CURRICULUM_UNITS.forEach((unit, idx) => {
      const arcAngle = (idx - 2) * 0.42;
      const radius = 5.6;
      const px = Math.sin(arcAngle) * radius;
      const pz = -Math.cos(arcAngle) * radius + 0.6;

      const pGroup = new THREE.Group();
      pGroup.position.set(px, 0, pz);
      pGroup.lookAt(0, 0, 1.8);

      // Ornate arched portal frame
      const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.5, 12), walnutMat);
      pillarL.position.set(-0.82, 1.25, 0);
      const pillarR = pillarL.clone();
      pillarR.position.x = 0.82;

      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.11, 10, 24, Math.PI), brassMat);
      arch.position.set(0, 2.5, 0);

      const portalGlowMat = new THREE.MeshStandardMaterial({
        color: unit.portalColor,
        emissive: unit.portalColor,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.78,
        roughness: 0.25,
        side: THREE.DoubleSide,
      });
      const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.55), portalGlowMat);
      portalPlane.position.set(0, 1.55, 0);
      portalPlane.userData = { unitId: unit.id };

      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.032, 8, 28),
        new THREE.MeshStandardMaterial({ color: '#FFF7E0', emissive: unit.portalColor, emissiveIntensity: 1.2 })
      );
      innerRing.position.set(0, 1.65, 0.06);

      const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.8), walnutMat);
      step.position.set(0, 0.09, 0.2);

      pGroup.add(pillarL, pillarR, arch, portalPlane, innerRing, step);
      scene.add(pGroup);

      portals.push({
        unitId: unit.id,
        group: pGroup,
        hitMesh: portalPlane,
        ring: innerRing,
        worldPos: new THREE.Vector3(px, 1.65, pz),
      });
    });

    // Floating golden literary dust motes
    const moteCount = 160;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: '#F6D68B',
      size: 0.075,
      transparent: true,
      opacity: 0.75,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Raycaster for portal hover & smooth camera glide click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitMeshes = portals.map((p) => p.hitMesh);

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.unitId as number;
        setHoveredUnitId(uid);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredUnitId(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onClick = (ev: PointerEvent) => {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.unitId as number;
        const found = portals.find((p) => p.unitId === uid);
        if (found) {
          setGlidingUnitId(uid);
          const dir = found.worldPos.clone().normalize();
          glideTargetRef.current = {
            unitId: uid,
            pos: found.worldPos.clone().sub(dir.multiplyScalar(2.1)).add(new THREE.Vector3(0, 0.35, 0)),
            look: found.worldPos.clone(),
          };
          setTimeout(() => {
            glideTargetRef.current = null;
            setGlidingUnitId(null);
            onEnterUnitPortal(uid);
          }, 820);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, entry.contentRect.width);
        const h = Math.max(360, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let timerId = 0;
    let isTimeout = false;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Gentle turning pages on the giant open book
      turningPages.forEach((p, idx) => {
        const wave = (elapsed * 0.65 + idx * 0.7) % 2.4;
        const angle = wave < 1.2 ? (wave / 1.2) * Math.PI : Math.PI;
        p.rotation.z = Math.min(Math.PI - 0.14, Math.max(0.14, angle));
      });

      // Animate 3D literary guide
      guideRig.update(elapsed, speakingRef.current ? 'Talk' : 'Greeting', speakingRef.current ? 0.5 : 0);

      // Rotate inner magic rings on 5 portals & gentle bobbing lanterns
      portals.forEach((p, i) => {
        p.ring.rotation.z = elapsed * (0.5 + i * 0.08);
        p.ring.scale.setScalar(1 + Math.sin(elapsed * 2 + i) * 0.05);
      });
      lanterns.forEach((l, i) => {
        l.position.y += Math.sin(elapsed * 1.3 + i) * 0.0018;
      });
      motes.rotation.y = elapsed * 0.03;

      if (glideTargetRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, glideTargetRef.current.pos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, glideTargetRef.current.pos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, glideTargetRef.current.pos.z, 5.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, glideTargetRef.current.look.x, 6.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, glideTargetRef.current.look.y, 6.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, glideTargetRef.current.look.z, 6.5, delta);
      }

      controls.update();
      renderer.render(scene, camera);
      scheduleNextFrame(renderer, isSoft, animate, (id, tOut) => {
        timerId = id;
        isTimeout = tOut;
      });
    };
    animate();

    return () => {
      disposed = true;
      if (isTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
        }
      });
      renderer.dispose();
    };
  }, [mode2D, onEnterUnitPortal]);

  const hoveredUnit = CURRICULUM_UNITS.find((u) => u.id === hoveredUnitId);

  return (
    <div className="space-y-6">
      {/* Main 3D Literary Library Hero Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-[#C89B3C]/40 bg-[#13241E] shadow-xl">
        {!mode2D ? (
          <div ref={containerRef} className="h-[520px] w-full sm:h-[580px]" />
        ) : (
          <div className="relative flex h-[500px] w-full flex-col justify-between bg-gradient-to-br from-[#16382E] via-[#1E3A2F] to-[#2C1E14] p-6 text-[#FBF8F1]">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#E5B957]">
                Chế độ Thư viện 2D nhẹ (Tương thích máy cấu hình thấp)
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold">Thư viện Văn học sống 10</h2>
              <p className="mt-2 text-sm text-[#E9DFC9]">
                Chọn trực tiếp một trong năm cánh cổng bài học bên dưới để bước vào không gian văn học tương ứng.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              {CURRICULUM_UNITS.map((u) => (
                <button
                  key={u.id}
                  onClick={() => onEnterUnitPortal(u.id)}
                  className="group overflow-hidden rounded-xl border border-[#C89B3C]/40 bg-[#13241E]/85 text-left transition hover:-translate-y-1 hover:border-[#E5B957]"
                >
                  <img src={u.coverImage} alt={u.title} className="h-24 w-full object-cover opacity-85 group-hover:opacity-100" />
                  <div className="p-2.5">
                    <div className="text-[11px] font-bold text-[#E5B957]">{u.code}</div>
                    <div className="line-clamp-2 text-xs font-semibold text-[#FBF8F1]">{u.title}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Top-left floating brand + guide speech controls (clean, minimal overlay) */}
        <div className="pointer-events-none absolute left-4 top-4 right-4 flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto max-w-md rounded-xl border border-[#C89B3C]/45 bg-[#13241E]/85 px-4 py-3 text-[#FBF8F1] backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E5B957]">
              <Sparkles className="h-3.5 w-3.5" />
              Thư viện Văn học sống 10 – THPT Nguyễn Văn Linh
            </div>
            <h1 className="mt-1 font-serif text-xl font-bold leading-snug sm:text-2xl">
              Từ trang sách đến không gian số
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#E5DEC9]">
              Giữ chiều sâu văn học – Phát huy sức mạnh công nghệ. Kéo xoay thư viện 3D hoặc bấm vào một trong 5 cánh cổng phát sáng để bước vào thế giới tác phẩm.
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => speakGreeting(!soundEnabled)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                soundEnabled
                  ? 'border-[#E5B957] bg-[#C89B3C] text-[#13241E]'
                  : 'border-[#C89B3C]/50 bg-[#13241E]/85 text-[#FBF8F1] hover:bg-[#1E4438]'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {isSpeaking ? 'Đang phát lời chào...' : soundEnabled ? 'Tắt lời chào' : 'Bật lời chào hướng dẫn'}
            </button>
            <button
              onClick={() => setMode2D((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/40 bg-[#13241E]/85 px-3 py-2 text-xs font-medium text-[#FBF8F1] backdrop-blur hover:bg-[#1E4438]"
            >
              <Eye className="h-3.5 w-3.5" />
              {mode2D ? 'Bật 3D' : 'Chế độ 2D nhẹ'}
            </button>
          </div>
        </div>

        {/* Speech bubble when guide greets student */}
        {soundEnabled && (
          <div className="pointer-events-none absolute left-4 bottom-20 max-w-md rounded-xl border border-[#E5B957]/60 bg-[#FBF8F1]/95 px-4 py-3 text-xs leading-relaxed text-[#1E1A16] shadow-lg backdrop-blur">
            <div className="mb-1 font-bold text-[#16382E]">Người dẫn chuyện 3D:</div>
            “{GUIDE_GREETING}”
          </div>
        )}

        {/* Hover portal callout */}
        {hoveredUnit && !mode2D && (
          <div className="pointer-events-none absolute right-4 bottom-20 max-w-xs rounded-xl border border-[#E5B957] bg-[#13241E]/92 px-4 py-3 text-[#FBF8F1] shadow-xl backdrop-blur">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E5B957]">
              Cánh cổng {hoveredUnit.code} • {hoveredUnit.sgkRange}
            </div>
            <div className="mt-0.5 font-serif text-base font-bold">{hoveredUnit.title}</div>
            <div className="mt-1 text-xs text-[#DFD7C2]">Nhấn để bay mượt vào thế giới văn học 3D</div>
          </div>
        )}

        {glidingUnitId && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#13241E]/40 backdrop-blur-[2px]">
            <div className="rounded-xl border border-[#E5B957] bg-[#13241E]/95 px-6 py-3 font-serif text-lg font-semibold text-[#FBF8F1] shadow-2xl">
              Đang mở cánh cổng Bài {glidingUnitId}...
            </div>
          </div>
        )}

        {/* Bottom quick-portal bar for accessibility & one-click entry */}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 overflow-x-auto border-t border-[#C89B3C]/30 bg-[#10201A]/90 px-4 py-2.5 backdrop-blur-md">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#C89B3C]">
            5 Cánh cổng:
          </span>
          {CURRICULUM_UNITS.map((u) => (
            <button
              key={u.id}
              onClick={() => onEnterUnitPortal(u.id)}
              className="shrink-0 rounded-lg border border-[#C89B3C]/35 bg-[#19342B] px-3 py-1.5 text-xs font-medium text-[#FBF8F1] transition hover:border-[#E5B957] hover:bg-[#23493C]"
            >
              <span className="mr-1.5 font-bold text-[#E5B957]">{u.code}:</span>
              {u.title}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Literary World Cards & Quick Pathways */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {CURRICULUM_UNITS.map((unit) => (
          <div
            key={unit.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-[#D8CEBA] bg-white shadow-sm transition hover:border-[#C89B3C] hover:shadow-md"
          >
            <div className="relative h-32 overflow-hidden bg-[#16382E]">
              <img
                src={unit.coverImage}
                alt={unit.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#13241E]/85 via-transparent to-transparent" />
              <span className="absolute bottom-2 left-3 text-xs font-bold tracking-wider text-[#F5D68E]">
                {unit.code} • {unit.sgkRange}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-3.5">
              <h3 className="font-serif text-base font-bold text-[#16382E]">{unit.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-[#574D43]">{unit.subtitle}</p>
              <button
                onClick={() => onEnterUnitPortal(unit.id)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#16382E] px-3 py-2 text-xs font-semibold text-[#FBF8F1] transition hover:bg-[#214D40]"
              >
                <Compass className="h-3.5 w-3.5" />
                Khám phá Bài {unit.id}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 4 Core Learning Pathways */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            tab: 'worlds3d',
            title: '14 Không gian văn học 3D',
            desc: '4 không gian trọng điểm (Cảnh cho chữ, Minh ti, Sử thi Đăm Săn, Xuý Vân giả dại) & 10 không gian mở rộng.',
            cta: 'Bước vào 3D',
          },
          {
            tab: 'characters',
            title: '12 Nhân vật văn học AI 3D',
            desc: 'Trò chuyện bằng tiếng Việt có căn cứ SGK, 11 trạng thái cử chỉ, khẩu hình và xuất tệp .glb.',
            cta: 'Gặp gỡ nhân vật',
          },
          {
            tab: 'writing',
            title: 'Xưởng viết 6 bước (4 Không – 3 Bắt buộc)',
            desc: 'Chụp bản nháp V1 viết tay, OCR chữ Việt, nhận góp ý 4 chiều, viết V2 và so sánh 4 cột.',
            cta: 'Mở xưởng viết',
          },
          {
            tab: 'daklak',
            title: 'Góc văn hóa Đắk Lắk',
            desc: 'Xoay 360° Nhà dài Ê-đê, Chiêng đồng, Thổ cẩm, Quạt chèo, Thủy đình và thực hiện phiếu nghiên cứu.',
            cta: 'Tìm hiểu di sản',
          },
        ].map((card) => (
          <div key={card.tab} className="flex flex-col justify-between rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-[#16382E]">
                <BookOpen className="h-4 w-4 text-[#C89B3C]" />
                {card.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#574D43]">{card.desc}</p>
            </div>
            <button
              onClick={() => onQuickNavigate(card.tab)}
              className="mt-3 self-start text-xs font-bold text-[#5C3A21] underline decoration-[#C89B3C] underline-offset-4 hover:text-[#16382E]"
            >
              {card.cta} →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
