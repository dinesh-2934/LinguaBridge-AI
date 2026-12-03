import { useState } from 'react';
import { Cloud, Database, LogOut, Moon, RotateCcw, Sun } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import { isFirebaseConfigured } from '../lib/firebase';

export function SettingsPage() {
  const {
    profile,
    storageMode,
    theme,
    toggleTheme,
    updateProfile,
    signInWithGoogle,
    resetDemoData,
    logout,
  } = useApp();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const toggleLanguageSelection = (langName: string) => {
    if (!profile) return;
    const current = profile.languagesLearning || [];
    const exists = current.includes(langName);
    const next = exists
      ? current.filter((l) => l !== langName)
      : [...current, langName].slice(0, 12);
    if (next.length === 0) return;
    void updateProfile({ languagesLearning: next });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Settings &amp; Preferences
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure appearance, active study languages, and account storage options.
        </p>
      </div>

      {/* Appearance */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Color Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between Light and Dark mode across all learning studios.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          <span>{theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</span>
        </button>
      </section>

      {/* Active Study Languages */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Active Languages
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose the languages displayed in your dashboard track and recommendations.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = (profile?.languagesLearning || []).includes(lang.name);
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => toggleLanguageSelection(lang.name)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-medium">{lang.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{lang.nativeName}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Storage & Firebase Connection */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              {storageMode === 'firebase' ? <Cloud className="w-5 h-5" /> : <Database className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {storageMode === 'firebase'
                  ? 'Connected to Cloud Firestore'
                  : 'Local Demo Mode (Browser Storage)'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed max-w-xl">
                {storageMode === 'firebase'
                  ? `Your profile, vocabulary deck, translation history, and conversation sessions are synced in real time to Firebase Firestore (${profile?.email || 'authenticated account'}).`
                  : 'Your progress is currently stored locally in this browser using localStorage. It is not uploaded to a remote database until you sign in with Google.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {storageMode === 'demo' && isFirebaseConfigured && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium cursor-pointer"
            >
              Upgrade to Google Cloud Sync
            </button>
          )}

          {storageMode === 'demo' && (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Local Demo Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Local Demo Data?"
        description="This clears your local translation history, saved vocabulary, conversation sessions, and XP progress stored in this browser."
        confirmLabel="Reset Data"
        destructive
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
