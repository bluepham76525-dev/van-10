import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { issueToken, requireAuth, requireTeacher, type AuthUser, type AuthedRequest } from './server/auth.ts';
import { executeSql, hashPassword, initDatabase, queryAll, queryOne, verifyPassword } from './server/db.ts';
import {
  generateCharacterReply,
  generateFourDimFeedback,
  generateSpeechClarityFeedback,
  ocrVietnameseHandwriting,
} from './server/gemini.ts';
import {
  isVieNeuConfigured,
  synthesizeUnifiedVietnameseSpeech,
  VIENEU_VOICE_PRESETS,
} from './server/vieneuTts.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_DATA_URL_LEN = 3_500_000; // ~2.5MB base64 image limit

function sanitizeImageDataUrl(val: unknown): string {
  if (typeof val !== 'string' || !val) return '';
  if (val.length > MAX_IMAGE_DATA_URL_LEN) return '';
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) return '';
  return val;
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // --- AUTH & ACCOUNT STATUS ---
  app.get('/api/auth/status', (_req, res) => {
    const admin = queryOne<{ password_hash: string | null }>(`SELECT password_hash FROM users WHERE student_code = 'admin'`);
    const stats = queryAll<{ class_name: string; total: number; active: number }>(
      `SELECT class_name, COUNT(*) as total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active
       FROM users WHERE role = 'student' GROUP BY class_name ORDER BY class_name`
    );
    res.json({
      adminNeedsSetup: !admin?.password_hash,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      vieneuConfigured: isVieNeuConfigured(),
      vieneuVoices: VIENEU_VOICE_PRESETS,
      classSummary: stats,
    });
  });

  // One-time secure first-run admin password claim (when ADMIN_PASSWORD env var is not set)
  app.post('/api/auth/setup-admin', (req, res) => {
    const { password } = req.body as { password?: string };
    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Mật khẩu quản trị phải có tối thiểu 6 kí tự.' });
      return;
    }
    const admin = queryOne<AuthUser & { password_hash: string | null }>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted, password_hash
       FROM users WHERE student_code = 'admin'`
    );
    if (!admin) {
      res.status(500).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }
    if (admin.password_hash) {
      res.status(409).json({ error: 'Tài khoản quản trị đã được thiết lập mật khẩu. Vui lòng đăng nhập.' });
      return;
    }
    executeSql(
      `UPDATE users SET password_hash = ?, status = 'active' WHERE student_code = 'admin'`,
      [hashPassword(password)]
    );
    const updated = queryOne<AuthUser>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted FROM users WHERE student_code = 'admin'`
    )!;
    const token = issueToken(updated);
    res.json({ token, user: updated });
  });

  // Activate student account (from pre-seeded 176 student IDs)
  app.post('/api/auth/activate-student', (req, res) => {
    const { studentCode, fullName, className, activationCode, password } = req.body as {
      studentCode?: string;
      fullName?: string;
      className?: string;
      activationCode?: string;
      password?: string;
    };
    const code = (studentCode || '').trim().toUpperCase();
    const cls = (className || '').trim().toUpperCase();
    const name = (fullName || '').trim();
    if (!code || !cls || !name || !password || password.length < 4) {
      res.status(400).json({ error: 'Vui lòng điền đầy đủ Mã học sinh, Lớp, Họ và tên và Mật khẩu (tối thiểu 4 kí tự).' });
      return;
    }
    const student = queryOne<AuthUser & { password_hash: string | null; activation_code: string }>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted, password_hash, activation_code
       FROM users WHERE student_code = ? AND role = 'student'`,
      [code]
    );
    if (!student) {
      res.status(404).json({ error: 'Mã học sinh không tồn tại trong danh sách 176 học sinh của 4 lớp.' });
      return;
    }
    if (student.class_name !== cls) {
      res.status(400).json({ error: `Mã ${code} thuộc lớp ${student.class_name}, không phải lớp ${cls}.` });
      return;
    }
    if (student.status === 'locked') {
      res.status(403).json({ error: 'Tài khoản học sinh này đang bị khóa. Vui lòng liên hệ giáo viên.' });
      return;
    }
    if (student.password_hash) {
      res.status(409).json({ error: 'Mã học sinh này đã được kích hoạt. Em hãy chuyển sang tab Đăng nhập.' });
      return;
    }
    const setting = queryOne<{ value: string }>(`SELECT value FROM app_settings WHERE key = 'class_activation_code'`);
    const expectedCode = (student.activation_code || setting?.value || 'NVL2026').trim().toUpperCase();
    if ((activationCode || '').trim().toUpperCase() !== expectedCode) {
      res.status(403).json({ error: 'Mã kích hoạt lớp chưa chính xác. Vui lòng hỏi giáo viên Ngữ văn (mặc định lớp: NVL2026).' });
      return;
    }
    executeSql(
      `UPDATE users SET full_name = ?, password_hash = ?, status = 'active' WHERE id = ?`,
      [name.slice(0, 80), hashPassword(password), student.id]
    );
    const updated = queryOne<AuthUser>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted FROM users WHERE id = ?`,
      [student.id]
    )!;
    res.json({ token: issueToken(updated), user: updated });
  });

  // Login (Student ID or teacher 'admin')
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body as { identifier?: string; password?: string };
    const rawId = (identifier || '').trim();
    if (!rawId || !password) {
      res.status(400).json({ error: 'Vui lòng nhập mã đăng nhập và mật khẩu.' });
      return;
    }
    const lookupCode = rawId.toLowerCase() === 'admin' ? 'admin' : rawId.toUpperCase();
    const user = queryOne<AuthUser & { password_hash: string | null }>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted, password_hash
       FROM users WHERE student_code = ?`,
      [lookupCode]
    );
    if (!user) {
      res.status(401).json({ error: 'Không tìm thấy mã tài khoản này trong hệ thống.' });
      return;
    }
    if (user.status === 'locked') {
      res.status(403).json({ error: 'Tài khoản đang bị khóa bởi giáo viên.' });
      return;
    }
    if (!user.password_hash) {
      res.status(403).json({
        error:
          user.role === 'teacher'
            ? 'Tài khoản quản trị chưa đặt mật khẩu lần đầu. Vui lòng thiết lập mật khẩu quản trị.'
            : 'Mã học sinh chưa được kích hoạt. Em hãy chọn tab "Kích hoạt mã HS" trước khi đăng nhập.',
      });
      return;
    }
    if (!verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Mật khẩu chưa chính xác.' });
      return;
    }
    const safeUser: AuthUser = {
      id: user.id,
      student_code: user.student_code,
      full_name: user.full_name,
      class_name: user.class_name,
      role: user.role,
      status: user.status,
      pledge_accepted: user.pledge_accepted,
    };
    res.json({ token: issueToken(safeUser), user: safeUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 6 kí tự.' });
      return;
    }
    const row = queryOne<{ password_hash: string | null }>(`SELECT password_hash FROM users WHERE id = ?`, [req.user!.id]);
    if (!verifyPassword(currentPassword, row?.password_hash)) {
      res.status(401).json({ error: 'Mật khẩu hiện tại không đúng.' });
      return;
    }
    executeSql(`UPDATE users SET password_hash = ? WHERE id = ?`, [hashPassword(newPassword), req.user!.id]);
    res.json({ ok: true });
  });

  // Accept 4 Không – 3 Bắt buộc pledge
  app.post('/api/auth/accept-pledge', requireAuth, (req: AuthedRequest, res) => {
    executeSql(
      `UPDATE users SET pledge_accepted = 1, pledge_accepted_at = datetime('now') WHERE id = ?`,
      [req.user!.id]
    );
    res.json({ ok: true });
  });

  // --- LESSON PROGRESS ---
  app.get('/api/lessons/progress', requireAuth, (req: AuthedRequest, res) => {
    const rows = queryAll(`SELECT * FROM lesson_progress WHERE user_id = ?`, [req.user!.id]);
    res.json({ progress: rows });
  });

  app.post('/api/lessons/progress', requireAuth, (req: AuthedRequest, res) => {
    const { unitId, workId, completed, notes } = req.body as {
      unitId: number;
      workId: string;
      completed?: boolean;
      notes?: string;
    };
    if (!unitId || !workId) {
      res.status(400).json({ error: 'Thiếu thông tin bài học.' });
      return;
    }
    executeSql(
      `INSERT INTO lesson_progress (user_id, unit_id, work_id, completed, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, work_id) DO UPDATE SET completed = excluded.completed, notes = excluded.notes, updated_at = datetime('now')`,
      [req.user!.id, Number(unitId), String(workId), completed ? 1 : 0, String(notes || '').slice(0, 2000)]
    );
    res.json({ ok: true });
  });

  // --- READING JOURNALS (NHẬT KÍ ĐỌC SÁCH) ---
  app.get('/api/journals', requireAuth, (req: AuthedRequest, res) => {
    const isTeacher = req.user!.role === 'teacher';
    const rows = isTeacher
      ? queryAll(
          `SELECT j.*, u.student_code, u.full_name, u.class_name
           FROM reading_journals j JOIN users u ON j.user_id = u.id ORDER BY j.created_at DESC LIMIT 200`
        )
      : queryAll(`SELECT * FROM reading_journals WHERE user_id = ? ORDER BY created_at DESC`, [req.user!.id]);
    res.json({ journals: rows });
  });

  app.post('/api/journals', requireAuth, (req: AuthedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    const img = sanitizeImageDataUrl(b.handwritingImage);
    if (!b.workTitle || !b.impressiveDetail || !b.personalReflection || !b.sgkPages) {
      res.status(400).json({ error: 'Vui lòng điền đầy đủ tác phẩm, chi tiết ấn tượng, cảm nhận và trang SGK.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO reading_journals
       (user_id, unit_id, work_title, read_date, impressive_detail, notable_language, personal_reflection, sgk_pages, question_1, question_2, handwriting_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        Number(b.unitId || 1),
        String(b.workTitle).slice(0, 160),
        String(b.readDate || new Date().toISOString().slice(0, 10)),
        String(b.impressiveDetail).slice(0, 1500),
        String(b.notableLanguage || '').slice(0, 1000),
        String(b.personalReflection).slice(0, 2000),
        String(b.sgkPages).slice(0, 60),
        String(b.question1 || '').slice(0, 500),
        String(b.question2 || '').slice(0, 500),
        img,
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.patch('/api/journals/:id/review', requireTeacher, (req: AuthedRequest, res) => {
    const { status, comment } = req.body as { status?: string; comment?: string };
    const validStatus = status === 'approved' || status === 'revision_needed' ? status : 'pending';
    executeSql(
      `UPDATE reading_journals SET teacher_status = ?, teacher_comment = ? WHERE id = ?`,
      [validStatus, String(comment || '').slice(0, 1000), Number(req.params.id)]
    );
    res.json({ ok: true });
  });

  // --- INFOGRAPHICS (XƯỞNG INFOGRAPHIC A3 -> SỐ) ---
  app.get('/api/infographics', requireAuth, (req: AuthedRequest, res) => {
    const rows =
      req.user!.role === 'teacher'
        ? queryAll(
            `SELECT i.*, u.student_code, u.full_name, u.class_name
             FROM infographics i JOIN users u ON i.user_id = u.id ORDER BY i.created_at DESC LIMIT 150`
          )
        : queryAll(`SELECT * FROM infographics WHERE user_id = ? ORDER BY created_at DESC`, [req.user!.id]);
    res.json({ infographics: rows });
  });

  app.post('/api/infographics', requireAuth, (req: AuthedRequest, res) => {
    const { unitId, workTitle, a3Image, digitalTitle, digitalNodes, verifiedByStudent } = req.body as {
      unitId?: number;
      workTitle?: string;
      a3Image?: string;
      digitalTitle?: string;
      digitalNodes?: unknown[];
      verifiedByStudent?: boolean;
    };
    if (!workTitle || !digitalTitle || !verifiedByStudent) {
      res.status(400).json({ error: 'Học sinh phải tự kiểm chứng nội dung infographic trước khi nộp.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO infographics (user_id, unit_id, work_title, a3_image, digital_title, digital_nodes_json, verified_by_student)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        req.user!.id,
        Number(unitId || 1),
        String(workTitle).slice(0, 150),
        sanitizeImageDataUrl(a3Image),
        String(digitalTitle).slice(0, 160),
        JSON.stringify(Array.isArray(digitalNodes) ? digitalNodes.slice(0, 12) : []),
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  // --- 3D EXPLORATIONS ---
  app.get('/api/explorations-3d', requireAuth, (req: AuthedRequest, res) => {
    const rows = queryAll(`SELECT * FROM explorations_3d WHERE user_id = ? ORDER BY completed_at DESC`, [req.user!.id]);
    res.json({ explorations: rows });
  });

  app.post('/api/explorations-3d', requireAuth, (req: AuthedRequest, res) => {
    const { sceneId, hotspotId, answerText, rolePlayed } = req.body as {
      sceneId?: string;
      hotspotId?: string;
      answerText?: string;
      rolePlayed?: string;
    };
    if (!sceneId || !hotspotId) {
      res.status(400).json({ error: 'Thiếu mã không gian hoặc điểm tương tác 3D.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO explorations_3d (user_id, scene_id, hotspot_id, answer_text, role_played) VALUES (?, ?, ?, ?, ?)`,
      [req.user!.id, String(sceneId), String(hotspotId), String(answerText || '').slice(0, 1500), String(rolePlayed || '').slice(0, 80)]
    );
    res.json({ id: result.lastInsertRowid });
  });

  // --- AI CHARACTER DIALOGUE & VIETNAMESE TTS ---
  app.get('/api/characters/dialogues', requireAuth, (req: AuthedRequest, res) => {
    const rows =
      req.user!.role === 'teacher'
        ? queryAll(
            `SELECT d.*, u.student_code, u.full_name, u.class_name
             FROM character_dialogues d JOIN users u ON d.user_id = u.id ORDER BY d.created_at DESC LIMIT 200`
          )
        : queryAll(`SELECT * FROM character_dialogues WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`, [req.user!.id]);
    res.json({ dialogues: rows });
  });

  app.post('/api/ai/character-chat', requireAuth, async (req: AuthedRequest, res) => {
    const { characterId, characterName, workTitle, sgkPages, personaContext, groundedFacts, question } = req.body as {
      characterId: string;
      characterName: string;
      workTitle: string;
      sgkPages: string;
      personaContext: string;
      groundedFacts: string[];
      question: string;
    };
    if (!characterId || !question?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi gửi tới nhân vật.' });
      return;
    }
    try {
      const reply = await generateCharacterReply({
        characterName: String(characterName || characterId),
        workTitle: String(workTitle || ''),
        sgkPages: String(sgkPages || ''),
        personaContext: String(personaContext || ''),
        groundedFacts: Array.isArray(groundedFacts) ? groundedFacts.slice(0, 12).map(String) : [],
        question: String(question).slice(0, 600),
      });
      const inserted = executeSql(
        `INSERT INTO character_dialogues (user_id, character_id, question, answer_sgk, answer_analysis, answer_roleplay, followup_question, sgk_ref)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user!.id,
          String(characterId),
          String(question).slice(0, 600),
          reply.sgk_grounded,
          reply.literary_analysis,
          reply.roleplay_voice,
          reply.followup_question,
          reply.sgk_reference || sgkPages,
        ]
      );
      res.json({ id: inserted.lastInsertRowid, reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI.';
      res.status(503).json({ error: msg });
    }
  });

  app.patch('/api/characters/dialogues/:id/verify', requireAuth, (req: AuthedRequest, res) => {
    const { verified, note } = req.body as { verified?: boolean; note?: string };
    executeSql(
      `UPDATE character_dialogues SET student_verified = ?, verification_note = ? WHERE id = ? AND user_id = ?`,
      [verified ? 1 : 0, String(note || '').slice(0, 800), Number(req.params.id), req.user!.id]
    );
    res.json({ ok: true });
  });

  // Unified Vietnamese Speech Synthesis (VieNeu-TTS + Gemini TTS automatic cascade)
  app.post('/api/ai/tts', requireAuth, async (req: AuthedRequest, res) => {
    const { text, voiceStyle, voiceName, vieneuVoice, characterId, engine, speed } = req.body as {
      text?: string;
      voiceStyle?: string;
      voiceName?: string;
      vieneuVoice?: string;
      characterId?: string;
      engine?: 'auto' | 'vieneu' | 'gemini';
      speed?: number;
    };
    if (!text?.trim()) {
      res.status(400).json({ error: 'Thiếu văn bản cần tổng hợp giọng nói.' });
      return;
    }
    const safeEngine = engine === 'vieneu' || engine === 'gemini' ? engine : 'auto';
    try {
      const result = await synthesizeUnifiedVietnameseSpeech({
        text: text.slice(0, 600),
        engine: safeEngine,
        vieneuVoice,
        characterId,
        voiceStyle: String(voiceStyle || 'Clear Vietnamese literary narrator'),
        voiceName: String(voiceName || 'Kore'),
        speed,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tổng hợp giọng nói AI tiếng Việt.';
      res.status(503).json({ error: msg });
    }
  });

  // Short Vietnamese greeting / character voice preview (capped at 280 chars with in-memory IP cooldown)
  const previewHits = new Map<string, number>();
  app.post('/api/ai/tts/preview', async (req, res) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const last = previewHits.get(ip) || 0;
    if (now - last < 1200) {
      res.status(429).json({ error: 'Vui lòng chờ giây lát trước khi nghe lại.' });
      return;
    }
    previewHits.set(ip, now);

    const { text, vieneuVoice, characterId, voiceStyle, voiceName, engine } = req.body as {
      text?: string;
      vieneuVoice?: string;
      characterId?: string;
      voiceStyle?: string;
      voiceName?: string;
      engine?: 'auto' | 'vieneu' | 'gemini';
    };
    const cleanText = String(text || '').trim().slice(0, 280);
    if (!cleanText) {
      res.status(400).json({ error: 'Thiếu văn bản.' });
      return;
    }
    const safeEngine = engine === 'vieneu' || engine === 'gemini' ? engine : 'auto';
    try {
      const result = await synthesizeUnifiedVietnameseSpeech({
        text: cleanText,
        engine: safeEngine,
        vieneuVoice,
        characterId,
        voiceStyle: String(voiceStyle || 'Warm, welcoming Vietnamese female librarian'),
        voiceName: String(voiceName || 'Kore'),
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tổng hợp giọng đọc tiếng Việt.';
      res.status(503).json({ error: msg });
    }
  });

  // --- WRITING STUDIO (XƯỞNG VIẾT SÁNG TẠO 6 BƯỚC: 4 KHÔNG – 3 BẮT BUỘC) ---
  app.get('/api/essays', requireAuth, (req: AuthedRequest, res) => {
    const rows =
      req.user!.role === 'teacher'
        ? queryAll(
            `SELECT e.*, u.student_code, u.full_name, u.class_name
             FROM essays e JOIN users u ON e.user_id = u.id ORDER BY e.updated_at DESC LIMIT 200`
          )
        : queryAll(`SELECT * FROM essays WHERE user_id = ? ORDER BY updated_at DESC`, [req.user!.id]);
    res.json({ essays: rows });
  });

  app.post('/api/essays', requireAuth, (req: AuthedRequest, res) => {
    const b = req.body as Record<string, unknown>;
    if (!b.promptTitle) {
      res.status(400).json({ error: 'Vui lòng chọn đề bài viết.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO essays (user_id, unit_id, prompt_title, outline_text, v1_image, pii_masked_confirmed, v1_handwritten_confirmed, ocr_text, ocr_verified, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        Number(b.unitId || 1),
        String(b.promptTitle).slice(0, 220),
        String(b.outlineText || '').slice(0, 3000),
        sanitizeImageDataUrl(b.v1Image),
        b.piiMaskedConfirmed ? 1 : 0,
        b.v1HandwrittenConfirmed ? 1 : 0,
        String(b.ocrText || '').slice(0, 12000),
        b.ocrVerified ? 1 : 0,
        b.ocrVerified ? 'ocr_verified' : 'draft_v1',
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.post('/api/ai/ocr', requireAuth, async (req: AuthedRequest, res) => {
    const { imageDataUrl } = req.body as { imageDataUrl?: string };
    const clean = sanitizeImageDataUrl(imageDataUrl);
    if (!clean) {
      res.status(400).json({ error: 'Ảnh bài viết tay không hợp lệ (hỗ trợ JPG/PNG/WEBP dưới 2.5MB).' });
      return;
    }
    const mimeMatch = clean.match(/^data:(image\/[a-z]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    try {
      const text = await ocrVietnameseHandwriting(clean, mimeType);
      res.json({ text });
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'Lỗi OCR chữ viết tay.' });
    }
  });

  app.post('/api/essays/:id/feedback', requireAuth, async (req: AuthedRequest, res) => {
    const essay = queryOne<{
      id: number;
      user_id: number;
      unit_id: number;
      prompt_title: string;
      ocr_text: string;
      ocr_verified: number;
      v1_handwritten_confirmed: number;
    }>(`SELECT * FROM essays WHERE id = ?`, [Number(req.params.id)]);
    if (!essay || (essay.user_id !== req.user!.id && req.user!.role !== 'teacher')) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    if (!essay.v1_handwritten_confirmed || !essay.ocr_verified || !essay.ocr_text.trim()) {
      res.status(400).json({
        error: 'Vi phạm nguyên tắc 3 Bắt buộc: Cần xác nhận bản nháp viết tay V1 và xác nhận văn bản OCR trước khi nhận phản hồi AI.',
      });
      return;
    }
    try {
      const feedback = await generateFourDimFeedback({
        unitId: essay.unit_id,
        promptTitle: essay.prompt_title,
        essayText: essay.ocr_text,
      });
      const langErrors = {
        han_viet: feedback.dim3_language.han_viet_count,
        word_order: feedback.dim3_language.word_order_count,
        coherence: feedback.dim3_language.coherence_count,
        citation: feedback.dim3_language.citation_count,
      };
      executeSql(
        `UPDATE essays SET ai_feedback_json = ?, vietnamese_errors_json = ?, updated_at = datetime('now') WHERE id = ?`,
        [JSON.stringify(feedback), JSON.stringify(langErrors), essay.id]
      );
      res.json({ feedback });
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'Không thể phân tích phản hồi 4 chiều.' });
    }
  });

  app.put('/api/essays/:id', requireAuth, (req: AuthedRequest, res) => {
    const essay = queryOne<{ id: number; user_id: number; revision_count: number }>(
      `SELECT id, user_id, revision_count FROM essays WHERE id = ?`,
      [Number(req.params.id)]
    );
    if (!essay || (essay.user_id !== req.user!.id && req.user!.role !== 'teacher')) {
      res.status(404).json({ error: 'Không tìm thấy bài viết.' });
      return;
    }
    const b = req.body as Record<string, unknown>;
    const revLog = Array.isArray(b.revisionLog) ? b.revisionLog : [];
    const nextStatus = String(b.status || 'revised_v2');

    // Enforce 3 Bắt buộc when submitting final essay
    if (nextStatus === 'submitted') {
      if (!b.v1HandwrittenConfirmed) {
        res.status(400).json({ error: 'Thiếu điều kiện Bắt buộc 1: Chưa xác nhận bản nháp V1 viết tay.' });
        return;
      }
      if (revLog.length === 0) {
        res.status(400).json({ error: 'Thiếu điều kiện Bắt buộc 2: Phải có ít nhất 1 mục trong Nhật kí tiếp nhận/phản biện góp ý AI.' });
        return;
      }
      if (!String(b.v2Text || '').trim() || String(b.v2Text || '').trim().length < 50) {
        res.status(400).json({ error: 'Thiếu điều kiện Bắt buộc 3: Bản hoàn thiện V2 do học sinh tự sửa chưa đầy đủ.' });
        return;
      }
    }

    const newRevCount = Number(essay.revision_count) + (b.incrementRevision ? 1 : 0);
    executeSql(
      `UPDATE essays
       SET outline_text = ?, ocr_text = ?, ocr_verified = ?, revision_log_json = ?, v2_text = ?,
           peer_review_text = ?, revision_count = ?, status = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        String(b.outlineText || '').slice(0, 3000),
        String(b.ocrText || '').slice(0, 12000),
        b.ocrVerified ? 1 : 0,
        JSON.stringify(revLog),
        String(b.v2Text || '').slice(0, 15000),
        String(b.peerReviewText || '').slice(0, 2000),
        newRevCount,
        nextStatus,
        essay.id,
      ]
    );
    res.json({ ok: true, revisionCount: newRevCount });
  });

  app.patch('/api/essays/:id/grade', requireTeacher, (req: AuthedRequest, res) => {
    const { rubricScores, teacherScore, teacherComment } = req.body as {
      rubricScores?: Record<string, number>;
      teacherScore?: number;
      teacherComment?: string;
    };
    executeSql(
      `UPDATE essays SET rubric_scores_json = ?, teacher_score = ?, teacher_comment = ?, status = 'graded', updated_at = datetime('now') WHERE id = ?`,
      [JSON.stringify(rubricScores || {}), Number(teacherScore ?? 0), String(teacherComment || '').slice(0, 2000), Number(req.params.id)]
    );
    res.json({ ok: true });
  });

  // --- VIETNAMESE LANGUAGE PRACTICE ---
  app.get('/api/vietnamese-practice', requireAuth, (req: AuthedRequest, res) => {
    const rows = queryAll(`SELECT * FROM vietnamese_practice WHERE user_id = ? ORDER BY completed_at DESC`, [req.user!.id]);
    res.json({ records: rows });
  });

  app.post('/api/vietnamese-practice', requireAuth, (req: AuthedRequest, res) => {
    const { category, score, maxScore, mistakes } = req.body as {
      category: string;
      score: number;
      maxScore: number;
      mistakes?: string[];
    };
    const result = executeSql(
      `INSERT INTO vietnamese_practice (user_id, category, score, max_score, mistakes_json) VALUES (?, ?, ?, ?, ?)`,
      [req.user!.id, String(category), Number(score), Number(maxScore), JSON.stringify(mistakes || [])]
    );
    res.json({ id: result.lastInsertRowid });
  });

  // --- GAMES & QUESTION BANK ---
  app.get('/api/games/scores', requireAuth, (req: AuthedRequest, res) => {
    const rows = queryAll(`SELECT * FROM game_scores WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`, [req.user!.id]);
    res.json({ scores: rows });
  });

  app.post('/api/games/scores', requireAuth, (req: AuthedRequest, res) => {
    const { unitId, gameId, gameTitle, difficulty, score, maxScore, durationSec } = req.body as {
      unitId: number;
      gameId: string;
      gameTitle: string;
      difficulty?: string;
      score: number;
      maxScore: number;
      durationSec?: number;
    };
    const result = executeSql(
      `INSERT INTO game_scores (user_id, unit_id, game_id, game_title, difficulty, score, max_score, duration_sec)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user!.id, Number(unitId), String(gameId), String(gameTitle), String(difficulty || 'standard'), Number(score), Number(maxScore), Number(durationSec || 0)]
    );
    res.json({ id: result.lastInsertRowid });
  });

  // --- LITERARY FORUM (DIỄN ĐÀN VĂN HỌC 8 HÌNH THỨC) ---
  app.get('/api/forum/topics', requireAuth, (_req, res) => {
    const topics = queryAll(`SELECT * FROM forum_topics ORDER BY created_at DESC`);
    const posts = queryAll(
      `SELECT p.*, u.student_code, u.full_name, u.class_name
       FROM forum_posts p JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC LIMIT 300`
    );
    const votes = queryAll<{ topic_id: number; phase: string; choice: string; cnt: number }>(
      `SELECT topic_id, phase, choice, COUNT(*) as cnt FROM forum_votes GROUP BY topic_id, phase, choice`
    );
    res.json({ topics, posts, votes });
  });

  app.post('/api/forum/topics', requireTeacher, (req: AuthedRequest, res) => {
    const { unitId, formatType, title, description, groupAssignment, timeLimitMin } = req.body as {
      unitId: number;
      formatType: string;
      title: string;
      description: string;
      groupAssignment?: string;
      timeLimitMin?: number;
    };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên chủ đề diễn đàn.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO forum_topics (unit_id, format_type, title, description, group_assignment, time_limit_min, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(unitId || 1),
        String(formatType || 'Tọa đàm văn học'),
        String(title).slice(0, 200),
        String(description || '').slice(0, 1500),
        String(groupAssignment || 'Cả lớp').slice(0, 120),
        Number(timeLimitMin || 15),
        req.user!.id,
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.post('/api/forum/posts', requireAuth, (req: AuthedRequest, res) => {
    const { topicId, stance, content, transcript, aiClarityFeedback, attachmentName } = req.body as {
      topicId: number;
      stance?: string;
      content: string;
      transcript?: string;
      aiClarityFeedback?: string;
      attachmentName?: string;
    };
    if (!topicId || !content?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung thảo luận hoặc bài nói.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO forum_posts (topic_id, user_id, stance, content, transcript, ai_clarity_feedback, attachment_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(topicId),
        req.user!.id,
        String(stance || 'neutral'),
        String(content).slice(0, 3000),
        String(transcript || '').slice(0, 3000),
        String(aiClarityFeedback || '').slice(0, 1500),
        String(attachmentName || '').slice(0, 120),
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.post('/api/forum/vote', requireAuth, (req: AuthedRequest, res) => {
    const { topicId, phase, choice } = req.body as { topicId: number; phase: 'pre' | 'post'; choice: 'agree' | 'disagree' | 'neutral' };
    if (!topicId || !['pre', 'post'].includes(phase) || !['agree', 'disagree', 'neutral'].includes(choice)) {
      res.status(400).json({ error: 'Lựa chọn bình chọn không hợp lệ.' });
      return;
    }
    executeSql(
      `INSERT INTO forum_votes (topic_id, user_id, phase, choice) VALUES (?, ?, ?, ?)
       ON CONFLICT(topic_id, user_id, phase) DO UPDATE SET choice = excluded.choice`,
      [Number(topicId), req.user!.id, phase, choice]
    );
    res.json({ ok: true });
  });

  app.post('/api/ai/speech-feedback', requireAuth, async (req: AuthedRequest, res) => {
    const { transcript, topicTitle } = req.body as { transcript?: string; topicTitle?: string };
    if (!transcript?.trim()) {
      res.status(400).json({ error: 'Chưa có văn bản bài nói để góp ý.' });
      return;
    }
    try {
      const feedback = await generateSpeechClarityFeedback(transcript, topicTitle || 'Bài thuyết trình Ngữ văn 10');
      res.json({ feedback });
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'Lỗi góp ý bài nói.' });
    }
  });

  // --- ĐẮK LẮK CULTURAL RESEARCH ---
  app.get('/api/daklak/research', requireAuth, (req: AuthedRequest, res) => {
    const rows =
      req.user!.role === 'teacher'
        ? queryAll(
            `SELECT r.*, u.student_code, u.full_name, u.class_name
             FROM daklak_research r JOIN users u ON r.user_id = u.id ORDER BY r.created_at DESC`
          )
        : queryAll(`SELECT * FROM daklak_research WHERE user_id = ? ORDER BY created_at DESC`, [req.user!.id]);
    res.json({ records: rows });
  });

  app.post('/api/daklak/research', requireAuth, (req: AuthedRequest, res) => {
    const { topicId, artifactStudied, verifiedSources, findings, distinctionNote } = req.body as {
      topicId: string;
      artifactStudied: string;
      verifiedSources: string;
      findings: string;
      distinctionNote: string;
    };
    if (!topicId || !verifiedSources?.trim() || !findings?.trim()) {
      res.status(400).json({ error: 'Vui lòng nêu rõ nguồn kiểm chứng và kết quả nghiên cứu.' });
      return;
    }
    const result = executeSql(
      `INSERT INTO daklak_research (user_id, topic_id, artifact_studied, verified_sources, findings, distinction_note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user!.id,
        String(topicId),
        String(artifactStudied || '').slice(0, 160),
        String(verifiedSources).slice(0, 1000),
        String(findings).slice(0, 2000),
        String(distinctionNote || '').slice(0, 1000),
      ]
    );
    res.json({ id: result.lastInsertRowid });
  });

  // --- STUDENT PORTFOLIO (HỒ SƠ HỌC TẬP SỐ) ---
  app.get('/api/portfolio', requireAuth, (req: AuthedRequest, res) => {
    const targetUserId =
      req.user!.role === 'teacher' && req.query.userId ? Number(req.query.userId) : req.user!.id;

    const student = queryOne<AuthUser>(
      `SELECT id, student_code, full_name, class_name, role, status, pledge_accepted FROM users WHERE id = ?`,
      [targetUserId]
    );
    res.json({
      student,
      progress: queryAll(`SELECT * FROM lesson_progress WHERE user_id = ?`, [targetUserId]),
      journals: queryAll(`SELECT * FROM reading_journals WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      infographics: queryAll(`SELECT * FROM infographics WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      explorations3d: queryAll(`SELECT * FROM explorations_3d WHERE user_id = ? ORDER BY completed_at DESC`, [targetUserId]),
      dialogues: queryAll(`SELECT * FROM character_dialogues WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      essays: queryAll(`SELECT * FROM essays WHERE user_id = ? ORDER BY updated_at DESC`, [targetUserId]),
      vietnamesePractice: queryAll(`SELECT * FROM vietnamese_practice WHERE user_id = ? ORDER BY completed_at DESC`, [targetUserId]),
      gameScores: queryAll(`SELECT * FROM game_scores WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      forumPosts: queryAll(`SELECT * FROM forum_posts WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      daklakResearch: queryAll(`SELECT * FROM daklak_research WHERE user_id = ? ORDER BY created_at DESC`, [targetUserId]),
      surveys: queryAll(`SELECT * FROM surveys WHERE user_id = ?`, [targetUserId]),
      paperGrades: queryAll(`SELECT * FROM paper_grades WHERE user_id = ?`, [targetUserId]),
    });
  });

  // --- PRE/POST LIKERT SURVEY (12 CÂU) ---
  app.post('/api/surveys', requireAuth, (req: AuthedRequest, res) => {
    const { phase, answers } = req.body as { phase: 'pre' | 'post'; answers: number[] };
    if (!['pre', 'post'].includes(phase) || !Array.isArray(answers) || answers.length !== 12) {
      res.status(400).json({ error: 'Phiếu khảo sát cần đủ 12 câu thang điểm 1–5.' });
      return;
    }
    const clean = answers.map((n) => Math.max(1, Math.min(5, Math.round(Number(n) || 3))));
    executeSql(
      `INSERT INTO surveys (user_id, phase, answers_json, submitted_at) VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, phase) DO UPDATE SET answers_json = excluded.answers_json, submitted_at = datetime('now')`,
      [req.user!.id, phase, JSON.stringify(clean)]
    );
    res.json({ ok: true });
  });

  // --- TEACHER DASHBOARD & 176-STUDENT ADMINISTRATION ---
  app.get('/api/teacher/overview', requireTeacher, (req: AuthedRequest, res) => {
    const classFilter = typeof req.query.className === 'string' && req.query.className !== 'ALL' ? req.query.className : null;

    const students = classFilter
      ? queryAll(
          `SELECT id, student_code, full_name, class_name, status, pledge_accepted, created_at
           FROM users WHERE role = 'student' AND class_name = ? ORDER BY student_code`,
          [classFilter]
        )
      : queryAll(
          `SELECT id, student_code, full_name, class_name, status, pledge_accepted, created_at
           FROM users WHERE role = 'student' ORDER BY student_code`
        );

    const journals = queryAll(
      `SELECT j.id, j.user_id, j.unit_id, j.work_title, j.read_date, j.sgk_pages, j.teacher_status, j.teacher_comment, j.created_at,
              u.student_code, u.full_name, u.class_name
       FROM reading_journals j JOIN users u ON j.user_id = u.id ORDER BY j.created_at DESC`
    );
    const essays = queryAll(
      `SELECT e.id, e.user_id, e.unit_id, e.prompt_title, e.revision_count, e.vietnamese_errors_json, e.teacher_score, e.teacher_comment, e.status, e.updated_at,
              e.ocr_text, e.v2_text, e.revision_log_json, e.ai_feedback_json, e.rubric_scores_json,
              u.student_code, u.full_name, u.class_name
       FROM essays e JOIN users u ON e.user_id = u.id ORDER BY e.updated_at DESC`
    );
    const dialogues = queryAll(
      `SELECT d.id, d.user_id, d.character_id, d.question, d.sgk_ref, d.student_verified, d.created_at,
              u.student_code, u.full_name, u.class_name
       FROM character_dialogues d JOIN users u ON d.user_id = u.id ORDER BY d.created_at DESC`
    );
    const gameScores = queryAll(
      `SELECT g.*, u.student_code, u.class_name FROM game_scores g JOIN users u ON g.user_id = u.id ORDER BY g.created_at DESC`
    );
    const explorations = queryAll(
      `SELECT x.*, u.student_code, u.class_name FROM explorations_3d x JOIN users u ON x.user_id = u.id`
    );
    const forumPosts = queryAll(
      `SELECT p.*, u.student_code, u.class_name FROM forum_posts p JOIN users u ON p.user_id = u.id`
    );
    const surveys = queryAll(
      `SELECT s.*, u.student_code, u.class_name FROM surveys s JOIN users u ON s.user_id = u.id`
    );
    const paperGrades = queryAll(
      `SELECT pg.*, u.student_code, u.full_name, u.class_name FROM paper_grades pg JOIN users u ON pg.user_id = u.id`
    );
    const activationSetting = queryOne<{ value: string }>(
      `SELECT value FROM app_settings WHERE key = 'class_activation_code'`
    );

    res.json({
      students,
      journals,
      essays,
      dialogues,
      gameScores,
      explorations,
      forumPosts,
      surveys,
      paperGrades,
      classActivationCode: activationSetting?.value || 'NVL2026',
    });
  });

  app.patch('/api/teacher/students/:id', requireTeacher, (req: AuthedRequest, res) => {
    const { fullName, status, resetPassword } = req.body as {
      fullName?: string;
      status?: 'pending' | 'active' | 'locked';
      resetPassword?: boolean;
    };
    const id = Number(req.params.id);
    if (fullName) {
      executeSql(`UPDATE users SET full_name = ? WHERE id = ? AND role = 'student'`, [fullName.trim().slice(0, 80), id]);
    }
    if (status && ['pending', 'active', 'locked'].includes(status)) {
      executeSql(`UPDATE users SET status = ? WHERE id = ? AND role = 'student'`, [status, id]);
    }
    if (resetPassword) {
      executeSql(`UPDATE users SET password_hash = NULL, status = 'pending' WHERE id = ? AND role = 'student'`, [id]);
    }
    res.json({ ok: true });
  });

  app.post('/api/teacher/students/import-csv', requireTeacher, (req: AuthedRequest, res) => {
    const { rows } = req.body as { rows?: Array<{ studentCode: string; fullName: string; className: string }> };
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'Danh sách học sinh nhập vào trống.' });
      return;
    }
    let updated = 0;
    for (const r of rows.slice(0, 300)) {
      const code = String(r.studentCode || '').trim().toUpperCase();
      const name = String(r.fullName || '').trim().slice(0, 80);
      const cls = String(r.className || '').trim().toUpperCase();
      if (!code || !name || !['10A8', '10A10', '10A12', '10A13'].includes(cls)) continue;
      executeSql(
        `INSERT INTO users (student_code, full_name, class_name, role, status)
         VALUES (?, ?, ?, 'student', 'pending')
         ON CONFLICT(student_code) DO UPDATE SET full_name = excluded.full_name, class_name = excluded.class_name`,
        [code, name, cls]
      );
      updated++;
    }
    res.json({ ok: true, updated });
  });

  app.post('/api/teacher/activation-code', requireTeacher, (req: AuthedRequest, res) => {
    const { code } = req.body as { code?: string };
    const clean = (code || '').trim().toUpperCase().slice(0, 24);
    if (clean.length < 4) {
      res.status(400).json({ error: 'Mã kích hoạt lớp cần tối thiểu 4 kí tự.' });
      return;
    }
    executeSql(
      `INSERT INTO app_settings (key, value) VALUES ('class_activation_code', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [clean]
    );
    executeSql(`UPDATE users SET activation_code = ? WHERE role = 'student'`, [clean]);
    res.json({ ok: true, code: clean });
  });

  app.post('/api/teacher/paper-grades', requireTeacher, (req: AuthedRequest, res) => {
    const { studentId, stage, score, note } = req.body as {
      studentId: number;
      stage: 'dau_ki' | 'giua_ki_1' | 'cuoi_ki_1';
      score: number;
      note?: string;
    };
    if (!studentId || !['dau_ki', 'giua_ki_1', 'cuoi_ki_1'].includes(stage)) {
      res.status(400).json({ error: 'Thông tin điểm kiểm tra không hợp lệ.' });
      return;
    }
    const cleanScore = Math.max(0, Math.min(10, Number(score)));
    executeSql(
      `INSERT INTO paper_grades (user_id, stage, score, note, updated_at) VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, stage) DO UPDATE SET score = excluded.score, note = excluded.note, updated_at = datetime('now')`,
      [Number(studentId), stage, cleanScore, String(note || '').slice(0, 300)]
    );
    res.json({ ok: true });
  });

  // --- SAFE ALLOWLISTED REFERENCE 3D GLB ASSET PROXY (hmthanh/3d-human-model) ---
  const REFERENCE_GLB_ALLOWLIST: Record<string, { url: string; filename: string }> = {
    tham: {
      url: 'https://raw.githubusercontent.com/hmthanh/3d-human-model/main/TranThiNgocTham.glb',
      filename: 'TranThiNgocTham.glb',
    },
    thanh: {
      url: 'https://raw.githubusercontent.com/hmthanh/3d-human-model/main/Thanh.glb',
      filename: 'Thanh.glb',
    },
  };

  app.get('/api/assets/reference-glb/:modelId', async (req, res) => {
    const entry = REFERENCE_GLB_ALLOWLIST[req.params.modelId];
    if (!entry) {
      res.status(404).json({ error: 'Không tìm thấy mô hình 3D tham chiếu.' });
      return;
    }
    try {
      const cacheDir = path.resolve(process.cwd(), 'data', 'glb-cache');
      if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
      const cachedPath = path.join(cacheDir, entry.filename);

      if (!fs.existsSync(cachedPath)) {
        const upstream = await fetch(entry.url);
        if (!upstream.ok) {
          res.status(502).json({ error: 'Không thể tải mô hình 3D từ GitHub lúc này.' });
          return;
        }
        const buf = Buffer.from(await upstream.arrayBuffer());
        fs.writeFileSync(cachedPath, buf);
      }

      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      fs.createReadStream(cachedPath).pipe(res);
    } catch {
      res.status(500).json({ error: 'Lỗi khi tải tệp mô hình 3D chuẩn GLB.' });
    }
  });

  // --- VITE MIDDLEWARE / PRODUCTION STATIC ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VĂN HỌC SỐNG 10 – AI & 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
