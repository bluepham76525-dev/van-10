import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';

const DB_FILE = path.resolve(process.cwd(), process.env.DB_PATH || './data/vanhocsong10.sqlite');
const MIGRATION_FILE = path.resolve(process.cwd(), './db/migrations/001_init.sql');

let dbInstance: Database | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function persistDbNow(): void {
  if (!dbInstance) return;
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = dbInstance.export();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, Buffer.from(data));
  fs.renameSync(tmpFile, DB_FILE);
}

export function scheduleSave(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistDbNow();
  }, 150);
}

export function queryAll<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): T[] {
  if (!dbInstance) throw new Error('Database not initialized');
  const stmt = dbInstance.prepare(sql);
  try {
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): T | null {
  const rows = queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function executeSql(sql: string, params: SqlValue[] = []): { lastInsertRowid: number; changes: number } {
  if (!dbInstance) throw new Error('Database not initialized');
  const stmt = dbInstance.prepare(sql);
  try {
    stmt.bind(params);
    stmt.step();
  } finally {
    stmt.free();
  }
  const changesRow = queryOne<{ c: number }>('SELECT changes() as c');
  const idRow = queryOne<{ id: number }>('SELECT last_insert_rowid() as id');
  scheduleSave();
  return {
    lastInsertRowid: Number(idRow?.id ?? 0),
    changes: Number(changesRow?.c ?? 0),
  };
}

const CLASS_SIZES: Array<{ className: string; count: number }> = [
  { className: '10A8', count: 40 },
  { className: '10A10', count: 48 },
  { className: '10A12', count: 44 },
  { className: '10A13', count: 44 },
];

const INITIAL_FORUM_TOPICS = [
  {
    unit_id: 1,
    format_type: 'Tọa đàm văn học',
    title: 'Sự đảo lộn vị thế giữa Huấn Cao và viên quản ngục trong cảnh cho chữ',
    description: 'Cùng trao đổi về ý nghĩa nghệ thuật tương phản giữa ánh đuốc, tấm lụa trắng và không gian buồng giam tỉnh Sơn (SGK trang 25–26).',
    group_assignment: 'Nhóm 1 & Nhóm 2 – 10A8, 10A10',
    time_limit_min: 15,
  },
  {
    unit_id: 2,
    format_type: 'Câu lạc bộ đọc sách',
    title: 'Đọc diễn cảm và cảm nhận hình ảnh mùa xuân trong Mùa xuân chín (Hàn Mặc Tử)',
    description: 'Mỗi học sinh có quyền cảm nhận riêng về vẻ đẹp đồng quê và nỗi bâng khuâng trong thơ; chia sẻ bản ghi âm đọc diễn cảm của em.',
    group_assignment: 'Tự chọn toàn khối 10',
    time_limit_min: 10,
  },
  {
    unit_id: 3,
    format_type: 'Tranh biện hai chiều',
    title: 'Học sinh THPT sử dụng AI trong học Ngữ văn: Cơ hội hay nguy cơ lệ thuộc?',
    description: 'Vận dụng nghệ thuật lập luận từ Bài 3 và nguyên tắc 4 Không – 3 Bắt buộc. Hãy bình chọn trước và sau tranh biện!',
    group_assignment: 'Đội Ủng hộ (Nhóm A) vs Đội Phản biện (Nhóm B)',
    time_limit_min: 20,
  },
  {
    unit_id: 4,
    format_type: 'Thuyết trình báo cáo nghiên cứu',
    title: 'Kiến trúc nhà dài và không gian văn hóa cộng đồng Ê-đê tại Đắk Lắk',
    description: 'Trình bày kết quả tìm hiểu từ sử thi Đăm Săn và tư liệu văn hóa địa phương có nguồn kiểm chứng, phân biệt rõ không gian sử thi với đời thực.',
    group_assignment: 'Nhóm nghiên cứu Đắk Lắk – 10A12, 10A13',
    time_limit_min: 15,
  },
  {
    unit_id: 5,
    format_type: 'Phỏng vấn nhân vật',
    title: 'Đối thoại cùng Xuý Vân: Bi kịch khát vọng hạnh phúc phía sau lớp mặt nạ giả dại',
    description: 'Nhập vai phóng viên văn học và nghệ sĩ chèo để lý giải những động tác ước lệ, quạt giấy và tiếng cười xé lòng trên chiếu chèo sân đình.',
    group_assignment: 'Các tổ sân khấu hóa 4 lớp',
    time_limit_min: 12,
  },
];

export async function initDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  const migrationSql = fs.readFileSync(MIGRATION_FILE, 'utf-8');
  dbInstance.run(migrationSql);

  // Ensure teacher admin account exists
  const existingAdmin = queryOne<{ id: number; password_hash: string | null }>(
    'SELECT id, password_hash FROM users WHERE student_code = ?',
    ['admin']
  );

  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  if (!existingAdmin) {
    const initialHash = envAdminPass ? hashPassword(envAdminPass) : null;
    executeSql(
      `INSERT INTO users (student_code, full_name, class_name, role, password_hash, status, pledge_accepted)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['admin', 'Giáo viên Quản trị Ngữ văn 10', 'GV', 'teacher', initialHash, initialHash ? 'active' : 'pending', 1]
    );
  } else if (envAdminPass) {
    executeSql(
      `UPDATE users SET password_hash = ?, status = 'active' WHERE student_code = 'admin'`,
      [hashPassword(envAdminPass)]
    );
  }

  // Ensure default class activation code setting exists
  const activationSetting = queryOne<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = 'class_activation_code'`
  );
  if (!activationSetting) {
    executeSql(`INSERT INTO app_settings (key, value) VALUES ('class_activation_code', 'NVL2026')`);
  }

  // Seed all 176 student identifiers (10A8: 40, 10A10: 48, 10A12: 44, 10A13: 44) if not already seeded
  const countRow = queryOne<{ total: number }>(
    `SELECT COUNT(*) as total FROM users WHERE role = 'student'`
  );
  if (!countRow || Number(countRow.total) < 176) {
    dbInstance.run('BEGIN TRANSACTION');
    try {
      const insertStmt = dbInstance.prepare(
        `INSERT OR IGNORE INTO users (student_code, full_name, class_name, role, password_hash, activation_code, status, pledge_accepted)
         VALUES (?, ?, ?, 'student', NULL, 'NVL2026', 'pending', 0)`
      );
      for (const cls of CLASS_SIZES) {
        for (let i = 1; i <= cls.count; i++) {
          const code = `${cls.className}-${String(i).padStart(3, '0')}`;
          const displayName = `Học sinh ${code}`;
          insertStmt.run([code, displayName, cls.className]);
        }
      }
      insertStmt.free();
      dbInstance.run('COMMIT');
    } catch (err) {
      dbInstance.run('ROLLBACK');
      throw err;
    }
  }

  // Seed initial forum topics if empty
  const topicCount = queryOne<{ total: number }>(`SELECT COUNT(*) as total FROM forum_topics`);
  if (!topicCount || Number(topicCount.total) === 0) {
    const adminRow = queryOne<{ id: number }>(`SELECT id FROM users WHERE student_code = 'admin'`);
    const adminId = adminRow ? Number(adminRow.id) : null;
    for (const topic of INITIAL_FORUM_TOPICS) {
      executeSql(
        `INSERT INTO forum_topics (unit_id, format_type, title, description, group_assignment, time_limit_min, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [topic.unit_id, topic.format_type, topic.title, topic.description, topic.group_assignment, topic.time_limit_min, adminId]
      );
    }
  }

  persistDbNow();
  return dbInstance;
}
