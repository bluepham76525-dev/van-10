import * as THREE from 'three';

export type ThreeRenderStyle = 'cinematic' | 'cozyclay' | 'cel3d';

export type FabricPattern =
  | 'silk_brocade'
  | 'tho_cam_ede'
  | 'scholar_linen'
  | 'greek_meander'
  | 'cheo_floral'
  | 'armor_plate';

const textureCache = new Map<string, THREE.Texture>();

let cachedSoftwareGl: boolean | null = null;

export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export function configureRenderer(renderer: THREE.WebGLRenderer, width: number, height: number, exposure = 1.08) {
  const soft = isSoftwareWebGL();
  renderer.setSize(width, height);
  renderer.setPixelRatio(soft ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = !soft;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return soft;
}

export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  isSoftware: boolean,
  cb: () => void,
  setTimer: (id: number, isTimeout: boolean) => void
) {
  if (!isSoftware) {
    const id = requestAnimationFrame(cb);
    setTimer(id, false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        const tid = window.setTimeout(poll, 6);
        setTimer(tid, true);
      } else {
        if (sync) gl.deleteSync(sync);
        const tid = window.setTimeout(cb, 75);
        setTimer(tid, true);
      }
    };
    const tid = window.setTimeout(poll, 6);
    setTimer(tid, true);
  } else {
    const tid = window.setTimeout(cb, 85);
    setTimer(tid, true);
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor = true,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function getToonGradientTexture(): THREE.DataTexture {
  const key = 'toon_gradient_4step';
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.DataTexture;
  const colors = new Uint8Array([58, 128, 198, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow_radial';
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(10, 14, 12, 0.56)');
  grad.addColorStop(0.55, 'rgba(10, 14, 12, 0.24)');
  grad.addColorStop(1, 'rgba(10, 14, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function createContactShadowMesh(radius = 0.72, yOffset = 0.008): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = yOffset;
  mesh.renderOrder = 1;
  return mesh;
}

export function getFabricTexture(pattern: FabricPattern, baseHex: string, trimHex: string, accentHex: string): THREE.CanvasTexture {
  const key = `fabric_${pattern}_${baseHex}_${trimHex}_${accentHex}`;
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven textile micro-grain
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 512; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? '#FFFFFF' : '#000000';
    ctx.fillRect(0, i, 512, 1);
    ctx.fillRect(i, 0, 1, 512);
  }
  ctx.globalAlpha = 1;

  if (pattern === 'tho_cam_ede') {
    // Authentic Ê-đê thổ cẩm horizontal woven bands + geometric crimson/gold diamonds
    const bands = [64, 192, 320, 448];
    bands.forEach((y) => {
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, y - 22, 512, 44);
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, y - 26, 512, 5);
      ctx.fillRect(0, y + 21, 512, 5);
      ctx.fillStyle = '#F7F1E3';
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y - 14);
        ctx.lineTo(x + 28, y);
        ctx.lineTo(x + 16, y + 14);
        ctx.lineTo(x + 4, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = baseHex;
        ctx.beginPath();
        ctx.moveTo(x + 16, y - 7);
        ctx.lineTo(x + 22, y);
        ctx.lineTo(x + 16, y + 7);
        ctx.lineTo(x + 10, y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F7F1E3';
      }
    });
  } else if (pattern === 'silk_brocade') {
    // Vietnamese imperial cloud & stylized lotus medallions
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.36;
    for (let gy = 48; gy < 512; gy += 96) {
      for (let gx = (gy % 192 === 48 ? 48 : 96); gx < 512; gx += 96) {
        ctx.beginPath();
        ctx.arc(gx, gy, 24, 0, Math.PI * 2);
        ctx.stroke();
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(gx + Math.cos(a) * 14, gy + Math.sin(a) * 14, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    // Lower embroidered hem band
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 466, 512, 12);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 482, 512, 18);
  } else if (pattern === 'greek_meander') {
    // Classical Trojan / Greek meander key border & drapery pleats
    ctx.globalAlpha = 0.2;
    for (let x = 0; x < 512; x += 28) {
      const grad = ctx.createLinearGradient(x, 0, x + 28, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0.28)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 28, 512);
    }
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 438, 512, 52);
    for (let x = 10; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 478);
      ctx.lineTo(x, 450);
      ctx.lineTo(x + 30, 450);
      ctx.lineTo(x + 30, 470);
      ctx.lineTo(x + 14, 470);
      ctx.lineTo(x + 14, 460);
      ctx.stroke();
    }
  } else if (pattern === 'cheo_floral') {
    // Traditional northern Vietnamese floral silk damask
    ctx.globalAlpha = 0.34;
    for (let y = 40; y < 512; y += 84) {
      for (let x = (y % 168 === 40 ? 40 : 82); x < 512; x += 84) {
        ctx.fillStyle = accentHex;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = trimHex;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 472, 512, 16);
  } else if (pattern === 'armor_plate') {
    // Hammered mythic bronze scale armor texture
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.45;
    for (let row = 0; row < 16; row++) {
      const y = row * 34;
      const offset = (row % 2) * 20;
      for (let x = -20; x < 540; x += 40) {
        ctx.beginPath();
        ctx.arc(x + offset, y, 20, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else {
    // Scholar linen with subtle calligraphic wash bands
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#000000';
      ctx.fillRect(0, i * 8, 512, 2);
    }
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 476, 512, 12);
  }

  const tex = finalizeTexture(canvas, true, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getWoodTexture(baseHex = '#4E311D', grainHex = '#2B180B', repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const key = `wood_${baseHex}_${grainHex}_${repeatX}_${repeatY}`;
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 95; i++) {
    const y = (i / 95) * 512;
    ctx.strokeStyle = i % 3 === 0 ? grainHex : 'rgba(255,220,175,0.08)';
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.6) * 5);
    }
    ctx.stroke();
  }
  const tex = finalizeTexture(canvas, true, repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getStoneTexture(baseHex = '#4A4640', mortarHex = '#2A2724', repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const key = `stone_${baseHex}_${mortarHex}_${repeatX}_${repeatY}`;
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = ((r * 7 + c * 13) % 5) * 6 - 12;
      ctx.fillStyle = baseHex;
      ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
      ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }
  const tex = finalizeTexture(canvas, true, repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getParchmentCalligraphyTexture(): THREE.CanvasTexture {
  const key = 'parchment_calligraphy_v2';
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 340);
  grad.addColorStop(0, '#FDF7E7');
  grad.addColorStop(1, '#EADBC0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle decorative border
  ctx.strokeStyle = 'rgba(139, 90, 43, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 32, 448, 448);

  // Stylized brush calligraphy columns
  ctx.strokeStyle = '#1E1A16';
  ctx.lineCap = 'round';
  const cols = [96, 172, 252, 332, 410];
  cols.forEach((cx, ci) => {
    for (let s = 0; s < 5; s++) {
      const y = 92 + s * 66;
      ctx.lineWidth = 6 + ((ci + s) % 3) * 2;
      ctx.beginPath();
      ctx.moveTo(cx - 18, y);
      ctx.quadraticCurveTo(cx + 4, y - 10, cx + 22, y + 6);
      ctx.moveTo(cx, y - 12);
      ctx.quadraticCurveTo(cx - 8, y + 18, cx + 10, y + 32);
      ctx.stroke();
    }
  });

  // Red vermilion scholar seal
  ctx.fillStyle = '#A8261E';
  ctx.fillRect(58, 396, 48, 48);
  ctx.strokeStyle = '#FDF7E7';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(64, 402, 36, 36);
  ctx.beginPath();
  ctx.moveTo(82, 406);
  ctx.lineTo(82, 434);
  ctx.moveTo(68, 420);
  ctx.lineTo(96, 420);
  ctx.stroke();

  const tex = finalizeTexture(canvas, true, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getBronzeGongTexture(): THREE.CanvasTexture {
  const key = 'bronze_gong_radial';
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#E3B958');
  grad.addColorStop(0.32, '#B6852B');
  grad.addColorStop(0.75, '#7A541C');
  grad.addColorStop(1, '#4C3311');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric hammered bronze rings + Đông Sơn / Tây Nguyên sun rays
  ctx.strokeStyle = 'rgba(255, 232, 163, 0.36)';
  for (let r = 46; r <= 236; r += 26) {
    ctx.lineWidth = r % 52 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 72, 256 + Math.sin(a) * 72);
    ctx.lineTo(256 + Math.cos(a) * 172, 256 + Math.sin(a) * 172);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas, true, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getClayBumpTexture(): THREE.CanvasTexture {
  const key = 'cozyclay_bump_micro';
  const existing = textureCache.get(key);
  if (existing) return existing as THREE.CanvasTexture;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const v = 112 + ((i * 29) % 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeTexture(canvas, false, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export interface StyledMaterialOpts {
  color: string;
  map?: THREE.Texture | null;
  roughness?: number;
  metalness?: number;
  sheen?: number;
  sheenColor?: string;
  clearcoat?: number;
  emissive?: string;
  emissiveIntensity?: number;
  side?: THREE.Side;
}

/**
 * Factory supporting 3 render aesthetics:
 * - cinematic (3dviz-pro-max PBR physical sheen/metal/clearcoat)
 * - cozyclay (HaD0Yun/CozyClay warm tactile matte clay + subtle ceramic bump)
 * - cel3d (petergpt/cpp-3d-styles crisp 4-band stylized cel-shaded animation look)
 */
export function createStyledMaterial(style: ThreeRenderStyle, opts: StyledMaterialOpts): THREE.Material {
  if (style === 'cel3d') {
    return new THREE.MeshToonMaterial({
      color: opts.color,
      map: opts.map || undefined,
      gradientMap: getToonGradientTexture(),
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
      emissiveIntensity: opts.emissiveIntensity || 0,
      side: opts.side ?? THREE.FrontSide,
    });
  }

  if (style === 'cozyclay') {
    const isMetal = (opts.metalness ?? 0) > 0.5;
    return new THREE.MeshPhysicalMaterial({
      color: opts.color,
      map: opts.map || undefined,
      bumpMap: getClayBumpTexture(),
      bumpScale: isMetal ? 0.004 : 0.012,
      roughness: isMetal ? 0.42 : Math.max(0.72, opts.roughness ?? 0.78),
      metalness: isMetal ? 0.48 : 0.02,
      clearcoat: isMetal ? 0.35 : 0.08,
      clearcoatRoughness: 0.62,
      sheen: isMetal ? 0 : 0.25,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(opts.sheenColor || '#FFF3DF'),
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
      emissiveIntensity: opts.emissiveIntensity || 0,
      side: opts.side ?? THREE.FrontSide,
    });
  }

  // Default: 'cinematic' high-craft PBR
  return new THREE.MeshPhysicalMaterial({
    color: opts.color,
    map: opts.map || undefined,
    roughness: opts.roughness ?? 0.56,
    metalness: opts.metalness ?? 0.06,
    sheen: opts.sheen ?? 0,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(opts.sheenColor || '#FFE8C2'),
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: 0.28,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
    emissiveIntensity: opts.emissiveIntensity || 0,
    side: opts.side ?? THREE.FrontSide,
  });
}
