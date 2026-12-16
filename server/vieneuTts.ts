import { normalizeVietnameseForTts, synthesizeVietnameseTts } from './gemini.ts';

export interface VieNeuVoicePreset {
  id: string;
  label: string;
  region: 'Bắc' | 'Trung' | 'Nam';
  gender: 'male' | 'female';
  description: string;
}

/**
 * Curated Vietnamese preset voices from pnnbao97/VieNeu-TTS (v3 Turbo / v4 Cloud API)
 * Compatible with OpenAI-style POST /v1/audio/speech on https://api.vieneu.io/api/v1
 * or self-hosted VieNeu-TTS Docker server (VIENEU_TTS_URL).
 */
export const VIENEU_VOICE_PRESETS: VieNeuVoicePreset[] = [
  { id: 'Binh', label: 'Bình (Nam – Miền Bắc)', region: 'Bắc', gender: 'male', description: 'Trầm ấm, chuẩn mực, hợp nhân vật nho sĩ & sử thi' },
  { id: 'Tuyen', label: 'Tuyên (Nam – Miền Bắc)', region: 'Bắc', gender: 'male', description: 'Dứt khoát, hùng tráng, hợp anh hùng & đối thoại' },
  { id: 'Vinh', label: 'Vinh (Nam – Miền Nam)', region: 'Nam', gender: 'male', description: 'Ấm áp, gần gũi, dễ nghe khi giảng bài' },
  { id: 'Doan', label: 'Đoan (Nữ – Miền Nam)', region: 'Nam', gender: 'female', description: 'Dịu dàng, truyền cảm, hợp thơ & lời dẫn thư viện' },
  { id: 'Ly', label: 'Ly (Nữ – Miền Bắc)', region: 'Bắc', gender: 'female', description: 'Trong trẻo, sắc sảo, hợp nhân vật Chèo & cổ điển' },
  { id: 'Ngoc', label: 'Ngọc (Nữ – Miền Bắc)', region: 'Bắc', gender: 'female', description: 'Mềm mại, giàu cảm xúc, hợp đọc diễn cảm' },
  { id: 'Minh', label: 'Minh (Nam – Miền Trung)', region: 'Trung', gender: 'male', description: 'Đậm chất miền Trung, sâu lắng' },
  { id: 'Thu', label: 'Thu (Nữ – Miền Trung)', region: 'Trung', gender: 'female', description: 'Nhẹ nhàng, trang trọng' },
];

const ALLOWED_VIENEU_VOICES = new Set(VIENEU_VOICE_PRESETS.map((v) => v.id));

const CHARACTER_TO_VIENEU_VOICE: Record<string, string> = {
  'than-tru-troi': 'Tuyen',
  'ngo-tu-van': 'Binh',
  'diem-vuong': 'Tuyen',
  'huan-cao': 'Binh',
  'vien-quan-nguc': 'Vinh',
  'thay-tho-lai': 'Minh',
  'hec-to': 'Tuyen',
  'ang-dro-mac': 'Ngoc',
  'dam-san': 'Tuyen',
  'nu-than-mat-troi': 'Doan',
  'xuy-van': 'Ly',
  'tri-huyen': 'Vinh',
  'guide-librarian': 'Doan',
};

export function isVieNeuConfigured(): boolean {
  const apiKey = process.env.VIENEU_API_KEY?.trim();
  const customUrl = process.env.VIENEU_TTS_URL?.trim();
  const hasKey = Boolean(apiKey && apiKey !== 'MY_VIENEU_API_KEY');
  const hasSelfHostedUrl = Boolean(customUrl && customUrl !== 'https://api.vieneu.io/api/v1');
  return hasKey || hasSelfHostedUrl;
}

export function resolveVieNeuVoice(requestedVoice?: string, characterId?: string): string {
  if (requestedVoice && ALLOWED_VIENEU_VOICES.has(requestedVoice)) {
    return requestedVoice;
  }
  if (characterId && CHARACTER_TO_VIENEU_VOICE[characterId]) {
    return CHARACTER_TO_VIENEU_VOICE[characterId];
  }
  return 'Doan';
}

function getSafeVieNeuEndpoint(): string {
  const rawBase = (process.env.VIENEU_TTS_URL?.trim() || 'https://api.vieneu.io/api/v1').replace(/\/+$/, '');
  const parsed = new URL(rawBase);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Giao thức VIENEU_TTS_URL không hợp lệ.');
  }
  // OpenAI-compatible speech path: https://api.vieneu.io/api/v1/audio/speech or <base>/audio/speech
  return `${rawBase}/audio/speech`;
}

