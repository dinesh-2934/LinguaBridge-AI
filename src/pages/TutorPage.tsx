import { useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  Loader2,
  Send,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import { askLanguageTutor, type TutorResponse } from '../services/aiService';
import { isSpeechSynthesisSupported, speakText } from '../utils/speech';

const TUTOR_MODES = [
  { id: 'grammar', label: 'Grammar Rules' },
  { id: 'vocabulary', label: 'Vocabulary & Nuance' },
  { id: 'qa', label: 'Ask Anything' },
  { id: 'examples', label: 'Example Sentences' },
  { id: 'exercise', label: 'Practice Exercise' },
] as const;

interface TutorExchange {
  id: string;
  question: string;
  mode: string;
  response: TutorResponse;
}

export function TutorPage() {
  const { profile, recordActivity } = useApp();
  const [targetLanguage, setTargetLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [explanationLanguage, setExplanationLanguage] = useState(
    profile?.nativeLanguage || 'English'
  );
  const [mode, setMode] = useState<string>('grammar');
  const [question, setQuestion] = useState('');
  const [exchanges, setExchanges] = useState<TutorExchange[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [checkedAnswers, setCheckedAnswers] = useState<Record<string, string>>({});

  const ttsAvailable = isSpeechSynthesisSupported();

  const submitPrompt = async (promptText: string, selectedMode = mode) => {
    if (!promptText.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const history = exchanges.flatMap((ex) => [
        { role: 'user' as const, text: ex.question },
        { role: 'assistant' as const, text: ex.response.answer },
      ]);
      const data = await askLanguageTutor({
        targetLanguage,
        explanationLanguage,
        mode: selectedMode,
        question: promptText.trim(),
        history,
      });
      const id = `tutor_${Date.now()}`;
      setExchanges((prev) => [...prev, { id, question: promptText.trim(), mode: selectedMode, response: data }]);
      setQuestion('');

      await recordActivity({
        type: 'tutor',
        title: `AI Tutor: ${targetLanguage}`,
        language: targetLanguage,
        xpEarned: 20,
        detail: promptText.trim().slice(0, 80),
        minutesStudied: 5,
        incrementLessons: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckPractice = async (exchange: TutorExchange) => {
    const attempt = studentAnswers[exchange.id]?.trim();
    if (!attempt) return;
    setLoading(true);
    try {
      const feedback = await askLanguageTutor({
        targetLanguage,
        explanationLanguage,
        mode: 'check_answer',
        question: `Exercise prompt: "${exchange.response.practicePrompt}". Expected idea: "${exchange.response.practiceAnswer}". My answer: "${attempt}". Please grade and explain my answer concisely.`,
      });
      setCheckedAnswers((prev) => ({ ...prev, [exchange.id]: feedback.answer }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    `Explain when to use formal vs informal address in ${targetLanguage}.`,
    `Teach me 5 essential connector words in ${targetLanguage} with examples.`,
    `Give me a short fill-in-the-blank grammar exercise in ${targetLanguage}.`,
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Language Tutor
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Get structured grammar breakdowns, vocabulary explanations, examples, and guided practice in your preferred explanation language.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Language I am learning
            </span>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Preferred explanation language
            </span>
            <select
              value={explanationLanguage}
              onChange={(e) => setExplanationLanguage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Focus Modes */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === m.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Question Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPrompt(question);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask about ${targetLanguage} grammar, word nuance, or request an exercise...`}
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Ask Tutor</span>
          </button>
        </form>

        {/* Suggested Starter Questions */}
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => void submitPrompt(qp)}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer text-left"
            >
              {qp}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* Tutor Responses */}
      {exchanges.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <GraduationCap className="w-9 h-9 text-indigo-600 dark:text-indigo-400 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Your Personal Language Tutor
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Ask any question above or pick one of the starter prompts to receive clear rules, example sentences, and a mini practice check.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {[...exchanges].reverse().map((ex) => (
            <article
              key={ex.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
            >
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-400 mb-1">
                  Your Question · {targetLanguage} (explained in {explanationLanguage})
                </div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {ex.question}
                </h2>
              </div>

              <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {ex.response.answer}
              </div>

              {ex.response.keyRule && (
                <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900 flex items-start gap-3">
                  <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-800 dark:text-slate-200">
                    <span className="font-semibold">Key Takeaway: </span>
                    {ex.response.keyRule}
                  </div>
                </div>
              )}

              {ex.response.examples && ex.response.examples.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                    Example Sentences
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {ex.response.examples.map((example, idx) => (
                      <div key={idx} className="p-3.5 flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="text-sm font-medium text-slate-900 dark:text-white">
                            {example.phrase}
                          </div>
                          <div className="text-xs text-indigo-600 dark:text-indigo-400">
                            {example.translation}
                          </div>
                          {example.note && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {example.note}
                            </div>
                          )}
                        </div>
                        {ttsAvailable && (
                          <button
                            type="button"
                            onClick={() => speakText(example.phrase, targetLanguage)}
                            aria-label="Listen to example"
                            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {ex.response.practicePrompt && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Quick Practice Exercise
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    {ex.response.practicePrompt}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={studentAnswers[ex.id] || ''}
                      onChange={(e) =>
                        setStudentAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }))
                      }
                      placeholder="Type your answer..."
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCheckPractice(ex)}
                      disabled={loading || !(studentAnswers[ex.id] || '').trim()}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Check Answer
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedHints((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      {revealedHints[ex.id] ? 'Hide Hint' : 'Show Hint'}
                    </button>
                  </div>
                  {revealedHints[ex.id] && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Hint: {ex.response.practiceHint} · Sample answer: {ex.response.practiceAnswer}
                    </p>
                  )}
                  {checkedAnswers[ex.id] && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{checkedAnswers[ex.id]}</span>
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
