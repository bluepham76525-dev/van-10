import JSZip from 'jszip';

export interface AuthUser {
  id: number;
  student_code: string;
  full_name: string;
  class_name: string;
  role: 'student' | 'teacher';
  status: 'pending' | 'active' | 'locked';
  pledge_accepted: number;
}

export interface VieNeuVoicePreset {
  id: string;
  label: string;
  region: 'Bắc' | 'Trung' | 'Nam';
  gender: 'male' | 'female';
  description: string;
}

export interface AuthStatus {
  adminNeedsSetup: boolean;
  aiConfigured: boolean;
  vieneuConfigured?: boolean;
  vieneuVoices?: VieNeuVoicePreset[];
  classSummary: Array<{ class_name: string; total: number; active: number }>;
}

export interface CharacterDialogueResult {
  sgk_grounded: string;
  literary_analysis: string;
  roleplay_voice: string;
  followup_question: string;
  sgk_reference: string;
  emotion: 'neutral' | 'happy' | 'sad' | 'think' | 'gesture' | 'nod';
  ai_used: boolean;
}

export interface FourDimFeedback {
  dim1_content: {
    summary: string;
    strengths: string[];
    suggestions: Array<{ id: string; issue: string; hint: string }>;
  };
  dim2_style: {
    summary: string;
    suggestions: Array<{ id: string; issue: string; hint: string }>;
  };
  dim3_language: {
    summary: string;
    han_viet_count: number;
    word_order_count: number;
    coherence_count: number;
    citation_count: number;
    suggestions: Array<{ id: string; category: string; issue: string; hint: string }>;
  };
  dim4_expansion: {
    summary: string;
    reflection_questions: string[];
  };
  reference_band: string;
  disclaimer: string;
}

// Session token held strictly in memory (never localStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiFetch<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `Lỗi máy chủ (${res.status})` };
  }
  if (!res.ok) {
    const errObj = data as { error?: string };
    throw new Error(errObj?.error || `Yêu cầu thất bại (${res.status})`);
  }
  return data as T;
}

/** Compress uploaded photo to clean JPEG data URL within server limit */
export function compressImageToDataUrl(file: File, maxDimension = 1400, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lí ảnh.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvString(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(r.map(escapeCsvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportCsvFile(filename: string, headers: string[], rows: Array<Array<unknown>>): void {
  const csv = buildCsvString(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}

/** Print report via hidden iframe (compliant with iframe sandbox — no window.open) */
export function printHtmlReport(title: string, bodyHtml: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${title.replace(/</g, '&lt;')}</title>
  <style>
    body { font-family: 'Times New Roman', serif; color: #1b1917; padding: 28px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 6px; color: #16382E; }
    h2 { font-size: 15px; margin: 18px 0 8px; color: #5C3A21; border-bottom: 1px solid #d4c4a8; padding-bottom: 4px; }
    p, li { font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 12px; }
    th, td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
    th { background: #f2ece0; }
    .meta { font-size: 12px; color: #555; margin-bottom: 14px; }
    .badge { display: inline-block; padding: 2px 6px; border: 1px solid #5C3A21; font-size: 11px; font-weight: bold; }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1500);
  }, 350);
}

export async function exportZipBundle(
  filename: string,
  entries: Array<{ name: string; content: string | Blob }>
): Promise<void> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, filename);
}
