import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  Layers,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MAIN_12_CHARACTERS,
  SUPPORTING_CHARACTERS,
  type CharacterAnimState,
  type LiteraryCharacterProfile,
} from '../../data/characters.ts';
import { apiFetch, downloadBlob, type AuthStatus, type AuthUser, type CharacterDialogueResult } from '../../lib/api.ts';
import { buildStylizedCharacterRig, type ArticulatedCharacterRig } from './proceduralCharacter.ts';
import { loadGlbHumanRig, type LoadedGlbHumanRig } from './glbHumanAdapter.ts';
import {
  configureRenderer,
  getWoodTexture,
  scheduleNextFrame,
  type ThreeRenderStyle,
} from './proceduralTextures.ts';

interface CharacterStudio3DProps {
  user: AuthUser | null;
  authStatus?: AuthStatus | null;
  initialCharacterId?: string;
  onRequireLogin: () => void;
}

interface DialogueEntry {
  dbId?: number;
  question: string;
  reply: CharacterDialogueResult;
  verified: boolean;
  verificationNote: string;
}

const ANIM_STATES: Array<{ id: CharacterAnimState; label: string }> = [
  { id: 'Idle', label: 'Đứng tự nhiên' },
  { id: 'Greeting', label: 'Chào hỏi' },
  { id: 'Talk', label: 'Nói chuyện' },
  { id: 'Listen', label: 'Lắng nghe' },
  { id: 'Think', label: 'Suy nghĩ' },
  { id: 'Nod', label: 'Gật đầu' },
  { id: 'Gesture', label: 'Cử chỉ tay' },
  { id: 'Walk', label: 'Bước đi' },
  { id: 'Happy', label: 'Vui vẻ' },
  { id: 'Sad', label: 'Trầm buồn' },
  { id: 'Special', label: 'Hành động đặc trưng' },
];

