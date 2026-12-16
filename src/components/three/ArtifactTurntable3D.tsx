import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw } from 'lucide-react';
import type { DakLakTopic } from '../../data/curriculum.ts';
import {
  configureRenderer,
  createContactShadowMesh,
  createStyledMaterial,
  getBronzeGongTexture,
  getFabricTexture,
  getWoodTexture,
  scheduleNextFrame,
  type ThreeRenderStyle,
} from './proceduralTextures.ts';

interface ArtifactTurntable3DProps {
  artifactModel: DakLakTopic['artifactModel'];
  artifactName: string;
}

export const ArtifactTurntable3D: React.FC<ArtifactTurntable3DProps> = ({ artifactModel, artifactName }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [style, setStyle] = useState<ThreeRenderStyle>('cinematic');

  useEffect(() => {
    if (fallback) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    const w = container.clientWidth || 420;
    const h = container.clientHeight || 300;
    const isSoft = configureRenderer(renderer, w, h, 1.08);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#182B24');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 50);
    camera.position.set(3.1, 2.15, 3.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoft;
    controls.target.set(0, 0.85, 0);
    controls.autoRotate = !isSoft;
    controls.autoRotateSpeed = 1.4;

    const hemi = new THREE.HemisphereLight('#FFF5E0', '#182822', 1.1);
    const dir = new THREE.DirectionalLight('#FFE0A6', 1.65);
    dir.position.set(4, 6, 4);
    const rim = new THREE.DirectionalLight('#E5B957', 0.75);
    rim.position.set(-4, 3.5, -3);
    scene.add(hemi, dir, rim);

    const woodTex = getWoodTexture('#5A3820', '#2D190C', 2, 2);
    const gongTex = getBronzeGongTexture();
    const thoCamTex = getFabricTexture('tho_cam_ede', '#1A1F2E', '#D4A847', '#9B2429');

    // Museum turntable plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.72, 0.25, 40),
      createStyledMaterial(style, { color: '#FFFFFF', map: woodTex, roughness: 0.52, clearcoat: 0.25 })
    );
    plinth.position.y = 0.125;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.54, 0.03, 10, 44),
      createStyledMaterial(style, { color: '#D4A847', roughness: 0.22, metalness: 0.88, clearcoat: 0.3 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    scene.add(plinth, ring);

    const group = new THREE.Group();
    group.position.y = 0.26;
    group.add(createContactShadowMesh(1.25, 0.008));
    scene.add(group);

    const woodMat = createStyledMaterial(style, { color: '#FFFFFF', map: woodTex, roughness: 0.72 });
    const bronzeMat = createStyledMaterial(style, { color: '#FFFFFF', map: gongTex, roughness: 0.24, metalness: 0.88 });
    const goldMat = createStyledMaterial(style, { color: '#D4A847', roughness: 0.26, metalness: 0.86 });
    const redMat = createStyledMaterial(style, { color: '#8E262B', roughness: 0.36, clearcoat: 0.45 });
    const creamMat = createStyledMaterial(style, { color: '#F7EFE0', roughness: 0.62 });
    const thoCamMat = createStyledMaterial(style, { color: '#FFFFFF', map: thoCamTex, roughness: 0.82, sheen: 0.5 });

    if (artifactModel === 'nha_dai') {
      // Sculpted Ê-đê Longhouse on stilts with carved stairs & thatch eaves
      for (let x = -1.1; x <= 1.1; x += 0.55) {
        [-0.45, 0.45].forEach((z) => {
          const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.5, 10), woodMat);
          stilt.position.set(x, 0.25, z);
          group.add(stilt);
        });
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.09, 1.15), woodMat);
      deck.position.y = 0.52;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.56, 0.92),
        createStyledMaterial(style, { color: '#7D5434', roughness: 0.85 })
      );
      body.position.y = 0.83;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.58, 0.88, 4),
        createStyledMaterial(style, { color: '#9D7B4D', roughness: 0.92 })
      );
      roof.scale.set(1.28, 1, 0.62);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.5;
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.25, 8), woodMat);
      ridge.rotation.z = Math.PI / 2;
      ridge.position.y = 1.92;
      const stairs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.07), woodMat);
      stairs.position.set(0, 0.3, 0.76);
      stairs.rotation.x = -0.65;
      group.add(deck, body, roof, ridge, stairs);
    } else if (artifactModel === 'chieng_dong') {
      // Embossed Central Highlands Bronze Gong & Hanging Frame + Striker
      const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 1.7, 12), woodMat);
      standL.position.set(-0.95, 0.85, 0);
      const standR = standL.clone();
      standR.position.x = 0.95;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.25, 12), woodMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 1.65;
      const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 36), bronzeMat);
      gong.rotation.x = Math.PI / 2;
      gong.position.y = 0.95;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 16), goldMat);
      boss.scale.set(1, 1, 0.62);
      boss.position.set(0, 0.95, 0.08);
      const cordL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6), redMat);
      cordL.position.set(-0.34, 1.45, 0);
      const cordR = cordL.clone();
      cordR.position.x = 0.34;
      group.add(standL, standR, bar, gong, boss, cordL, cordR);
    } else if (artifactModel === 'tho_cam') {
      // Authentic Ê-đê Thổ Cẩm Loom Frame & Procedural Woven Tapestry
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.38, 0.08), woodMat);
      frame.position.y = 0.92;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.18, 0.11), thoCamMat);
      cloth.position.y = 0.92;
      const rollerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 12), woodMat);
      rollerTop.rotation.z = Math.PI / 2;
      rollerTop.position.y = 1.56;
      const rollerBot = rollerTop.clone();
      rollerBot.position.y = 0.28;
      group.add(frame, cloth, rollerTop, rollerBot);
    } else if (artifactModel === 'quat_cheo') {
      // Pleated Bamboo-Ribbed Chèo Folding Fan on Sedge Mat
      const fanBody = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.08, 0.045, 28, 1, false, -1.1, 2.2), creamMat);
      fanBody.rotation.x = Math.PI / 2;
      fanBody.position.set(0, 0.32, 0);
      const border = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.03, 10, 32, 2.2), redMat);
      border.rotation.z = -1.1;
      border.position.set(0, 0.32, 0);
      for (let i = -3; i <= 3; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.0, 0.055), woodMat);
        rib.geometry.translate(0, 0.5, 0);
        rib.position.set(0, 0.32, 0);
        rib.rotation.z = i * 0.32;
        group.add(rib);
      }
      const mat = new THREE.Mesh(
        new THREE.BoxGeometry(1.82, 0.04, 1.2),
        createStyledMaterial(style, { color: '#E3CFA0', roughness: 0.8 })
      );
      mat.position.y = 0.02;
      group.add(mat, fanBody, border);
    } else if (artifactModel === 'trong_tuong') {
      // Red Lacquered Tuồng Festival Drum with Brass Tacks & Wooden Stand
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.45, 0.62), woodMat);
      stand.position.y = 0.22;
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.95, 32), redMat);
      shell.rotation.z = Math.PI / 2;
      shell.position.y = 0.92;
      const faceL = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.98, 32), creamMat);
      faceL.rotation.z = Math.PI / 2;
      faceL.position.y = 0.92;
      const brassBand = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 32), goldMat);
      brassBand.rotation.y = Math.PI / 2;
      brassBand.position.y = 0.92;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 12), woodMat);
      stick.position.set(0.6, 1.35, 0.3);
      stick.rotation.z = 0.55;
      group.add(stand, shell, faceL, brassBand, stick);
    } else {
      // Multi-Tier Water Puppet Pavilion (Nhà thủy đình) + Sculpted Chú Tễu
      const pond = new THREE.Mesh(
        new THREE.CylinderGeometry(1.42, 1.42, 0.06, 36),
        createStyledMaterial(style, { color: '#1F7A77', roughness: 0.14, metalness: 0.25, clearcoat: 0.8 })
      );
      pond.position.y = 0.03;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.95), redMat);
      base.position.set(0, 0.4, -0.2);
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.42, 4), redMat);
      roof1.rotation.y = Math.PI / 4;
      roof1.position.set(0, 0.96, -0.2);
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.35, 4), goldMat);
      roof2.rotation.y = Math.PI / 4;
      roof2.position.set(0, 1.32, -0.2);
      const puppetBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.12, 6, 12), redMat);
      puppetBody.position.set(0, 0.18, 0.65);
      const puppetHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), creamMat);
      puppetHead.position.set(0, 0.36, 0.65);
      group.add(pond, base, roof1, roof2, puppetBody, puppetHead);
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rw = Math.max(240, entry.contentRect.width);
        const rh = Math.max(220, entry.contentRect.height);
        camera.aspect = rw / rh;
        camera.updateProjectionMatrix();
        renderer.setSize(rw, rh);
      }
    });
    ro.observe(container);

    let timerId = 0;
    let isTimeout = false;
    let disposed = false;
    const animate = () => {
      if (disposed) return;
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
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [artifactModel, fallback, style]);

  if (fallback) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-xl border border-[#D8CEBA] bg-[#16382E] p-6 text-center text-[#FBF8F1]">
        <div>
          <p className="font-serif text-lg font-bold">{artifactName}</p>
          <p className="mt-1 text-xs text-[#DFD7C2]">Chế độ hiển thị 2D nhẹ cho thiết bị không bật WebGL.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#C89B3C]/45 bg-[#182B24]">
      <div ref={mountRef} className="h-[290px] w-full" />
      <div className="absolute right-2.5 top-2.5 flex gap-1">
        {(
          [
            { id: 'cinematic', label: 'PBR' },
            { id: 'cozyclay', label: 'Clay' },
            { id: 'cel3d', label: 'Cel' },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            onClick={() => setStyle(s.id)}
            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
              style === s.id ? 'bg-[#C89B3C] text-[#13241E]' : 'bg-[#13241E]/90 text-[#FBF8F1]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-[#F5D68E]">
        <span className="rounded bg-[#13241E]/90 px-2.5 py-1 font-semibold">{artifactName}</span>
        <span className="inline-flex items-center gap-1 rounded bg-[#13241E]/90 px-2 py-1 text-[#FBF8F1]">
          <RotateCw className="h-3 w-3" /> Kéo xoay 360°
        </span>
      </div>
    </div>
  );
};
