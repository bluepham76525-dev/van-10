import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Printer,
  RotateCcw,
  Shield,
  Unlock,
  Upload,
  Users,
} from 'lucide-react';
import { SURVEY_12_QUESTIONS } from '../data/curriculum.ts';
import {
  apiFetch,
  buildCsvString,
  exportCsvFile,
  exportZipBundle,
  printHtmlReport,
  setAuthToken,
  type AuthStatus,
  type AuthUser,
} from '../lib/api.ts';

interface StudentRow {
  id: number;
  student_code: string;
  full_name: string;
  class_name: string;
  status: 'pending' | 'active' | 'locked';
  pledge_accepted: number;
}

interface TeacherOverviewResponse {
  students: StudentRow[];
  journals: Array<{
    id: number;
    user_id: number;
    unit_id: number;
    work_title: string;
    read_date: string;
    sgk_pages: string;
    teacher_status: string;
    teacher_comment: string;
    student_code: string;
    full_name: string;
    class_name: string;
  }>;
  essays: Array<{
    id: number;
    user_id: number;
    unit_id: number;
    prompt_title: string;
    revision_count: number;
    vietnamese_errors_json: string;
    teacher_score: number | null;
    teacher_comment: string;
    status: string;
    ocr_text: string;
    v2_text: string;
    student_code: string;
    full_name: string;
    class_name: string;
  }>;
  dialogues: Array<{
    id: number;
    character_id: string;
    question: string;
    student_verified: number;
    student_code: string;
    class_name: string;
  }>;
  gameScores: Array<{
    id: number;
    unit_id: number;
    score: number;
    max_score: number;
    student_code: string;
    class_name: string;
  }>;
  explorations: Array<{ id: number; scene_id: string; student_code: string; class_name: string }>;
  forumPosts: Array<{ id: number; student_code: string; class_name: string }>;
  surveys: Array<{ user_id: number; phase: 'pre' | 'post'; answers_json: string; student_code: string; class_name: string }>;
  paperGrades: Array<{ user_id: number; stage: 'dau_ki' | 'giua_ki_1' | 'cuoi_ki_1'; score: number; note: string; student_code: string; full_name: string; class_name: string }>;
  classActivationCode: string;
}

interface TeacherDashboardViewProps {
  user: AuthUser | null;
  authStatus?: AuthStatus | null;
  onRequireLogin: () => void;
  onAuthenticated?: (user: AuthUser) => void;
}