export const CharacterStudio3D: React.FC<CharacterStudio3DProps> = ({
  user,
  authStatus,
  initialCharacterId,
  onRequireLogin,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialCharacterId || MAIN_12_CHARACTERS[0].id);
  const [animState, setAnimState] = useState<CharacterAnimState>('Greeting');
  const [questionInput, setQuestionInput] = useState('');
  const [loadingReply, setLoadingReply] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [dialoguesByChar, setDialoguesByChar] = useState<Record<string, DialogueEntry[]>>({});
  const [speaking, setSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'auto' | 'vieneu' | 'gemini' | 'browser'>('auto');
  const [vieneuVoice, setVieneuVoice] = useState<string>('auto');
  const [lastVoiceEngine, setLastVoiceEngine] = useState<string>('');
  const [listeningMic, setListeningMic] = useState(false);
  const [exportingGlb, setExportingGlb] = useState(false);
  const [showSupporting, setShowSupporting] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [renderStyle, setRenderStyle] = useState<ThreeRenderStyle>('cinematic');
  const [modelSource, setModelSource] = useState<'literary' | 'glb_tham' | 'glb_thanh' | 'glb_custom'>('literary');
  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [customGlbName, setCustomGlbName] = useState<string>('');
  const [glbLoadingPct, setGlbLoadingPct] = useState<number | null>(null);
  const [glbMetaInfo, setGlbMetaInfo] = useState<string>('');
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'full' | 'portrait' | 'closeup'>('full');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const animStateRef = useRef<CharacterAnimState>(animState);
  const lipSyncRef = useRef<number>(0);
  const activeRigRef = useRef<ArticulatedCharacterRig | null>(null);
  const activeGlbRef = useRef<LoadedGlbHumanRig | null>(null);
  const showSkeletonRef = useRef<boolean>(showSkeleton);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    animStateRef.current = animState;
  }, [animState]);

  useEffect(() => {
    showSkeletonRef.current = showSkeleton;
    activeRigRef.current?.setSkeletonVisible(showSkeleton);
    activeGlbRef.current?.setSkeletonVisible(showSkeleton);
  }, [showSkeleton]);

  useEffect(() => {
    if (cameraPreset === 'full') {
      cameraGoalRef.current = { pos: new THREE.Vector3(0.35, 1.72, 3.65), target: new THREE.Vector3(0, 1.05, 0) };
    } else if (cameraPreset === 'portrait') {
      cameraGoalRef.current = { pos: new THREE.Vector3(0.22, 1.58, 2.05), target: new THREE.Vector3(0, 1.38, 0) };
    } else {
      cameraGoalRef.current = { pos: new THREE.Vector3(0.08, 1.62, 1.25), target: new THREE.Vector3(0, 1.54, 0) };
    }
  }, [cameraPreset]);

  useEffect(() => {
    if (initialCharacterId && MAIN_12_CHARACTERS.some((c) => c.id === initialCharacterId)) {
      setSelectedId(initialCharacterId);
    }
  }, [initialCharacterId]);

  useEffect(() => {
    return () => {
      if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    };
  }, [customGlbUrl]);

  const character: LiteraryCharacterProfile = useMemo(
    () => MAIN_12_CHARACTERS.find((c) => c.id === selectedId) || MAIN_12_CHARACTERS[0],
    [selectedId]
  );

  // Build 3D stage for active character + style + optional real .GLB human model
  useEffect(() => {
    if (webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const w = container.clientWidth || 460;
    const h = container.clientHeight || 440;
    const isSoft = configureRenderer(renderer, w, h, renderStyle === 'cozyclay' ? 1.15 : 1.08);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);

    const scene = new THREE.Scene();
    const bgHex = renderStyle === 'cozyclay' ? '#24352F' : renderStyle === 'cel3d' ? '#1A302B' : '#13241E';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.052);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(37, w / h, 0.1, 50);
    camera.position.set(0.35, 1.72, 3.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoft;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.05, 0);
    controls.minDistance = 1.05;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.addEventListener('start', () => {
      cameraGoalRef.current = null;
    });

    // Studio 3-point warm/cool lighting rig (3dviz-pro-max & CozyClay inspired)
    const hemi = new THREE.HemisphereLight('#FFF5DF', '#1A2D26', renderStyle === 'cozyclay' ? 1.2 : 1.0);
    const key = new THREE.DirectionalLight('#FFE5B8', renderStyle === 'cel3d' ? 1.9 : 1.75);
    key.position.set(3.4, 5.8, 4.2);
    key.castShadow = !isSoft;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -2.5;
    key.shadow.camera.right = 2.5;
    key.shadow.camera.top = 2.8;
    key.shadow.camera.bottom = -1.2;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    const rim = new THREE.DirectionalLight('#E9BF62', 1.05);
    rim.position.set(-3.4, 3.8, -3.2);
    const fill = new THREE.DirectionalLight('#93C5FD', 0.42);
    fill.position.set(-2.5, 2.2, 3.2);
    scene.add(hemi, key, rim, fill);

    // Carved Walnut & Brushed Brass Studio Pedestal
    const woodTex = getWoodTexture('#4B2E1A', '#261409', 2, 1);
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.44, 0.24, 40),
      new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', map: woodTex, roughness: 0.52, clearcoat: 0.25 })
    );
    stage.position.y = -0.12;
    stage.receiveShadow = true;
    const brassRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.24, 0.028, 10, 44),
      new THREE.MeshPhysicalMaterial({ color: '#D4A847', roughness: 0.22, metalness: 0.9, clearcoat: 0.3 })
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.005;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.012, 8, 40),
      new THREE.MeshPhysicalMaterial({ color: '#C89B3C', roughness: 0.28, metalness: 0.85 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.006;
    scene.add(stage, brassRing, innerRing);

    // Subtle floating golden dust motes
    const moteCount = 36;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const r = 1.1 + (i % 5) * 0.38;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.3 + ((i * 37) % 24) * 0.1;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({ color: '#F5D68E', size: 0.032, transparent: true, opacity: 0.55 });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    // Always mount sculpted literary rig immediately so viewport is never empty
    const proceduralRig = buildStylizedCharacterRig(character, renderStyle);
    proceduralRig.setSkeletonVisible(showSkeletonRef.current);
    scene.add(proceduralRig.root);
    activeRigRef.current = proceduralRig;
    activeGlbRef.current = null;
    setGlbLoadingPct(null);
    setGlbMetaInfo('Chuẩn khung xương Mixamo / UniRig (17 khớp) • Sculpted PBR');

    let cancelled = false;

    if (modelSource !== 'literary') {
      const url =
        modelSource === 'glb_tham'
          ? '/api/assets/reference-glb/tham'
          : modelSource === 'glb_thanh'
          ? '/api/assets/reference-glb/thanh'
          : customGlbUrl;
      if (url) {
        setGlbLoadingPct(5);
        loadGlbHumanRig(url, renderStyle, (pct) => {
          if (!cancelled) setGlbLoadingPct(pct);
        })
          .then((loaded) => {
            if (cancelled) {
              loaded.dispose();
              return;
            }
            scene.remove(proceduralRig.root);
            loaded.setSkeletonVisible(showSkeletonRef.current);
            scene.add(loaded.root);
            activeGlbRef.current = loaded;
            setGlbLoadingPct(null);
            setGlbMetaInfo(
              `GLB thật (${loaded.boneCount} xương • Khớp nhận diện: ${loaded.detectedBones.length})${
                customGlbName && modelSource === 'glb_custom' ? ` • ${customGlbName}` : ''
              }`
            );
          })
          .catch(() => {
            if (!cancelled) {
              setGlbLoadingPct(null);
              setGlbMetaInfo('Không tải được GLB mạng — đang dùng mô hình Văn học 3D chuẩn khớp');
            }
          });
      }
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rw = Math.max(260, entry.contentRect.width);
        const rh = Math.max(300, entry.contentRect.height);
        camera.aspect = rw / rh;
        camera.updateProjectionMatrix();
        renderer.setSize(rw, rh);
      }
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let timerId = 0;
    let isTimeout = false;
    const cancelPending = () => {
      if (isTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
    };

    const tick = () => {
      if (cancelled) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (activeGlbRef.current) {
        activeGlbRef.current.update(elapsed, delta, animStateRef.current, lipSyncRef.current);
      } else {
        proceduralRig.update(elapsed, animStateRef.current, lipSyncRef.current);
      }

      motes.rotation.y = elapsed * 0.08;

      if (cameraGoalRef.current) {
        const { pos, target } = cameraGoalRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pos.x, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, pos.y, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, pos.z, 6, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, target.x, 6, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, target.y, 6, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, target.z, 6, delta);
        if (camera.position.distanceTo(pos) < 0.02) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      scheduleNextFrame(renderer, isSoft, tick, (id, tOut) => {
        timerId = id;
        isTimeout = tOut;
      });
    };
    tick();

    return () => {
      cancelled = true;
      cancelPending();
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      controls.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      pmrem.dispose();
      envTex.dispose();
      activeGlbRef.current?.dispose();
      activeGlbRef.current = null;
      activeRigRef.current = null;
      renderer.dispose();
    };
  }, [character, webglFailed, renderStyle, modelSource, customGlbUrl, customGlbName]);

  const stopSpeech = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    lipSyncRef.current = 0;
    setAnimState('Idle');
  };

  useEffect(() => {
    stopSpeech();
    setAnimState('Greeting');
    setErrorMsg('');
  }, [selectedId]);

  useEffect(() => () => stopSpeech(), []);

  const speakVietnamese = async (text: string) => {
    stopSpeech();
    setSpeaking(true);
    setAnimState('Talk');
    lipSyncRef.current = 0.55;

    // Try unified server Vietnamese TTS (VieNeu-TTS -> Gemini Vietnamese TTS) unless browser-only selected
    if (voiceMode !== 'browser') {
      try {
        const endpoint = user ? '/api/ai/tts' : '/api/ai/tts/preview';
        const res = await apiFetch<{ audioBase64: string; mimeType: string; engineUsed?: string; voiceUsed?: string }>(
          endpoint,
          {
            method: 'POST',
            body: JSON.stringify({
              text,
              engine: voiceMode,
              vieneuVoice: vieneuVoice === 'auto' ? undefined : vieneuVoice,
              characterId: character.id,
              voiceStyle: character.geminiVoiceStyle,
              voiceName: character.geminiVoiceName,
              speed: character.speechRate,
            }),
          }
        );
        setLastVoiceEngine(
          res.engineUsed === 'vieneu'
            ? `VieNeu-TTS (${res.voiceUsed || 'vi-VN'})`
            : res.engineUsed === 'google_vi'
            ? 'Tiếng Việt trực tuyến (vi-VN)'
            : `AI Tiếng Việt (${res.voiceUsed || character.geminiVoiceName})`
        );
        const audio = new Audio(`data:${res.mimeType};base64,${res.audioBase64}`);
        audioElRef.current = audio;
        audio.onended = () => {
          setSpeaking(false);
          lipSyncRef.current = 0;
          setAnimState('Idle');
        };
        audio.onerror = () => fallbackBrowserSpeech(text);
        await audio.play();
        return;
      } catch {
        // Fallback seamlessly to browser Vietnamese TTS
      }
    }
    setLastVoiceEngine('Trình duyệt (vi-VN)');
    fallbackBrowserSpeech(text);
  };

  const fallbackBrowserSpeech = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setSpeaking(false);
      lipSyncRef.current = 0;
      setAnimState('Idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'vi-VN';
    const viVoice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) {
      utter.voice = viVoice;
    }
    utter.rate = character.speechRate;
    utter.pitch = character.speechPitch;
    utter.onboundary = () => {
      lipSyncRef.current = 0.35 + Math.random() * 0.6;
    };
    utter.onend = () => {
      setSpeaking(false);
      lipSyncRef.current = 0;
      setAnimState('Idle');
    };
    utter.onerror = () => {
      setSpeaking(false);
      lipSyncRef.current = 0;
      setAnimState('Idle');
    };
    window.speechSynthesis.speak(utter);
  };

  const handleExportGlb = () => {
    const exportTarget = activeGlbRef.current?.root || activeRigRef.current?.root;
    if (!exportTarget) return;
    setExportingGlb(true);
    const exporter = new GLTFExporter();
    exporter.parse(
      exportTarget,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          downloadBlob(blob, `${character.id}_vanhocsong10.glb`);
        }
        setExportingGlb(false);
      },
      () => {
        setExportingGlb(false);
      },
      { binary: true }
    );
  };

  const startVoiceQuestion = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg('Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói micro. Em hãy gõ câu hỏi hoặc chọn 1 trong 15 câu hỏi gợi ý.');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    rec.onstart = () => {
      setListeningMic(true);
      setAnimState('Listen');
    };
    rec.onend = () => setListeningMic(false);
    rec.onerror = () => setListeningMic(false);
    rec.onresult = (e) => {
      const spoken = e.results[0]?.[0]?.transcript || '';
      if (spoken) setQuestionInput(spoken);
    };
    rec.start();
  };

  const buildVerifiedOfflineReply = (q: string, guidedIndex?: number): CharacterDialogueResult => {
    if (guidedIndex !== undefined && character.offlineAnswers[guidedIndex]) {
      const off = character.offlineAnswers[guidedIndex];
      return {
        sgk_grounded: off.sgk,
        literary_analysis: off.analysis,
        roleplay_voice: off.roleplay,
        followup_question: off.followup,
        sgk_reference: `${character.workTitle} (${character.sgkPages})`,
        emotion: 'gesture',
        ai_used: false,
      };
    }
    const fact1 = character.groundedFacts[0] || `Nội dung bám sát ${character.workTitle} (${character.sgkPages}).`;
    const fact2 = character.groundedFacts[1] || character.personaContext;
    return {
      sgk_grounded: `Căn cứ SGK (${character.sgkPages}): ${fact1} ${fact2}`,
      literary_analysis: `Với câu hỏi "${q}", em cần bám sát các chi tiết cốt lõi trong ${character.workTitle} để phân tích rõ đặc trưng thể loại, hoàn cảnh và phẩm chất nhân vật ${character.name}.`,
      roleplay_voice: `${character.greetingLine} Hãy mở lại ${character.sgkPages} để cùng đối chiếu những chi tiết chân thực nhất về câu chuyện của ta nhé!`,
      followup_question: `Trong ${character.sgkPages}, chi tiết cụ thể nào khiến em ấn tượng nhất khi tìm hiểu về ${character.name}?`,
      sgk_reference: `${character.workTitle} (${character.sgkPages})`,
      emotion: 'think',
      ai_used: false,
    };
  };

  const handleAskCharacter = async (customQuestion?: string, guidedIdx?: number) => {
    const q = (customQuestion ?? questionInput).trim();
    if (!q) return;
    setErrorMsg('');
    setLoadingReply(true);
    setAnimState('Think');

    try {
      let reply: CharacterDialogueResult;
      let dbId: number | undefined;

      if (user) {
        try {
          const res = await apiFetch<{ id: number; reply: CharacterDialogueResult }>('/api/ai/character-chat', {
            method: 'POST',
            body: JSON.stringify({
              characterId: character.id,
              characterName: character.name,
              workTitle: character.workTitle,
              sgkPages: character.sgkPages,
              personaContext: character.personaContext,
              groundedFacts: character.groundedFacts,
              question: q,
            }),
          });
          reply = res.reply;
          dbId = res.id;
        } catch {
          // Graceful fallback to verified SGK knowledge base when GEMINI_API_KEY is absent
          reply = buildVerifiedOfflineReply(q, guidedIdx);
        }
      } else {
        reply = buildVerifiedOfflineReply(q, guidedIdx);
      }

      setDialoguesByChar((prev) => ({
        ...prev,
        [character.id]: [
          { dbId, question: q, reply, verified: false, verificationNote: '' },
          ...(prev[character.id] || []),
        ],
      }));
      setQuestionInput('');

      const emoMap: Record<CharacterDialogueResult['emotion'], CharacterAnimState> = {
        neutral: 'Talk',
        happy: 'Happy',
        sad: 'Sad',
        think: 'Think',
        gesture: 'Gesture',
        nod: 'Nod',
      };
      setAnimState(emoMap[reply.emotion] || 'Talk');
      void speakVietnamese(reply.roleplay_voice);
    } finally {
      setLoadingReply(false);
    }
  };

  const handleVerifyDialogue = async (idx: number, note: string) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    const list = dialoguesByChar[character.id] || [];
    const item = list[idx];
    if (!item) return;

    if (item.dbId) {
      await apiFetch(`/api/characters/dialogues/${item.dbId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verified: true, note }),
      }).catch(() => {});
    }

    setDialoguesByChar((prev) => {
      const updated = [...(prev[character.id] || [])];
      updated[idx] = { ...updated[idx], verified: true, verificationNote: note };
      return { ...prev, [character.id]: updated };
    });
  };

  const currentDialogues = dialoguesByChar[character.id] || [];

  return (
    <div className="space-y-5">
      {/* Permanent Mandatory AI Educational Disclaimer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C89B3C] bg-[#FFF8E7] px-4 py-3 text-xs text-[#5C3A21]">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#8C3B2B]" />
          <span>
            Nhãn bắt buộc: <strong className="text-[#16382E]">Nhân vật mô phỏng bằng AI phục vụ học tập</strong> — Không phải nhân vật lịch sử hay tác giả thực sự. Mọi câu trả lời tách rõ 3 phần và cần đối chiếu SGK.
          </span>
        </div>
        <button
          onClick={() => setShowSupporting((s) => !s)}
          className="rounded-lg border border-[#C89B3C] bg-white px-3 py-1 font-semibold text-[#16382E] hover:bg-[#F3ECE0]"
        >
          {showSupporting ? 'Ẩn tuyến nhân vật phụ' : `Xem 8 nhân vật phụ tách biệt`}
        </button>
      </div>

      {showSupporting && (
        <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
          <h3 className="font-serif text-sm font-bold text-[#16382E]">
            Nhân vật phụ & Người dẫn chuyện (Tách biệt hoàn toàn khỏi 12 nhân vật AI chính)
          </h3>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SUPPORTING_CHARACTERS.map((sc) => (
              <div key={sc.id} className="rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] p-2.5 text-xs">
                <div className="font-bold text-[#16382E]">{sc.name}</div>
                <div className="text-[11px] font-medium text-[#8C3B2B]">{sc.work}</div>
                <div className="mt-1 text-[11px] text-[#574D43]">{sc.role}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 12 Core Character Selector Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {MAIN_12_CHARACTERS.map((c) => {
          const active = c.id === character.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`rounded-xl border px-3 py-2.5 text-left transition ${
                active
                  ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1] shadow-sm'
                  : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase ${active ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}`}>
                #{c.order} • Bài {c.unitId}
              </div>
              <div className="mt-0.5 truncate font-serif text-sm font-bold">{c.name}</div>
              <div className={`truncate text-[11px] ${active ? 'text-[#DCD4BE]' : 'text-[#6B5F52]'}`}>{c.sgkPages}</div>
            </button>
          );
        })}
      </div>

      {/* Main Split: 3D Stage (5 cols) + AI RAG Dialogue Panel (7 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: 3D Character Viewport, Visual Styles, GLB Loader & 11 Animation States */}
        <div className="space-y-3 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[#C89B3C]/50 bg-[#13241E] shadow-lg">
            {!webglFailed ? (
              <div ref={mountRef} className="h-[440px] w-full" />
            ) : (
              <div className="flex h-[360px] flex-col items-center justify-center p-6 text-center text-[#FBF8F1]">
                <div className="font-serif text-2xl font-bold text-[#E5B957]">{character.name}</div>
                <p className="mt-2 text-xs text-[#DFD7C2]">{character.personaContext}</p>
              </div>
            )}

            {/* Permanent in-canvas AI disclaimer label (solid rgba, zero backdrop-blur over WebGL) */}
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-[#E5B957]/60 bg-[#13241E]/95 px-2.5 py-1 text-[11px] font-bold text-[#F5D68E]">
              Nhân vật mô phỏng bằng AI phục vụ học tập
            </div>

            {glbLoadingPct !== null && (
              <div className="absolute left-3 top-12 rounded-lg border border-[#C89B3C]/60 bg-[#10201A]/95 px-2.5 py-1 text-[11px] font-semibold text-[#F5D68E]">
                Đang tải mô hình người 3D chuẩn GLB... {glbLoadingPct}%
              </div>
            )}

            <div className="absolute right-3 top-3 flex gap-1.5">
              <button
                onClick={() => setShowSkeleton((s) => !s)}
                title="Bật/tắt khung xương chuẩn Mixamo / UniRig"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                  showSkeleton
                    ? 'border-[#38BDF8] bg-[#0C4A6E] text-white'
                    : 'border-[#C89B3C]/50 bg-[#13241E]/95 text-[#FBF8F1] hover:bg-[#1E4438]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Xương
              </button>
              <button
                onClick={handleExportGlb}
                disabled={exportingGlb || webglFailed}
                title="Xuất mô hình 3D định dạng chuẩn .glb (tương thích Blender / UniRig)"
                className="inline-flex items-center gap-1 rounded-lg border border-[#C89B3C]/50 bg-[#13241E]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#FBF8F1] hover:bg-[#1E4438] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-[#E5B957]" />
                {exportingGlb ? 'Đang xuất...' : 'Xuất .GLB'}
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 border-t border-white/15 bg-[#10201A]/95 px-3.5 py-2.5 text-xs text-[#FBF8F1]">
              <div className="min-w-0">
                <div className="truncate font-serif text-sm font-bold text-[#F5D68E]">{character.name}</div>
                <div className="truncate text-[10px] text-[#DCD4BE]">
                  {glbMetaInfo || `${character.roleTitle} • Giọng: ${character.voiceRecommendation}`}
                </div>
              </div>
              <button
                onClick={() => (speaking ? stopSpeech() : void speakVietnamese(character.greetingLine))}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3 py-1.5 text-xs font-bold text-[#13241E] hover:bg-[#D7AA49]"
              >
                {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {speaking ? 'Dừng' : 'Lời chào'}
              </button>
            </div>
          </div>

          {/* 3D Model Source, Render Style & Camera Presets Panel */}
          <div className="rounded-xl border border-[#D8CEBA] bg-white p-3.5 space-y-3">
            {/* Render Style Switcher (3dviz-pro-max / CozyClay / cpp-3d-styles) */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#16382E]">
                <span>Phong cách dựng hình 3D</span>
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'full', label: 'Toàn thân' },
                      { id: 'portrait', label: 'Chân dung' },
                      { id: 'closeup', label: 'Cận mặt' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      onClick={() => setCameraPreset(cam.id)}
                      className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        cameraPreset === cam.id ? 'bg-[#C89B3C] text-[#13241E]' : 'bg-[#F3ECE0] text-[#5C3A21]'
                      }`}
                    >
                      <Camera className="h-2.5 w-2.5" />
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'cinematic', label: 'PBR Điện ảnh' },
                    { id: 'cozyclay', label: 'CozyClay Mịn' },
                    { id: 'cel3d', label: 'Hoạt hình 3D' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setRenderStyle(st.id)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                      renderStyle === st.id
                        ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                        : 'border-[#E2D6C1] bg-[#FBF8F1] text-[#5C3A21] hover:border-[#C89B3C]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Human 3D Model Source Selector (hmthanh/3d-human-model + Tripo/UniRig/Blender GLB) */}
            <div className="border-t border-[#EFE8DA] pt-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#16382E]">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-[#C89B3C]" />
                  Nguồn mô hình người 3D (.GLB / Chuẩn Mixamo)
                </span>
                <input
                  ref={glbInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
                    const url = URL.createObjectURL(file);
                    setCustomGlbUrl(url);
                    setCustomGlbName(file.name);
                    setModelSource('glb_custom');
                  }}
                />
                <button
                  onClick={() => glbInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#C89B3C] bg-[#FFF8E7] px-2 py-0.5 text-[10px] font-bold text-[#5C3A21] hover:bg-[#F7E9C4]"
                >
                  <Upload className="h-3 w-3" />
                  Nạp tệp .GLB
                </button>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => setModelSource('literary')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                    modelSource === 'literary'
                      ? 'border-[#16382E] bg-[#16382E] text-[#FBF8F1]'
                      : 'border-[#E2D6C1] bg-[#FBF8F1] text-[#5C3A21] hover:border-[#C89B3C]'
                  }`}
                >
                  12 Nhân vật SGK
                </button>
                <button
                  onClick={() => setModelSource('glb_tham')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                    modelSource === 'glb_tham'
                      ? 'border-[#16382E] bg-[#16382E] text-[#FBF8F1]'
                      : 'border-[#E2D6C1] bg-[#FBF8F1] text-[#5C3A21] hover:border-[#C89B3C]'
                  }`}
                >
                  GLB Nữ (hmthanh)
                </button>
                <button
                  onClick={() => setModelSource('glb_thanh')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                    modelSource === 'glb_thanh'
                      ? 'border-[#16382E] bg-[#16382E] text-[#FBF8F1]'
                      : 'border-[#E2D6C1] bg-[#FBF8F1] text-[#5C3A21] hover:border-[#C89B3C]'
                  }`}
                >
                  GLB Nam (hmthanh)
                </button>
              </div>
            </div>
          </div>

          {/* 11 Animation State Controls */}
          <div className="rounded-xl border border-[#D8CEBA] bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#16382E]">11 Trạng thái cử chỉ & cảm xúc 3D</span>
              <span className="text-[11px] font-medium text-[#8C3B2B]">
                Đặc trưng: {character.specialActionLabel}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ANIM_STATES.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setAnimState(st.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    animState === st.id
                      ? 'bg-[#16382E] text-[#FBF8F1]'
                      : 'bg-[#F3ECE0] text-[#5C3A21] hover:bg-[#E7DCC7]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Verified SGK Grounded Facts Card */}
          <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#16382E]">
              <BookOpen className="h-3.5 w-3.5 text-[#C89B3C]" />
              Căn cứ học liệu SGK ({character.workTitle} – {character.sgkPages})
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[#473E35]">
              {character.groundedFacts.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: 15 Guided Questions + Live RAG Chat with 3-Part Separation */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#16382E]">
                <Sparkles className="h-4 w-4 text-[#C89B3C]" />
                Đối thoại cùng {character.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="text-[#574D43]">Động cơ giọng nói:</label>
                <select
                  value={voiceMode}
                  onChange={(e) => setVoiceMode(e.target.value as 'auto' | 'vieneu' | 'gemini' | 'browser')}
                  className="rounded-md border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-1 text-xs font-medium text-[#16382E]"
                >
                  <option value="auto">
                    VieNeu-TTS / AI Tự động {authStatus?.vieneuConfigured ? '(VieNeu sẵn sàng)' : ''}
                  </option>
                  <option value="vieneu">VieNeu-TTS (Tiếng Việt 48kHz)</option>
                  <option value="gemini">AI Tiếng Việt (Gemini)</option>
                  <option value="browser">Giọng trình duyệt (Nhẹ/Offline)</option>
                </select>
                <select
                  value={vieneuVoice}
                  onChange={(e) => setVieneuVoice(e.target.value)}
                  aria-label="Chọn giọng vùng miền VieNeu-TTS"
                  className="rounded-md border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-1 text-xs font-medium text-[#16382E]"
                >
                  <option value="auto">Giọng VieNeu: Theo nhân vật</option>
                  {(authStatus?.vieneuVoices || [
                    { id: 'Binh', label: 'Bình (Nam – Bắc)' },
                    { id: 'Tuyen', label: 'Tuyên (Nam – Bắc)' },
                    { id: 'Vinh', label: 'Vinh (Nam – Nam)' },
                    { id: 'Doan', label: 'Đoan (Nữ – Nam)' },
                    { id: 'Ly', label: 'Ly (Nữ – Bắc)' },
                    { id: 'Ngoc', label: 'Ngọc (Nữ – Bắc)' },
                    { id: 'Minh', label: 'Minh (Nam – Trung)' },
                    { id: 'Thu', label: 'Thu (Nữ – Trung)' },
                  ]).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
                {lastVoiceEngine && (
                  <span className="rounded bg-[#F2F7F4] px-2 py-0.5 text-[11px] font-semibold text-[#16382E]">
                    {lastVoiceEngine}
                  </span>
                )}
              </div>
            </div>

            {/* Question Input + Mic */}
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !loadingReply) void handleAskCharacter();
                }}
                placeholder={`Đặt câu hỏi cho ${character.name} về ${character.workTitle}...`}
                className="flex-1 rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#1E1A16] focus:border-[#16382E] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={startVoiceQuestion}
                title="Hỏi bằng giọng nói tiếng Việt"
                className={`rounded-xl border px-3 py-2.5 transition ${
                  listeningMic
                    ? 'border-[#8C3B2B] bg-[#8C3B2B] text-white'
                    : 'border-[#D8CEBA] bg-[#FBF8F1] text-[#16382E] hover:border-[#C89B3C]'
                }`}
              >
                {listeningMic ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => void handleAskCharacter()}
                disabled={loadingReply || !questionInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16382E] px-4 py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {loadingReply ? 'Đang suy nghĩ...' : 'Gửi câu hỏi'}
              </button>
            </div>
            {errorMsg && <p className="mt-2 text-xs font-medium text-[#8C3B2B]">{errorMsg}</p>}

            {/* 15 Teacher-Verified Guided Question Chips */}
            <div className="mt-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C3A21]">
                15 Câu hỏi gợi ý đã thẩm định theo SGK ({character.sgkPages}):
              </div>
              <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {character.guidedQuestions.map((gq, idx) => (
                  <button
                    key={idx}
                    disabled={loadingReply}
                    onClick={() => void handleAskCharacter(gq, idx)}
                    className="rounded-lg border border-[#E2D6C1] bg-[#FBF8F1] px-2.5 py-1.5 text-left text-xs text-[#383028] transition hover:border-[#C89B3C] hover:bg-[#FFF6E0]"
                  >
                    <span className="mr-1 font-bold text-[#8C3B2B]">{idx + 1}.</span>
                    {gq}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dialogue History — Mandatory 3-Part Separation + Verification */}
          <div className="space-y-3">
            {currentDialogues.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#C89B3C]/60 bg-[#FBF8F1] p-6 text-center">
                <p className="font-serif text-base font-bold text-[#16382E]">“{character.greetingLine}”</p>
                <p className="mt-1.5 text-xs text-[#574D43]">
                  Hãy chọn 1 trong 15 câu hỏi gợi ý bên trên hoặc đặt câu hỏi riêng của em để bắt đầu đối thoại!
                </p>
              </div>
            ) : (
              currentDialogues.map((item, idx) => (
                <DialogueCard
                  key={idx}
                  entry={item}
                  characterName={character.name}
                  onSpeak={() => void speakVietnamese(item.reply.roleplay_voice)}
                  onVerify={(note) => void handleVerifyDialogue(idx, note)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DialogueCard: React.FC<{
  entry: DialogueEntry;
  characterName: string;
  onSpeak: () => void;
  onVerify: (note: string) => void;
}> = ({ entry, characterName, onSpeak, onVerify }) => {
  const [note, setNote] = useState(entry.verificationNote || '');
  return (
    <div className="rounded-xl border border-[#D8CEBA] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2 border-b border-[#EFE8DA] pb-2.5">
        <div>
          <span className="text-[11px] font-bold uppercase text-[#8C3B2B]">Câu hỏi của học sinh</span>
          <p className="mt-0.5 text-sm font-semibold text-[#16382E]">{entry.question}</p>
        </div>
        <button
          onClick={onSpeak}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-semibold text-[#5C3A21] hover:bg-[#E7DCC7]"
        >
          <Volume2 className="h-3.5 w-3.5" /> Nghe thoại
        </button>
      </div>

      {/* Mandatory 3-Part Separation */}
      <div className="mt-3 space-y-2.5 text-xs leading-relaxed">
        <div className="rounded-lg border-l-4 border-[#16382E] bg-[#F2F7F4] p-3">
          <div className="font-bold text-[#16382E]">
            1. Nội dung có căn cứ trong SGK ({entry.reply.sgk_reference})
          </div>
          <p className="mt-1 text-[#2A332E]">{entry.reply.sgk_grounded}</p>
        </div>

        <div className="rounded-lg border-l-4 border-[#5C3A21] bg-[#FAF6EE] p-3">
          <div className="font-bold text-[#5C3A21]">2. Giải thích & Suy luận văn học</div>
          <p className="mt-1 text-[#3E3228]">{entry.reply.literary_analysis}</p>
        </div>

        <div className="rounded-lg border-l-4 border-[#C89B3C] bg-[#FFFBF0] p-3">
          <div className="font-bold text-[#8C5B12]">3. Lời thoại nhập vai sáng tạo ({characterName} – AI mô phỏng)</div>
          <p className="mt-1 italic text-[#383028]">“{entry.reply.roleplay_voice}”</p>
        </div>

        <div className="rounded-lg bg-[#F5F2EB] p-2.5 text-[#16382E]">
          <span className="font-bold">Câu hỏi gợi mở tự đọc:</span> {entry.reply.followup_question}
        </div>
      </div>

      {/* Student SGK Verification Bar */}
      <div className="mt-3 border-t border-[#EFE8DA] pt-3">
        {entry.verified ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#16382E]">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            Đã kiểm chứng bằng SGK & lưu vào Hồ sơ học tập số
            {entry.verificationNote && <span className="font-normal text-[#574D43]">— “{entry.verificationNote}”</span>}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú đối chiếu trang SGK của em (tùy chọn)..."
              className="flex-1 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-1.5 text-xs focus:border-[#16382E] focus:outline-none"
            />
            <button
              onClick={() => onVerify(note)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] hover:bg-[#214D40]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Kiểm chứng bằng SGK & Lưu hồ sơ
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
