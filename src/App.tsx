import React, { useEffect, useState } from 'react';
import {
  BookCheck,
  BookHeart,
  BookOpen,
  Compass,
  FolderOpen,
  Gamepad2,
  Home,
  Landmark,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  PenTool,
  Shield,
  X,
} from 'lucide-react';
import { apiFetch, setAuthToken, type AuthStatus, type AuthUser } from './lib/api.ts';
import { HomeLibrary3D } from './components/three/HomeLibrary3D.tsx';
import { LiteraryWorld3D } from './components/three/LiteraryWorld3D.tsx';
import { CharacterStudio3D } from './components/three/CharacterStudio3D.tsx';
import { LessonLibraryView } from './components/LessonLibraryView.tsx';
import { ReadingJournalView } from './components/ReadingJournalView.tsx';
import { WritingStudioView } from './components/WritingStudioView.tsx';
import { VietnamesePracticeView } from './components/VietnamesePracticeView.tsx';
import { LiteraryForumView } from './components/LiteraryForumView.tsx';
import { KnowledgeGamesView } from './components/KnowledgeGamesView.tsx';
import { DakLakCultureView } from './components/DakLakCultureView.tsx';
import { StudentPortfolioView } from './components/StudentPortfolioView.tsx';
import { TeacherDashboardView } from './components/TeacherDashboardView.tsx';
import { AuthModal, PledgeModal } from './components/AuthModal.tsx';

type NavKey =
  | 'home'
  | 'lessons'
  | 'worlds3d'
  | 'characters'
  | 'journal'
  | 'writing'
  | 'vietnamese'
  | 'forum'
  | 'games'
  | 'portfolio'
  | 'daklak'
  | 'teacher';

