import { useState } from 'react';
import { Award, Check, Flame, Lock, Save, Trophy } from 'lucide-react';
import { BADGE_DEFINITIONS, SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import type { ProficiencyLevel } from '../types';

export function ProgressPage() {
  const { profile, vocabulary, activities, updateProfile } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [nativeLanguage, setNativeLanguage] = useState(profile?.nativeLanguage || 'English');
  const [targetLanguage, setTargetLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [level, setLevel] = useState<ProficiencyLevel>(profile?.level || 'Beginner');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile?.dailyGoalMinutes ?? 20);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const learnedCount = vocabulary.filter((v) => v.learned).length;
  const unlockedSet = new Set(profile?.unlockedBadges || []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    await updateProfile({
      displayName,
      nativeLanguage,
      targetLanguage,
      level,
      dailyGoalMinutes,
    });
    setSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          My Progress &amp; Profile
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your learner profile, inspect earned badges, and review your complete study history.
        </p>
      </div>

      {/* Profile Summary + Edit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-4">
            <img
              src={
                profile?.photoURL ||
                '/src/assets/images/avatar_learner_portrait_1796273304270.jpg'
              }
              alt={profile?.displayName || 'Learner'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {profile?.displayName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{profile?.email}</p>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-1">
                {profile?.targetLanguage} · {profile?.level}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-indigo-600" />
                <span>Total XP</span>
              </div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">
                {profile?.xp ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Streak</span>
              </div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">
                {profile?.streakDays ?? 1} Days
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500 dark:text-slate-400">Lessons Done</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">
                {profile?.lessonsCompleted ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500 dark:text-slate-400">Words Mastered</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">
                {learnedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Update Profile Information */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Edit Profile &amp; Learning Targets
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Display Name
              </span>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Daily Goal (Minutes)
              </span>
              <input
                type="number"
                min={5}
                max={240}
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Preferred Explanation Language
              </span>
              <select
                value={nativeLanguage}
                onChange={(e) => setNativeLanguage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Primary Target Language
              </span>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current Proficiency Level
              </span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as ProficiencyLevel)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Achievements & Badges */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Achievement Badges
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {unlockedSet.size} / {BADGE_DEFINITIONS.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = unlockedSet.has(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border transition-colors ${
                  unlocked
                    ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-800 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                    {unlocked ? (
                      <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400" />
                    )}
                    <span>{badge.title}</span>
                  </div>
                  <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                    +{badge.xpBonus} XP
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {badge.description}
                </p>
                <div className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {unlocked ? 'Unlocked' : `Goal: ${badge.requirementLabel}`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete Learning History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Learning History
        </h2>
        {activities.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activities.map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {act.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {act.type} · {act.language} · {act.detail}
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                  +{act.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
