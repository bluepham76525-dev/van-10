import React, { useEffect, useState } from 'react';
import { BookHeart, Camera, CheckCircle2, Clock, Send } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum.ts';
import { apiFetch, compressImageToDataUrl, type AuthUser } from '../lib/api.ts';

interface JournalRow {
  id: number;
  unit_id: number;
  work_title: string;
  read_date: string;
  impressive_detail: string;
  notable_language: string;
  personal_reflection: string;
  sgk_pages: string;
  question_1: string;
  question_2: string;
  handwriting_image: string;
  teacher_status: 'pending' | 'approved' | 'revision_needed';
  teacher_comment: string;
  created_at: string;
}

interface ReadingJournalViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const ReadingJournalView: React.FC<ReadingJournalViewProps> = ({ user, onRequireLogin }) => {
  const [journals, setJournals] = useState<JournalRow[]>([]);
  const [unitId, setUnitId] = useState(1);
  const [workTitle, setWorkTitle] = useState(CURRICULUM_UNITS[0].works[2].title);
  const [readDate, setReadDate] = useState(new Date().toISOString().slice(0, 10));
  const [sgkPages, setSgkPages] = useState('Trang 22–28');
  const [impressiveDetail, setImpressiveDetail] = useState('');
  const [notableLanguage, setNotableLanguage] = useState('');
  const [personalReflection, setPersonalReflection] = useState('');
  const [question1, setQuestion1] = useState('');
  const [question2, setQuestion2] = useState('');
  const [handwritingImage, setHandwritingImage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadJournals = () => {
    if (!user) return;
    apiFetch<{ journals: JournalRow[] }>('/api/journals')
      .then((res) => setJournals(res.journals || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadJournals();
  }, [user]);

  const currentUnit = CURRICULUM_UNITS.find((u) => u.id === unitId) || CURRICULUM_UNITS[0];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1300, 0.8);
      setHandwritingImage(dataUrl);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Lỗi tải ảnh trang nhật kí viết tay.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    setSubmitting(true);
    setStatusMsg('');
    try {
      await apiFetch('/api/journals', {
        method: 'POST',
        body: JSON.stringify({
          unitId,
          workTitle,
          readDate,
          sgkPages,
          impressiveDetail,
          notableLanguage,
          personalReflection,
          question1,
          question2,
          handwritingImage,
        }),
      });
      setStatusMsg('Đã nộp Nhật kí đọc sách thành công và đồng bộ vào Hồ sơ học tập!');
      setImpressiveDetail('');
      setNotableLanguage('');
      setPersonalReflection('');
      setQuestion1('');
      setQuestion2('');
      setHandwritingImage('');
      loadJournals();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Không thể nộp nhật kí lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Journal Entry Form */}
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[#D8CEBA] bg-white p-5 lg:col-span-7">
        <div className="border-b border-[#EFE8DA] pb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C89B3C]">
            <BookHeart className="h-4 w-4" />
            Thói quen đọc sâu – Ghi chép thật trước giờ học
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#16382E]">Nhật kí đọc sách Ngữ văn 10</h2>
          <p className="mt-1 text-xs text-[#574D43]">
            Khuyến khích em viết tay vào sổ đọc sách trước, chụp ảnh đính kèm và tóm tắt các phát hiện kèm số trang SGK để mang lên lớp thảo luận.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-[#16382E]">Bài học</label>
            <select
              value={unitId}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setUnitId(nextId);
                const u = CURRICULUM_UNITS.find((x) => x.id === nextId);
                if (u?.works[0]) {
                  setWorkTitle(u.works[0].title);
                  setSgkPages(u.works[0].sgkPages);
                }
              }}
              className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2 text-xs font-medium"
            >
              {CURRICULUM_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code}: {u.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#16382E]">Tác phẩm</label>
            <select
              value={workTitle}
              onChange={(e) => {
                setWorkTitle(e.target.value);
                const w = currentUnit.works.find((x) => x.title === e.target.value);
                if (w) setSgkPages(w.sgkPages);
              }}
              className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2.5 py-2 text-xs font-medium"
            >
              {currentUnit.works.map((w) => (
                <option key={w.id} value={w.title}>
                  {w.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#16382E]">Trang SGK & Ngày đọc</label>
            <div className="mt-1 flex gap-1.5">
              <input
                type="text"
                value={sgkPages}
                onChange={(e) => setSgkPages(e.target.value)}
                placeholder="VD: tr. 25–26"
                required
                className="w-1/2 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-2 text-xs"
              />
              <input
                type="date"
                value={readDate}
                onChange={(e) => setReadDate(e.target.value)}
                className="w-1/2 rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-2 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#16382E]">
            1. Ảnh chụp trang Nhật kí đọc sách viết tay (Khuyến khích – che thông tin nhạy cảm nếu có)
          </label>
          <div className="mt-1.5 flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#C89B3C] bg-[#FBF8F1] px-3.5 py-2 text-xs font-semibold text-[#5C3A21] hover:bg-[#FFF6E0]">
              <Camera className="h-4 w-4" />
              Chụp / Chọn ảnh trang sổ viết tay
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            {handwritingImage && (
              <button
                type="button"
                onClick={() => setHandwritingImage('')}
                className="text-xs font-semibold text-[#8C3B2B] underline"
              >
                Xóa ảnh
              </button>
            )}
          </div>
          {handwritingImage && (
            <img
              src={handwritingImage}
              alt="Ảnh nhật kí viết tay"
              className="mt-2.5 max-h-52 rounded-lg border border-[#D8CEBA] object-contain"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-[#16382E]">2. Chi tiết / hình ảnh ấn tượng nhất *</label>
          <textarea
            required
            rows={2}
            value={impressiveDetail}
            onChange={(e) => setImpressiveDetail(e.target.value)}
            placeholder="Chi tiết nào trong tác phẩm khiến em dừng lại suy nghĩ lâu nhất? (Kèm vị trí trang SGK)"
            className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 text-xs focus:border-[#16382E] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#16382E]">3. Từ ngữ, câu văn / câu thơ đáng chú ý</label>
          <textarea
            rows={2}
            value={notableLanguage}
            onChange={(e) => setNotableLanguage(e.target.value)}
            placeholder="Ghi lại từ Hán Việt, từ láy, định ngữ sử thi hoặc câu thoại giàu sức gợi..."
            className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 text-xs focus:border-[#16382E] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#16382E]">4. Cảm nhận và suy nghĩ riêng của em *</label>
          <textarea
            required
            rows={3}
            value={personalReflection}
            onChange={(e) => setPersonalReflection(e.target.value)}
            placeholder="Chia sẻ rung động thật, liên hệ cuộc sống hoặc góc nhìn riêng của em..."
            className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 text-xs focus:border-[#16382E] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#16382E]">5a. Câu hỏi thảo luận 1 gửi lớp</label>
            <input
              type="text"
              value={question1}
              onChange={(e) => setQuestion1(e.target.value)}
              placeholder="Điều em còn băn khoăn muốn trao đổi..."
              className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#16382E]">5b. Câu hỏi thảo luận 2 gửi lớp</label>
            <input
              type="text"
              value={question2}
              onChange={(e) => setQuestion2(e.target.value)}
              placeholder="Góc nhìn phản biện hoặc liên hệ thực tế..."
              className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-xs font-semibold text-[#16382E]">{statusMsg}</span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Đang lưu...' : 'Nộp Nhật kí đọc sách'}
          </button>
        </div>
      </form>

      {/* Right: Submitted Reading Journals */}
      <div className="space-y-3 lg:col-span-5">
        <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4">
          <h3 className="font-serif text-lg font-bold text-[#16382E]">
            Sổ Nhật kí đã nộp ({journals.length})
          </h3>
          <p className="text-xs text-[#574D43]">
            Mọi nhật kí của em được lưu bền vững để giáo viên nhận xét và tính vào Hồ sơ học tập số.
          </p>
        </div>

        {journals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#C89B3C]/60 bg-white p-6 text-center text-xs text-[#6B5F52]">
            {user
              ? 'Em chưa nộp trang Nhật kí đọc sách nào. Hãy ghi trang đầu tiên ngay bên trái!'
              : 'Vui lòng đăng nhập bằng Mã học sinh để xem và lưu Nhật kí đọc sách.'}
          </div>
        ) : (
          <div className="max-h-[700px] space-y-3 overflow-y-auto pr-1">
            {journals.map((j) => (
              <div key={j.id} className="rounded-xl border border-[#D8CEBA] bg-white p-4 text-xs shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#8C3B2B]">
                      Bài {j.unit_id} • {j.sgk_pages} • {j.read_date}
                    </div>
                    <h4 className="font-serif text-base font-bold text-[#16382E]">{j.work_title}</h4>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      j.teacher_status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : j.teacher_status === 'revision_needed'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#F3ECE0] text-[#5C3A21]'
                    }`}
                  >
                    {j.teacher_status === 'approved' ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> GV đã duyệt
                      </>
                    ) : j.teacher_status === 'revision_needed' ? (
                      'Cần bổ sung'
                    ) : (
                      <>
                        <Clock className="h-3 w-3" /> Chờ GV xem
                      </>
                    )}
                  </span>
                </div>

                {j.handwriting_image && (
                  <img
                    src={j.handwriting_image}
                    alt="Nhật kí viết tay"
                    className="mt-2.5 max-h-40 w-full rounded-lg border border-[#EFE8DA] object-cover"
                  />
                )}

                <div className="mt-2.5 space-y-1.5 text-[#383028]">
                  <p>
                    <strong>Chi tiết ấn tượng:</strong> {j.impressive_detail}
                  </p>
                  {j.notable_language && (
                    <p>
                      <strong>Ngôn từ chú ý:</strong> {j.notable_language}
                    </p>
                  )}
                  <p>
                    <strong>Cảm nhận:</strong> {j.personal_reflection}
                  </p>
                  {(j.question_1 || j.question_2) && (
                    <div className="rounded-lg bg-[#FBF8F1] p-2">
                      <strong>Câu hỏi thảo luận:</strong>
                      {j.question_1 && <div>• {j.question_1}</div>}
                      {j.question_2 && <div>• {j.question_2}</div>}
                    </div>
                  )}
                  {j.teacher_comment && (
                    <div className="rounded-lg border-l-4 border-[#16382E] bg-[#F2F7F4] p-2.5 text-[#16382E]">
                      <strong>Nhận xét của Giáo viên:</strong> {j.teacher_comment}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
