import { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCheck,
  FileText,
  GraduationCap,
  HelpCircle,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types';

export const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'translator', label: 'AI Translator', icon: Languages },
  { id: 'conversation', label: 'Conversation Practice', icon: MessageSquare },
  { id: 'tutor', label: 'AI Tutor', icon: GraduationCap },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookOpen },
  { id: 'quizzes', label: 'Quizzes', icon: HelpCircle },
  { id: 'pronunciation', label: 'Pronunciation', icon: Mic },
  { id: 'documents', label: 'Document Translation', icon: FileText },
  { id: 'progress', label: 'My Progress', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const {
    profile,
    storageMode,
    activePage,
    setActivePage,
    theme,
    toggleTheme,
    notifications,
    markAllNotificationsRead,
    vocabulary,
    translations,
    conversations,
    logout,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Dashboard';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { nav: NAV_ITEMS.slice(0, 5), vocab: [], trans: [], convs: [] };
    return {
      nav: NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q)),
      vocab: vocabulary
        .filter(
          (v) =>
            v.word.toLowerCase().includes(q) ||
            v.translation.toLowerCase().includes(q) ||
            v.language.toLowerCase().includes(q)
        )
        .slice(0, 5),
      trans: translations
        .filter(
          (t) =>
            t.sourceText.toLowerCase().includes(q) ||
            t.translatedText.toLowerCase().includes(q)
        )
        .slice(0, 4),
      convs: conversations
        .filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.language.toLowerCase().includes(q) ||
            c.scenario.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [conversations, searchQuery, translations, vocabulary]);

  const handleNavClick = (id: NavSection) => {
    setActivePage(id);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white shrink-0">
            <Languages className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
            LinguaBridge AI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile & Storage Summary */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('progress')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors text-left cursor-pointer"
          >
            <img
              src={
                profile?.photoURL ||
                '/src/assets/images/avatar_learner_portrait_1796273304270.jpg'
              }
              alt={profile?.displayName || 'Learner avatar'}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {profile?.displayName || 'Learner'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {profile?.xp ?? 0} XP · {storageMode === 'firebase' ? 'Cloud Sync' : 'Local Demo'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
                  <Languages className="w-4 h-4" />
                </div>
                <span className="font-display text-base font-bold">LinguaBridge AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-left ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
                  Workspace
                </span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
                <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {currentNavLabel}
                </span>
              </div>
            </div>

            {/* Right Controls: Global Search, Notifications, Theme Toggle, Quick Translate CTA */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs sm:text-sm transition-colors cursor-pointer"
                aria-label="Search workspace"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline whitespace-nowrap">Search words &amp; tools...</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-4 z-40">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold">Notifications</span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                    ) : (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 rounded-xl border text-xs ${
                              n.read
                                ? 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
                                : 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/30'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-medium text-slate-900 dark:text-slate-100">
                              <span>{n.title}</span>
                              <span className="text-[11px] text-slate-400">{n.timestamp}</span>
                            </div>
                            <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                              {n.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark mode"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Global Search Modal */}
        {searchOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Global Search"
          >
            <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pages, saved vocabulary, translations, or sessions..."
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto p-4 space-y-5">
                {searchResults.nav.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-2">Pages</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {searchResults.nav.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNavClick(item.id)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-left cursor-pointer"
                          >
                            <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {searchResults.vocab.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-2">Vocabulary</div>
                    <div className="space-y-1.5">
                      {searchResults.vocab.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleNavClick('vocabulary')}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-sm cursor-pointer"
                        >
                          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {v.word} — {v.translation}
                          </span>
                          <span className="text-xs text-slate-400 shrink-0">{v.language}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.trans.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-2">Translations</div>
                    <div className="space-y-1.5">
                      {searchResults.trans.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleNavClick('translator')}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-sm cursor-pointer"
                        >
                          <span className="truncate text-slate-700 dark:text-slate-300">
                            {t.sourceText} → {t.translatedText}
                          </span>
                          <span className="text-xs text-slate-400 shrink-0">{t.targetLanguage}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.convs.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-2">Conversations</div>
                    <div className="space-y-1.5">
                      {searchResults.convs.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleNavClick('conversation')}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-sm cursor-pointer"
                        >
                          <span className="truncate text-slate-700 dark:text-slate-300">{c.title}</span>
                          <span className="text-xs text-slate-400 shrink-0">{c.language}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchQuery.trim() &&
                  searchResults.nav.length === 0 &&
                  searchResults.vocab.length === 0 &&
                  searchResults.trans.length === 0 &&
                  searchResults.convs.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-6">
                      No matches found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