export async function synthesizeWithVieNeu(params: {
  text: string;
  voice?: string;
  characterId?: string;
  speed?: number;
}): Promise<{ audioBase64: string; mimeType: string; voiceUsed: string }> {
  const endpoint = getSafeVieNeuEndpoint();
  const apiKey = process.env.VIENEU_API_KEY?.trim();
  const voiceUsed = resolveVieNeuVoice(params.voice, params.characterId);
  const normalizedText = normalizeVietnameseForTts(params.text);
  const speed = Math.max(0.75, Math.min(1.35, Number(params.speed) || 1.0));
  const model = process.env.VIENEU_TTS_MODEL?.trim() || 'vieneu-tts-v3-turbo';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey && apiKey !== 'MY_VIENEU_API_KEY') {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18_000);
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        input: normalizedText,
        voice: voiceUsed,
        response_format: 'mp3',
        speed,
      }),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`VieNeu-TTS HTTP ${resp.status}: ${errText.slice(0, 140)}`);
    }

    const contentType = resp.headers.get('content-type') || 'audio/mpeg';
    const arr = await resp.arrayBuffer();
    if (!arr || arr.byteLength < 64) {
      throw new Error('VieNeu-TTS trả về tệp âm thanh rỗng.');
    }

    return {
      audioBase64: Buffer.from(arr).toString('base64'),
      mimeType: contentType.includes('wav') ? 'audio/wav' : 'audio/mpeg',
      voiceUsed,
    };
  } finally {
    clearTimeout(timer);
  }
}

function isGeminiKeyConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function splitVietnameseForChunkedTts(text: string, maxLen = 175): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned.split(/(?<=[.!?…;:\n])\s+/);
  const chunks: string[] = [];

  for (const part of rawParts) {
    if (part.length <= maxLen) {
      if (part.trim()) chunks.push(part.trim());
      continue;
    }
    const words = part.split(' ');
    let current = '';
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (candidate.length <= maxLen) {
        current = candidate;
      } else {
        if (current) chunks.push(current);
        current = w.slice(0, maxLen);
      }
    }
    if (current) chunks.push(current);
  }
  return chunks.slice(0, 6);
}

/**
 * Zero-API-key Vietnamese MP3 TTS fallback so external deployments (e.g. Render)
 * immediately speak natural Vietnamese even before GEMINI_API_KEY or VIENEU_API_KEY is configured.
 */
async function synthesizeWithFreeVietnameseTts(
  text: string
): Promise<{ audioBase64: string; mimeType: string; voiceUsed: string }> {
  const normalized = normalizeVietnameseForTts(text);
  const chunks = splitVietnameseForChunkedTts(normalized, 175);
  if (chunks.length === 0) {
    throw new Error('Nội dung đọc trống.');
  }

  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const resp = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
        signal: controller.signal,
      });
      if (!resp.ok) {
        throw new Error(`Free Vietnamese TTS HTTP ${resp.status}`);
      }
      const arr = await resp.arrayBuffer();
      if (arr.byteLength > 64) {
        buffers.push(Buffer.from(arr));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  if (buffers.length === 0) {
    throw new Error('Không tạo được dữ liệu âm thanh tiếng Việt.');
  }

  return {
    audioBase64: Buffer.concat(buffers).toString('base64'),
    mimeType: 'audio/mpeg',
    voiceUsed: 'Tiếng Việt trực tuyến (vi-VN)',
  };
}

export async function synthesizeUnifiedVietnameseSpeech(params: {
  text: string;
  engine?: 'auto' | 'vieneu' | 'gemini';
  vieneuVoice?: string;
  characterId?: string;
  voiceStyle?: string;
  voiceName?: string;
  speed?: number;
}): Promise<{
  audioBase64: string;
  mimeType: string;
  engineUsed: 'vieneu' | 'gemini' | 'google_vi';
  voiceUsed: string;
}> {
  const mode = params.engine || 'auto';

  // 1. Try VieNeu-TTS when requested or configured in auto mode
  if ((mode === 'vieneu' || mode === 'auto') && isVieNeuConfigured()) {
    try {
      const res = await synthesizeWithVieNeu({
        text: params.text,
        voice: params.vieneuVoice,
        characterId: params.characterId,
        speed: params.speed,
      });
      return { ...res, engineUsed: 'vieneu' };
    } catch (err) {
      if (mode === 'vieneu') {
        throw err;
      }
      // In 'auto' mode, gracefully cascade to Gemini / zero-key Vietnamese TTS
    }
  }

  // 2. Try Gemini Vietnamese AI TTS when GEMINI_API_KEY is configured
  if (isGeminiKeyConfigured()) {
    try {
      const audioBase64 = await synthesizeVietnameseTts(
        params.text,
        params.voiceStyle || 'Clear, expressive Vietnamese literary narrator',
        params.voiceName || 'Kore'
      );
      return {
        audioBase64,
        mimeType: 'audio/wav',
        engineUsed: 'gemini',
        voiceUsed: params.voiceName || 'Kore',
      };
    } catch (err) {
      if (mode === 'gemini') {
        throw err;
      }
      // In 'auto' mode, cascade to zero-key Vietnamese MP3 TTS
    }
  }

  // 3. Guaranteed zero-key Vietnamese MP3 TTS fallback (works out-of-the-box on Render)
  const fallback = await synthesizeWithFreeVietnameseTts(params.text);
  return {
    ...fallback,
    engineUsed: 'google_vi',
  };
}
