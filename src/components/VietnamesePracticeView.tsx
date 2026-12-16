import React, { useEffect, useState } from 'react';
import { BookCheck, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { VIETNAMESE_EXERCISES, VIETNAMESE_MODULES } from '../data/vietnamesePracticeData.ts';
import { apiFetch, type AuthUser } from '../lib/api.ts';

interface VietnamesePracticeViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const VietnamesePracticeView: React.FC<VietnamesePracticeViewProps> = ({ user, onRequireLogin }) => {
  const [activeCategory, setActiveCategory] = useState<'han_viet' | 'loi_dung_tu' | 'mach_lac' | 'trich_dan'>('han_viet');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [savedHistory, setSavedHistory] = useState<Array<{ id: number; category: string; score: number; max_score: number; completed_at: string }>>([]);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    apiFetch<{ records: Array<{ id: number; category: string; score: number; max_score: number; completed_at: string }> }>(
      '/api/vietnamese-practice'
    )
      .then((res) => setSavedHistory(res.records || []))
      .catch(() => {});
  }, [user]);

  const moduleMeta = VIETNAMESE_MODULES.find((m) => m.id === activeCategory) || VIETNAMESE_MODULES[0];
  const exercises = VIETNAMESE_EXERCISES.filter((e) => e.category === activeCategory);

  const correctCount = exercises.filter((ex) => answers[ex.id] === ex.correctIndex).length;

  const handleCheckAndSave = async () => {
    setSubmitted(true);
    setSaveMsg('');
    if (!user) {
      setSaveMsg('Đã chấm điểm! Đăng nhập Mã học sinh để lưu kết quả vào Hồ sơ học tập.');
      return;
    }
    const mistakes = exercises
      .filter((ex) => answers[ex.id] !== ex.correctIndex)
      .map((ex) => ex.id);
    try {
      await apiFetch('/api/vietnamese-practice', {
        method: 'POST',
        body: JSON.stringify({
          category: activeCategory,
          score: correctCount,
          maxScore: exercises.length,
          mistakes,
        }),
      });
      setSaveMsg(`Đã lưu kết quả ${correctCount}/${exercises.length} vào Hồ sơ học tập số!`);
      const res = await apiFetch<{ records: typeof savedHistory }>('/api/vietnamese-practice');
      setSavedHistory(res.records || []);
    } catch {
      setSaveMsg('Không thể đồng bộ điểm lên máy chủ.');
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setSaveMsg('');
  };

  return (
    <div className="space-y-5">
      {/* 4 SGK Module Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {VIETNAMESE_MODULES.map((m) => {
          const active = m.id === activeCategory;
          const best = savedHistory
            .filter((r) => r.category === m.id)
            .reduce((acc, r) => Math.max(acc, r.score), -1);
          return (
            <button
              key={m.id}
              onClick={() => {
                setActiveCategory(m.id);
                setAnswers({});
                setSubmitted(false);
                setSaveMsg('');
              }}
              className={`rounded-xl border p-4 text-left transition ${
                active
                  ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1] shadow-sm'
                  : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
              }`}
            >
              <div className={`text-[11px] font-bold uppercase ${active ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}`}>
                {m.sgkPages}
              </div>
              <div className="mt-1 font-serif text-sm font-bold">{m.title}</div>
              {best >= 0 && (
                <div className={`mt-1.5 text-[11px] font-semibold ${active ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  Điểm cao nhất: {best}/5
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Theory Summary + Interactive Exercises */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4">
            <h3 className="flex items-center gap-1.5 font-serif text-lg font-bold text-[#16382E]">
              <BookCheck className="h-4 w-4 text-[#C89B3C]" />
              Trọng tâm kiến thức SGK
            </h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#383028]">
              {moduleMeta.theoryPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
            <div className="mt-3 rounded-lg border border-[#E5D8BF] bg-white p-3 text-xs">
              <div className="font-bold text-[#8C3B2B]">Lỗi thường gặp trong bài viết V1:</div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[#574D43]">
                {moduleMeta.commonMistakes.map((cm, i) => (
                  <li key={i}>{cm}</li>
                ))}
              </ul>
            </div>
          </div>

          {!user && (
            <button
              onClick={onRequireLogin}
              className="w-full rounded-xl border border-[#C89B3C] bg-[#FFF8E7] p-3 text-xs font-bold text-[#5C3A21] hover:bg-[#FCEEC8]"
            >
              Đăng nhập Mã học sinh để lưu lịch sử rèn luyện Tiếng Việt →
            </button>
          )}
        </div>

        <div className="space-y-4 lg:col-span-8">
          {exercises.map((ex, idx) => {
            const chosen = answers[ex.id];
            const isCorrect = chosen === ex.correctIndex;
            return (
              <div key={ex.id} className="rounded-xl border border-[#D8CEBA] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#8C3B2B]">
                  <span>Câu {idx + 1}/{exercises.length}</span>
                  <span>{ex.sgkPage}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#16382E]">{ex.prompt}</p>
                <p className="mt-1 rounded-lg bg-[#FBF8F1] px-3 py-2 text-xs italic text-[#5C3A21]">
                  Ngữ cảnh: {ex.contextSentence}
                </p>

                <div className="mt-3 space-y-2">
                  {ex.options.map((opt, oi) => {
                    const selected = chosen === oi;
                    let cls = 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]';
                    if (submitted) {
                      if (oi === ex.correctIndex) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold';
                      else if (selected && oi !== ex.correctIndex) cls = 'border-red-500 bg-red-50 text-red-900';
                    } else if (selected) {
                      cls = 'border-[#16382E] bg-[#16382E] text-[#FBF8F1] font-semibold';
                    }
                    return (
                      <button
                        key={oi}
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [ex.id]: oi }))}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${cls}`}
                      >
                        <span className="font-mono font-bold">{String.fromCharCode(65 + oi)}.</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div
                    className={`mt-3 flex items-start gap-2 rounded-lg p-3 text-xs ${
                      isCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-950'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <div>
                      <strong>{isCorrect ? 'Chính xác!' : 'Cần xem lại:'}</strong> {ex.explanation}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C89B3C]/50 bg-[#FBF8F1] p-4">
            <div className="text-xs">
              {submitted ? (
                <span className="font-bold text-[#16382E]">
                  Kết quả: {correctCount}/{exercises.length} câu đúng. {saveMsg}
                </span>
              ) : (
                <span className="text-[#574D43]">
                  Đã chọn {Object.keys(answers).length}/{exercises.length} câu hỏi.
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {submitted && (
                <button
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBA] bg-white px-3.5 py-2 text-xs font-bold text-[#5C3A21]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Làm lại
                </button>
              )}
              <button
                disabled={submitted || Object.keys(answers).length < exercises.length}
                onClick={() => void handleCheckAndSave()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#E5B957]" />
                Chấm điểm & Lưu hồ sơ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
