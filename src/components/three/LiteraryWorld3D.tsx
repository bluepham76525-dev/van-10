import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  CheckCircle2,
  Compass,
  Info,
  MessageCircle,
  Send,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { LITERARY_SCENES_3D, type LiteraryScene3D, type SceneHotspot } from '../../data/scenes3d.ts';
import { MAIN_12_CHARACTERS, type CharacterAnimState } from '../../data/characters.ts';
import { apiFetch, type AuthUser } from '../../lib/api.ts';
import { buildStylizedCharacterRig } from './proceduralCharacter.ts';
import {
  configureRenderer,
  createContactShadowMesh,
  createStyledMaterial,
  getBronzeGongTexture,
  getParchmentCalligraphyTexture,
  getStoneTexture,
  getWoodTexture,
  scheduleNextFrame,
  type ThreeRenderStyle,
} from './proceduralTextures.ts';

interface LiteraryWorld3DProps {
  user: AuthUser | null;
  initialSceneId?: string;
  onOpenCharacter: (characterId: string) => void;
  onRequireLogin: () => void;
}

type QualityMode = 'high' | 'medium' | '2d';

export const LiteraryWorld3D: React.FC<LiteraryWorld3DProps> = ({
  user,
  initialSceneId,
  onOpenCharacter,
  onRequireLogin,
}) => {
  const [selectedSceneId, setSelectedSceneId] = useState<string>(initialSceneId || LITERARY_SCENES_3D[0].id);
  const [filterMode, setFilterMode] = useState<'all' | 'flagship' | 'expanded'>('all');
  const [quality, setQuality] = useState<QualityMode>('high');
  const [renderStyle, setRenderStyle] = useState<ThreeRenderStyle>('cinematic');
  const [activeHotspot, setActiveHotspot] = useState<SceneHotspot | null>(null);
  const [activePresetIdx, setActivePresetIdx] = useState<number>(0);
  const [activeSubMode, setActiveSubMode] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [answerText, setAnswerText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [completedHotspots, setCompletedHotspots] = useState<Record<string, boolean>>({});

  const mountRef = useRef<HTMLDivElement | null>(null);
  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  useEffect(() => {
    if (initialSceneId && LITERARY_SCENES_3D.some((s) => s.id === initialSceneId)) {
      setSelectedSceneId(initialSceneId);
    }
  }, [initialSceneId]);

  const currentScene: LiteraryScene3D = useMemo(
    () => LITERARY_SCENES_3D.find((s) => s.id === selectedSceneId) || LITERARY_SCENES_3D[0],
    [selectedSceneId]
  );

  useEffect(() => {
    setActiveHotspot(currentScene.hotspots[0] || null);
    setActivePresetIdx(0);
    setActiveSubMode(currentScene.modes?.[0]?.id || '');
    setSelectedRole(currentScene.roles?.[0] || '');
    setAnswerText('');
    setSavedNotice('');
  }, [currentScene]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ explorations: Array<{ scene_id: string; hotspot_id: string }> }>('/api/explorations-3d')
      .then((res) => {
        const map: Record<string, boolean> = {};
        res.explorations.forEach((e) => {
          map[`${e.scene_id}:${e.hotspot_id}`] = true;
        });
        setCompletedHotspots(map);
      })
      .catch(() => {});
  }, [user]);

  const jumpToPreset = (idx: number) => {
    setActivePresetIdx(idx);
    const preset = currentScene.cameraTour[idx];
    if (preset) {
      camGoalRef.current = {
        pos: new THREE.Vector3(...preset.position),
        target: new THREE.Vector3(...preset.target),
      };
    }
  };

  useEffect(() => {
    if (quality === '2d') return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: quality === 'high', powerPreference: 'high-performance' });
    } catch {
      setQuality('2d');
      return;
    }

    const w = container.clientWidth || 880;
    const h = container.clientHeight || 480;
    const isSoft = configureRenderer(renderer, w, h, renderStyle === 'cozyclay' ? 1.14 : 1.06);
    if (quality === 'medium' && !isSoft) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      renderer.shadowMap.enabled = false;
    }
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setQuality('2d');
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(currentScene.skyBottom);
    scene.fog = new THREE.FogExp2(currentScene.fogColor, 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const initialPreset = currentScene.cameraTour[0];
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 120);
    camera.position.set(...(initialPreset?.position || [5.2, 3.0, 5.8]));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoft;
    controls.dampingFactor = 0.06;
    controls.target.set(...(initialPreset?.target || [0, 1.2, 0]));
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.addEventListener('start', () => {
      camGoalRef.current = null;
    });

    const hemi = new THREE.HemisphereLight(currentScene.keyLightHex, currentScene.ambientHex, 0.95);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(currentScene.keyLightHex, 1.55);
    dirLight.position.set(6, 9, 5);
    dirLight.castShadow = quality === 'high' && !isSoft;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);

    // Build bespoke environment geometry & sculpted characters for the selected literary scene
    const animators: Array<(elapsed: number) => void> = [];
    buildSceneArchitecture(scene, currentScene.id, animators, renderStyle);

    // Interactive 3D Hotspot Pins
    const hotspotMeshes: THREE.Mesh[] = [];
    const pinMat = new THREE.MeshStandardMaterial({
      color: '#F5C451',
      emissive: '#D98A1A',
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.5,
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: '#FFF6D6', side: THREE.DoubleSide });

    currentScene.hotspots.forEach((hs) => {
      const grp = new THREE.Group();
      grp.position.set(...hs.position);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), pinMat.clone());
      orb.userData = { hotspot: hs };
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 20), ringMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.18;
      grp.add(orb, halo);
      scene.add(grp);
      hotspotMeshes.push(orb);
      animators.push((t) => {
        orb.rotation.y = t * 1.4;
        orb.position.y = Math.sin(t * 2.6 + hs.position[0]) * 0.08;
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hotspotMeshes, false);
      if (hits.length > 0) {
        const hs = hits[0].object.userData.hotspot as SceneHotspot;
        setActiveHotspot(hs);
        camGoalRef.current = {
          pos: new THREE.Vector3(hs.position[0] + 2.4, hs.position[1] + 1.2, hs.position[2] + 2.8),
          target: new THREE.Vector3(...hs.position),
        };
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rw = Math.max(300, entry.contentRect.width);
        const rh = Math.max(320, entry.contentRect.height);
        camera.aspect = rw / rh;
        camera.updateProjectionMatrix();
        renderer.setSize(rw, rh);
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
      for (const fn of animators) fn(elapsed);

      if (camGoalRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalRef.current.pos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalRef.current.pos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalRef.current.pos.z, 5.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalRef.current.target.x, 6, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalRef.current.target.y, 6, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalRef.current.target.z, 6, delta);
        if (camera.position.distanceTo(camGoalRef.current.pos) < 0.06) {
          camGoalRef.current = null;
        }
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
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
  }, [currentScene, quality, renderStyle]);

  const handleSaveReflection = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!activeHotspot || !answerText.trim()) return;
    setSaving(true);
    setSavedNotice('');
    try {
      await apiFetch('/api/explorations-3d', {
        method: 'POST',
        body: JSON.stringify({
          sceneId: currentScene.id,
          hotspotId: activeHotspot.id,
          answerText: answerText.trim(),
          rolePlayed: selectedRole || activeSubMode || 'Người quan sát',
        }),
      });
      setCompletedHotspots((prev) => ({ ...prev, [`${currentScene.id}:${activeHotspot.id}`]: true }));
      setSavedNotice('Đã lưu kết quả khám phá 3D vào Hồ sơ học tập số của em!');
      setAnswerText('');
    } catch (err) {
      setSavedNotice(err instanceof Error ? err.message : 'Không thể lưu lúc này.');
    } finally {
      setSaving(false);
    }
  };

  const visibleScenes = LITERARY_SCENES_3D.filter((s) =>
    filterMode === 'all' ? true : filterMode === 'flagship' ? s.isFlagship : !s.isFlagship
  );

  return (
    <div className="space-y-5">
      {/* Header & Scene Selector Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-[#D8CEBA] bg-white p-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#C89B3C]">
            14 Không gian văn học 3D • 4 Không gian trọng điểm & 10 Không gian mở rộng
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#16382E]">{currentScene.title}</h2>
          <p className="text-xs text-[#574D43]">
            {currentScene.workTitle} • <span className="font-semibold text-[#5C3A21]">{currentScene.sgkPages}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'flagship', 'expanded'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterMode(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === f ? 'bg-[#16382E] text-[#FBF8F1]' : 'bg-[#F3ECE0] text-[#5C3A21] hover:bg-[#E7DCC7]'
              }`}
            >
              {f === 'all' ? 'Tất cả (14)' : f === 'flagship' ? '4 Trọng điểm' : '10 Mở rộng'}
            </button>
          ))}
          <select
            value={renderStyle}
            onChange={(e) => setRenderStyle(e.target.value as ThreeRenderStyle)}
            aria-label="Phong cách 3D"
            className="rounded-lg border border-[#C89B3C] bg-[#FFF8E7] px-2.5 py-1.5 text-xs font-semibold text-[#16382E]"
          >
            <option value="cinematic">Phong cách: PBR Điện ảnh</option>
            <option value="cozyclay">Phong cách: CozyClay Mịn</option>
            <option value="cel3d">Phong cách: Hoạt hình 3D</option>
          </select>
          <div className="flex items-center gap-1 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-1 text-xs">
            <Sliders className="h-3.5 w-3.5 text-[#5C3A21]" />
            <select
              aria-label="Chất lượng đồ họa"
              value={quality}
              onChange={(e) => setQuality(e.target.value as QualityMode)}
              className="bg-transparent font-medium text-[#16382E] focus:outline-none"
            >
              <option value="high">Đồ họa 3D Cao</option>
              <option value="medium">Đồ họa 3D Trung bình</option>
              <option value="2d">Chế độ 2D nhẹ</option>
            </select>
          </div>
        </div>
      </div>

      {/* Horizontal Scene Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {visibleScenes.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedSceneId(s.id)}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition ${
              s.id === currentScene.id
                ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1] shadow-sm'
                : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
              <span className={s.id === currentScene.id ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}>
                Bài {s.unitId} • {s.isFlagship ? 'Trọng điểm' : 'Mở rộng'}
              </span>
            </div>
            <div className="mt-0.5 text-xs font-semibold">{s.title}</div>
          </button>
        ))}
      </div>

      {/* Main Split: 3D Viewport (Left 7 cols) + Interactive Learning Drawer (Right 5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-2xl border border-[#C89B3C]/45 bg-[#121916] shadow-lg">
            {quality !== '2d' ? (
              <div ref={mountRef} className="h-[440px] w-full sm:h-[490px]" />
            ) : (
              <div className="relative h-[440px] w-full">
                <img src={currentScene.fallbackImage} alt={currentScene.title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121916]/90 via-[#121916]/35 to-transparent p-5 flex flex-col justify-end text-[#FBF8F1]">
                  <p className="text-xs font-semibold uppercase text-[#E5B957]">Chế độ 2D nhẹ (Fallback)</p>
                  <p className="mt-1 text-sm">{currentScene.summary}</p>
                </div>
              </div>
            )}

            {/* Mode switcher for dual-mode scenes (e.g. Sử thi vs Nghiên cứu văn hóa Ê-đê) */}
            {currentScene.modes && currentScene.modes.length > 0 && (
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                {currentScene.modes.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setActiveSubMode(m.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold backdrop-blur transition ${
                      activeSubMode === m.id
                        ? 'border-[#E5B957] bg-[#C89B3C] text-[#13241E]'
                        : 'border-white/25 bg-[#13241E]/80 text-[#FBF8F1] hover:bg-[#1E3B31]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {/* Camera tour presets dock */}
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 overflow-x-auto border-t border-white/15 bg-[#111B17]/88 px-3 py-2.5 backdrop-blur-md">
              <Camera className="h-4 w-4 shrink-0 text-[#E5B957]" />
              {currentScene.cameraTour.map((preset, idx) => (
                <button
                  key={preset.id}
                  onClick={() => jumpToPreset(idx)}
                  className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    activePresetIdx === idx
                      ? 'bg-[#C89B3C] text-[#13241E] font-bold'
                      : 'bg-white/10 text-[#FBF8F1] hover:bg-white/20'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Narration & Dual-mode cultural separation callout */}
          <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4 text-xs leading-relaxed text-[#383028]">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#16382E]" />
              <div>
                <div className="font-bold text-[#16382E]">
                  Thuyết minh góc nhìn ({currentScene.cameraTour[activePresetIdx]?.label}):
                </div>
                <p className="mt-1">{currentScene.cameraTour[activePresetIdx]?.narration || currentScene.summary}</p>
                {currentScene.modes && (
                  <p className="mt-2 rounded-lg border border-[#C89B3C]/45 bg-[#FFF8E7] px-3 py-2 font-medium text-[#5C3A21]">
                    {currentScene.modes.find((m) => m.id === activeSubMode)?.note}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Hotspots + Role-Play + Reflection Task */}
        <div className="space-y-4 lg:col-span-5">
          {/* Clickable Hotspots List */}
          <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-serif text-base font-bold text-[#16382E]">
                <Compass className="h-4 w-4 text-[#C89B3C]" />
                Điểm tương tác trong không gian 3D
              </h3>
              <span className="text-xs font-semibold text-[#5C3A21]">
                {currentScene.hotspots.filter((h) => completedHotspots[`${currentScene.id}:${h.id}`]).length}/
                {currentScene.hotspots.length} đã lưu
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {currentScene.hotspots.map((hs) => {
                const done = completedHotspots[`${currentScene.id}:${hs.id}`];
                return (
                  <button
                    key={hs.id}
                    onClick={() => {
                      setActiveHotspot(hs);
                      camGoalRef.current = {
                        pos: new THREE.Vector3(hs.position[0] + 2.4, hs.position[1] + 1.2, hs.position[2] + 2.8),
                        target: new THREE.Vector3(...hs.position),
                      };
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      activeHotspot?.id === hs.id
                        ? 'border-[#16382E] bg-[#16382E] text-[#FBF8F1]'
                        : 'border-[#D8CEBA] bg-[#FBF8F1] text-[#383028] hover:border-[#C89B3C]'
                    }`}
                  >
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    {hs.label}
                  </button>
                );
              })}
            </div>

            {currentScene.roles && currentScene.roles.length > 0 && (
              <div className="mt-3 border-t border-[#ECE4D4] pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5C3A21]">
                  <UserCheck className="h-3.5 w-3.5" /> Chọn vai trải nghiệm trong cảnh:
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {currentScene.roles.map((r) => (
                    <button
                      key={r}
                      onClick={() => setSelectedRole(r)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        selectedRole === r ? 'bg-[#C89B3C] text-[#13241E] font-bold' : 'bg-[#F3ECE0] text-[#5C3A21]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Active Hotspot Details & Student Answer Form */}
          {activeHotspot && (
            <div className="rounded-xl border border-[#C89B3C]/50 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C3B2B]">
                    {activeHotspot.sgkRef}
                  </span>
                  <h4 className="font-serif text-lg font-bold text-[#16382E]">{activeHotspot.label}</h4>
                </div>
                {activeHotspot.linkedCharacterId && (
                  <button
                    onClick={() => onOpenCharacter(activeHotspot.linkedCharacterId!)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#C89B3C] px-2.5 py-1.5 text-xs font-bold text-[#13241E] hover:bg-[#D7AA49]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Trò chuyện AI
                  </button>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#383028]">{activeHotspot.explanation}</p>

              <div className="mt-3 rounded-lg border border-[#E5D8BF] bg-[#FBF8F1] p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#16382E]">
                  <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />
                  Câu hỏi khám phá gắn SGK:
                </div>
                <p className="mt-1 text-xs font-medium text-[#5C3A21]">{activeHotspot.question}</p>

                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  rows={3}
                  placeholder="Ghi câu trả lời và đối chiếu dẫn chứng SGK của em..."
                  className="mt-2.5 w-full rounded-lg border border-[#D8CEBA] bg-white p-2.5 text-xs text-[#1E1A16] focus:border-[#16382E] focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#6B5F52]">
                    {user ? `Lưu vào hồ sơ: ${user.student_code}` : 'Đăng nhập để lưu vào Hồ sơ học tập số'}
                  </span>
                  <button
                    onClick={handleSaveReflection}
                    disabled={saving || !answerText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {saving ? 'Đang lưu...' : 'Lưu khám phá'}
                  </button>
                </div>
                {savedNotice && (
                  <p className="mt-2 text-xs font-semibold text-[#16382E]">{savedNotice}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Procedural bespoke PBR architecture, KayKit-inspired foliage & sculpted character staging for all 14 scenes
function buildStylizedTree(
  x: number,
  z: number,
  scale: number,
  woodMat: THREE.Material,
  foliageHex: string,
  style: ThreeRenderStyle
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const leafMat = createStyledMaterial(style, { color: foliageHex, roughness: 0.78 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 1.45 * scale, 10), woodMat);
  trunk.position.y = 0.72 * scale;
  trunk.castShadow = true;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * scale, 1), leafMat);
  c1.position.set(0, 1.75 * scale, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * scale, 1), leafMat);
  c2.position.set(0.35 * scale, 2.2 * scale, 0.2 * scale);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48 * scale, 1), leafMat);
  c3.position.set(-0.34 * scale, 2.05 * scale, -0.22 * scale);
  g.add(createContactShadowMesh(0.75 * scale, 0.01), trunk, c1, c2, c3);
  return g;
}

function buildSceneArchitecture(
  scene: THREE.Scene,
  sceneId: string,
  animators: Array<(elapsed: number) => void>,
  style: ThreeRenderStyle
) {
  const woodTex = getWoodTexture('#51331E', '#2A160A', 2, 2);
  const stoneTex = getStoneTexture('#47433E', '#262320', 3, 3);
  const calligraphyTex = getParchmentCalligraphyTexture();
  const gongTex = getBronzeGongTexture();

  const woodMat = createStyledMaterial(style, { color: '#FFFFFF', map: woodTex, roughness: 0.72 });
  const stoneMat = createStyledMaterial(style, { color: '#FFFFFF', map: stoneTex, roughness: 0.88 });
  const goldMat = createStyledMaterial(style, { color: '#D4A847', roughness: 0.24, metalness: 0.86, clearcoat: 0.25 });
  const silkMat = createStyledMaterial(style, { color: '#FFFFFF', map: calligraphyTex, roughness: 0.52 });
  const grassMat = createStyledMaterial(style, { color: '#2F5B3C', roughness: 0.86 });
  const redLacquerMat = createStyledMaterial(style, { color: '#822328', roughness: 0.34, metalness: 0.16, clearcoat: 0.45 });

  const addChar = (id: string, pos: [number, number, number], rotY: number, anim: CharacterAnimState) => {
    const profile = MAIN_12_CHARACTERS.find((c) => c.id === id);
    if (!profile) return;
    const rig = buildStylizedCharacterRig(profile, style);
    rig.root.position.set(...pos);
    rig.root.rotation.y = rotY;
    scene.add(rig.root);
    animators.push((t) => rig.update(t, anim, anim === 'Talk' ? 0.35 : 0));
  };

  if (sceneId === 'chu_nguoi_tu_tu') {
    // Stone prison floor & damp ashlar stone walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 10), stoneMat);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.8, 0.4), stoneMat);
    backWall.position.set(0, 2.4, -3.4);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 10), stoneMat);
    leftWall.position.set(-4.2, 2.4, 0);
    scene.add(backWall, leftWall);

    // Wooden prison bars
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.2, 10), woodMat);
      bar.position.set(i * 0.55, 2.1, -3.1);
      scene.add(bar);
    }

    // Calligraphy table & pristine white silk with painted Vietnamese ink strokes + red seal
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.4), woodMat);
    table.position.set(0, 0.425, 0);
    table.castShadow = true;
    table.receiveShadow = true;
    const silk = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.03, 1.05), silkMat);
    silk.position.set(0, 0.87, 0);
    scene.add(table, silk);

    // Ink basin & calligraphy strokes accent
    const inkBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.12, 18), stoneMat);
    inkBasin.position.set(1.15, 0.92, 0.28);
    scene.add(inkBasin);

    // Flickering torch on stone wall
    const torchStick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 1.1, 8), woodMat);
    torchStick.position.set(-2.4, 1.85, -1.6);
    torchStick.rotation.z = -0.25;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: '#FF9E2C', emissive: '#FF5A1F', emissiveIntensity: 2.2 })
    );
    flame.position.set(-2.25, 2.45, -1.6);
    const torchLight = new THREE.PointLight('#FF7A26', 6.5, 13);
    torchLight.position.set(-2.1, 2.55, -1.5);
    torchLight.castShadow = true;
    scene.add(torchStick, flame, torchLight);
    animators.push((t) => {
      torchLight.intensity = 6.2 + Math.sin(t * 11) * 0.8 + Math.cos(t * 17) * 0.4;
      flame.scale.y = 1 + Math.sin(t * 14) * 0.14;
    });

    addChar('huan-cao', [-0.85, 0, -0.75], 0.35, 'Special');
    addChar('vien-quan-nguc', [1.15, 0, -0.75], -0.45, 'Greeting');
    addChar('thay-tho-lai', [1.55, 0, 0.55], -1.1, 'Idle');
    return;
  }

  if (sceneId === 'phien_toa_minh_ti') {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 12), stoneMat);
    floor.position.y = -0.15;
    scene.add(floor);
    // Elevated judgment throne platform
    const dais = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 2.4), redLacquerMat);
    dais.position.set(0, 0.4, -2.5);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.9), woodMat);
    desk.position.set(0, 1.25, -1.7);
    scene.add(dais, desk);
    // Four lacquered courtroom columns with ghostly lanterns
    [-3.6, 3.6].forEach((x) => {
      [-2.8, 2.2].forEach((z) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 14), redLacquerMat);
        col.position.set(x, 2.3, z);
        scene.add(col);
      });
    });
    const courtGlow = new THREE.PointLight('#E87D38', 5, 16);
    courtGlow.position.set(0, 3.8, -1.2);
    scene.add(courtGlow);

    addChar('diem-vuong', [0, 0.8, -2.5], 0, 'Gesture');
    addChar('ngo-tu-van', [-1.25, 0, 0.85], 0.38, 'Talk');
    return;
  }

  if (sceneId === 'su_thi_dam_san') {
    // Red basalt earth & lush highland platform
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 12, 0.3, 36),
      new THREE.MeshStandardMaterial({ color: '#6E3B25', roughness: 0.92 })
    );
    ground.position.y = -0.15;
    scene.add(ground);

    // Ê-đê Longhouse on wooden stilts
    for (let x = -3.4; x <= 3.4; x += 1.7) {
      for (let z = -3.0; z <= -0.8; z += 2.2) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.2, 8), woodMat);
        stilt.position.set(x, 0.6, z);
        scene.add(stilt);
      }
    }
    const houseDeck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 3.2), woodMat);
    houseDeck.position.set(0, 1.25, -1.9);
    const houseWalls = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 1.5, 2.6),
      new THREE.MeshStandardMaterial({ color: '#7D5434', roughness: 0.86 })
    );
    houseWalls.position.set(0, 2.08, -1.9);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 2.1, 4),
      new THREE.MeshStandardMaterial({ color: '#9C7B4F', roughness: 0.94 })
    );
    roof.scale.set(1.3, 1, 0.72);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 3.8, -1.9);
    scene.add(houseDeck, houseWalls, roof);

    // Carved wooden stairs (Cầu thang nhà dài)
    const stairBeam = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.0, 0.18), woodMat);
    stairBeam.position.set(0, 0.7, 0.25);
    stairBeam.rotation.x = -0.68;
    scene.add(stairBeam);

    // Hearth fire & Bronze gong rack
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: '#FFB703', emissive: '#E85D04', emissiveIntensity: 2.0 })
    );
    fire.position.set(0, 0.35, 1.85);
    const fireLight = new THREE.PointLight('#FF8800', 5, 12);
    fireLight.position.set(0, 1.0, 1.85);
    scene.add(fire, fireLight);

    const gong = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.08, 32),
      createStyledMaterial(style, { color: '#FFFFFF', map: gongTex, roughness: 0.24, metalness: 0.88 })
    );
    gong.rotation.x = Math.PI / 2;
    gong.position.set(-2.3, 1.35, 1.3);
    scene.add(gong);

    // KayKit-inspired stylized Central Highlands trees & basalt rocks framing the village
    scene.add(
      buildStylizedTree(-5.2, -3.5, 1.25, woodMat, '#2E623D', style),
      buildStylizedTree(-5.8, 1.8, 1.05, woodMat, '#3B7345', style),
      buildStylizedTree(5.4, -3.4, 1.3, woodMat, '#2B5B37', style),
      buildStylizedTree(5.6, 2.4, 0.95, woodMat, '#3E7A48', style)
    );

    // Radiant Sun Goddess Gate on right horizon
    const sunHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.09, 10, 32),
      new THREE.MeshStandardMaterial({ color: '#FDE047', emissive: '#F59E0B', emissiveIntensity: 1.8 })
    );
    sunHalo.position.set(3.4, 2.4, -1.4);
    scene.add(sunHalo);
    animators.push((t) => {
      sunHalo.rotation.z = t * 0.45;
      fireLight.intensity = 4.6 + Math.sin(t * 10) * 0.6;
    });

    addChar('dam-san', [-1.45, 0, 1.4], 0.45, 'Gesture');
    addChar('nu-than-mat-troi', [3.2, 0, -0.6], -0.65, 'Idle');
    return;
  }

  if (sceneId === 'xuy_van_gia_dai') {
    // Communal courtyard (Sân đình) with terracotta tiles
    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: '#8C4332', roughness: 0.84 })
    );
    courtyard.position.y = -0.15;
    scene.add(courtyard);

    // Sedge mat (Chiếu chèo)
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.04, 3.2),
      new THREE.MeshStandardMaterial({ color: '#E8D5A7', roughness: 0.72 })
    );
    mat.position.set(0, 0.03, 0.2);
    const matBorder = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.025, 3.36), redLacquerMat);
    matBorder.position.set(0, 0.015, 0.2);
    scene.add(matBorder, mat);

    // Đình communal hall backdrop & hanging red lanterns
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.4), woodMat);
    backdrop.position.set(0, 1.8, -2.8);
    const roofTile = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 2.2), redLacquerMat);
    roofTile.position.set(0, 3.7, -2.5);
    scene.add(backdrop, roofTile);

    [-2.4, 0, 2.4].forEach((lx) => {
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 1.5 })
      );
      lantern.position.set(lx, 3.1, -1.7);
      scene.add(lantern);
    });

    // Traditional Cheo drum (Trống đế) on left
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 18), redLacquerMat);
    drum.position.set(-2.3, 0.65, 0.4);
    drum.rotation.z = 0.25;
    scene.add(drum);

    addChar('xuy-van', [0, 0.05, 0.15], 0, 'Special');
    return;
  }

  // --- 10 EXPANDED LITERARY SCENES ---
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(10, 10, 0.3, 36),
    sceneId === 'mua_roi_nuoc'
      ? new THREE.MeshStandardMaterial({ color: '#1F6E6C', roughness: 0.18, metalness: 0.25 })
      : sceneId === 'mua_xuan_chin' || sceneId === 'tho_hai_cu'
      ? grassMat
      : stoneMat
  );
  floor.position.y = -0.15;
  scene.add(floor);

  if (sceneId === 'than_tru_troi') {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 6.2, 12), stoneMat);
    pillar.position.set(0, 3.1, -1.2);
    const skyRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.12, 10, 36), goldMat);
    skyRing.rotation.x = Math.PI / 2;
    skyRing.position.set(0, 6.2, -1.2);
    scene.add(pillar, skyRing);
    addChar('than-tru-troi', [1.9, 0, 0.8], -0.6, 'Special');
  } else if (sceneId === 'bia_da_hien_tai') {
    // Stone turtle & Stele at Văn Miếu
    const turtle = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 12), stoneMat);
    turtle.scale.set(1.2, 0.45, 1.5);
    turtle.position.set(0, 0.42, -0.8);
    const stele = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.7, 0.3), stoneMat);
    stele.position.set(0, 1.95, -0.8);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.2, 4), redLacquerMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 4.1, -0.8);
    scene.add(turtle, stele, roof);
  } else if (sceneId === 'hec_to_tu_biet') {
    // Troy Scaean Gate stone columns
    [-2.4, 2.4].forEach((x) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 4.5, 16), silkMat);
      col.position.set(x, 2.25, -2.0);
      scene.add(col);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.65, 1.1), silkMat);
    lintel.position.set(0, 4.6, -2.0);
    scene.add(lintel);
    addChar('hec-to', [-1.1, 0, 0.4], 0.5, 'Gesture');
    addChar('ang-dro-mac', [1.1, 0, 0.4], -0.5, 'Sad');
  } else if (sceneId === 'huyen_duong') {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.95, 1.1), redLacquerMat);
    desk.position.set(0, 0.48, -1.2);
    scene.add(desk);
    addChar('tri-huyen', [0, 0, -2.1], 0, 'Gesture');
  } else if (sceneId === 'mua_roi_nuoc') {
    // Water puppet pavilion (Nhà thủy đình)
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 2.6), redLacquerMat);
    base.position.set(0, 1.1, -2.0);
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.1, 4), redLacquerMat);
    tier1.rotation.y = Math.PI / 4;
    tier1.position.set(0, 2.75, -2.0);
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 0.9, 4), goldMat);
    tier2.rotation.y = Math.PI / 4;
    tier2.position.set(0, 3.65, -2.0);
    // Floating puppet Chú Tễu figure
    const puppet = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), goldMat);
    puppet.position.set(0, 0.45, 1.2);
    scene.add(base, tier1, tier2, puppet);
    animators.push((t) => {
      puppet.position.y = 0.45 + Math.sin(t * 3.2) * 0.1;
      puppet.rotation.y = Math.sin(t * 2.1) * 0.6;
    });
  } else {
    // Poetic / Epic scenic pavilion & atmospheric centerpiece (Hai-cư, Thu hứng, Mùa xuân chín, Tê-dê, Ra-ma)
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 10, 32, Math.PI), woodMat);
    arch.position.set(0, 0, -2.2);
    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.8, 10), woodMat);
    treeTrunk.position.set(-2.2, 1.4, -1.2);
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.35, 1),
      new THREE.MeshStandardMaterial({
        color: sceneId === 'thu_hung' ? '#B84A27' : sceneId === 'mua_xuan_chin' ? '#589B4E' : '#C89B3C',
        roughness: 0.78,
      })
    );
    foliage.position.set(-2.2, 3.1, -1.2);
    const centerpiece = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.5, 16), goldMat);
    centerpiece.position.set(0, 0.25, 0);
    scene.add(arch, treeTrunk, foliage, centerpiece);
    animators.push((t) => {
      foliage.rotation.y = Math.sin(t * 0.7) * 0.12;
    });
  }
}
