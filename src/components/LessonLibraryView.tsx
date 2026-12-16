import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  FileImage,
  Layers,
  MessageCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CURRICULUM_UNITS, type LiteraryWork } from '../data/curriculum.ts';
import { apiFetch, compressImageToDataUrl, type AuthUser } from '../lib/api.ts';

interface LessonLibraryViewProps {
  user: AuthUser | null;
  initialUnitId?: number;
  onOpenScene3D: (sceneId: string) => void;
  onOpenCharacter: (charId: string) => void;
  onOpenSection: (tab: string) => void;
  onRequireLogin: () => void;
}

interface ProgressRow {
  work_id: string;
  completed: number;
  notes: string;
}

interface InfographicRow {
  id: number;
  unit_id: number;
  work_title: string;
  a3_image: string;
  digital_title: string;
  digital_nodes_json: string;
  created_at: string;
}

export const LessonLibraryView: React.FC<LessonLibraryViewProps> = ({
  user,
  initialUnitId,
  onOpenScene3D,
  onOpenCharacter,
  onOpenSection,
  onRequireLogin,
}) => {
  const [activeUnitId, setActiveUnitId] = useState<number>(initialUnitId || 1);
  const [selectedWorkId, setSelectedWorkId] = useState<string>(CURRICULUM_UNITS[0].works[0].id);
  const [subTab, setSubTab] = useState<'lesson' | 'infographic' | 'review'>('lesson');
  const [progressMap, setProgressMap] = useState<Record<string, ProgressRow>>({});
  const [noteInput, setNoteInput] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  // Infographic A3 -> Digital Studio state
  const [infographics, setInfographics] = useState<InfographicRow[]>([]);
  const [a3Image, setA3Image] = useState('');
  const [digitalTitle, setDigitalTitle] = useState('');
  const [digitalNodes, setDigitalNodes] = useState<Array<{ heading: string; detail: string }>>([
    { heading: 'Chủ đề & Tác giả', detail: '' },
    { heading: 'Nhân vật / Hình tượng trung tâm', detail: '' },
    { heading: 'Đặc sắc nghệ thuật (kèm trang SGK)', detail: '' },
  ]);
  const [verifiedInfo, setVerifiedInfo] = useState(false);
  const [infoStatus, setInfoStatus] = useState('');

  useEffect(() => {
    if (initialUnitId && CURRICULUM_UNITS.some((u) => u.id === initialUnitId)) {
      setActiveUnitId(initialUnitId);
      const u = CURRICULUM_UNITS.find((x) => x.id === initialUnitId);
      if (u?.works[0]) setSelectedWorkId(u.works[0].id);
    }
  }, [initialUnitId]);

  const activeUnit = CURRICULUM_UNITS.find((u) => u.id === activeUnitId) || CURRICULUM_UNITS[0];
  const activeWork: LiteraryWork =
    activeUnit.works.find((w) => w.id === selectedWorkId) || activeUnit.works[0];

  useEffect(() => {
    setNoteInput(progressMap[activeWork.id]?.notes || '');
  }, [activeWork.id, progressMap]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ progress: ProgressRow[] }>('/api/lessons/progress')
      .then((res) => {
        const m: Record<string, ProgressRow> = {};
        res.progress.forEach((p) => {
          m[p.work_id] = p;
        });
        setProgressMap(m);
      })
      .catch(() => {});

    apiFetch<{ infographics: InfographicRow[] }>('/api/infographics')
      .then((res) => setInfographics(res.infographics || []))
      .catch(() => {});
  }, [user]);

  const handleSaveProgress = async (completed: boolean) => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setSavingProgress(true);
    try {
      await apiFetch('/api/lessons/progress', {
        method: 'POST',
        body: JSON.stringify({
          unitId: activeUnit.id,
          workId: activeWork.id,
          completed,
          notes: noteInput,
        }),
      });
      setProgressMap((prev) => ({
        ...prev,
        [activeWork.id]: { work_id: activeWork.id, completed: completed ? 1 : 0, notes: noteInput },
      }));
    } finally {
      setSavingProgress(false);
    }
  };

  const handleUploadA3 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1280, 0.8);
      setA3Image(dataUrl);
    } catch (err) {
      setInfoStatus(err instanceof Error ? err.message : 'Lỗi tải ảnh sơ đồ A3.');
    }
  };

  const handleSaveInfographic = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!digitalTitle.trim() || !verifiedInfo) {
      setInfoStatus('Em cần nhập tiêu đề Infographic số và tích chọn xác nhận tự kiểm chứng theo SGK.');
      return;
    }
    setInfoStatus('Đang lưu Infographic...');
    try {
      await apiFetch('/api/infographics', {
        method: 'POST',
        body: JSON.stringify({
          unitId: activeUnit.id,
          workTitle: activeWork.title,
          a3Image,
          digitalTitle: digitalTitle.trim(),
          digitalNodes: digitalNodes.filter((n) => n.heading.trim() || n.detail.trim()),
          verifiedByStudent: true,
        }),
      });
      setInfoStatus('Đã lưu Infographic A3 → Số vào Hồ sơ học tập!');
      setDigitalTitle('');
      setA3Image('');
      setVerifiedInfo(false);
      const refreshed = await apiFetch<{ infographics: InfographicRow[] }>('/api/infographics');
      setInfographics(refreshed.infographics || []);
    } catch (err) {
      setInfoStatus(err instanceof Error ? err.message : 'Không thể lưu Infographic.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Unit Switcher Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8CEBA] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {CURRICULUM_UNITS.map((u) => (
            <button
              key={u.id}
              onClick={() => {
                setActiveUnitId(u.id);
                setSelectedWorkId(u.works[0].id);
                setSubTab('lesson');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                activeUnitId === u.id && subTab !== 'review'
                  ? 'bg-[#16382E] text-[#FBF8F1]'
                  : 'bg-[#F3ECE0] text-[#5C3A21] hover:bg-[#E7DCC7]'
              }`}
            >
              {u.code}: {u.title}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('lesson')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              subTab === 'lesson' ? 'border-[#C89B3C] bg-[#FFF8E7] text-[#16382E]' : 'border-[#D8CEBA] text-[#574D43]'
            }`}
          >
            Bài học & Sơ đồ
          </button>
          <button
            onClick={() => setSubTab('infographic')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              subTab === 'infographic' ? 'border-[#C89B3C] bg-[#FFF8E7] text-[#16382E]' : 'border-[#D8CEBA] text-[#574D43]'
            }`}
          >
            Xưởng Infographic A3 → Số
          </button>
          <button
            onClick={() => setSubTab('review')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              subTab === 'review' ? 'border-[#C89B3C] bg-[#FFF8E7] text-[#16382E]' : 'border-[#D8CEBA] text-[#574D43]'
            }`}
          >
            Ôn tập Học kì I
          </button>
        </div>
      </div>

      {subTab === 'review' && (
        <div className="space-y-4 rounded-xl border border-[#D8CEBA] bg-white p-5">
          <h2 className="font-serif text-2xl font-bold text-[#16382E]">
            Hệ thống hóa Ôn tập Học kì I – Ngữ văn 10 (Tập 1)
          </h2>
          <p className="text-sm text-[#574D43]">
            Bảng ma trận tổng hợp 5 thể loại đọc hiểu, 4 chuyên đề Thực hành tiếng Việt, 3 nhóm kiểu bài viết và 5 chủ đề Nói – Nghe.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#D8CEBA] bg-[#FBF8F1] text-[#16382E]">
                  <th className="p-2.5">Bài học</th>
                  <th className="p-2.5">Văn bản chính & Thực hành đọc</th>
                  <th className="p-2.5">Thực hành tiếng Việt</th>
                  <th className="p-2.5">Viết & Nói – Nghe</th>
                </tr>
              </thead>
              <tbody>
                {CURRICULUM_UNITS.map((u) => (
                  <tr key={u.id} className="border-b border-[#EFE8DA]">
                    <td className="p-2.5 font-bold text-[#16382E]">
                      {u.code}: {u.title}
                      <div className="font-normal text-[#8C3B2B]">{u.sgkRange}</div>
                    </td>
                    <td className="p-2.5">
                      <ul className="list-disc pl-4 space-y-0.5">
                        {u.works.map((w) => (
                          <li key={w.id}>
                            <span className="font-medium">{w.title}</span> ({w.sgkPages})
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-2.5">
                      {u.vietnameseTopic ? (
                        <>
                          <div className="font-semibold text-[#5C3A21]">{u.vietnameseTopic.title}</div>
                          <div className="text-[#6B5F52]">{u.vietnameseTopic.sgkPages}</div>
                        </>
                      ) : (
                        <span className="text-[#6B5F52]">Tổng ôn tích hợp trong báo cáo nghiên cứu</span>
                      )}
                    </td>
                    <td className="p-2.5">
                      <div><strong>Viết:</strong> {u.writingPrompt}</div>
                      <div className="mt-1 text-[#574D43]"><strong>Nói–Nghe:</strong> {u.speakingTopic}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => onOpenSection('games')}
              className="rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
            >
              Mở Đấu trường Tổng ôn Học kì I (250 câu hỏi)
            </button>
            <button
              onClick={() => onOpenSection('vietnamese')}
              className="rounded-lg border border-[#C89B3C] bg-[#FFF8E7] px-4 py-2 text-xs font-bold text-[#5C3A21]"
            >
              Luyện 4 chuyên đề Tiếng Việt
            </button>
          </div>
        </div>
      )}

      {subTab === 'infographic' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-[#D8CEBA] bg-white p-5 lg:col-span-7">
            <div>
              <span className="text-xs font-bold uppercase text-[#C89B3C]">Quy trình Giấy A3 → Infographic Số</span>
              <h3 className="font-serif text-xl font-bold text-[#16382E]">
                Số hóa Sơ đồ tư duy: {activeWork.title}
              </h3>
              <p className="mt-1 text-xs text-[#574D43]">
                Bước 1: Tự vẽ sơ đồ tư duy/infographic trên giấy A3 theo nhóm hoặc cá nhân rồi chụp ảnh tải lên. Bước 2: Chuyển hóa thành các khối thông tin số ngắn gọn và tự kiểm chứng dẫn chiếu trang SGK.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#16382E]">1. Ảnh sơ đồ tư duy giấy A3 của em</label>
              <div className="mt-1.5 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#C89B3C] bg-[#FBF8F1] px-4 py-2.5 text-xs font-semibold text-[#5C3A21] hover:bg-[#FFF6E0]">
                  <FileImage className="h-4 w-4" />
                  Tải ảnh chụp giấy A3 (JPG/PNG)
                  <input type="file" accept="image/*" onChange={handleUploadA3} className="hidden" />
                </label>
                {a3Image && <span className="text-xs font-semibold text-emerald-700">Đã tải ảnh A3!</span>}
              </div>
              {a3Image && (
                <img src={a3Image} alt="Sơ đồ A3" className="mt-3 max-h-56 rounded-lg border border-[#D8CEBA] object-contain" />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#16382E]">2. Tiêu đề Infographic số</label>
              <input
                type="text"
                value={digitalTitle}
                onChange={(e) => setDigitalTitle(e.target.value)}
                placeholder={`VD: Bức tranh tương phản ánh sáng trong ${activeWork.title}`}
                className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] px-3 py-2 text-sm focus:border-[#16382E] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#16382E]">3. Các nhánh nội dung số hóa</span>
                <button
                  type="button"
                  onClick={() => setDigitalNodes((n) => [...n, { heading: '', detail: '' }])}
                  className="inline-flex items-center gap-1 rounded-md bg-[#F3ECE0] px-2.5 py-1 text-xs font-semibold text-[#5C3A21]"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm nhánh
                </button>
              </div>
              {digitalNodes.map((node, i) => (
                <div key={i} className="rounded-lg border border-[#E5D8BF] bg-[#FBF8F1] p-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={node.heading}
                      onChange={(e) =>
                        setDigitalNodes((prev) =>
                          prev.map((item, idx) => (idx === i ? { ...item, heading: e.target.value } : item))
                        )
                      }
                      placeholder="Tên nhánh kiến thức..."
                      className="flex-1 rounded border border-[#D8CEBA] bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                    {digitalNodes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDigitalNodes((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-[#8C3B2B] hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={node.detail}
                    onChange={(e) =>
                      setDigitalNodes((prev) =>
                        prev.map((item, idx) => (idx === i ? { ...item, detail: e.target.value } : item))
                      )
                    }
                    placeholder="Nội dung tóm lược kèm số trang SGK..."
                    className="mt-2 w-full rounded border border-[#D8CEBA] bg-white p-2 text-xs"
                  />
                </div>
              ))}
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-[#C89B3C]/50 bg-[#FFF8E7] p-3 text-xs text-[#5C3A21]">
              <input
                type="checkbox"
                checked={verifiedInfo}
                onChange={(e) => setVerifiedInfo(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Em xác nhận đã tự đối chiếu thông tin, tên tác phẩm, tên tác giả và số trang trên Infographic này với SGK Ngữ văn 10 Tập 1.
              </span>
            </label>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#16382E]">{infoStatus}</span>
              <button
                type="button"
                onClick={() => void handleSaveInfographic()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
              >
                <Save className="h-4 w-4" />
                Lưu Infographic vào Hồ sơ
              </button>
            </div>
          </div>

          {/* Live Preview & Saved Infographics */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-[#C89B3C] bg-[#16382E] p-5 text-[#FBF8F1]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#E5B957]">
                Xem trước Infographic số • {activeUnit.code}
              </div>
              <h4 className="mt-1 font-serif text-lg font-bold">
                {digitalTitle || `Sơ đồ: ${activeWork.title}`}
              </h4>
              <div className="mt-3 space-y-2">
                {digitalNodes.map((n, i) => (
                  <div key={i} className="rounded-lg border border-[#C89B3C]/35 bg-[#1F4A3D] p-2.5 text-xs">
                    <div className="font-bold text-[#F5D68E]">{n.heading || `Nhánh ${i + 1}`}</div>
                    <p className="mt-0.5 text-[#E5DEC9]">{n.detail || 'Nội dung nhánh sẽ hiển thị tại đây...'}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
              <h4 className="font-serif text-sm font-bold text-[#16382E]">
                Sản phẩm Infographic đã lưu ({infographics.length})
              </h4>
              {infographics.length === 0 ? (
                <p className="mt-2 text-xs text-[#6B5F52]">Chưa có sản phẩm nào. Hãy tạo Infographic đầu tiên của em!</p>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {infographics.slice(0, 5).map((item) => (
                    <div key={item.id} className="rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] p-2.5 text-xs">
                      <div className="font-bold text-[#16382E]">{item.digital_title}</div>
                      <div className="text-[11px] text-[#8C3B2B]">
                        Bài {item.unit_id} • {item.work_title}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'lesson' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Works List in Active Unit */}
          <div className="space-y-3 lg:col-span-4">
            <div className="overflow-hidden rounded-xl border border-[#D8CEBA] bg-white">
              <img src={activeUnit.coverImage} alt={activeUnit.title} className="h-36 w-full object-cover" />
              <div className="p-4">
                <div className="text-xs font-bold uppercase text-[#8C3B2B]">
                  {activeUnit.code} • {activeUnit.sgkRange}
                </div>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-[#16382E]">{activeUnit.title}</h2>
                <p className="mt-1 text-xs text-[#574D43]">{activeUnit.subtitle}</p>
              </div>
            </div>

            <div className="space-y-2">
              {activeUnit.works.map((w) => {
                const isDone = progressMap[w.id]?.completed === 1;
                const active = w.id === activeWork.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => setSelectedWorkId(w.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                        : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={active ? 'font-bold text-[#E5B957]' : 'font-semibold text-[#8C3B2B]'}>
                        {w.isPracticeReading ? 'Thực hành đọc' : w.genre} • {w.sgkPages}
                      </span>
                      {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    </div>
                    <div className="mt-1 font-serif text-sm font-bold">{w.title}</div>
                    <div className={`mt-0.5 text-xs ${active ? 'text-[#DCD4BE]' : 'text-[#6B5F52]'}`}>{w.author}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Structured Pedagogical Lesson Detail */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-xl border border-[#D8CEBA] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE8DA] pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8C3B2B]">
                    {activeWork.genre} • {activeWork.sgkPages}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-bold text-[#16382E]">{activeWork.title}</h3>
                  <p className="text-sm font-medium text-[#5C3A21]">Tác giả / Xuất xứ: {activeWork.author}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeWork.relatedSceneId && (
                    <button
                      onClick={() => onOpenScene3D(activeWork.relatedSceneId!)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-3 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#E5B957]" />
                      Mở Không gian 3D
                    </button>
                  )}
                  {activeWork.relatedCharacterIds?.[0] && (
                    <button
                      onClick={() => onOpenCharacter(activeWork.relatedCharacterIds![0])}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3 py-2 text-xs font-bold text-[#13241E] hover:bg-[#D7AA49]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Gặp nhân vật AI
                    </button>
                  )}
                </div>
              </div>

              {/* Objectives & Warmup */}
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#E5D8BF] bg-[#FBF8F1] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#16382E]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />
                    Yêu cầu cần đạt
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#383028]">
                    {activeWork.objectives.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#E5D8BF] bg-[#FFF8E7] p-3.5">
                  <div className="text-xs font-bold text-[#8C3B2B]">Khởi động gợi mở</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#383028]">{activeWork.warmup}</p>
                  <div className="mt-2.5 text-xs font-bold text-[#16382E]">Giới thiệu ngắn:</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#473E35]">{activeWork.authorWorkIntro}</p>
                </div>
              </div>

              {/* 3 Reading Stages: Before / During / After */}
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  { title: '1. Trước khi đọc', items: activeWork.beforeReading },
                  { title: '2. Trong khi đọc', items: activeWork.duringReading },
                  { title: '3. Sau khi đọc', items: activeWork.afterReading },
                ].map((stage) => (
                  <div key={stage.title} className="rounded-lg border border-[#E6DEC9] bg-white p-3">
                    <div className="text-xs font-bold text-[#16382E]">{stage.title}</div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#473E35]">
                      {stage.items.map((it, idx) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Mindmap Visual Branches */}
              <div className="mt-4 rounded-xl border border-[#C89B3C]/45 bg-[#FBF8F1] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#16382E]">
                  <Layers className="h-4 w-4 text-[#C89B3C]" />
                  Sơ đồ tư duy tóm lược kiến thức trọng tâm
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {activeWork.mindmapBranches.map((branch, idx) => (
                    <div key={idx} className="rounded-lg border border-[#D8CEBA] bg-white p-3">
                      <div className="font-serif text-xs font-bold text-[#8C3B2B]">{branch.label}</div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#383028]">
                        {branch.items.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Read-Write-Apply tasks */}
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-lg bg-[#F2F7F4] p-3">
                  <strong className="text-[#16382E]">Kết nối Đọc – Viết:</strong>
                  <p className="mt-1 text-[#2A332E]">{activeWork.readWriteConnection}</p>
                </div>
                <div className="rounded-lg bg-[#FAF4E8] p-3">
                  <strong className="text-[#5C3A21]">Vận dụng & Trải nghiệm:</strong>
                  <p className="mt-1 text-[#3E3228]">{activeWork.applicationTask}</p>
                </div>
              </div>

              {/* Student Personal Notes & Completion Tracker */}
              <div className="mt-4 border-t border-[#EFE8DA] pt-4">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#16382E]">
                  <BookOpen className="h-3.5 w-3.5 text-[#C89B3C]" />
                  Ghi chú tự học & đánh dấu hoàn thành bài học:
                </label>
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Ghi lại 1 ý tâm đắc hoặc câu hỏi em muốn hỏi cô giáo trên lớp..."
                  className="mt-2 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 text-xs focus:border-[#16382E] focus:outline-none"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      disabled={savingProgress}
                      onClick={() => void handleSaveProgress(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-3.5 py-2 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {progressMap[activeWork.id]?.completed ? 'Đã hoàn thành (Cập nhật)' : 'Đánh dấu hoàn thành'}
                    </button>
                    <button
                      onClick={() => onOpenSection('journal')}
                      className="rounded-lg border border-[#C89B3C] bg-[#FFF8E7] px-3.5 py-2 text-xs font-bold text-[#5C3A21]"
                    >
                      Ghi Nhật kí đọc sách →
                    </button>
                  </div>
                  <span className="text-[11px] text-[#6B5F52]">
                    Ghi chú đồng bộ trực tiếp vào Hồ sơ học tập số
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
