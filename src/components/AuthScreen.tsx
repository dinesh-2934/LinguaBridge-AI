import { useState } from 'react';
import { ArrowRight, BookOpen, Globe, Languages, MessageSquare, Mic, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isFirebaseConfigured } from '../lib/firebase';

export function AuthScreen() {
  const { signInWithGoogle, enterDemoMode, authError, clearAuthError, theme, toggleTheme } = useApp();
  const [demoName, setDemoName] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    await signInWithGoogle();
    setLoadingGoogle(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
              <Languages className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              LinguaBridge AI
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        {/* Left: Product Overview & Visual */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-3">
              12 Languages · Gemini AI Studio · Real-Time Coaching
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15] max-w-2xl">
              Master new languages through intelligent conversation and context.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Translate with register precision, roleplay everyday scenarios with instant grammar coaching, build your vocabulary deck, and practice pronunciation in one workspace.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-16/9">
            <img
              src="/src/assets/images/hero_linguabridge_studio_1796273301928.jpg"
              alt="Architectural paper wave sculpture representing global language connection"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full text-white">
                <div>
                  <div className="text-xs text-slate-300">Translation</div>
                  <div className="text-sm font-semibold mt-0.5 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-300" />
                    Context &amp; Tone
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-300">Roleplay</div>
                  <div className="text-sm font-semibold mt-0.5 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-300" />
                    7 Live Scenarios
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-300">Lexicon</div>
                  <div className="text-sm font-semibold mt-0.5 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
                    Flashcards &amp; XP
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-300">Speaking</div>
                  <div className="text-sm font-semibold mt-0.5 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-indigo-300" />
                    Phonetic Tips
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sign In / Registration Card */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Sign in or create account
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Sync your learning streak, vocabulary deck, translation history, and conversation sessions across devices.
            </p>

            {authError && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300 flex items-start justify-between gap-2">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-xs font-medium underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="mt-6 space-y-4">
              {isFirebaseConfigured && (
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={loadingGoogle}
                  className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-medium text-sm transition-all disabled:opacity-60 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
                    />
                  </svg>
                  <span className="whitespace-nowrap">
                    {loadingGoogle ? 'Connecting to Google...' : 'Continue with Google (Cloud Sync)'}
                  </span>
                </button>
              )}

              <div className="relative py-2 flex items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-xs text-slate-400 dark:text-slate-500">
                  or explore locally
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              <div className="space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Learner display name (optional)
                  </span>
                  <input
                    type="text"
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    placeholder="e.g. Maya Lin"
                    maxLength={60}
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => enterDemoMode(demoName)}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-900 dark:text-slate-100 font-medium text-sm transition-colors cursor-pointer"
                >
                  <span className="whitespace-nowrap">Continue in Local Demo Mode</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Google Sign-In stores your data securely in Cloud Firestore. Local Demo Mode stores progress strictly in your browser&apos;s local storage on this device.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
