import React, { useEffect, useState } from 'react';
import { BarChart3, MessageSquare, Mic, MicOff, Plus, Send, Sparkles, Users } from 'lucide-react';
import { CURRICULUM_UNITS } from '../data/curriculum.ts';
import { apiFetch, type AuthUser } from '../lib/api.ts';

const FORUM_8_FORMATS = [
  'Tọa đàm văn học',
  'Câu lạc bộ đọc sách',
  'Tranh biện hai chiều',
  'Phiên tòa văn học',
  'Phỏng vấn nhân vật',
  'Thuyết trình báo cáo nghiên cứu',
  'Sân khấu hóa trích đoạn',
  'Triển lãm sản phẩm số & phản hồi',
];

interface TopicRow {
  id: number;
  unit_id: number;
  format_type: string;
  title: string;
  description: string;
  group_assignment: string;
  time_limit_min: number;
  created_at: string;
}

interface PostRow {
  id: number;
  topic_id: number;
  student_code: string;
  full_name: string;
  class_name: string;
  stance: string;
  content: string;
  transcript: string;
  ai_clarity_feedback: string;
  created_at: string;
}

interface VoteRow {
  topic_id: number;
  phase: 'pre' | 'post';
  choice: 'agree' | 'disagree' | 'neutral';
  cnt: number;
}

interface LiteraryForumViewProps {
  user: AuthUser | null;
  onRequireLogin: () => void;
}