export const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({
  user,
  authStatus,
  onRequireLogin,
  onAuthenticated,
}) => {
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [tab, setTab] = useState<'analytics' | 'roster' | 'grading' | 'grades' | 'export'>('analytics');
  const [demoMode, setDemoMode] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [activationInput, setActivationInput] = useState('NVL2026');
  const [csvImportText, setCsvImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Inline first-run admin claim state
  const [adminFullName, setAdminFullName] = useState('Giáo viên Ngữ văn – Quản trị');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState('');

  // Inline grading state
  const [gradingEssayId, setGradingEssayId] = useState<number | null>(null);
  const [gradeScore, setGradeScore] = useState('8.5');
  const [gradeComment, setGradeComment] = useState('');

  const loadData = () => {
    if (!user || user.role !== 'teacher') return;
    apiFetch<TeacherOverviewResponse>(`/api/teacher/overview?className=${encodeURIComponent(classFilter)}`)
      .then((res) => {
        setData(res);
        setActivationInput(res.classActivationCode || 'NVL2026');
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, [user, classFilter]);

  const handleInlineSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    if (adminPassword.length < 8) {
      setSetupError('Mật khẩu quản trị cần tối thiểu 8 kí tự.');
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setSetupError('Mật khẩu xác nhận chưa trùng khớp.');
      return;
    }
    setSetupBusy(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: adminFullName.trim() || 'Giáo viên Ngữ văn – Quản trị',
          password: adminPassword,
        }),
      });
      setAuthToken(res.token);
      setAdminPassword('');
      setAdminConfirmPassword('');
      onAuthenticated?.(res.user);
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Không thể kích hoạt tài khoản quản trị.');
    } finally {
      setSetupBusy(false);
    }
  };

  if (!user || user.role !== 'teacher') {
    if (authStatus?.adminNeedsSetup) {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#C89B3C]/60 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#16382E] p-2.5 text-[#E5B957]">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#16382E] sm:text-2xl">
                Kích hoạt nhanh Quản trị Giáo viên (admin)
              </h2>
              <p className="text-xs text-[#574D43]">
                176 mã học sinh (10A8, 10A10, 10A12, 10A13) và giọng đọc AI tiếng Việt đã sẵn sàng. Đặt mật khẩu riêng cho tài khoản <code className="font-mono font-bold">admin</code> để mở ngay bảng quản trị.
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleInlineSetupAdmin(e)} className="mt-5 space-y-3 text-xs">
            <div>
              <label className="font-bold text-[#16382E]">Họ và tên giáo viên quản trị</label>
              <input
                type="text"
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-sm text-[#1E1A16]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold text-[#16382E]">Mật khẩu quản trị (≥ 8 kí tự)</label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Nhập mật khẩu riêng của thầy/cô"
                  minLength={8}
                  required
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-sm text-[#1E1A16]"
                />
              </div>
              <div>
                <label className="font-bold text-[#16382E]">Nhập lại mật khẩu</label>
                <input
                  type="password"
                  value={adminConfirmPassword}
                  onChange={(e) => setAdminConfirmPassword(e.target.value)}
                  placeholder="Xác nhận mật khẩu"
                  minLength={8}
                  required
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-sm text-[#1E1A16]"
                />
              </div>
            </div>

            {setupError && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 font-semibold text-red-800">
                {setupError}
              </div>
            )}

            <button
              type="submit"
              disabled={setupBusy}
              className="w-full rounded-lg bg-[#16382E] px-5 py-2.5 text-sm font-bold text-[#FBF8F1] transition hover:bg-[#1F4A3D] disabled:opacity-60"
            >
              {setupBusy ? 'Đang kích hoạt...' : 'Hoàn tất & Mở ngay Bảng Quản trị Giáo viên'}
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-[#C89B3C]/50 bg-white p-8 text-center">
        <Shield className="mx-auto h-10 w-10 text-[#C89B3C]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#16382E]">Khu vực Quản trị Giáo viên</h2>
        <p className="mx-auto mt-2 max-w-lg text-xs text-[#574D43]">
          Quản lí 176 mã học sinh của 4 lớp (10A8, 10A10, 10A12, 10A13), duyệt Nhật kí đọc sách, chấm Rubric bài viết V1–V2, bảng điểm kiểm tra giấy 3 giai đoạn và xuất hồ sơ minh chứng SKKN. Vui lòng đăng nhập bằng tài khoản quản trị <code className="font-mono font-bold">admin</code>.
        </p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-lg bg-[#16382E] px-5 py-2.5 text-xs font-bold text-[#FBF8F1]"
        >
          Đăng nhập Giáo viên (admin)
        </button>
      </div>
    );
  }

  const students = data?.students || [];
  const filteredStudents = students.filter(
    (s) =>
      s.student_code.toLowerCase().includes(searchText.toLowerCase()) ||
      s.full_name.toLowerCase().includes(searchText.toLowerCase())
  );

  // Filter activity records by class when selected
  const filterByClass = <T extends { class_name?: string }>(arr: T[]) =>
    classFilter === 'ALL' ? arr : arr.filter((x) => x.class_name === classFilter);

  const journals = filterByClass(data?.journals || []);
  const essays = filterByClass(data?.essays || []);
  const dialogues = filterByClass(data?.dialogues || []);
  const gameScores = filterByClass(data?.gameScores || []);
  const explorations = filterByClass(data?.explorations || []);
  const forumPosts = filterByClass(data?.forumPosts || []);
  const surveys = filterByClass(data?.surveys || []);
  const paperGrades = filterByClass(data?.paperGrades || []);

  // 7 SKKN indicators — REAL DB data vs explicitly isolated DEMO preview
  const indicators = useMemo(() => {
    if (demoMode) {
      return [
        { label: '1. HS kích hoạt & cam kết 4K–3B', real: '176/176 (100% – MẪU DEMO)', pct: 100 },
        { label: '2. Nộp Nhật kí đọc sách đầy đủ', real: '158/176 (89.8% – MẪU DEMO)', pct: 90 },
        { label: '3. Khám phá 3D & đối chiếu SGK', real: '164/176 (93.2% – MẪU DEMO)', pct: 93 },
        { label: '4. Đối thoại AI có kiểm chứng SGK', real: '151/176 (85.8% – MẪU DEMO)', pct: 86 },
        { label: '5. Hoàn thành quy trình viết V1→V2', real: '149/176 (84.7% – MẪU DEMO)', pct: 85 },
        { label: '6. Tham gia Diễn đàn Nói – Nghe', real: '142/176 (80.7% – MẪU DEMO)', pct: 81 },
        { label: '7. Điểm TB kiểm tra giấy Cuối HK I', real: '7.85/10 (MẪU MINH HỌA)', pct: 79 },
      ];
    }
    const total = Math.max(1, students.length);
    const activeCount = students.filter((s) => s.status === 'active').length;
    const journalUsers = new Set(journals.map((j) => j.user_id)).size;
    const expUsers = new Set(explorations.map((e) => e.student_code)).size;
    const verifiedDialogues = dialogues.filter((d) => d.student_verified === 1).length;
    const v2Essays = essays.filter((e) => e.status === 'submitted' || e.status === 'graded').length;
    const forumUsers = new Set(forumPosts.map((p) => p.student_code)).size;
    const finalGrades = paperGrades.filter((g) => g.stage === 'cuoi_ki_1');
    const avgFinal = finalGrades.length
      ? (finalGrades.reduce((sum, g) => sum + Number(g.score), 0) / finalGrades.length).toFixed(2)
      : 'Chưa nhập';

    return [
      { label: '1. HS kích hoạt tài khoản thật', real: `${activeCount}/${students.length}`, pct: Math.round((activeCount / total) * 100) },
      { label: '2. HS đã nộp Nhật kí đọc sách', real: `${journalUsers}/${students.length}`, pct: Math.round((journalUsers / total) * 100) },
      { label: '3. HS đã khám phá Không gian 3D', real: `${expUsers}/${students.length}`, pct: Math.round((expUsers / total) * 100) },
      { label: '4. Lượt kiểm chứng nhân vật AI', real: `${verifiedDialogues}/${dialogues.length} lượt`, pct: dialogues.length ? Math.round((verifiedDialogues / dialogues.length) * 100) : 0 },
      { label: '5. Bài viết hoàn thiện V1→V2', real: `${v2Essays} bài`, pct: Math.min(100, Math.round((v2Essays / total) * 100)) },
      { label: '6. HS tham gia Diễn đàn Nói–Nghe', real: `${forumUsers}/${students.length}`, pct: Math.round((forumUsers / total) * 100) },
      { label: '7. Điểm TB kiểm tra giấy Cuối HK I', real: String(avgFinal), pct: finalGrades.length ? Math.round((Number(avgFinal) / 10) * 100) : 0 },
    ];
  }, [demoMode, students, journals, explorations, dialogues, essays, forumPosts, paperGrades]);

  const classChartData = ['10A8', '10A10', '10A12', '10A13'].map((cls) => {
    if (demoMode) {
      const demoVals: Record<string, { nk: number; v2: number; tc: number }> = {
        '10A8': { nk: 36, v2: 34, tc: 38 },
        '10A10': { nk: 43, v2: 41, tc: 45 },
        '10A12': { nk: 39, v2: 37, tc: 41 },
        '10A13': { nk: 40, v2: 37, tc: 40 },
      };
      return {
        name: `${cls} (DEMO)`,
        'Nhật kí': demoVals[cls].nk,
        'Bài viết V2': demoVals[cls].v2,
        'Trò chơi 250 câu': demoVals[cls].tc,
      };
    }
    return {
      name: cls,
      'Nhật kí': (data?.journals || []).filter((j) => j.class_name === cls).length,
      'Bài viết V2': (data?.essays || []).filter((e) => e.class_name === cls).length,
      'Trò chơi 250 câu': (data?.gameScores || []).filter((g) => g.class_name === cls).length,
    };
  });

  // Pre vs Post Likert 12-question averages
  const surveyComparison = useMemo(() => {
    const parseAvg = (phase: 'pre' | 'post') => {
      const list = surveys.filter((s) => s.phase === phase);
      if (!list.length) return null;
      const sums = Array(12).fill(0);
      list.forEach((s) => {
        try {
          const arr = JSON.parse(s.answers_json) as number[];
          arr.forEach((v, i) => {
            if (i < 12) sums[i] += Number(v || 0);
          });
        } catch {
          // ignore
        }
      });
      return sums.map((sum) => Number((sum / list.length).toFixed(2)));
    };
    return {
      preCount: surveys.filter((s) => s.phase === 'pre').length,
      postCount: surveys.filter((s) => s.phase === 'post').length,
      preAvg: parseAvg('pre'),
      postAvg: parseAvg('post'),
    };
  }, [surveys]);

  const handleStudentAction = async (id: number, payload: { fullName?: string; status?: 'pending' | 'active' | 'locked'; resetPassword?: boolean }) => {
    await apiFetch(`/api/teacher/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setStatusMsg('Đã cập nhật trạng thái tài khoản học sinh.');
    loadData();
  };

  const handleUpdateActivationCode = async () => {
    try {
      const res = await apiFetch<{ code: string }>('/api/teacher/activation-code', {
        method: 'POST',
        body: JSON.stringify({ code: activationInput }),
      });
      setStatusMsg(`Đã đổi mã kích hoạt chung cho học sinh thành: ${res.code}`);
      loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Lỗi cập nhật mã kích hoạt.');
    }
  };

  const handleImportCsv = async () => {
    const lines = csvImportText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = lines
      .map((line) => {
        const [studentCode, fullName, className] = line.split(',').map((x) => (x || '').trim());
        return { studentCode, fullName, className };
      })
      .filter((r) => r.studentCode && r.fullName && r.className);
    if (!rows.length) {
      setStatusMsg('Định dạng CSV cần mỗi dòng: MãHS,Họ và tên,Lớp (VD: 10A8-001,Nguyễn Văn An,10A8)');
      return;
    }
    const res = await apiFetch<{ updated: number }>('/api/teacher/students/import-csv', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    setStatusMsg(`Đã cập nhật danh sách ${res.updated} học sinh từ CSV!`);
    setCsvImportText('');
    loadData();
  };

  const handleReviewJournal = async (id: number, status: 'approved' | 'revision_needed', comment: string) => {
    await apiFetch(`/api/journals/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, comment }),
    });
    setStatusMsg('Đã lưu nhận xét Nhật kí đọc sách.');
    loadData();
  };

  const handleGradeEssay = async (id: number) => {
    await apiFetch(`/api/essays/${id}/grade`, {
      method: 'PATCH',
      body: JSON.stringify({
        teacherScore: Number(gradeScore),
        teacherComment: gradeComment,
        rubricScores: { tong_diem: Number(gradeScore) },
      }),
    });
    setGradingEssayId(null);
    setGradeComment('');
    setStatusMsg('Đã chấm điểm và gửi nhận xét cho học sinh!');
    loadData();
  };

  const handleSavePaperGrade = async (studentId: number, stage: 'dau_ki' | 'giua_ki_1' | 'cuoi_ki_1', scoreStr: string) => {
    const num = Number(scoreStr);
    if (Number.isNaN(num) || num < 0 || num > 10) return;
    await apiFetch('/api/teacher/paper-grades', {
      method: 'POST',
      body: JSON.stringify({ studentId, stage, score: num }),
    });
    setStatusMsg('Đã lưu điểm kiểm tra giấy!');
    loadData();
  };

  // --- EVIDENCE EXPORT HANDLERS ---
  const handleExportCsv = () => {
    const headers = ['Mã HS (Ẩn danh tên)', 'Lớp', 'Trạng thái', 'Cam kết 4K-3B', 'Số Nhật kí', 'Số Bài viết', 'Điểm Đầu kì', 'Điểm Giữa HK I', 'Điểm Cuối HK I'];
    const rows = students.map((s) => {
      const jCnt = journals.filter((j) => j.user_id === s.id).length;
      const eCnt = essays.filter((e) => e.user_id === s.id).length;
      const g1 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'dau_ki')?.score ?? '';
      const g2 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'giua_ki_1')?.score ?? '';
      const g3 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'cuoi_ki_1')?.score ?? '';
      return [s.student_code, s.class_name, s.status, s.pledge_accepted ? 'Có' : 'Chưa', jCnt, eCnt, g1, g2, g3];
    });
    exportCsvFile(`MinhChung_VanHocSong10_${classFilter}.csv`, headers, rows);
  };

  const handlePrintPdfReport = () => {
    const modeTag = demoMode ? '<span class="badge">DỮ LIỆU MẪU MINH HỌA (DEMO)</span>' : '<span class="badge">DỮ LIỆU THỰC TẾ HỆ THỐNG</span>';
    const indicatorRows = indicators
      .map((ind) => `<tr><td>${ind.label}</td><td>${ind.real}</td><td>${ind.pct}%</td></tr>`)
      .join('');
    const html = `
      <h1>BÁO CÁO MINH CHỨNG SÁNG KIẾN – VĂN HỌC SỐNG 10 – AI & 3D</h1>
      <div class="meta">Đơn vị: Trường THPT Nguyễn Văn Linh, Phường Hòa Hiệp, tỉnh Đắk Lắk • Năm học 2026–2027 • Phạm vi: ${classFilter} • ${modeTag}</div>
      <h2>1. Tổng hợp 7 chỉ số đánh giá mô hình</h2>
      <table><thead><tr><th>Chỉ số đánh giá</th><th>Kết quả ghi nhận</th><th>Tỉ lệ</th></tr></thead><tbody>${indicatorRows}</tbody></table>
      <h2>2. Tổng quan khảo sát 12 câu Likert (Đầu kì: ${surveyComparison.preCount} phiếu | Cuối kì: ${surveyComparison.postCount} phiếu)</h2>
      <table><thead><tr><th>Câu</th><th>Tiêu chí</th><th>TB Đầu kì</th><th>TB Cuối kì</th></tr></thead><tbody>
        ${SURVEY_12_QUESTIONS.map(
          (q, idx) =>
            `<tr><td>${q.index}</td><td>${q.criterion}</td><td>${surveyComparison.preAvg ? surveyComparison.preAvg[idx] : '—'}</td><td>${surveyComparison.postAvg ? surveyComparison.postAvg[idx] : '—'}</td></tr>`
        ).join('')}
      </tbody></table>
      <p><em>Ghi chú: Dữ liệu học sinh đã được ẩn danh theo mã định danh lớp (10A8-001..10A13-044) bảo đảm bảo mật dữ liệu cá nhân.</em></p>
    `;
    printHtmlReport('BaoCao_MinhChung_VanHocSong10', html);
  };

  const handleExportZip = async () => {
    const rosterCsv = buildCsvString(
      ['MaHS_AnDanh', 'Lop', 'TrangThai', 'CamKet_4K3B'],
      students.map((s) => [s.student_code, s.class_name, s.status, s.pledge_accepted ? 'Co' : 'Chua'])
    );
    const essaysCsv = buildCsvString(
      ['MaHS', 'Lop', 'BaiHoc', 'SoLanSua', 'DiemGV', 'TrangThai'],
      essays.map((e) => [e.student_code, e.class_name, e.unit_id, e.revision_count, e.teacher_score ?? '', e.status])
    );
    const gradesCsv = buildCsvString(
      ['MaHS', 'Lop', 'GiaiDoan', 'DiemKiemTraGiay'],
      paperGrades.map((g) => [g.student_code, g.class_name, g.stage, g.score])
    );
    const summaryJson = JSON.stringify(
      {
        school: 'Trường THPT Nguyễn Văn Linh, Phường Hòa Hiệp, tỉnh Đắk Lắk',
        academicYear: '2026-2027',
        dataSourceMode: demoMode ? 'DEMO_PREVIEW_ONLY' : 'REAL_DATABASE_RECORDS',
        exportedAt: new Date().toISOString(),
        classFilter,
        indicators,
        surveyComparison,
      },
      null,
      2
    );

    await exportZipBundle(`HoSoMinhChung_VanHocSong10_${classFilter}.zip`, [
      { name: '01_TongHop_7ChiSo.json', content: summaryJson },
      { name: '02_DanhSach_176HS_AnDanh.csv', content: rosterCsv },
      { name: '03_BaiViet_V1_V2.csv', content: essaysCsv },
      { name: '04_DiemKiemTraGiay_3GiaiDoan.csv', content: gradesCsv },
    ]);
    setStatusMsg('Đã xuất gói Hồ sơ minh chứng (.ZIP) thành công!');
  };

  return (
    <div className="space-y-5">
      {/* Header & Real vs Demo Isolation Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C89B3C]/50 bg-[#16382E] p-5 text-[#FBF8F1]">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#E5B957]">
            Quản trị Giáo viên • Trường THPT Nguyễn Văn Linh (176 học sinh – 4 lớp)
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold">Bảng điều khiển & Minh chứng SKKN</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-lg border border-[#C89B3C] bg-[#1F4A3D] px-3 py-2 font-bold text-[#FBF8F1]"
          >
            <option value="ALL">Tất cả 4 lớp (176 HS)</option>
            <option value="10A8">Lớp 10A8 (40 HS)</option>
            <option value="10A10">Lớp 10A10 (48 HS)</option>
            <option value="10A12">Lớp 10A12 (44 HS)</option>
            <option value="10A13">Lớp 10A13 (44 HS)</option>
          </select>

          <button
            onClick={() => setDemoMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-bold transition ${
              demoMode
                ? 'border-amber-300 bg-amber-400 text-[#13241E]'
                : 'border-[#C89B3C]/50 bg-[#1F4A3D] text-[#FBF8F1] hover:bg-[#285B4C]'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {demoMode ? 'Đang bật: DỮ LIỆU MẪU DEMO' : 'Xem thử chế độ DEMO'}
          </button>
        </div>
      </div>

      {demoMode && (
        <div className="rounded-xl border-2 border-amber-500 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-950">
          CHẾ ĐỘ DỮ LIỆU MẪU MINH HỌA (DEMO): Các số liệu hiển thị bên dưới chỉ nhằm trình diễn biểu đồ, KHÔNG phải số liệu thực nghiệm thật của học sinh. Tắt nút DEMO để xem 100% số liệu thật từ cơ sở dữ liệu.
        </div>
      )}

      {statusMsg && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'analytics', label: '1. 7 Chỉ số & Khảo sát Likert' },
          { id: 'roster', label: `2. Danh sách 176 HS (${students.length})` },
          { id: 'grading', label: `3. Duyệt Nhật kí & Chấm Bài viết (${essays.length})` },
          { id: 'grades', label: '4. Bảng điểm kiểm tra giấy 3 giai đoạn' },
          { id: 'export', label: '5. Xuất hồ sơ minh chứng (CSV/PDF/ZIP)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === t.id ? 'bg-[#16382E] text-[#FBF8F1]' : 'border border-[#D8CEBA] bg-white text-[#5C3A21] hover:border-[#C89B3C]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS & 7 SKKN INDICATORS */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {indicators.map((ind) => (
              <div key={ind.label} className="rounded-xl border border-[#D8CEBA] bg-white p-4">
                <div className="text-[11px] font-bold text-[#8C3B2B]">{ind.label}</div>
                <div className="mt-1 font-serif text-xl font-bold text-[#16382E]">{ind.real}</div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFE8DA]">
                  <div style={{ width: `${Math.min(100, ind.pct)}%` }} className="h-full bg-[#16382E]" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-[#D8CEBA] bg-white p-5 lg:col-span-7">
              <h3 className="font-serif text-lg font-bold text-[#16382E]">
                So sánh mức độ tham gia giữa 4 lớp ({demoMode ? 'MẪU DEMO' : 'Dữ liệu thật'})
              </h3>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCE" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Nhật kí" fill="#16382E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Bài viết V2" fill="#C89B3C" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Trò chơi 250 câu" fill="#8C3B2B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#D8CEBA] bg-white p-5 text-xs lg:col-span-5">
              <h3 className="font-serif text-lg font-bold text-[#16382E]">
                Tổng hợp Khảo sát 12 câu Likert (Trước – Sau)
              </h3>
              <p className="mt-1 text-[#574D43]">
                Đã thu thập: <strong>{surveyComparison.preCount}</strong> phiếu Đầu kì •{' '}
                <strong>{surveyComparison.postCount}</strong> phiếu Cuối kì.
              </p>
              <div className="mt-3 max-h-64 overflow-y-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#D8CEBA] bg-[#FBF8F1]">
                      <th className="p-2">Câu</th>
                      <th className="p-2">Tiêu chí</th>
                      <th className="p-2 text-right">Đầu kì</th>
                      <th className="p-2 text-right">Cuối kì</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SURVEY_12_QUESTIONS.map((q, idx) => (
                      <tr key={q.index} className="border-b border-[#EFE8DA]">
                        <td className="p-2 font-mono font-bold">{q.index}</td>
                        <td className="p-2">{q.criterion}</td>
                        <td className="p-2 text-right font-mono">
                          {surveyComparison.preAvg ? surveyComparison.preAvg[idx] : '—'}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-[#16382E]">
                          {surveyComparison.postAvg ? surveyComparison.postAvg[idx] : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 176-STUDENT ROSTER MANAGER */}
      {tab === 'roster' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-[#D8CEBA] bg-white p-4 text-xs lg:col-span-5">
              <div className="flex items-center gap-1.5 font-bold text-[#16382E]">
                <KeyRound className="h-4 w-4 text-[#C89B3C]" /> Mã kích hoạt lớp cho học sinh mới
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={activationInput}
                  onChange={(e) => setActivationInput(e.target.value)}
                  className="flex-1 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 font-mono font-bold uppercase"
                />
                <button
                  onClick={() => void handleUpdateActivationCode()}
                  className="rounded-lg bg-[#16382E] px-3.5 py-2 font-bold text-[#FBF8F1]"
                >
                  Cập nhật mã
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#6B5F52]">
                Học sinh nhập Mã HS + Lớp + Họ tên + Mã kích hoạt này để tự kích hoạt tài khoản lần đầu.
              </p>
            </div>

            <div className="rounded-xl border border-[#D8CEBA] bg-white p-4 text-xs lg:col-span-7">
              <div className="flex items-center gap-1.5 font-bold text-[#16382E]">
                <Upload className="h-4 w-4 text-[#C89B3C]" /> Nhập / Cập nhật họ tên học sinh hàng loạt (CSV)
              </div>
              <textarea
                rows={2}
                value={csvImportText}
                onChange={(e) => setCsvImportText(e.target.value)}
                placeholder="Mỗi dòng: MãHS,Họ và tên,Lớp — Ví dụ: 10A8-001,Nguyễn Minh Anh,10A8"
                className="mt-2 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2 font-mono text-[11px]"
              />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => void handleImportCsv()}
                  className="rounded-lg bg-[#C89B3C] px-3.5 py-1.5 font-bold text-[#13241E]"
                >
                  Nhập danh sách CSV
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2 font-serif text-base font-bold text-[#16382E]">
                <Users className="h-4 w-4 text-[#C89B3C]" />
                Danh sách tài khoản học sinh ({filteredStudents.length} / {students.length})
              </div>
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm theo mã HS (10A8-001) hoặc họ tên..."
                className="w-64 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-1.5 text-xs"
              />
            </div>

            <div className="max-h-[480px] overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[#FBF8F1] text-[#16382E]">
                  <tr className="border-b border-[#D8CEBA]">
                    <th className="p-2.5">Mã HS</th>
                    <th className="p-2.5">Họ và tên</th>
                    <th className="p-2.5">Lớp</th>
                    <th className="p-2.5">Trạng thái</th>
                    <th className="p-2.5">4K–3B</th>
                    <th className="p-2.5 text-right">Thao tác quản trị</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="border-b border-[#EFE8DA] hover:bg-[#FCF9F2]">
                      <td className="p-2.5 font-mono font-bold text-[#16382E]">{s.student_code}</td>
                      <td className="p-2.5">{s.full_name}</td>
                      <td className="p-2.5 font-semibold">{s.class_name}</td>
                      <td className="p-2.5">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            s.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : s.status === 'locked'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-[#F3ECE0] text-[#5C3A21]'
                          }`}
                        >
                          {s.status === 'active' ? 'Đã kích hoạt' : s.status === 'locked' ? 'Đã khóa' : 'Chờ kích hoạt'}
                        </span>
                      </td>
                      <td className="p-2.5">{s.pledge_accepted ? 'Đã kí' : '—'}</td>
                      <td className="p-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() =>
                              void handleStudentAction(s.id, {
                                status: s.status === 'locked' ? 'active' : 'locked',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEBA] px-2 py-1 text-[11px] font-semibold hover:bg-[#F3ECE0]"
                          >
                            {s.status === 'locked' ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            {s.status === 'locked' ? 'Mở khóa' : 'Khóa'}
                          </button>
                          <button
                            onClick={() => void handleStudentAction(s.id, { resetPassword: true })}
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEBA] px-2 py-1 text-[11px] font-semibold text-[#8C3B2B] hover:bg-red-50"
                          >
                            <RotateCcw className="h-3 w-3" /> Đặt lại MK
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: JOURNAL & ESSAY GRADING */}
      {tab === 'grading' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-[#D8CEBA] bg-white p-4">
            <h3 className="font-serif text-lg font-bold text-[#16382E]">
              Chấm bài viết V1 – V2 ({essays.length})
            </h3>
            {essays.length === 0 ? (
              <p className="text-xs text-[#6B5F52]">Chưa có học sinh nộp bài viết.</p>
            ) : (
              essays.map((e) => (
                <div key={e.id} className="rounded-xl border border-[#E5D8BF] bg-[#FBF8F1] p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#16382E]">
                    <span>
                      {e.full_name} ({e.student_code}) – Bài {e.unit_id}
                    </span>
                    <span className="text-[#8C3B2B]">
                      {e.teacher_score != null ? `Điểm: ${e.teacher_score}/10` : e.status}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#5C3A21]">{e.prompt_title}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="max-h-28 overflow-y-auto rounded bg-white p-2 text-[11px]">
                      <strong>V1:</strong> {e.ocr_text || '—'}
                    </div>
                    <div className="max-h-28 overflow-y-auto rounded bg-[#F2F7F4] p-2 text-[11px]">
                      <strong>V2:</strong> {e.v2_text || '—'}
                    </div>
                  </div>
                  {gradingEssayId === e.id ? (
                    <div className="mt-2.5 space-y-2 rounded-lg border border-[#C89B3C] bg-white p-2.5">
                      <div className="flex items-center gap-2">
                        <label className="font-bold">Điểm (0–10):</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="10"
                          value={gradeScore}
                          onChange={(ev) => setGradeScore(ev.target.value)}
                          className="w-24 rounded border border-[#D8CEBA] px-2 py-1"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={gradeComment}
                        onChange={(ev) => setGradeComment(ev.target.value)}
                        placeholder="Nhận xét chi tiết theo Rubric cho học sinh..."
                        className="w-full rounded border border-[#D8CEBA] p-2"
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setGradingEssayId(null)} className="px-2.5 py-1 text-[#5C3A21]">
                          Hủy
                        </button>
                        <button
                          onClick={() => void handleGradeEssay(e.id)}
                          className="rounded bg-[#16382E] px-3 py-1 font-bold text-white"
                        >
                          Lưu điểm & Nhận xét
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setGradingEssayId(e.id);
                        setGradeScore(String(e.teacher_score ?? 8.0));
                        setGradeComment(e.teacher_comment || '');
                      }}
                      className="mt-2 rounded-lg bg-[#16382E] px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      Chấm điểm / Sửa nhận xét
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-[#D8CEBA] bg-white p-4">
            <h3 className="font-serif text-lg font-bold text-[#16382E]">
              Duyệt Nhật kí đọc sách ({journals.length})
            </h3>
            {journals.length === 0 ? (
              <p className="text-xs text-[#6B5F52]">Chưa có nhật kí đọc sách nào được nộp.</p>
            ) : (
              journals.map((j) => (
                <div key={j.id} className="rounded-xl border border-[#E5D8BF] bg-[#FBF8F1] p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#16382E]">
                    <span>
                      {j.full_name} ({j.student_code}) – {j.work_title}
                    </span>
                    <span className="text-[#8C3B2B]">{j.teacher_status}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#574D43]">
                    {j.sgk_pages} • Ngày đọc: {j.read_date}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => void handleReviewJournal(j.id, 'approved', 'Ghi chép sâu sắc, bám sát trang SGK!')}
                      className="inline-flex items-center gap-1 rounded bg-[#16382E] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Duyệt đạt
                    </button>
                    <button
                      onClick={() => void handleReviewJournal(j.id, 'revision_needed', 'Cần bổ sung thêm chi tiết trích dẫn kèm trang SGK.')}
                      className="rounded border border-[#8C3B2B] px-2.5 py-1 text-[11px] font-bold text-[#8C3B2B]"
                    >
                      Đề nghị bổ sung
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: 3-STAGE PAPER TEST GRADEBOOK */}
      {tab === 'grades' && (
        <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
          <h3 className="font-serif text-lg font-bold text-[#16382E]">
            Bảng điểm kiểm tra viết độc lập trên giấy (3 giai đoạn: Đầu kì – Giữa HK I – Cuối HK I)
          </h3>
          <p className="mt-1 text-xs text-[#574D43]">
            Nhập điểm (0–10) vào ô và rời chuột để hệ thống tự động lưu vào cơ sở dữ liệu thật.
          </p>
          <div className="mt-3 max-h-[480px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-[#FBF8F1] text-[#16382E]">
                <tr className="border-b border-[#D8CEBA]">
                  <th className="p-2.5">Mã HS</th>
                  <th className="p-2.5">Họ và tên</th>
                  <th className="p-2.5">Lớp</th>
                  <th className="p-2.5">Đầu kì</th>
                  <th className="p-2.5">Giữa HK I</th>
                  <th className="p-2.5">Cuối HK I</th>
                </tr>
              </thead>
              <tbody>
                {students.slice(0, 80).map((s) => {
                  const g1 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'dau_ki')?.score ?? '';
                  const g2 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'giua_ki_1')?.score ?? '';
                  const g3 = paperGrades.find((g) => g.user_id === s.id && g.stage === 'cuoi_ki_1')?.score ?? '';
                  return (
                    <tr key={s.id} className="border-b border-[#EFE8DA]">
                      <td className="p-2 font-mono font-bold text-[#16382E]">{s.student_code}</td>
                      <td className="p-2">{s.full_name}</td>
                      <td className="p-2">{s.class_name}</td>
                      {(['dau_ki', 'giua_ki_1', 'cuoi_ki_1'] as const).map((st, idx) => (
                        <td key={st} className="p-2">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="10"
                            defaultValue={idx === 0 ? g1 : idx === 1 ? g2 : g3}
                            onBlur={(ev) => {
                              if (ev.target.value !== '') void handleSavePaperGrade(s.id, st, ev.target.value);
                            }}
                            placeholder="—"
                            className="w-20 rounded border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-1 font-mono"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: EVIDENCE EXPORT */}
      {tab === 'export' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl border border-[#D8CEBA] bg-white p-5">
            <div>
              <FileSpreadsheet className="h-8 w-8 text-[#16382E]" />
              <h4 className="mt-3 font-serif text-lg font-bold text-[#16382E]">Xuất bảng CSV / Excel ẩn danh</h4>
              <p className="mt-1 text-xs text-[#574D43]">
                Xuất danh sách 176 mã định danh (đã ẩn tên thật để bảo vệ dữ liệu học sinh), tỉ lệ nộp bài và điểm 3 giai đoạn.
              </p>
            </div>
            <button
              onClick={handleExportCsv}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2.5 text-xs font-bold text-[#FBF8F1]"
            >
              <Download className="h-4 w-4" /> Tải tệp CSV (Excel)
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#D8CEBA] bg-white p-5">
            <div>
              <Printer className="h-8 w-8 text-[#8C3B2B]" />
              <h4 className="mt-3 font-serif text-lg font-bold text-[#16382E]">In / Lưu Báo cáo PDF chuẩn SKKN</h4>
              <p className="mt-1 text-xs text-[#574D43]">
                Tạo báo cáo tổng hợp 7 chỉ số và bảng khảo sát Likert 12 câu có ghi rõ nhãn Dữ liệu thật hay DEMO.
              </p>
            </div>
            <button
              onClick={handlePrintPdfReport}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#8C3B2B] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Printer className="h-4 w-4" /> Mở bản in / Xuất PDF
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#C89B3C] bg-[#FFF8E7] p-5">
            <div>
              <Archive className="h-8 w-8 text-[#5C3A21]" />
              <h4 className="mt-3 font-serif text-lg font-bold text-[#16382E]">Xuất trọn bộ Hồ sơ minh chứng (.ZIP)</h4>
              <p className="mt-1 text-xs text-[#574D43]">
                Đóng gói tự động file JSON tổng hợp 7 chỉ số, danh sách ẩn danh, tiến trình bài viết V1–V2 và bảng điểm kiểm tra giấy vào 1 tệp ZIP duy nhất.
              </p>
            </div>
            <button
              onClick={() => void handleExportZip()}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C89B3C] px-4 py-2.5 text-xs font-bold text-[#13241E]"
            >
              <Archive className="h-4 w-4" /> Tải gói minh chứng (.ZIP)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
