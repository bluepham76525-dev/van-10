import React, { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, Info, Landmark, Send } from 'lucide-react';
import { DAK_LAK_TOPICS } from '../data/curriculum.ts';
import { apiFetch, type AuthUser } from '../lib/api.ts';
import { ArtifactTurntable3D } from './three/ArtifactTurntable3D.tsx';

interface ResearchRecord {
  id: number;
  topic_id: string;
  artifact_studied: string;
  verified_sources: string;
  findings: string;
  distinction_note: string;
  created_at: string;
}

interface DakLakCultureViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const DakLakCultureView: React.FC<DakLakCultureViewProps> = ({ user, onRequireLogin }) => {
  const [activeId, setActiveId] = useState(DAK_LAK_TOPICS[0].id);
  const [records, setRecords] = useState<ResearchRecord[]>([]);
  const [verifiedSources, setVerifiedSources] = useState('');
  const [findings, setFindings] = useState('');
  const [distinctionNote, setDistinctionNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const topic = DAK_LAK_TOPICS.find((t) => t.id === activeId) || DAK_LAK_TOPICS[0];

  const loadRecords = () => {
    if (!user) return;
    apiFetch<{ records: ResearchRecord[] }>('/api/daklak/research')
      .then((res) => setRecords(res.records || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadRecords();
  }, [user]);

  useEffect(() => {
    setVerifiedSources(topic.verifiedSources.join('; '));
    setStatusMsg('');
  }, [topic]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!verifiedSources.trim() || !findings.trim()) return;
    setSaving(true);
    setStatusMsg('');
    try {
      await apiFetch('/api/daklak/research', {
        method: 'POST',
        body: JSON.stringify({
          topicId: topic.id,
          artifactStudied: topic.artifactName,
          verifiedSources: verifiedSources.trim(),
          findings: findings.trim(),
          distinctionNote: distinctionNote.trim(),
        }),
      });
      setStatusMsg('Đã lưu Phiếu nghiên cứu văn hóa Đắk Lắk & Di sản vào Hồ sơ học tập!');
      setFindings('');
      setDistinctionNote('');
      loadRecords();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Không thể lưu phiếu nghiên cứu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#C89B3C]/50 bg-[#16382E] text-[#FBF8F1]">
        <img
          src="/src/assets/images/daklak_heritage_1797437689587.jpg"
          alt="Di sản văn hóa Đắk Lắk"
          className="h-44 w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 flex flex-col justify-end p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E5B957]">
            <Landmark className="h-4 w-4" />
            Trường THPT Nguyễn Văn Linh • Phường Hòa Hiệp, tỉnh Đắk Lắk
          </div>
          <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            Góc văn hóa Đắk Lắk & Di sản Sân khấu dân gian
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-[#E8DFCB]">
            Khám phá 6 chuyên đề gắn với Bài 4 (Sử thi Đăm Săn) và Bài 5 (Sân khấu dân gian) qua mô hình hiện vật 3D xoay 360°, luôn phân biệt rõ không gian sử thi hư cấu với tư liệu văn hóa đời thực có nguồn kiểm chứng.
          </p>
        </div>
      </div>

      {/* 6 Topic Cards Strip */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {DAK_LAK_TOPICS.map((t, idx) => {
          const active = t.id === topic.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                  : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase ${active ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}`}>
                Chuyên đề {idx + 1} • {t.artifactName}
              </div>
              <div className="mt-1 font-serif text-sm font-bold">{t.title}</div>
              <div className={`mt-0.5 text-[11px] ${active ? 'text-[#DCD4BE]' : 'text-[#6B5F52]'}`}>{t.unitLink}</div>
            </button>
          );
        })}
      </div>

      {/* Split View: 3D Artifact Turntable + Verified Facts (Left 6) & Research Worksheet (Right 6) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <ArtifactTurntable3D artifactModel={topic.artifactModel} artifactName={topic.artifactName} />

          <div className="rounded-xl border border-[#D8CEBA] bg-white p-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-[#16382E]">{topic.title}</h3>
            <p className="text-[#8C3B2B] font-semibold">{topic.subtitle}</p>

            <div className="mt-3">
              <div className="font-bold text-[#16382E]">Tư liệu văn hóa đã kiểm chứng:</div>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-4 leading-relaxed text-[#383028]">
                {topic.verifiedFacts.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3 rounded-lg border-l-4 border-[#8C3B2B] bg-[#FFF8E7] p-3 text-[#5C3A21]">
              <div className="flex items-center gap-1.5 font-bold text-[#8C3B2B]">
                <Info className="h-4 w-4" />
                Phân biệt Sử thi / Sân khấu mô phỏng với Đời thực:
              </div>
              <p className="mt-1 leading-relaxed">{topic.epicVsRealityNote}</p>
            </div>

            <div className="mt-3 rounded-lg bg-[#FBF8F1] p-3">
              <div className="flex items-center gap-1.5 font-bold text-[#16382E]">
                <BookMarked className="h-3.5 w-3.5 text-[#C89B3C]" />
                Nguồn tài liệu tham khảo kiểm chứng:
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#574D43]">
                {topic.verifiedSources.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Research Worksheet Form */}
        <div className="space-y-4 lg:col-span-6">
          <form onSubmit={handleSubmit} className="space-y-3.5 rounded-xl border border-[#D8CEBA] bg-white p-5 text-xs">
            <div className="border-b border-[#EFE8DA] pb-3">
              <h3 className="font-serif text-xl font-bold text-[#16382E]">
                Phiếu nghiên cứu văn hóa địa phương & di sản
              </h3>
              <p className="mt-1 text-[#574D43]">
                Hoàn thành phiếu để phục vụ trực tiếp bài Báo cáo nghiên cứu Bài 4 – Bài 5 (có trích dẫn và nguồn kiểm chứng).
              </p>
            </div>

            <div className="rounded-lg bg-[#F2F7F4] p-3">
              <div className="font-bold text-[#16382E]">Câu hỏi định hướng nghiên cứu:</div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[#2A332E]">
                {topic.guidingQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block font-bold text-[#16382E]">1. Nguồn tài liệu em đã kiểm chứng *</label>
              <textarea
                required
                rows={2}
                value={verifiedSources}
                onChange={(e) => setVerifiedSources(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 focus:border-[#16382E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#16382E]">2. Phát hiện chính và liên hệ với văn bản SGK *</label>
              <textarea
                required
                rows={4}
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                placeholder="Ghi lại phát hiện của em về hiện vật, phong tục hoặc nghệ thuật truyền thống kèm dẫn chiếu SGK..."
                className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 focus:border-[#16382E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#16382E]">
                3. Ghi chú phân biệt không gian nghệ thuật (sử thi / sân khấu) với tư liệu đời thực
              </label>
              <textarea
                rows={2}
                value={distinctionNote}
                onChange={(e) => setDistinctionNote(e.target.value)}
                placeholder="VD: Rừng Sáp Đen thuộc trí tưởng tượng sử thi, còn kết cấu gian Gah và cầu thang là kiến trúc thực tế của người Ê-đê..."
                className="mt-1 w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-2.5 focus:border-[#16382E] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-semibold text-[#16382E]">{statusMsg}</span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 font-bold text-[#FBF8F1] hover:bg-[#214D40] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {saving ? 'Đang lưu...' : 'Lưu phiếu nghiên cứu'}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-[#D8CEBA] bg-[#FBF8F1] p-4 text-xs">
            <h4 className="font-serif text-sm font-bold text-[#16382E]">
              Phiếu nghiên cứu đã lưu ({records.length})
            </h4>
            {records.length === 0 ? (
              <p className="mt-1.5 text-[#6B5F52]">Chưa có phiếu nghiên cứu nào được lưu.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {records.slice(0, 5).map((r) => (
                  <div key={r.id} className="rounded-lg border border-[#E5D8BF] bg-white p-2.5">
                    <div className="flex items-center justify-between font-bold text-[#16382E]">
                      <span>{r.artifact_studied}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    </div>
                    <p className="mt-1 text-[#383028]">{r.findings}</p>
                    <p className="mt-1 text-[11px] text-[#6B5F52]">Nguồn: {r.verified_sources}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