export const LiteraryForumView: React.FC<LiteraryForumViewProps> = ({ user, onRequireLogin }) => {
  const [topics, setTopics] = useState<TopicRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [votes, setVotes] = useState<VoteRow[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [stance, setStance] = useState<'agree' | 'disagree' | 'neutral'>('agree');
  const [content, setContent] = useState('');
  const [transcript, setTranscript] = useState('');
  const [aiClarityFeedback, setAiClarityFeedback] = useState('');
  const [recording, setRecording] = useState(false);
  const [busyAi, setBusyAi] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Teacher create topic modal
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newUnitId, setNewUnitId] = useState(1);
  const [newFormat, setNewFormat] = useState(FORUM_8_FORMATS[0]);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newGroup, setNewGroup] = useState('4 lớp 10A8, 10A10, 10A12, 10A13');

  const loadForum = () => {
    if (!user) return;
    apiFetch<{ topics: TopicRow[]; posts: PostRow[]; votes: VoteRow[] }>('/api/forum/topics')
      .then((res) => {
        setTopics(res.topics || []);
        setPosts(res.posts || []);
        setVotes(res.votes || []);
        if (!selectedTopicId && res.topics?.length) {
          setSelectedTopicId(res.topics[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadForum();
  }, [user]);

  const activeTopic = topics.find((t) => t.id === selectedTopicId) || topics[0];
  const topicPosts = activeTopic ? posts.filter((p) => p.topic_id === activeTopic.id) : [];

  const getVoteCounts = (phase: 'pre' | 'post') => {
    if (!activeTopic) return { agree: 0, disagree: 0, neutral: 0, total: 0 };
    const filtered = votes.filter((v) => v.topic_id === activeTopic.id && v.phase === phase);
    const agree = Number(filtered.find((v) => v.choice === 'agree')?.cnt || 0);
    const disagree = Number(filtered.find((v) => v.choice === 'disagree')?.cnt || 0);
    const neutral = Number(filtered.find((v) => v.choice === 'neutral')?.cnt || 0);
    return { agree, disagree, neutral, total: agree + disagree + neutral };
  };

  const handleVote = async (phase: 'pre' | 'post', choice: 'agree' | 'disagree' | 'neutral') => {
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!activeTopic) return;
    await apiFetch('/api/forum/vote', {
      method: 'POST',
      body: JSON.stringify({ topicId: activeTopic.id, phase, choice }),
    });
    loadForum();
    setStatusMsg(`Đã ghi nhận bình chọn ${phase === 'pre' ? 'TRƯỚC' : 'SAU'} tranh biện!`);
  };

  const handleVoiceRecord = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusMsg('Trình duyệt chưa hỗ trợ thu âm chuyển lời nói tiếng Việt. Em hãy nhập trực tiếp văn bản bài nói.');
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    rec.lang = 'vi-VN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onstart = () => setRecording(true);
    rec.onend = () => setRecording(false);
    rec.onerror = () => setRecording(false);
    rec.onresult = (e) => {
      const spoken = e.results[0]?.[0]?.transcript || '';
      if (spoken) {
        setTranscript((prev) => (prev ? `${prev} ${spoken}` : spoken));
        if (!content) setContent(spoken);
      }
    };
    rec.start();
  };

  const handleAnalyzeSpeech = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    const text = (transcript || content).trim();
    if (!text) return;
    setBusyAi(true);
    try {
      const res = await apiFetch<{ feedback: string }>('/api/ai/speech-feedback', {
        method: 'POST',
        body: JSON.stringify({ transcript: text, topicTitle: activeTopic?.title }),
      });
      setAiClarityFeedback(res.feedback);
    } catch {
      const words = text.split(/\s+/).filter(Boolean).length;
      setAiClarityFeedback(
        `• Độ rõ ý chính: Bài nói dài khoảng ${words} từ, bước đầu nêu rõ quan điểm.\n• Bố cục: Hãy đảm bảo đủ 3 phần (Mở đầu nêu vấn đề – 2 lí lẽ kèm bằng chứng SGK – Kết luận kêu gọi trao đổi).\n• Từ nối: Nên thêm các từ liên kết rõ ràng ("Thứ nhất", "Theo SGK trang...", "Từ đó em cho rằng").\n(Lưu ý: AI chỉ nhận xét độ rõ ràng lời nói quan sát được, không đánh giá cảm xúc hay năng lực cá nhân.)`
      );
    } finally {
      setBusyAi(false);
    }
  };

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!activeTopic || !content.trim()) return;
    await apiFetch('/api/forum/posts', {
      method: 'POST',
      body: JSON.stringify({
        topicId: activeTopic.id,
        stance,
        content: content.trim(),
        transcript: transcript.trim(),
        aiClarityFeedback,
      }),
    });
    setContent('');
    setTranscript('');
    setAiClarityFeedback('');
    setStatusMsg('Đã đăng ý kiến / bài nói lên Diễn đàn văn học!');
    loadForum();
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await apiFetch('/api/forum/topics', {
      method: 'POST',
      body: JSON.stringify({
        unitId: newUnitId,
        formatType: newFormat,
        title: newTitle.trim(),
        description: newDesc.trim(),
        groupAssignment: newGroup.trim(),
      }),
    });
    setShowNewTopic(false);
    setNewTitle('');
    setNewDesc('');
    loadForum();
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-[#C89B3C]/50 bg-white p-8 text-center">
        <MessageSquare className="mx-auto h-10 w-10 text-[#C89B3C]" />
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#16382E]">Diễn đàn văn học – Nói, Nghe & Tranh biện</h2>
        <p className="mx-auto mt-2 max-w-lg text-xs text-[#574D43]">
          Hỗ trợ 8 hình thức tổ chức thảo luận, bình chọn Trước – Sau tranh biện và luyện nói tiếng Việt có nhận xét độ rõ ràng. Vui lòng đăng nhập bằng Mã học sinh hoặc tài khoản Giáo viên để tham gia.
        </p>
        <button
          onClick={onRequireLogin}
          className="mt-4 rounded-lg bg-[#16382E] px-5 py-2.5 text-xs font-bold text-[#FBF8F1] hover:bg-[#214D40]"
        >
          Đăng nhập tham gia Diễn đàn
        </button>
      </div>
    );
  }

  const preVotes = getVoteCounts('pre');
  const postVotes = getVoteCounts('post');

  return (
    <div className="space-y-5">
      {/* Header & 8 Formats Reference */}
      <div className="rounded-xl border border-[#D8CEBA] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#C89B3C]">
              8 Hình thức Nói – Nghe & Tranh biện văn học lớp 10
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#16382E]">Diễn đàn Văn học sống 10</h2>
          </div>
          {user.role === 'teacher' && (
            <button
              onClick={() => setShowNewTopic((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-3.5 py-2 text-xs font-bold text-[#FBF8F1]"
            >
              <Plus className="h-4 w-4" /> Mở chủ đề diễn đàn mới
            </button>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {FORUM_8_FORMATS.map((f) => (
            <span key={f} className="rounded-md border border-[#E5D8BF] bg-[#FBF8F1] px-2.5 py-1 text-[11px] font-medium text-[#5C3A21]">
              {f}
            </span>
          ))}
        </div>

        {showNewTopic && user.role === 'teacher' && (
          <form onSubmit={handleCreateTopic} className="mt-4 space-y-3 rounded-xl border border-[#C89B3C] bg-[#FFF8E7] p-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={newUnitId}
                onChange={(e) => setNewUnitId(Number(e.target.value))}
                className="rounded-lg border border-[#D8CEBA] bg-white px-2.5 py-2"
              >
                {CURRICULUM_UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code}: {u.title}
                  </option>
                ))}
              </select>
              <select
                value={newFormat}
                onChange={(e) => setNewFormat(e.target.value)}
                className="rounded-lg border border-[#D8CEBA] bg-white px-2.5 py-2"
              >
                {FORUM_8_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                placeholder="Phân nhóm tham gia"
                className="rounded-lg border border-[#D8CEBA] bg-white px-2.5 py-2"
              />
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên chủ đề tọa đàm / tranh biện..."
              className="w-full rounded-lg border border-[#D8CEBA] bg-white px-3 py-2"
            />
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Gợi ý câu hỏi thảo luận và tiêu chí lắng nghe – phản biện..."
              className="w-full rounded-lg border border-[#D8CEBA] bg-white p-2.5"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewTopic(false)} className="rounded-lg px-3 py-1.5 font-semibold text-[#5C3A21]">
                Hủy
              </button>
              <button type="submit" className="rounded-lg bg-[#16382E] px-4 py-1.5 font-bold text-[#FBF8F1]">
                Tạo chủ đề
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Main Split: Topic List + Active Debate Room */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-4">
          {topics.map((t) => {
            const active = activeTopic?.id === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTopicId(t.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#C89B3C] bg-[#16382E] text-[#FBF8F1]'
                    : 'border-[#D8CEBA] bg-white text-[#1E1A16] hover:border-[#C89B3C]'
                }`}
              >
                <div className={`text-[10px] font-bold uppercase ${active ? 'text-[#E5B957]' : 'text-[#8C3B2B]'}`}>
                  Bài {t.unit_id} • {t.format_type}
                </div>
                <div className="mt-1 font-serif text-sm font-bold">{t.title}</div>
                <div className={`mt-1 flex items-center gap-1 text-[11px] ${active ? 'text-[#DCD4BE]' : 'text-[#6B5F52]'}`}>
                  <Users className="h-3 w-3" /> {t.group_assignment} • {t.time_limit_min} phút
                </div>
              </button>
            );
          })}
        </div>

        {activeTopic && (
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-xl border border-[#D8CEBA] bg-white p-5">
              <span className="text-xs font-bold uppercase text-[#8C3B2B]">
                {activeTopic.format_type} • Bài {activeTopic.unit_id}
              </span>
              <h3 className="mt-1 font-serif text-xl font-bold text-[#16382E]">{activeTopic.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#473E35]">{activeTopic.description}</p>

              {/* Pre vs Post Debate Voting Comparison */}
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#E5D8BF] bg-[#FBF8F1] p-3.5 md:grid-cols-2">
                {(['pre', 'post'] as const).map((phase) => {
                  const v = phase === 'pre' ? preVotes : postVotes;
                  const pctAgree = v.total ? Math.round((v.agree / v.total) * 100) : 0;
                  const pctDisagree = v.total ? Math.round((v.disagree / v.total) * 100) : 0;
                  return (
                    <div key={phase} className="rounded-lg bg-white p-3 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#16382E]">
                        <span className="flex items-center gap-1">
                          <BarChart3 className="h-3.5 w-3.5 text-[#C89B3C]" />
                          Bình chọn {phase === 'pre' ? 'TRƯỚC' : 'SAU'} thảo luận
                        </span>
                        <span className="text-[11px] font-normal text-[#6B5F52]">{v.total} phiếu</span>
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span>Đồng tình: {v.agree} ({pctAgree}%)</span>
                          <span>Phản biện: {v.disagree} ({pctDisagree}%)</span>
                        </div>
                        <div className="flex h-2.5 overflow-hidden rounded-full bg-[#EFE8DA]">
                          <div style={{ width: `${pctAgree}%` }} className="bg-[#16382E]" />
                          <div style={{ width: `${pctDisagree}%` }} className="bg-[#8C3B2B]" />
                        </div>
                      </div>
                      <div className="mt-2.5 flex gap-1.5">
                        <button
                          onClick={() => void handleVote(phase, 'agree')}
                          className="flex-1 rounded bg-[#16382E] py-1 text-[11px] font-bold text-white"
                        >
                          Đồng tình
                        </button>
                        <button
                          onClick={() => void handleVote(phase, 'neutral')}
                          className="flex-1 rounded bg-[#E5D8BF] py-1 text-[11px] font-bold text-[#5C3A21]"
                        >
                          Trung lập
                        </button>
                        <button
                          onClick={() => void handleVote(phase, 'disagree')}
                          className="flex-1 rounded bg-[#8C3B2B] py-1 text-[11px] font-bold text-white"
                        >
                          Phản biện
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Post & Voice Recording Form */}
              <form onSubmit={handleSubmitPost} className="mt-4 space-y-3 border-t border-[#EFE8DA] pt-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#16382E]">Lập trường:</span>
                    {(['agree', 'neutral', 'disagree'] as const).map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setStance(st)}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          stance === st ? 'bg-[#16382E] text-white' : 'bg-[#F3ECE0] text-[#5C3A21]'
                        }`}
                      >
                        {st === 'agree' ? 'Ủng hộ' : st === 'disagree' ? 'Phản biện' : 'Trao đổi mở'}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleVoiceRecord}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                        recording ? 'bg-[#8C3B2B] text-white' : 'bg-[#FFF8E7] border border-[#C89B3C] text-[#5C3A21]'
                      }`}
                    >
                      {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {recording ? 'Đang nghe...' : 'Thu giọng nói tiếng Việt'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAi || (!transcript.trim() && !content.trim())}
                      onClick={() => void handleAnalyzeSpeech()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#C89B3C] px-3 py-1.5 font-bold text-[#13241E] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {busyAi ? 'Đang góp ý...' : 'Góp ý độ rõ bài nói'}
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Trình bày luận điểm, dẫn chứng SGK hoặc ghi chú phản biện văn minh của em..."
                  className="w-full rounded-lg border border-[#D8CEBA] bg-[#FBF8F1] p-3 focus:border-[#16382E] focus:outline-none"
                />

                {aiClarityFeedback && (
                  <div className="whitespace-pre-wrap rounded-lg border-l-4 border-[#C89B3C] bg-[#FFF8E7] p-3 text-[#5C3A21]">
                    <div className="font-bold text-[#16382E]">Nhận xét độ rõ ràng lời nói (chỉ dựa trên yếu tố quan sát được):</div>
                    <p className="mt-1">{aiClarityFeedback}</p>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#16382E]">{statusMsg}</span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16382E] px-4 py-2 font-bold text-[#FBF8F1] hover:bg-[#214D40]"
                  >
                    <Send className="h-3.5 w-3.5" /> Gửi bài thảo luận
                  </button>
                </div>
              </form>
            </div>

            {/* Discussion Posts Stream */}
            <div className="space-y-2.5">
              <h4 className="font-serif text-base font-bold text-[#16382E]">
                Ý kiến và bài thuyết trình đã chia sẻ ({topicPosts.length})
              </h4>
              {topicPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D8CEBA] bg-white p-5 text-center text-xs text-[#6B5F52]">
                  Chưa có ý kiến nào ở chủ đề này. Em hãy là người mở lời đầu tiên nhé!
                </div>
              ) : (
                topicPosts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#D8CEBA] bg-white p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-[#16382E]">
                        {p.full_name} <span className="font-mono text-[#8C3B2B]">({p.student_code} – {p.class_name})</span>
                      </div>
                      <span className="rounded bg-[#F3ECE0] px-2 py-0.5 text-[11px] font-semibold text-[#5C3A21]">
                        {p.stance === 'agree' ? 'Ủng hộ' : p.stance === 'disagree' ? 'Phản biện' : 'Trao đổi'}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-[#2C251F]">{p.content}</p>
                    {p.ai_clarity_feedback && (
                      <div className="mt-2 rounded bg-[#FBF8F1] p-2 text-[11px] text-[#574D43]">
                        <strong>Góp ý độ rõ lời nói:</strong> {p.ai_clarity_feedback}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
