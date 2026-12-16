import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Gamepad2, Play, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum.ts';
import {
  ALL_250_QUESTIONS,
  ALL_25_GAMES,
  getQuestionsForGame,
  type LiteraryGame,
  type SgkQuestion,
} from '../data/gamesAndQuestions.ts';
import { apiFetch, type AuthUser } from '../lib/api.ts';

interface KnowledgeGamesViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

interface ScoreRow {
  id: number;
  unit_id: number;
  game_id: string;
  game_title: string;
  score: number;
  max_score: number;
  duration_sec: number;
  created_at: string;
}

export const KnowledgeGamesView: React.FC<KnowledgeGamesViewProps> = ({ user, onRequireLogin }) => {
  const [unitFilter, setUnitFilter] = useState<number>(0); // 0 = all 5 units
  const [difficulty, setDifficulty] = useState<'standard' | 'timed'>('standard');
  const [activeGame, setActiveGame] = useState<LiteraryGame | null>(null);
  const [questions, setQuestions] = useState<SgkQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(240);
  const [startTime, setStartTime] = useState(0);
  const [history, setHistory] = useState<ScoreRow[]>([]);
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    if (!user) return;
    apiFetch<{ scores: ScoreRow[] }>('/api/games/scores')
      .then((res) => setHistory(res.scores || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!activeGame || finished || difficulty !== 'timed') return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          void finishGame(score, activeGame, questions.length);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeGame, finished, difficulty, score, questions.length]);

  const startGame = (game: LiteraryGame) => {
    const qs = getQuestionsForGame(game);
    setActiveGame(game);
    setQuestions(qs);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
    setSecondsLeft(game.timeLimitSec);
    setStartTime(Date.now());
    setSaveNotice('');
  };

  const finishGame = async (finalScore: number, game: LiteraryGame, total: number) => {
    setFinished(true);
    const durationSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    if (!user) {
      setSaveNotice('Đăng nhập Mã học sinh để lưu thành tích vào Hồ sơ học tập số.');
      return;
    }
    try {
      await apiFetch('/api/games/scores', {
        method: 'POST',
        body: JSON.stringify({
          unitId: game.unitId,
          gameId: game.id,
          gameTitle: game.title,
          difficulty,
          score: finalScore,
          maxScore: total,
          durationSec,
        }),
      });
      setSaveNotice('Đã lưu kết quả thử thách vào Hồ sơ học tập số!');
      const res = await apiFetch<{ scores: ScoreRow[] }>('/api/games/scores');
      setHistory(res.scores || []);
    } catch {
      setSaveNotice('Không thể đồng bộ điểm lên máy chủ.');
    }
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const currentQ = questions[qIndex];
    if (currentQ && optIdx === currentQ.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (!activeGame) return;
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      const finalScore = score;
      void finishGame(finalScore, activeGame, questions.length);
    }
  };

  const visibleGames = unitFilter === 0 ? ALL_25_GAMES : ALL_25_GAMES.filter((g) => g.unitId === unitFilter);

  if (activeGame) {
    const currentQ = questions[qIndex];
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C89B3C] bg-[#16382E] px-5 py-3.5 text-[#FBF8F1]">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#E5B957]">
              Bài {activeGame.unitId} • {activeGame.modeLabel}
            </div>
            <h3 className="font-serif text-lg font-bold">{activeGame.title}</h3>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            {difficulty === 'timed' && !finished && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#8C3B2B] px-2.5 py-1">
                <Clock className="h-3.5 w-3.5" /> {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            )}
            <span className="rounded-lg bg-[#214D40] px-3 py-1">
              Điểm: {score}/{questions.length}
            </span>
            <button
              onClick={() => setActiveGame(null)}
              className="rounded-lg border border-white/30 px-2.5 py-1 hover:bg-white/10"
            >
              Thoát
            </button>
          </div>
        </div>

        {finished ? (
          <div className="rounded-2xl border border-[#C89B3C] bg-white p-8 text-center shadow-sm">
            <Trophy className="mx-auto h-12 w-12 text-[#C89B3C]" />
            <h3 className="mt-3 font-serif text-2xl font-bold text-[#16382E]">
              Hoàn thành thử thách!
            </h3>
            <p className="mt-1 text-lg font-bold text-[#8C3B2B]">
              Kết quả: {score} / {questions.length} câu chính xác ({Math.round((score / questions.length) * 100)}%)
            </p>
            <p className="mt-2 text-xs font-medium text-[#16382E]">{saveNotice}</p>
            {!user && (
              <button
                onClick={onRequireLogin}
                className="mt-3 rounded-lg bg-[#C89B3C] px-4 py-2 text-xs font-bold text-[#13241E]"
              >
                Đăng nhập để lưu thành tích
              </button>
            )}
            <div className="mt-5 flex justify-center gap-3">
              <button
                onClick={() => startGame(activeGame)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBA] px-4 py-2 text-xs font-bold text-[#5C3A21]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Chơi lại
              </button>
              <button
                onClick={() => setActiveGame(null)}
                className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1]"
              >
                Quay lại 25 trò chơi
              </button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="rounded-2xl border border-[#D8CEBA] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#8C3B2B]">
                Câu {qIndex + 1}/{questions.length} • {currentQ.workTitle} ({currentQ.sgkPage})
              </span>
              <span className="rounded bg-[#F3ECE0] px-2.5 py-0.5 font-bold text-[#16382E]">
                Mức độ: {currentQ.level}
              </span>
            </div>

            <h4 className="mt-3 font-serif text-lg font-bold leading-snug text-[#16382E]">{currentQ.question}</h4>

            <div className="mt-4 space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const chosen = selectedOpt === idx;
                let cls = 'border-[#D8CEBA] bg-[#FBF8F1] text-[#1E1A16] hover:border-[#C89B3C] hover:bg-white';
                if (selectedOpt !== null) {
                  if (idx === currentQ.correctIndex) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold';
                  else if (chosen) cls = 'border-red-500 bg-red-50 text-red-900';
                }
                return (
                  <button
                    key={idx}
                    disabled={selectedOpt !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs transition ${cls}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white font-mono font-bold text-[#16382E] shadow-xs">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="mt-4 space-y-3">
                <div
                  className={`flex items-start gap-2 rounded-xl p-3.5 text-xs ${
                    selectedOpt === currentQ.correctIndex
                      ? 'bg-emerald-50 text-emerald-950'
                      : 'bg-amber-50 text-amber-950'
                  }`}
                >
                  {selectedOpt === currentQ.correctIndex ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <div>
                    <strong>{selectedOpt === currentQ.correctIndex ? 'Chính xác!' : 'Giải thích chuẩn SGK:'}</strong>{' '}
                    {currentQ.explanation}
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleNext}
                    className="rounded-lg bg-[#16382E] px-5 py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                  >
                    {qIndex + 1 < questions.length ? 'Câu tiếp theo →' : 'Xem kết quả & Lưu điểm'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D8CEBA] bg-white p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C89B3C]">
            <Gamepad2 className="h-4 w-4" />
            25 Trò chơi văn học • Ngân hàng {ALL_250_QUESTIONS.length} câu hỏi SGK không trùng lặp
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#16382E]">Thử thách kiến thức Ngữ văn 10</h2>
          <p className="mt-1 text-xs text-[#574D43]">
            Mỗi bài học gồm 5 trò chơi tương ứng 50 câu hỏi đã gắn trang SGK và giải thích chi tiết (Nhận biết – Thông hiểu – Vận dụng – Vận dụng cao).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#5C3A21]">Chế độ chơi:</span>
          <button
            onClick={() => setDifficulty('standard')}
            className={`rounded-lg px-3 py-1.5 font-bold ${
              difficulty === 'standard' ? 'bg-[#16382E] text-white' : 'bg-[#F3ECE0] text-[#5C3A21]'
            }`}
          >
            Tự luyện (Không áp lực giờ)
          </button>
          <button
            onClick={() => setDifficulty('timed')}
            className={`rounded-lg px-3 py-1.5 font-bold ${
              difficulty === 'timed' ? 'bg-[#8C3B2B] text-white' : 'bg-[#F3ECE0] text-[#5C3A21]'
            }`}
          >
            Tính giờ tốc độ
          </button>
        </div>
      </div>

      {/* Unit Filter Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setUnitFilter(0)}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
            unitFilter === 0 ? 'bg-[#16382E] text-[#FBF8F1]' : 'bg-white border border-[#D8CEBA] text-[#5C3A21]'
          }`}
        >
          Tất cả 5 bài (25 trò chơi)
        </button>
        {CURRICULUM_UNITS.map((u) => (
          <button
            key={u.id}
            onClick={() => setUnitFilter(u.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
              unitFilter === u.id ? 'bg-[#16382E] text-[#FBF8F1]' : 'bg-white border border-[#D8CEBA] text-[#5C3A21]'
            }`}
          >
            {u.code}: {u.title} (5)
          </button>
        ))}
      </div>

      {/* 25 Game Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleGames.map((g) => {
          const bestRow = history
            .filter((h) => h.game_id === g.id)
            .sort((a, b) => b.score - a.score)[0];
          return (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-xl border border-[#D8CEBA] bg-white p-4 shadow-xs transition hover:border-[#C89B3C] hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#8C3B2B]">
                    Bài {g.unitId} • Trò chơi {g.orderInUnit}/5
                  </span>
                  <span className="rounded bg-[#FBF8F1] px-2 py-0.5 text-[#5C3A21]">{g.modeLabel}</span>
                </div>
                <h3 className="mt-1.5 font-serif text-base font-bold text-[#16382E]">{g.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#574D43]">{g.subtitle}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EFE8DA] pt-3">
                <div className="text-[11px] font-semibold text-[#5C3A21]">
                  {bestRow ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Award className="h-3.5 w-3.5" /> Kỉ lục: {bestRow.score}/{bestRow.max_score}
                    </span>
                  ) : (
                    <span>10 câu hỏi SGK • {Math.round(g.timeLimitSec / 60)} phút</span>
                  )}
                </div>
                <button
                  onClick={() => startGame(g)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#16382E] px-3 py-1.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                >
                  <Play className="h-3.5 w-3.5 text-[#E5B957]" /> Bắt đầu
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
