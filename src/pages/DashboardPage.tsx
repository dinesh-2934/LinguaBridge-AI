import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  GraduationCap,
  HelpCircle,
  Languages,
  Loader2,
  MessageSquare,
  Mic,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { translateText } from '../services/aiService';
import { speakText } from '../utils/speech';

export function DashboardPage() {
  const {
    profile,
    vocabulary,
    activities,
    setActivePage,
    recordActivity,
    saveTranslationRecord,
  } = useApp();

  const [quickText, setQuickText] = useState('');
  const [quickTarget, setQuickTarget] = useState(profile?.targetLanguage || 'Spanish');
  const [quickResult, setQuickResult] = useState<string | null>(null);
  const [quickDetected, setQuickDetected] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const learnedWordsCount = vocabulary.filter((v) => v.learned).length;
  const totalWordsCount = vocabulary.length;
  const xp = profile?.xp ?? 0;
  const levelProgressPct = Math.min(100, Math.round(((xp % 500) / 500) * 100));
  const nextLevelXp = Math.floor(xp / 500 + 1) * 500;
  const weeklyGoalMinutes = (profile?.dailyGoalMinutes ?? 20) * 7;
  const weeklyPct = Math.min(100, Math.round(((profile?.weeklyMinutes ?? 0) / weeklyGoalMinutes) * 100));

  const handleQuickTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    setQuickLoading(true);
    setQuickError(null);
    try {
      const res = await translateText({
        text: quickText.trim(),
        sourceLanguage: 'Auto-detect',
        targetLanguage: quickTarget,
        style: 'neutral',
      });
      setQuickResult(res.translatedText);
      setQuickDetected(res.detectedLanguage);
      await saveTranslationRecord({
        sourceText: quickText.trim(),
        translatedText: res.translatedText,
        sourceLanguage: 'Auto-detect',
        detectedLanguage: res.detectedLanguage,
        targetLanguage: quickTarget,
        style: 'neutral',
        contextNote: res.contextNote,
        alternatives: res.alternatives,
      });
      await recordActivity({
        type: 'translation',
        title: `Quick Translation to ${quickTarget}`,
        language: quickTarget,
        xpEarned: 15,
        detail: quickText.trim().slice(0, 80),
        minutesStudied: 2,
      });
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setQuickLoading(false);
    }
  };

  const recommendedLessons = [
    {
      title: `Cafe Roleplay in ${profile?.targetLanguage || 'Spanish'}`,
      subtitle: 'Conversation Practice · Everyday & Restaurant',
      page: 'conversation' as const,
      icon: MessageSquare,
    },
    {
      title: 'Daily 5-Word Vocabulary Challenge',
      subtitle: `Vocabulary Builder · ${profile?.level || 'Beginner'}`,
      page: 'vocabulary' as const,
      icon: BookOpen,
    },
    {
      title: 'Grammar & Sentence Structure Check',
      subtitle: 'AI Language Tutor · Interactive Q&A',
      page: 'tutor' as const,
      icon: GraduationCap,
    },
    {
      title: '5-Question Mixed Mastery Quiz',
      subtitle: `Quizzes · Earn +40 XP`,
      page: 'quizzes' as const,
      icon: HelpCircle,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              {profile?.targetLanguage || 'Spanish'} Track · {profile?.level || 'Beginner'} Level
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1.5">
              Welcome back, {profile?.displayName || 'Learner'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Your daily target is {profile?.dailyGoalMinutes ?? 20} minutes. Keep building momentum across translation, live conversation, and spaced vocabulary review.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActivePage('conversation')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Start Conversation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePage('pronunciation')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Practice Speaking</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 relative min-h-[180px] bg-slate-100 dark:bg-slate-800 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
          <img
            src="/src/assets/images/scene_conversation_cafe_1796273303698.jpg"
            alt="Sunlit cafe language notebook and coffee"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent flex items-end p-5">
            <div className="text-white">
              <div className="text-xs text-slate-200">Weekly Study Goal</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">
                {profile?.weeklyMinutes ?? 0} / {weeklyGoalMinutes} min
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Metrics Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Daily Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {profile?.streakDays ?? 1} {profile?.streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active goal: {profile?.dailyGoalMinutes ?? 20} min/day
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Words Learned</span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {learnedWordsCount} <span className="text-sm font-normal text-slate-400">/ {totalWordsCount}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Saved in your vocabulary deck
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Current Level</span>
            <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {profile?.level || 'Beginner'}
          </div>
          <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {xp} / {nextLevelXp} XP
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Daily &amp; Weekly Goal</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {weeklyPct}%
          </div>
          <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all"
              style={{ width: `${weeklyPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {profile?.lessonsCompleted ?? 0} sessions completed
          </p>
        </div>
      </section>

      {/* Main Split: Quick Translator + Recommended Lessons */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Access Translator */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Quick AI Translation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Auto-detects source language · Saves to history
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('translator')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                Open full translator
              </button>
            </div>

            <form onSubmit={handleQuickTranslate} className="space-y-3">
              <textarea
                rows={3}
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Type any phrase or sentence to translate instantly..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="quick-target-lang" className="text-xs text-slate-500 dark:text-slate-400">
                    Translate to:
                  </label>
                  <select
                    id="quick-target-lang"
                    value={quickTarget}
                    onChange={(e) => setQuickTarget(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.name}>
                        {lang.name} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={quickLoading || !quickText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {quickLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Translating...</span>
                    </>
                  ) : (
                    <>
                      <Languages className="w-4 h-4" />
                      <span>Translate</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {quickError && (
              <p className="mt-3 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3 py-2">
                {quickError}
              </p>
            )}

            {quickResult && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>
                    {quickDetected ? `Detected: ${quickDetected}` : 'Translation'} → {quickTarget}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(quickResult, quickTarget)}
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
                <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                  {quickResult}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Recommended Daily Lessons */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Recommended Today
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Focused activities tailored to your active languages
          </p>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recommendedLessons.map((lesson) => {
              const Icon = lesson.icon;
              return (
                <button
                  key={lesson.title}
                  type="button"
                  onClick={() => setActivePage(lesson.page)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {lesson.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {lesson.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Split: Recently Practiced Languages & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Practiced Languages
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(profile?.languagesLearning ?? ['Spanish']).map((langName) => {
              const info = SUPPORTED_LANGUAGES.find((l) => l.name === langName);
              const wordsInLang = vocabulary.filter((v) => v.language === langName).length;
              return (
                <div key={langName} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {langName}{' '}
                      <span className="text-slate-400 font-normal">
                        {info ? `· ${info.nativeName}` : ''}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {info?.scriptNote || 'Active'} · {wordsInLang} saved words
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage('translator')}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                  >
                    Practice
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('progress')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              View full log
            </button>
          </div>

          {activities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Your translations, conversations, and quiz completions will appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {act.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {act.language} · {act.detail}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                    +{act.xpEarned} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
