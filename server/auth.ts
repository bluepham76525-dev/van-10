import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { queryOne } from './db.ts';

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface AuthUser {
  id: number;
  student_code: string;
  full_name: string;
  class_name: string;
  role: 'student' | 'teacher';
  status: 'pending' | 'active' | 'locked';
  pledge_accepted: number;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

interface TokenPayload {
  uid: number;
  code: string;
  role: 'student' | 'teacher';
  exp: number;
}

export function issueToken(user: AuthUser): string {
  const payload: TokenPayload = {
    uid: user.id,
    code: user.student_code,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed || typeof parsed.uid !== 'number' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để sử dụng chức năng này.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
    return;
  }
  const user = queryOne<AuthUser>(
    'SELECT id, student_code, full_name, class_name, role, status, pledge_accepted FROM users WHERE id = ?',
    [payload.uid]
  );
  if (!user || user.status === 'locked') {
    res.status(403).json({ error: 'Tài khoản không khả dụng hoặc đang bị khóa.' });
    return;
  }
  req.user = user;
  next();
}

export function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'teacher') {
      res.status(403).json({ error: 'Chức năng này chỉ dành cho Giáo viên quản trị.' });
      return;
    }
    next();
  });
}
