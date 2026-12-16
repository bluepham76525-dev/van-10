import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, ClipboardList, FolderOpen, Sparkles } from 'lucide-react';
import { CURRICULUM_UNITS, SURVEY_12_QUESTIONS } from '../data/curriculum.ts';
import { apiFetch, type AuthUser } from '../lib/api.ts';

interface PortfolioResponse {
  student: AuthUser | null;
  progress: Array<{ unit_id: number; work_id: string; completed: number }>;
  journals: Array<{ id: number; unit_id: number; work_title: string; teacher_status: string; teacher_comment: string; created_at: string }>;
  infographics: Array<{ id: number; unit_id: number; digital_title: string; created_at: string }>;
  explorations3d: Array<{ id: number; scene_id: string; hotspot_id: string; completed_at: string }>;
  dialogues: Array<{ id: number; character_id: string; question: string; student_verified: number; created_at: string }>;
  essays: Array<{ id: number; unit_id: number; prompt_title: string; status: string; teacher_score: number | null; teacher_comment: string; revision_count: number }>;
  vietnamesePractice: Array<{ id: number; category: string; score: number; max_score: number }>;
  gameScores: Array<{ id: number; unit_id: number; game_title: string; score: number; max_score: number }>;
  forumPosts: Array<{ id: number; topic_id: number; content: string; created_at: string }>;
  daklakResearch: Array<{ id: number; artifact_studied: string; findings: string }>;
  surveys: Array<{ phase: 'pre' | 'post'; answers_json: string; submitted_at: string }>;
  paperGrades: Array<{ stage: string; score: number; note: string }>;
}

interface StudentPortfolioViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const StudentPortfolioView: React.FC<StudentPortfolioViewProps> = ({ user, onRequireLogin }) => {
  const [data, setData] = useState<PortfolioResponse | null>(null);
  const [surveyPhase, setSurveyPhase] = useState<'pre' | 'post'>('pre');
  const [surveyAnswers, setSurveyAnswers] = useState<number[]>(Array(12).fill(4));
  const [surveyNotice, setSurveyNotice] = useState('');

  const loadPortfolio = () => {
    if (!user) return;
    apiFetch<PortfolioResponse>('/api/portfolio')
      .then((res) => setData(res))
      .catch(() => {});
  };

  useEffect(() => {
    loadPortfolio();
  }, [user]);

  useEffect(() => {
    const existing = data?.surveys.find((s) => s.phase === surveyPhase);
    if (existing) {
      try {
        const arr = JSON.parse(existing.answers_json) as number[];
        if (arr.length === 12) setSurveyAnswers(arr);
      } catch {
        // ignore
      }
    }
  }, [data, surveyPhase]);

