import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Columns4,
  FileText,
  ScanText,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { CURRICULUM_UNITS, FOUR_NO_THREE_MUST } from '../data/curriculum.ts';
import { apiFetch, compressImageToDataUrl, type AuthUser, type FourDimFeedback } from '../lib/api.ts';

interface RevisionDecision {
  suggestionId: string;
  issue: string;
  decision: 'accept' | 'reject';
  reason: string;
}

interface EssayRow {
  id: number;
  unit_id: number;
  prompt_title: string;
  outline_text: string;
  v1_image: string;
  pii_masked_confirmed: number;
  v1_handwritten_confirmed: number;
  ocr_text: string;
  ocr_verified: number;
  ai_feedback_json: string;
  revision_log_json: string;
  v2_text: string;
  peer_review_text: string;
  revision_count: number;
  teacher_score: number | null;
  teacher_comment: string;
  status: string;
  updated_at: string;
}

interface WritingStudioViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const WritingStudioView: React.FC<WritingStudioViewProps> = ({ user, onRequireLogin }) => {
  const [essays, setEssays] = useState<EssayRow[]>([]);
  const [activeEssayId, setActiveEssayId] = useState<number | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  const [unitId, setUnitId] = useState(1);
  const [promptTitle, setPromptTitle] = useState(CURRICULUM_UNITS[0].writingPrompt);
  const [outlineText, setOutlineText] = useState('');
  const [v1Image, setV1Image] = useState('');
  const [piiMaskedConfirmed, setPiiMaskedConfirmed] = useState(false);
  const [v1HandwrittenConfirmed, setV1HandwrittenConfirmed] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [ocrVerified, setOcrVerified] = useState(false);
  const [feedback, setFeedback] = useState<FourDimFeedback | null>(null);
  const [revisionLog, setRevisionLog] = useState<RevisionDecision[]>([]);
  const [v2Text, setV2Text] = useState('');
  const [peerReviewText, setPeerReviewText] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadEssays = () => {
    if (!user) return;
    apiFetch<{ essays: EssayRow[] }>('/api/essays')
      .then((res) => setEssays(res.essays || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadEssays();
  }, [user]);

  const loadEssayIntoEditor = (e: EssayRow) => {
    setActiveEssayId(e.id);
    setUnitId(e.unit_id);
    setPromptTitle(e.prompt_title);
    setOutlineText(e.outline_text || '');
    setV1Image(e.v1_image || '');
    setPiiMaskedConfirmed(Boolean(e.pii_masked_confirmed));
    setV1HandwrittenConfirmed(Boolean(e.v1_handwritten_confirmed));
    setOcrText(e.ocr_text || '');
    setOcrVerified(Boolean(e.ocr_verified));
    try {
      setFeedback(e.ai_feedback_json ? (JSON.parse(e.ai_feedback_json) as FourDimFeedback) : null);
    } catch {
      setFeedback(null);
    }
    try {
      setRevisionLog(e.revision_log_json ? (JSON.parse(e.revision_log_json) as RevisionDecision[]) : []);
    } catch {
      setRevisionLog([]);
    }
    setV2Text(e.v2_text || '');
    setPeerReviewText(e.peer_review_text || '');
    setNotice('');
    setError('');
  };

  const resetNewEssay = () => {
    setActiveEssayId(null);
    setStep(1);
    setOutlineText('');
    setV1Image('');
    setPiiMaskedConfirmed(false);
    setV1HandwrittenConfirmed(false);
    setOcrText('');
    setOcrVerified(false);
    setFeedback(null);
    setRevisionLog([]);
    setV2Text('');
    setPeerReviewText('');
    setNotice('');
    setError('');
  };

  const handleUploadV1 = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1400, 0.84);
      setV1Image(dataUrl);
      setNotice('Đã tải ảnh bài viết tay V1. Hãy đảm bảo đã che họ tên/SĐT trước khi chạy OCR.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đọc ảnh V1.');
    }
  };

  const handleRunOcr = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!v1Image || !piiMaskedConfirmed) {
      setError('Em cần tải ảnh bài viết tay V1 và tích xác nhận đã che thông tin cá nhân nhạy cảm.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('Đang nhận diện chữ viết tay tiếng Việt bằng Gemini Vision...');
    try {
      const res = await apiFetch<{ text: string }>('/api/ai/ocr', {
        method: 'POST',
        body: JSON.stringify({ imageDataUrl: v1Image }),
      });
      setOcrText(res.text);
      setNotice('Đã chuyển chữ viết tay sang văn bản! Hãy đọc kĩ và sửa lại lỗi dấu/chính tả OCR rồi xác nhận.');
    } catch (err) {
      setError(
        (err instanceof Error ? err.message : 'OCR tạm thời không khả dụng.') +
          ' Em vẫn có thể chép nguyên văn bản nháp V1 vào khung bên dưới để tiếp tục bước 3.'
      );
    } finally {
      setBusy(false);
    }
  };

  const ensureEssaySaved = async (): Promise<number | null> => {
    if (!user) {
      onRequireLogin();
      return null;
    }
    if (activeEssayId) {
      await apiFetch(`/api/essays/${activeEssayId}`, {
        method: 'PUT',
        body: JSON.stringify({
          outlineText,
          ocrText,
          ocrVerified,
          v1HandwrittenConfirmed,
          revisionLog,
          v2Text,
          peerReviewText,
          status: ocrVerified ? 'ocr_verified' : 'draft_v1',
        }),
      });
      return activeEssayId;
    }
    const created = await apiFetch<{ id: number }>('/api/essays', {
      method: 'POST',
      body: JSON.stringify({
        unitId,
        promptTitle,
        outlineText,
        v1Image,
        piiMaskedConfirmed,
        v1HandwrittenConfirmed,
        ocrText,
        ocrVerified,
      }),
    });
    setActiveEssayId(created.id);
    loadEssays();
    return created.id;
  };

  const buildLocalHeuristicFeedback = (text: string): FourDimFeedback => {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const hasQuotes = /["“”]/.test(text);
    const hasPageRef = /trang|tr\.\s*\d|SGK/i.test(text);
    return {
      dim1_content: {
        summary: `Bài nháp V1 dài khoảng ${words} từ. Đã có ý định bám sát đề bài nhưng cần làm sâu thêm bằng chứng từ văn bản SGK.`,
        strengths: [
          'Em đã tự lập dàn ý và hoàn thành bản viết tay V1 trung thực.',
          words >= 120 ? 'Dung lượng bước đầu bảo đảm triển khai được luận điểm cơ bản.' : 'Các câu văn ngắn gọn, dễ theo dõi.',
        ],
        suggestions: [
          {
            id: 'c1',
            issue: hasPageRef ? 'Cần đào sâu phân tích giá trị nghệ thuật sau khi dẫn trang SGK.' : 'Chưa nêu rõ dẫn chứng cụ thể kèm vị trí trang SGK.',
            hint: 'Mở lại SGK và bổ sung ít nhất 2 chi tiết/câu thơ tiêu biểu để chứng minh luận điểm.',
          },
          {
            id: 'c2',
            issue: 'Mối liên hệ giữa luận điểm và thông điệp tư tưởng tác phẩm còn có thể sắc nét hơn.',
            hint: 'Đặt câu hỏi: "Chi tiết này cho thấy thái độ nhân văn nào của tác giả?" rồi tự diễn đạt bằng lời của em.',
          },
        ],
      },
      dim2_style: {
        summary: 'Phong cách diễn đạt bước đầu rõ ràng; cần tránh khẩu ngữ đời thường và tăng sắc thái biểu cảm phù hợp thể loại.',
        suggestions: [
          {
            id: 's1',
            issue: 'Một số câu chuyển ý còn đột ngột giữa các đoạn.',
            hint: 'Dùng các cụm chuyển đoạn mạch lạc (Ví dụ: "Không chỉ dừng lại ở...", "Từ chiều sâu ấy...").',
          },
        ],
      },
      dim3_language: {
        summary: 'Rà soát 4 nhóm kiến thức tiếng Việt Ngữ văn 10 (Từ Hán Việt, Trật tự từ, Mạch lạc & liên kết, Trích dẫn).',
        han_viet_count: 1,
        word_order_count: 1,
        coherence_count: 1,
        citation_count: hasQuotes ? 0 : 1,
        suggestions: [
          {
            id: 'l1',
            category: 'Mạch lạc & liên kết',
            issue: 'Kiểm tra phép nối và câu chủ đề ở đầu mỗi đoạn thân bài.',
            hint: 'Đọc to từng đoạn xem câu sau có nối logic với câu trước không.',
          },
          {
            id: 'l2',
            category: 'Trích dẫn & cước chú',
            issue: hasQuotes ? 'Kiểm tra lại dấu ngoặc kép và nguồn trang SGK.' : 'Thiếu dấu ngoặc kép khi trích dẫn nguyên văn từ tác phẩm.',
            hint: 'Đặt câu trích trong dấu "..." và ghi chú nguồn (SGK trang ...).',
          },
        ],
      },
      dim4_expansion: {
        summary: 'Khuyến khích mở rộng góc nhìn so sánh với tác phẩm cùng chủ đề hoặc đời sống học đường hiện nay.',
        reflection_questions: [
          'Nếu đặt tác phẩm này cạnh một tác phẩm khác trong 5 bài SGK, em thấy điểm gặp gỡ nào thú vị nhất?',
          'Bài học từ tác phẩm gợi nhắc điều gì cho cách sống của học sinh lớp 10 hôm nay?',
        ],
      },
      reference_band: 'Mức tham khảo: Khá (cần tự sửa V2 để nâng chiều sâu bằng chứng & mạch lạc)',
      disclaimer: 'AI chỉ góp ý gợi mở, KHÔNG viết lại bài văn thay học sinh. Điểm và đánh giá chính thức do Giáo viên quyết định.',
    };
  };

  const handleRequest4DFeedback = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!v1HandwrittenConfirmed || !ocrVerified || ocrText.trim().length < 30) {
      setError('Vi phạm 3 Bắt buộc: Em cần xác nhận đã tự viết tay V1, xác nhận văn bản OCR (>= 30 kí tự) trước khi nhận góp ý AI 4 chiều.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('Đang phân tích bài viết V1 theo 4 chiều (không viết bài hộ)...');
    try {
      const id = await ensureEssaySaved();
      if (!id) return;
      try {
        const res = await apiFetch<{ feedback: FourDimFeedback }>(`/api/essays/${id}/feedback`, {
          method: 'POST',
        });
        setFeedback(res.feedback);
        setNotice('Đã nhận phản hồi AI 4 chiều! Hãy chuyển sang Bước 4 để lập Nhật kí tiếp nhận / phản biện.');
      } catch {
        // Offline structured rubric assistant if GEMINI_API_KEY is absent
        setFeedback(buildLocalHeuristicFeedback(ocrText));
        setNotice('Đã tạo phân tích 4 chiều (chế độ dự phòng ngoại tuyến). Em hãy tiếp tục lập Nhật kí chỉnh sửa!');
      }
      if (!v2Text.trim()) setV2Text(ocrText);
      setStep(4);
    } finally {
      setBusy(false);
    }
  };

  const setDecision = (suggestionId: string, issue: string, decision: 'accept' | 'reject', reason: string) => {
    setRevisionLog((prev) => {
      const idx = prev.findIndex((r) => r.suggestionId === suggestionId);
      const nextItem: RevisionDecision = { suggestionId, issue, decision, reason };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextItem;
        return copy;
      }
      return [...prev, nextItem];
    });
  };

  const handleFinalSubmit = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setError('');
    setNotice('');
    if (!v1HandwrittenConfirmed) {
      setError('Thiếu Bắt buộc 1: Chưa xác nhận bản nháp V1 viết tay.');
      return;
    }
    if (revisionLog.length === 0 || revisionLog.some((r) => !r.reason.trim())) {
      setError('Thiếu Bắt buộc 2: Phải ghi nhận ít nhất 1 góp ý trong Nhật kí chỉnh sửa kèm lí do đồng ý hoặc từ chối.');
      return;
    }
    if (v2Text.trim().length < 50) {
      setError('Thiếu Bắt buộc 3: Bản hoàn thiện V2 do em tự sửa còn quá ngắn (tối thiểu 50 kí tự).');
      return;
    }
    setBusy(true);
    try {
      const id = await ensureEssaySaved();
      if (!id) return;
      await apiFetch(`/api/essays/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          outlineText,
          ocrText,
          ocrVerified: true,
          v1HandwrittenConfirmed: true,
          revisionLog,
          v2Text,
          peerReviewText,
          incrementRevision: true,
          status: 'submitted',
        }),
      });
      setNotice('Chúc mừng! Đã nộp bài hoàn thiện V2 đầy đủ minh chứng 3 Bắt buộc cho Giáo viên thẩm định.');
      loadEssays();
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nộp bài.');
    } finally {
      setBusy(false);
    }
  };

  const allSuggestions: Array<{ id: string; group: string; issue: string; hint: string }> = feedback
    ? [
        ...feedback.dim1_content.suggestions.map((s) => ({ ...s, group: 'Chiều 1: Nội dung' })),
        ...feedback.dim2_style.suggestions.map((s) => ({ ...s, group: 'Chiều 2: Phong cách' })),
        ...feedback.dim3_language.suggestions.map((s) => ({
          id: s.id,
          group: `Chiều 3: Tiếng Việt (${s.category})`,
          issue: s.issue,
          hint: s.hint,
        })),
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* 4 Không – 3 Bắt buộc Permanent Banner */}
      <div className="rounded-xl border border-[#C89B3C] bg-[#FFF8E7] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-serif text-base font-bold text-[#16382E]">
            <ShieldCheck className="h-5 w-5 text-[#8C3B2B]" />
            Xưởng viết sáng tạo 6 bước — Nguyên tắc “4 Không – 3 Bắt buộc”
          </div>
          <button
            onClick={resetNewEssay}
            className="rounded-lg bg-[#16382E] px-3 py-1.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
          >
            + Tạo bài viết mới
          </button>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
          <div className="rounded-lg bg-white/80 p-2.5">
            <strong className="text-[#8C3B2B]">4 KHÔNG:</strong>
            <ul className="mt-1 list-disc pl-4 text-[#473E35]">
              {FOUR_NO_THREE_MUST.fourNo.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg bg-white/80 p-2.5">
            <strong className="text-[#16382E]">3 BẮT BUỘC (Hệ thống kiểm tra khi nộp bài):</strong>
            <ul className="mt-1 list-disc pl-4 text-[#2A332E]">
              {FOUR_NO_THREE_MUST.threeMust.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 6-Step Progress Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {[
          { n: 1, label: '1. Đề bài & Dàn ý' },
          { n: 2, label: '2. Ảnh V1 & OCR' },
          { n: 3, label: '3. Phản hồi AI 4 chiều' },
          { n: 4, label: '4. Nhật kí chỉnh sửa' },
          { n: 5, label: '5. Tự sửa V2' },
          { n: 6, label: '6. So sánh 4 cột & Nộp' },
        ].map((st) => (
          <button
            key={st.n}
            onClick={() => setStep(st.n as 1 | 2 | 3 | 4 | 5 | 6)}
            className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
              step === st.n
                ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                : 'border-[#D8CEBA] bg-white text-[#5C3A21] hover:border-[#C89B3C]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">{notice}</div>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Workspace */}
        <div className="rounded-xl border border-[#D8CEBA] bg-white p-5 lg:col-span-9">
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#16382E]">Bước 1: Chọn đề bài SGK & Lập dàn ý cá nhân</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#16382E]">Chọn Bài học (SGK Ngữ văn 10)</label>
                  <select
                    value={unitId}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setUnitId(next);
                      const u = CURRICULUM_UNITS.find((x) => x.id === next);
                      if (u) setPromptTitle(u.writingPrompt);
                    }}
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-xs font-semibold"
                  >
                    {CURRICULUM_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code}: {u.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16382E]">Đề bài viết cụ thể</label>
                  <input
                    type="text"
                    value={promptTitle}
                    onChange={(e) => setPromptTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#16382E]">Dàn ý sơ bộ (Mở bài – Luận điểm chính & dẫn chứng SGK – Kết bài)</label>
                <textarea
                  rows={6}
                  value={outlineText}
                  onChange={(e) => setOutlineText(e.target.value)}
                  placeholder="- Mở bài: Giới thiệu tác phẩm/vấn đề...&#10;- Thân bài: Luận điểm 1 (kèm dẫn chứng trang SGK)... Luận điểm 2...&#10;- Kết bài: Đánh giá và liên hệ..."
                  className="mt-1.5 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3 text-xs leading-relaxed"
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => setStep(2)}
                  className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                >
                  Tiếp sang Bước 2: Chụp bản viết tay V1 →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#16382E]">
                Bước 2: Tải ảnh bản nháp viết tay V1 & Nhận diện chữ viết tay tiếng Việt (OCR)
              </h3>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#C89B3C] bg-[#FBF8F1] px-4 py-2.5 text-xs font-bold text-[#5C3A21] hover:bg-[#FFF6E0]">
                  <Camera className="h-4 w-4" />
                  Tải ảnh bài viết tay V1 (JPG/PNG)
                  <input type="file" accept="image/*" onChange={handleUploadV1} className="hidden" />
                </label>

                <button
                  type="button"
                  disabled={busy || !v1Image || !piiMaskedConfirmed}
                  onClick={() => void handleRunOcr()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-4 py-2.5 text-xs font-bold text-[#13241E] hover:bg-[#D7AA49] disabled:opacity-50"
                >
                  <ScanText className="h-4 w-4" />
                  {busy ? 'Đang OCR...' : 'Chạy OCR nhận diện chữ viết tay'}
                </button>
              </div>

              {v1Image && (
                <img src={v1Image} alt="Bản viết tay V1" className="max-h-60 rounded-lg border border-[#D8CEBA] object-contain" />
              )}

              <div className="space-y-2 rounded-lg border border-[#E5D8BF] bg-[#FFF8E7] p-3 text-xs text-[#5C3A21]">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={piiMaskedConfirmed}
                    onChange={(e) => setPiiMaskedConfirmed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Bảo vệ dữ liệu cá nhân:</strong> Em đã che họ tên đầy đủ, số điện thoại và thông tin nhạy cảm trên ảnh bài viết trước khi tải lên.
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={v1HandwrittenConfirmed}
                    onChange={(e) => setV1HandwrittenConfirmed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Bắt buộc 1:</strong> Em cam kết đây là bản nháp V1 do chính em tự viết tay, không sao chép từ AI.
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#16382E]">
                  Văn bản nháp V1 sau OCR (Em hãy rà soát và sửa lỗi chính tả nhận diện trước khi xác nhận)
                </label>
                <textarea
                  rows={8}
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  placeholder="Văn bản OCR từ ảnh bài viết tay sẽ xuất hiện ở đây (hoặc em nhập đúng nguyên văn bản nháp viết tay V1 của mình)..."
                  className="mt-1.5 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3 text-xs leading-relaxed"
                />
                <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#16382E]">
                  <input type="checkbox" checked={ocrVerified} onChange={(e) => setOcrVerified(e.target.checked)} />
                  Em đã kiểm tra và xác nhận văn bản V1 khớp đúng với bản viết tay của mình.
                </label>
              </div>

              <div className="flex justify-between">
                <button onClick={() => setStep(1)} className="rounded-lg border border-[#D8CEBA] px-3.5 py-2 text-xs font-semibold">
                  ← Quay lại Bước 1
                </button>
                <button
                  disabled={busy}
                  onClick={() => void handleRequest4DFeedback()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                >
                  <Sparkles className="h-4 w-4 text-[#E5B957]" />
                  {busy ? 'Đang phân tích...' : 'Nhận phản hồi AI 4 chiều (Không viết bài hộ) →'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-bold text-[#16382E]">Bước 3: Phản hồi AI 4 chiều (Tham khảo)</h3>
                <button
                  disabled={busy}
                  onClick={() => void handleRequest4DFeedback()}
                  className="rounded-lg bg-[#C89B3C] px-3 py-1.5 text-xs font-bold text-[#13241E]"
                >
                  Phân tích lại V1
                </button>
              </div>

              {!feedback ? (
                <p className="text-xs text-[#6B5F52]">Hoàn tất Bước 2 để nhận phản hồi AI 4 chiều cho bản nháp V1 của em.</p>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="rounded-lg border border-[#C89B3C] bg-[#FFF8E7] p-3 font-semibold text-[#5C3A21]">
                    {feedback.reference_band} — {feedback.disclaimer}
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3.5">
                      <div className="font-bold text-[#16382E]">Chiều 1: Nội dung, lập luận & dẫn chứng SGK</div>
                      <p className="mt-1">{feedback.dim1_content.summary}</p>
                      <ul className="mt-2 list-disc pl-4 text-emerald-800">
                        {feedback.dim1_content.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3.5">
                      <div className="font-bold text-[#5C3A21]">Chiều 2: Phong cách, sắc thái & diễn đạt</div>
                      <p className="mt-1">{feedback.dim2_style.summary}</p>
                    </div>
                    <div className="rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3.5">
                      <div className="font-bold text-[#8C3B2B]">Chiều 3: 4 nhóm lỗi Tiếng Việt Ngữ văn 10</div>
                      <p className="mt-1">{feedback.dim3_language.summary}</p>
                      <div className="mt-2 grid grid-cols-2 gap-1.5 font-semibold">
                        <span>Từ Hán Việt: {feedback.dim3_language.han_viet_count}</span>
                        <span>Trật tự từ: {feedback.dim3_language.word_order_count}</span>
                        <span>Mạch lạc/Liên kết: {feedback.dim3_language.coherence_count}</span>
                        <span>Trích dẫn/Cước chú: {feedback.dim3_language.citation_count}</span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3.5">
                      <div className="font-bold text-[#16382E]">Chiều 4: Câu hỏi gợi mở tư duy độc lập</div>
                      <p className="mt-1">{feedback.dim4_expansion.summary}</p>
                      <ul className="mt-1.5 list-disc pl-4">
                        {feedback.dim4_expansion.reflection_questions.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => setStep(4)}
                      className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1]"
                    >
                      Sang Bước 4: Lập Nhật kí tiếp nhận / phản biện →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#16382E]">
                Bước 4 (Bắt buộc 2): Nhật kí tiếp nhận và phản biện góp ý AI
              </h3>
              <p className="text-xs text-[#574D43]">
                Với từng gợi ý của AI, em hãy chủ động chọn <strong>Đồng ý tiếp nhận</strong> hoặc <strong>Từ chối / Phản biện</strong> và ghi rõ lí do của mình.
              </p>

              {allSuggestions.length === 0 ? (
                <p className="text-xs text-[#6B5F52]">Chưa có gợi ý AI. Em hãy chạy Bước 2/3 trước.</p>
              ) : (
                <div className="space-y-3">
                  {allSuggestions.map((s) => {
                    const current = revisionLog.find((r) => r.suggestionId === s.id);
                    return (
                      <div key={s.id} className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-3.5 text-xs">
                        <div className="font-bold text-[#8C3B2B]">{s.group}</div>
                        <p className="mt-1 font-semibold text-[#16382E]">Vấn đề chỉ ra: {s.issue}</p>
                        <p className="mt-0.5 text-[#574D43]">Gợi ý tự sửa: {s.hint}</p>

                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setDecision(s.id, s.issue, 'accept', current?.reason || '')}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                              current?.decision === 'accept'
                                ? 'bg-[#16382E] text-[#FBF8F1]'
                                : 'bg-white border border-[#D8CEBA] text-[#16382E]'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" /> Đồng ý tiếp nhận
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecision(s.id, s.issue, 'reject', current?.reason || '')}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                              current?.decision === 'reject'
                                ? 'bg-[#8C3B2B] text-white'
                                : 'bg-white border border-[#D8CEBA] text-[#8C3B2B]'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" /> Từ chối / Phản biện
                          </button>
                        </div>

                        {current && (
                          <input
                            type="text"
                            value={current.reason}
                            onChange={(e) => setDecision(s.id, s.issue, current.decision, e.target.value)}
                            placeholder={
                              current.decision === 'accept'
                                ? 'Ghi rõ em sẽ sửa như thế nào ở bản V2...'
                                : 'Ghi rõ lí do em bảo vệ cách viết của mình...'
                            }
                            className="mt-2 w-full rounded-lg border border-[#C89B3C] bg-white px-3 py-2 text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-between">
                <button onClick={() => setStep(3)} className="rounded-lg border border-[#D8CEBA] px-3.5 py-2 text-xs font-semibold">
                  ← Xem lại Phản hồi AI
                </button>
                <button
                  onClick={() => setStep(5)}
                  className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1]"
                >
                  Sang Bước 5: Tự sửa thành bản V2 →
                </button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#16382E]">
                Bước 5 (Bắt buộc 3): Học sinh tự chỉnh sửa thành bản hoàn thiện V2 & Đánh giá đồng đẳng
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-bold text-[#5C3A21]">Bản nháp V1 (Đối chiếu)</div>
                  <div className="mt-1 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E5D8BF] bg-[#FBF8F1] p-3 text-xs leading-relaxed text-[#473E35]">
                    {ocrText || '(Chưa có văn bản V1)'}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#16382E]">Bản hoàn thiện V2 (Do chính em tự sửa)</label>
                  <textarea
                    rows={11}
                    value={v2Text}
                    onChange={(e) => setV2Text(e.target.value)}
                    placeholder="Chỉnh sửa trực tiếp câu văn, bổ sung dẫn chứng trang SGK, sửa lỗi liên kết và trích dẫn..."
                    className="mt-1 w-full rounded-lg border border-[#16382E] bg-white p-3 text-xs leading-relaxed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#16382E]">
                  Góp ý đánh giá đồng đẳng (Từ bạn cùng nhóm/bàn sau khi đọc chéo V2)
                </label>
                <textarea
                  rows={2}
                  value={peerReviewText}
                  onChange={(e) => setPeerReviewText(e.target.value)}
                  placeholder="Ghi tên mã học sinh bạn góp ý và 1 điểm mạnh + 1 góp ý..."
                  className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-between">
                <button onClick={() => setStep(4)} className="rounded-lg border border-[#D8CEBA] px-3.5 py-2 text-xs font-semibold">
                  ← Quay lại Nhật kí chỉnh sửa
                </button>
                <button
                  onClick={() => setStep(6)}
                  className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1]"
                >
                  Sang Bước 6: So sánh 4 cột & Nộp bài →
                </button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#16382E]">
                  <Columns4 className="h-5 w-5 text-[#C89B3C]" />
                  Bước 6: So sánh 4 cột minh chứng (V1 | Phản hồi AI | Nhật kí chỉnh sửa | V2)
                </h3>
                <button
                  disabled={busy}
                  onClick={() => void handleFinalSubmit()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {busy ? 'Đang nộp...' : 'Nộp bài hoàn thiện cho Giáo viên'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-4 text-xs">
                <div className="rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3">
                  <div className="font-bold text-[#5C3A21] border-b border-[#E5D8BF] pb-1.5">1. Bản nháp V1</div>
                  <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap text-[#383028]">{ocrText || '—'}</p>
                </div>
                <div className="rounded-lg border border-[#D8CEBA] bg-[#FFF8E7] p-3">
                  <div className="font-bold text-[#8C3B2B] border-b border-[#E5D8BF] pb-1.5">2. Phản hồi AI 4 chiều</div>
                  <ul className="mt-2 max-h-64 list-disc space-y-1.5 overflow-y-auto pl-4 text-[#473E35]">
                    {allSuggestions.length > 0 ? (
                      allSuggestions.map((s) => <li key={s.id}>{s.issue}</li>)
                    ) : (
                      <li>Chưa có dữ liệu phản hồi AI</li>
                    )}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#D8CEBA] bg-white p-3">
                  <div className="font-bold text-[#16382E] border-b border-[#EFE8DA] pb-1.5">3. Nhật kí chỉnh sửa</div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {revisionLog.length > 0 ? (
                      revisionLog.map((r, i) => (
                        <div key={i} className="rounded bg-[#FBF8F1] p-2">
                          <span className={`font-bold ${r.decision === 'accept' ? 'text-emerald-700' : 'text-[#8C3B2B]'}`}>
                            {r.decision === 'accept' ? 'Tiếp nhận:' : 'Phản biện:'}
                          </span>{' '}
                          {r.reason}
                        </div>
                      ))
                    ) : (
                      <p className="text-[#6B5F52]">Chưa ghi mục nào.</p>
                    )}
                  </div>
                </div>
                <div className="rounded-lg border-2 border-[#16382E] bg-[#F2F7F4] p-3">
                  <div className="font-bold text-[#16382E] border-b border-[#CFE0D7] pb-1.5">4. Bản hoàn thiện V2</div>
                  <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap text-[#1E1A16]">{v2Text || '—'}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Saved Essays History */}
        <div className="space-y-3 lg:col-span-3">
          <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4">
            <h4 className="flex items-center gap-1.5 font-serif text-base font-bold text-[#16382E]">
              <FileText className="h-4 w-4 text-[#C89B3C]" />
              Bài viết của em ({essays.length})
            </h4>
            <p className="mt-1 text-[11px] text-[#574D43]">Bấm vào bài viết để tiếp tục chỉnh sửa hoặc xem điểm của giáo viên.</p>
          </div>
          <div className="space-y-2">
            {essays.map((e) => (
              <button
                key={e.id}
                onClick={() => loadEssayIntoEditor(e)}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  activeEssayId === e.id
                    ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                    : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                  <span className={activeEssayId === e.id ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}>Bài {e.unit_id}</span>
                  <span>
                    {e.status === 'graded'
                      ? `Đã chấm: ${e.teacher_score}/10`
                      : e.status === 'submitted'
                      ? 'Đã nộp GV'
                      : 'Đang viết'}
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 font-semibold">{e.prompt_title}</div>
                {e.teacher_comment && (
                  <div className="mt-1.5 flex items-center gap-1 text-[11px] text-emerald-600">
                    <CheckCircle2 className="h-3 w-3" /> Có nhận xét GV
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