const NAV_ITEMS: Array<{ id: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'lessons', label: 'Thư viện bài học', icon: BookOpen },
  { id: 'worlds3d', label: 'Không gian văn học 3D', icon: Compass },
  { id: 'characters', label: 'Gặp gỡ nhân vật', icon: MessageCircle },
  { id: 'journal', label: 'Nhật kí đọc sách', icon: BookHeart },
  { id: 'writing', label: 'Xưởng viết sáng tạo', icon: PenTool },
  { id: 'vietnamese', label: 'Thực hành tiếng Việt', icon: BookCheck },
  { id: 'forum', label: 'Diễn đàn văn học', icon: MessageSquare },
  { id: 'games', label: 'Thử thách kiến thức', icon: Gamepad2 },
  { id: 'portfolio', label: 'Hồ sơ học tập', icon: FolderOpen },
  { id: 'daklak', label: 'Góc văn hóa Đắk Lắk', icon: Landmark },
  { id: 'teacher', label: 'Quản trị giáo viên', icon: Shield },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavKey>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'activate' | 'setup_admin' | undefined>(undefined);

  // Cross-section navigation context
  const [targetUnitId, setTargetUnitId] = useState<number>(1);
  const [targetSceneId, setTargetSceneId] = useState<string | undefined>(undefined);
  const [targetCharacterId, setTargetCharacterId] = useState<string | undefined>(undefined);

  const refreshAuthStatus = () => {
    apiFetch<AuthStatus>('/api/auth/status')
      .then((res) => setAuthStatus(res))
      .catch(() => {});
  };

  useEffect(() => {
    refreshAuthStatus();
  }, []);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    if (activeTab === 'teacher') setActiveTab('home');
  };

  const handleAcceptPledge = async () => {
    await apiFetch('/api/auth/accept-pledge', { method: 'POST' });
    setUser((prev) => (prev ? { ...prev, pledge_accepted: 1 } : null));
  };

  const openUnitFromPortal = (unitId: number) => {
    setTargetUnitId(unitId);
    setActiveTab('lessons');
  };

  const openScene3D = (sceneId: string) => {
    setTargetSceneId(sceneId);
    setActiveTab('worlds3d');
  };

  const openCharacter = (charId: string) => {
    setTargetCharacterId(charId);
    setActiveTab('characters');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF8F1] text-[#1E1A16]">
      {/* Top Literary Library Header */}
      <header className="sticky top-0 z-40 border-b border-[#C89B3C]/35 bg-[#16382E] text-[#FBF8F1] shadow-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
              className="rounded-lg border border-[#C89B3C]/40 p-2 text-[#FBF8F1] hover:bg-[#214D40] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <img src="/icon.svg" alt="Logo Văn học sống 10" className="h-9 w-9 rounded-lg border border-[#C89B3C]/60" />
              <div>
                <div className="font-serif text-base font-bold tracking-tight text-[#FBF8F1] sm:text-lg">
                  VĂN HỌC SỐNG 10 – AI & 3D
                </div>
                <div className="hidden text-[11px] text-[#E5D7B8] sm:block">
                  Trường THPT Nguyễn Văn Linh • Phường Hòa Hiệp, Đắk Lắk • Năm học 2026–2027
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab(user.role === 'teacher' ? 'teacher' : 'portfolio')}
                  className="rounded-lg border border-[#C89B3C]/50 bg-[#1F4A3D] px-3 py-1.5 text-left text-xs hover:bg-[#275A4A]"
                >
                  <div className="font-bold text-[#F5D68E]">
                    {user.full_name}
                  </div>
                  <div className="font-mono text-[10px] text-[#DCD4BE]">
                    {user.student_code} • {user.role === 'teacher' ? 'Giáo viên' : `Lớp ${user.class_name}`}
                  </div>
                </button>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-2 text-xs font-semibold hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Thoát</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {authStatus?.adminNeedsSetup && (
                  <button
                    onClick={() => {
                      setAuthInitialMode('setup_admin');
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5B957] bg-[#8C3B2B] px-3 py-2 text-xs font-bold text-[#FBF8F1] transition hover:bg-[#A64836]"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Cài nhanh Admin GV
                  </button>
                )}
                <button
                  onClick={() => {
                    setAuthInitialMode(undefined);
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3.5 py-2 text-xs font-bold text-[#13241E] transition hover:bg-[#D7AA49]"
                >
                  <LogIn className="h-4 w-4" />
                  Đăng nhập / Kích hoạt HS
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Desktop 12-Section Natural Vietnamese Navigation Bar */}
        <nav className="hidden border-t border-[#C89B3C]/20 bg-[#122E25] xl:block">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-1 overflow-x-auto px-4 py-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#C89B3C] text-[#13241E] shadow-xs'
                      : 'text-[#E7DFCD] hover:bg-[#1E4438] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Mobile / Tablet Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#C89B3C]/25 bg-[#122E25] px-4 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                      active ? 'bg-[#C89B3C] text-[#13241E]' : 'bg-[#193B30] text-[#FBF8F1]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6">
        {activeTab === 'home' && (
          <HomeLibrary3D
            onEnterUnitPortal={openUnitFromPortal}
            onQuickNavigate={(t) => setActiveTab(t as NavKey)}
          />
        )}
        {activeTab === 'lessons' && (
          <LessonLibraryView
            user={user}
            initialUnitId={targetUnitId}
            onOpenScene3D={openScene3D}
            onOpenCharacter={openCharacter}
            onOpenSection={(t) => setActiveTab(t as NavKey)}
            onRequireLogin={() => setAuthModalOpen(true)}
          />
        )}
        {activeTab === 'worlds3d' && (
          <LiteraryWorld3D
            user={user}
            initialSceneId={targetSceneId}
            onOpenCharacter={openCharacter}
            onRequireLogin={() => setAuthModalOpen(true)}
          />
        )}
        {activeTab === 'characters' && (
          <CharacterStudio3D
            user={user}
            authStatus={authStatus}
            initialCharacterId={targetCharacterId}
            onRequireLogin={() => {
              setAuthInitialMode('login');
              setAuthModalOpen(true);
            }}
          />
        )}
        {activeTab === 'journal' && (
          <ReadingJournalView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'writing' && (
          <WritingStudioView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'vietnamese' && (
          <VietnamesePracticeView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'forum' && (
          <LiteraryForumView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'games' && (
          <KnowledgeGamesView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'portfolio' && (
          <StudentPortfolioView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'daklak' && (
          <DakLakCultureView user={user} onRequireLogin={() => setAuthModalOpen(true)} />
        )}
        {activeTab === 'teacher' && (
          <TeacherDashboardView
            user={user}
            authStatus={authStatus}
            onRequireLogin={() => {
              setAuthInitialMode(authStatus?.adminNeedsSetup ? 'setup_admin' : 'login');
              setAuthModalOpen(true);
            }}
            onAuthenticated={(u) => {
              setUser(u);
              refreshAuthStatus();
            }}
          />
        )}
      </main>

      {/* Clean Pedagogical Footer */}
      <footer className="border-t border-[#D8CEBA] bg-[#F3ECE0] py-5 text-xs text-[#574D43]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4">
          <div>
            <strong className="font-serif text-[#16382E]">VĂN HỌC SỐNG 10 – AI & 3D</strong> — Mô hình: <em>Văn học sống – Từ trang sách đến không gian số</em>.
            <div>Trường THPT Nguyễn Văn Linh, Phường Hòa Hiệp, tỉnh Đắk Lắk • Năm học 2026–2027 (176 học sinh – 4 lớp 10A8, 10A10, 10A12, 10A13).</div>
          </div>
          <div className="text-[11px] text-[#6B5F52]">
            Giữ chiều sâu văn học – Phát huy sức mạnh công nghệ • Không công khai bản sao toàn văn SGK; mọi nhân vật AI đều gắn nhãn mô phỏng học tập.
          </div>
        </div>
      </footer>

      {/* Auth & Mandatory Pledge Modals */}
      <AuthModal
        open={authModalOpen}
        authStatus={authStatus}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          refreshAuthStatus();
          if (u.role === 'teacher') {
            setActiveTab('teacher');
          }
        }}
      />

      <PledgeModal
        open={Boolean(user && user.role === 'student' && !user.pledge_accepted)}
        onAccept={handleAcceptPledge}
      />
    </div>
  );
}