  const handleSaveSurvey = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setSurveyNotice('Đang lưu khảo sát...');
    try {
      await apiFetch('/api/surveys', {
        method: 'POST',
        body: JSON.stringify({ phase: surveyPhase, answers: surveyAnswers }),
      });
      setSurveyNotice(
        `Đã lưu Phiếu khảo sát ${surveyPhase === 'pre' ? 'Đầu kì (Trước tác động)' : 'Cuối kì (Sau tác động)'} thành công!`
      );
      loadPortfolio();
    } catch (err) {
      setSurveyNotice(err instanceof Error ? err.message : 'Lỗi lưu phiếu khảo sát.');
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-[#C89B3C]/50 bg-white p-8 text-center">
        <FolderOpen className="mx-auto h-10 w-10 text-[#C89B3C]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#16382E]">Hồ sơ học tập số cá nhân</h2>
        <p className="mx-auto mt-2 max-w-md text-xs text-[#574D43]">
          Mọi nhật kí đọc sách, infographic, khám phá 3D, kiểm chứng AI, bài viết V1–V2, điểm trò chơi và nhận xét giáo viên được đồng bộ tại đây.
        </p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-lg bg-[#16382E] px-5 py-2.5 text-xs font-bold text-[#FBF8F1]"
        >
          Đăng nhập Mã học sinh để xem Hồ sơ
        </button>
      </div>
    );
  }

  const chartData = CURRICULUM_UNITS.map((u) => ({
    name: u.code,
    'Bài hoàn thành': data?.progress.filter((p) => p.unit_id === u.id && p.completed === 1).length || 0,
    'Nhật kí': data?.journals.filter((j) => j.unit_id === u.id).length || 0,
    'Bài viết': data?.essays.filter((e) => e.unit_id === u.id).length || 0,
    'Trò chơi': data?.gameScores.filter((g) => g.unit_id === u.id).length || 0,
  }));

  const stats = [
    { label: 'Bài học hoàn thành', value: data?.progress.filter((p) => p.completed === 1).length || 0 },
    { label: 'Nhật kí đọc sách', value: data?.journals.length || 0 },
    { label: 'Khám phá 3D', value: data?.explorations3d.length || 0 },
    { label: 'Đối thoại AI đã kiểm chứng', value: data?.dialogues.filter((d) => d.student_verified === 1).length || 0 },
    { label: 'Bài viết V1–V2', value: data?.essays.length || 0 },
    { label: 'Lượt thử thách 250 câu', value: data?.gameScores.length || 0 },
  ];

  return (
    <div className="space-y-5">
      {/* Header Profile Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C89B3C]/50 bg-[#16382E] p-5 text-[#FBF8F1]">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#E5B957]">
            Hồ sơ học tập số • Trường THPT Nguyễn Văn Linh (2026–2027)
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold">{user.full_name}</h2>
          <p className="text-xs text-[#DFD7C2]">
            Mã học sinh: <span className="font-mono font-bold text-[#F5D68E]">{user.student_code}</span> • Lớp:{' '}
            <strong>{user.class_name}</strong> • Cam kết 4 Không – 3 Bắt buộc:{' '}
            {user.pledge_accepted ? 'Đã xác nhận' : 'Chưa xác nhận'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {data?.paperGrades.map((pg) => (
            <div key={pg.stage} className="rounded-lg border border-[#C89B3C]/45 bg-[#1F4A3D] px-3 py-2 text-center">
              <div className="text-[10px] uppercase text-[#E5B957]">
                {pg.stage === 'dau_ki' ? 'Đầu kì' : pg.stage === 'giua_ki_1' ? 'Giữa HK I' : 'Cuối HK I'}
              </div>
              <div className="font-serif text-lg font-bold">{pg.score}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((st) => (
          <div key={st.label} className="rounded-xl border border-[#D8CEBA] bg-white p-3.5">
            <div className="font-serif text-2xl font-bold text-[#16382E]">{st.value}</div>
            <div className="mt-0.5 text-[11px] font-medium text-[#574D43]">{st.label}</div>
          </div>
        ))}
      </div>

      {/* Progress Chart + Artifacts Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#D8CEBA] bg-white p-5 lg:col-span-7">
          <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#16382E]">
            <Award className="h-4 w-4 text-[#C89B3C]" />
            Hoạt động học tập qua 5 bài SGK Ngữ văn 10
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCE" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Bài hoàn thành" fill="#16382E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Nhật kí" fill="#C89B3C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Bài viết" fill="#8C3B2B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Trò chơi" fill="#2E8B67" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-[#D8CEBA] bg-white p-5 text-xs lg:col-span-5">
          <h3 className="font-serif text-lg font-bold text-[#16382E]">Minh chứng mới nhất & Nhận xét GV</h3>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {data?.essays.map((e) => (
              <div key={`e-${e.id}`} className="rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] p-2.5">
                <div className="flex items-center justify-between font-bold text-[#16382E]">
                  <span>Bài viết Bài {e.unit_id} (sửa {e.revision_count} lần)</span>
                  <span className="text-[#8C3B2B]">{e.teacher_score != null ? `${e.teacher_score}/10` : e.status}</span>
                </div>
                <p className="truncate text-[#574D43]">{e.prompt_title}</p>
                {e.teacher_comment && (
                  <p className="mt-1 text-emerald-800"><strong>GV nhận xét:</strong> {e.teacher_comment}</p>
                )}
              </div>
            ))}
            {data?.journals.slice(0, 4).map((j) => (
              <div key={`j-${j.id}`} className="rounded-lg border border-[#E6DEC9] bg-white p-2.5">
                <div className="font-bold text-[#5C3A21]">Nhật kí: {j.work_title}</div>
                {j.teacher_comment && <p className="mt-0.5 text-emerald-800">GV: {j.teacher_comment}</p>}
              </div>
            ))}
            {(!data?.essays.length && !data?.journals.length) && (
              <p className="text-[#6B5F52]">Chưa có bài viết hoặc nhật kí nào trong hồ sơ.</p>
            )}
          </div>
        </div>
      </div>

      {/* 12-Question Likert Survey (Pre / Post) */}
      <div className="rounded-xl border border-[#D8CEBA] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8DA] pb-3">
          <div>
            <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#16382E]">
              <ClipboardList className="h-5 w-5 text-[#C89B3C]" />
              Phiếu khảo sát tự đánh giá 12 câu (Thang Likert 1–5)
            </h3>
            <p className="text-xs text-[#574D43]">
              1 = Hoàn toàn không đồng ý • 2 = Không đồng ý • 3 = Phân vân • 4 = Đồng ý • 5 = Hoàn toàn đồng ý
            </p>
          </div>
          <div className="flex gap-2">
            {(['pre', 'post'] as const).map((ph) => {
              const submitted = data?.surveys.some((s) => s.phase === ph);
              return (
                <button
                  key={ph}
                  onClick={() => {
                    setSurveyPhase(ph);
                    setSurveyNotice('');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                    surveyPhase === ph ? 'bg-[#16382E] text-white' : 'bg-[#F3ECE0] text-[#5C3A21]'
                  }`}
                >
                  {submitted && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                  {ph === 'pre' ? 'Đầu kì (Trước tác động)' : 'Cuối kì (Sau tác động)'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {SURVEY_12_QUESTIONS.map((q, idx) => (
            <div
              key={q.index}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EFE8DA] bg-[#FBF8F1] px-3.5 py-2.5 text-xs"
            >
              <div className="max-w-2xl">
                <span className="font-bold text-[#8C3B2B]">Câu {q.index} ({q.criterion}):</span>{' '}
                <span className="text-[#1E1A16]">{q.text}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      setSurveyAnswers((prev) => prev.map((item, i) => (i === idx ? val : item)))
                    }
                    className={`h-7 w-7 rounded-md font-mono text-xs font-bold transition ${
                      surveyAnswers[idx] === val
                        ? 'bg-[#16382E] text-[#FBF8F1]'
                        : 'border border-[#D8CEBA] bg-white text-[#5C3A21] hover:border-[#C89B3C]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#16382E]">{surveyNotice}</span>
          <button
            onClick={() => void handleSaveSurvey()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#E5B957]" />
            Lưu Phiếu khảo sát {surveyPhase === 'pre' ? 'Đầu kì' : 'Cuối kì'}
          </button>
        </div>
      </div>
    </div>
  );
};
