import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, UserCheck, X } from 'lucide-react';
import { FOUR_NO_THREE_MUST } from '../data/curriculum.ts';
import { apiFetch, setAuthToken, type AuthStatus, type AuthUser } from '../lib/api.ts';

interface AuthModalProps {
  open: boolean;
  authStatus: AuthStatus | null;
  initialMode?: 'login' | 'activate' | 'setup_admin';
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, authStatus, initialMode, onClose, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'activate' | 'setup_admin'>(
    initialMode || (authStatus?.adminNeedsSetup ? 'setup_admin' : 'login')
  );

  useEffect(() => {
    if (!open) return;
    if (initialMode) {
      setMode(initialMode);
    } else if (authStatus?.adminNeedsSetup) {
      setMode('setup_admin');
    } else {
      setMode('login');
    }
    setError('');
  }, [open, initialMode, authStatus?.adminNeedsSetup]);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Student activation fields
  const [studentCode, setStudentCode] = useState('10A8-001');
  const [className, setClassName] = useState('10A8');
  const [fullName, setFullName] = useState('');
  const [activationCode, setActivationCode] = useState('NVL2026');
  const [newPassword, setNewPassword] = useState('');

  // First-run teacher admin password setup
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setBusy(false);
    }
  };

  const handleActivateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/activate-student', {
        method: 'POST',
        body: JSON.stringify({
          studentCode,
          className,
          fullName,
          activationCode,
          password: newPassword,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể kích hoạt tài khoản học sinh.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword !== adminConfirm) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({ password: adminPassword }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thiết lập mật khẩu quản trị.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#C89B3C] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#16382E] px-5 py-4 text-[#FBF8F1]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E5B957]">
              Trường THPT Nguyễn Văn Linh • Đắk Lắk
            </div>
            <h3 className="font-serif text-lg font-bold">Cổng tài khoản Văn học sống 10</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex gap-1.5 rounded-xl bg-[#F3ECE0] p-1 text-xs font-bold">
            <button
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 ${mode === 'login' ? 'bg-[#16382E] text-[#FBF8F1]' : 'text-[#5C3A21]'}`}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => {
                setMode('activate');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 ${mode === 'activate' ? 'bg-[#16382E] text-[#FBF8F1]' : 'text-[#5C3A21]'}`}
            >
              Kích hoạt mã HS
            </button>
            {authStatus?.adminNeedsSetup && (
              <button
                onClick={() => {
                  setMode('setup_admin');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-2 ${
                  mode === 'setup_admin' ? 'bg-[#8C3B2B] text-white' : 'text-[#8C3B2B]'
                }`}
              >
                Thiết lập GV
              </button>
            )}
          </div>

          {error && (
            <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#16382E]">Mã học sinh (VD: 10A8-001) hoặc Giáo viên (admin)</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="10A8-001 hoặc admin"
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2.5 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-[#16382E]">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#16382E] py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
              >
                {busy ? 'Đang đăng nhập...' : 'Đăng nhập vào hệ thống'}
              </button>
              <p className="text-[11px] text-[#6B5F52]">
                Học sinh đăng nhập lần đầu? Chọn tab <strong>Kích hoạt mã HS</strong> (dành cho 176 mã từ 10A8-001 đến 10A13-044).
                {authStatus?.adminNeedsSetup && (
                  <>
                    {' '}Giáo viên lần đầu sử dụng hãy chọn tab <strong className="text-[#8C3B2B]">Thiết lập GV</strong> để đặt mật khẩu quản trị bảo mật.
                  </>
                )}
              </p>
            </form>
          )}

          {mode === 'activate' && (
            <form onSubmit={handleActivateStudent} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#16382E]">Lớp</label>
                  <select
                    value={className}
                    onChange={(e) => {
                      setClassName(e.target.value);
                      setStudentCode(`${e.target.value}-001`);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2 font-bold"
                  >
                    <option value="10A8">10A8 (40 HS)</option>
                    <option value="10A10">10A10 (48 HS)</option>
                    <option value="10A12">10A12 (44 HS)</option>
                    <option value="10A13">10A13 (44 HS)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#16382E]">Mã học sinh</label>
                  <input
                    type="text"
                    required
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                    placeholder="10A8-001"
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2 font-mono font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#16382E]">Họ và tên học sinh</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#16382E]">Mã kích hoạt lớp</label>
                  <input
                    type="text"
                    required
                    value={activationCode}
                    onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#16382E]">Đặt mật khẩu riêng</label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 4 kí tự"
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#16382E] py-2.5 font-bold text-[#FBF8F1] hover:bg-[#214D40]"
              >
                <UserCheck className="h-4 w-4" />
                {busy ? 'Đang kích hoạt...' : 'Kích hoạt tài khoản & Vào học'}
              </button>
            </form>
          )}

          {mode === 'setup_admin' && authStatus?.adminNeedsSetup && (
            <form onSubmit={handleSetupAdmin} className="mt-4 space-y-3 text-xs">
              <div className="rounded-lg border border-[#C89B3C] bg-[#FFF8E7] p-3 text-[#5C3A21]">
                <div className="flex items-center gap-1.5 font-bold text-[#16382E]">
                  <KeyRound className="h-4 w-4 text-[#8C3B2B]" />
                  Thiết lập mật khẩu Giáo viên Quản trị (admin) lần đầu
                </div>
                <p className="mt-1">
                  Hệ thống mã hóa mật khẩu bằng chuẩn scrypt trên cơ sở dữ liệu máy chủ, không lưu mật khẩu mặc định trong mã nguồn.
                </p>
              </div>
              <div>
                <label className="block font-bold text-[#16382E]">Đặt mật khẩu quản trị (tối thiểu 6 kí tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-[#16382E]">Nhập lại mật khẩu quản trị</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminConfirm}
                  onChange={(e) => setAdminConfirm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#8C3B2B] py-2.5 font-bold text-white hover:bg-[#702D20]"
              >
                {busy ? 'Đang thiết lập...' : 'Lưu mật khẩu admin & Đăng nhập'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const PledgeModal: React.FC<{
  open: boolean;
  onAccept: () => Promise<void>;
}> = ({ open, onAccept }) => {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#C89B3C] bg-white shadow-2xl">
        <div className="bg-[#16382E] px-5 py-4 text-[#FBF8F1]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#E5B957]">
            <ShieldCheck className="h-4 w-4" />
            Cam kết đạo đức học thuật môn Ngữ văn 10
          </div>
          <h3 className="mt-1 font-serif text-xl font-bold">Nguyên tắc “4 Không – 3 Bắt buộc”</h3>
        </div>
        <div className="space-y-3 p-5 text-xs">
          <div className="rounded-xl border border-[#E5D8BF] bg-[#FFF8E7] p-3.5">
            <strong className="text-[#8C3B2B]">4 KHÔNG:</strong>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#473E35]">
              {FOUR_NO_THREE_MUST.fourNo.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#CFE0D7] bg-[#F2F7F4] p-3.5">
            <strong className="text-[#16382E]">3 BẮT BUỘC:</strong>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#2A332E]">
              {FOUR_NO_THREE_MUST.threeMust.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <label className="flex items-start gap-2 pt-1 font-semibold text-[#16382E]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5"
            />
            <span>Em đã đọc kĩ, hiểu rõ và cam kết thực hiện nghiêm nguyên tắc 4 Không – 3 Bắt buộc trong suốt năm học 2026–2027.</span>
          </label>
          <button
            disabled={!checked || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onAccept();
              } finally {
                setBusy(false);
              }
            }}
            className="w-full rounded-xl bg-[#16382E] py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
          >
            {busy ? 'Đang ghi nhận...' : 'Xác nhận cam kết & Bắt đầu học tập'}
          </button>
        </div>
      </div>
    </div>
  );
};
