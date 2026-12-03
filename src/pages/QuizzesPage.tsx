import { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import { generateLanguageQuiz } from '../services/aiService';
import type { ProficiencyLevel, QuizQuestion } from '../types';

export function QuizzesPage() {
  const { profile, recordActivity } = useApp();

  const [language, setLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [topic, setTopic] = useState<'mixed' | 'vocabulary' | 'grammar' | 'translation'>('mixed');
  const [difficulty, setDifficulty] = useState<ProficiencyLevel>(profile?.level || 'Beginner');
  const [questionCount, setQuestionCount] = useState(5);

  const [quizTitle, setQuizTitle] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateQuiz = async () => {
    setLoading(true);
    setError(null);
    setAnswers({});
    setChecked({});
    setQuizFinished(false);
    try {
      const res = await generateLanguageQuiz({
        language,
        nativeLanguage: profile?.nativeLanguage || 'English',
        topic,
        difficulty,
        count: questionCount,
      });
      setQuizTitle(res.title || `${language} ${topic} Quiz`);
      setQuestions(res.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setLoading(false);
    }
  };

  const isAnswerCorrect = (q: QuizQuestion, userAns: string) => {
    const norm = (s: string) =>
      s
        .trim()
        .toLowerCase()
        .replace(/[.!?¡¿,"']/g, '');
    return norm(userAns) === norm(q.correctAnswer);
  };

  const handleCheckQuestion = (qId: string) => {
    if (!answers[qId]?.trim()) return;
    setChecked((prev) => ({ ...prev, [qId]: true }));
  };

  const handleFinishQuiz = async () => {
    const allChecked: Record<string, boolean> = {};
    questions.forEach((q) => {
      allChecked[q.id] = true;
    });
    setChecked(allChecked);
    setQuizFinished(true);

    const correctCount = questions.filter((q) =>
      isAnswerCorrect(q, answers[q.id] || '')
    ).length;
    const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    const xpEarned = 20 + correctCount * 10;

    await recordActivity({
      type: 'quiz',
      title: `${quizTitle} (${scorePct}%)`,
      language,
      xpEarned,
      detail: `${correctCount}/${questions.length} correct · ${difficulty}`,
      minutesStudied: 6,
      incrementLessons: true,
      incrementQuizzes: true,
    });
  };

  const correctTotal = questions.filter(
    (q) => checked[q.id] && isAnswerCorrect(q, answers[q.id] || '')
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Interactive Language Quizzes
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Test vocabulary, grammar, and sentence translation with instant AI explanations and XP tracking.
        </p>
      </div>

      {/* Quiz Setup Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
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
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quiz Focus</span>
          <select
            value={topic}
            onChange={(e) =>
              setTopic(e.target.value as 'mixed' | 'vocabulary' | 'grammar' | 'translation')
            }
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="mixed">Mixed Skills</option>
            <option value="vocabulary">Vocabulary</option>
            <option value="grammar">Grammar</option>
            <option value="translation">Sentence Translation</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Difficulty</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ProficiencyLevel)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Questions</span>
          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          >
            <option value={3}>3 Questions</option>
            <option value={5}>5 Questions</option>
            <option value={8}>8 Questions</option>
          </select>
        </label>

        <button
          type="button"
          onClick={handleGenerateQuiz}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <HelpCircle className="w-4 h-4" />}
          <span>{questions.length > 0 ? 'New Quiz' : 'Start Quiz'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Generating {difficulty.toLowerCase()} {language} questions...
          </p>
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <HelpCircle className="w-9 h-9 text-indigo-600 dark:text-indigo-400 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Ready when you are
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Select your language, skill focus, and difficulty above, then click Start Quiz to generate fresh questions.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {quizFinished && (
            <div className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Score: {correctTotal} / {questions.length} (
                    <span className="tabular-nums">
                      {Math.round((correctTotal / questions.length) * 100)}%
                    </span>
                    )
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                    Earned +{20 + correctTotal * 10} XP · Recorded in your learning history.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateQuiz}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Try Another Quiz</span>
              </button>
            </div>
          )}

          {questions.map((q, index) => {
            const userAns = answers[q.id] || '';
            const isChecked = Boolean(checked[q.id]);
            const correct = isChecked && isAnswerCorrect(q, userAns);

            return (
              <div
                key={q.id || index}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="tabular-nums">
                    Question {index + 1} of {questions.length} · {q.type.replace(/-/g, ' ')}
                  </span>
                  {isChecked && (
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {correct ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Review Answer</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {q.prompt}
                  </h3>
                  {q.context && (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{q.context}</p>
                  )}
                </div>

                {q.type === 'multiple-choice' && q.options?.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = userAns === opt;
                      const isRightOption = opt === q.correctAnswer;
                      let styleCls =
                        'border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
                      if (isChecked) {
                        if (isRightOption) {
                          styleCls =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                        } else if (selected && !isRightOption) {
                          styleCls =
                            'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                        }
                      } else if (selected) {
                        styleCls =
                          'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isChecked}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`p-3.5 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${styleCls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    disabled={isChecked}
                    value={userAns}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your answer here..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-75"
                  />
                )}

                {!isChecked ? (
                  <button
                    type="button"
                    disabled={!userAns.trim()}
                    onClick={() => handleCheckQuestion(q.id)}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Check Answer
                  </button>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      Correct Answer: {q.correctAnswer}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {!quizFinished && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleFinishQuiz}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Submit &amp; Score Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
