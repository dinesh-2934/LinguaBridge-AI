import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CONVERSATION_SCENARIOS, SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import { sendConversationTurn } from '../services/aiService';
import type { ConversationMessage, ProficiencyLevel } from '../types';
import { isSpeechSynthesisSupported, speakText } from '../utils/speech';

export function ConversationPage() {
  const {
    profile,
    conversations,
    createConversationSession,
    addConversationMessage,
    subscribeConversationMessages,
    addVocabularyItem,
    recordActivity,
  } = useApp();

  const [language, setLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [difficulty, setDifficulty] = useState<ProficiencyLevel>(profile?.level || 'Beginner');
  const [scenario, setScenario] = useState<string>(CONVERSATION_SCENARIOS[0].label);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedVocabKeys, setSavedVocabKeys] = useState<Record<string, boolean>>({});

  const ttsAvailable = isSpeechSynthesisSupported();

  useEffect(() => {
    if (!activeSessionId && conversations.length > 0) {
      setActiveSessionId(conversations[0].id);
    }
  }, [activeSessionId, conversations]);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(activeSessionId, (msgs) => {
      setMessages(msgs);
    });
    return () => unsub();
  }, [activeSessionId, subscribeConversationMessages]);

  const activeSession = conversations.find((c) => c.id === activeSessionId);

  const handleStartSession = async () => {
    setLoading(true);
    setError(null);
    try {
      const convId = await createConversationSession({
        title: `${scenario} (${language})`,
        language,
        difficulty,
        scenario,
      });
      setActiveSessionId(convId);

      const aiOpening = await sendConversationTurn({
        language,
        difficulty,
        scenario,
        explanationLanguage: profile?.nativeLanguage || 'English',
        history: [],
        userMessage: '',
      });

      await addConversationMessage(
        convId,
        {
          role: 'assistant',
          text: aiOpening.reply,
          translation: aiOpening.replyTranslation,
          correction: '',
          explanation: aiOpening.explanation || '',
          naturalSuggestion: aiOpening.naturalSuggestion || '',
          vocabularyUsed: aiOpening.vocabularyUsed || [],
        },
        1
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    let sessionId = activeSessionId;
    const sessionLang = activeSession?.language || language;
    const sessionDiff = activeSession?.difficulty || difficulty;
    const sessionScenario = activeSession?.scenario || scenario;

    setLoading(true);
    setError(null);
    const userMsgText = inputText.trim();
    setInputText('');

    try {
      if (!sessionId) {
        sessionId = await createConversationSession({
          title: `${sessionScenario} (${sessionLang})`,
          language: sessionLang,
          difficulty: sessionDiff,
          scenario: sessionScenario,
        });
        setActiveSessionId(sessionId);
      }

      const currentCount = messages.length;
      await addConversationMessage(
        sessionId,
        {
          role: 'user',
          text: userMsgText,
          translation: '',
          correction: '',
          explanation: '',
          naturalSuggestion: '',
          vocabularyUsed: [],
        },
        currentCount + 1
      );

      const historyPayload = messages.map((m) => ({ role: m.role, text: m.text }));
      const aiReply = await sendConversationTurn({
        language: sessionLang,
        difficulty: sessionDiff,
        scenario: sessionScenario,
        explanationLanguage: profile?.nativeLanguage || 'English',
        history: historyPayload,
        userMessage: userMsgText,
      });

      await addConversationMessage(
        sessionId,
        {
          role: 'assistant',
          text: aiReply.reply,
          translation: aiReply.replyTranslation,
          correction: aiReply.correction,
          explanation: aiReply.explanation,
          naturalSuggestion: aiReply.naturalSuggestion,
          vocabularyUsed: aiReply.vocabularyUsed || [],
        },
        currentCount + 2
      );

      await recordActivity({
        type: 'conversation',
        title: `Conversation: ${sessionScenario}`,
        language: sessionLang,
        xpEarned: 25,
        detail: userMsgText.slice(0, 80),
        minutesStudied: 4,
        incrementLessons: currentCount === 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVocabToken = async (token: string, lang: string) => {
    const parts = token.split(/\s[-–:]\s/);
    const word = (parts[0] || token).trim();
    const translation = (parts[1] || token).trim();
    await addVocabularyItem({
      word,
      translation,
      language: lang,
      sourceLanguage: profile?.nativeLanguage || 'English',
      category: 'Everyday Essentials',
      partOfSpeech: 'Expression',
      pronunciation: '',
      meaning: `From conversation practice (${activeSession?.scenario || scenario}).`,
      exampleSentence: word,
      exampleTranslation: translation,
      learned: false,
      favorite: false,
    });
    setSavedVocabKeys((prev) => ({ ...prev, [token]: true }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Conversation Practice
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Roleplay realistic scenarios with instant grammar corrections, explanations, and vocabulary.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartSession}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-medium transition-all cursor-pointer self-start whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>New Scenario Session</span>
        </button>
      </div>

      {/* Scenario Configuration Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Practice Language
          </span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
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
            Difficulty Level
          </span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ProficiencyLevel)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Scenario
          </span>
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {CONVERSATION_SCENARIOS.map((s) => (
              <option key={s.id} value={s.label}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Main Chat + Sessions Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Past Sessions */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Saved Conversations
          </h2>
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Click &ldquo;New Scenario Session&rdquo; above to begin your first conversation.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
              {conversations.map((sess) => {
                const selected = sess.id === activeSessionId;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => setActiveSessionId(sess.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {sess.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {sess.difficulty} · {sess.messageCount} turns
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Chat Stream */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col min-h-[520px] max-h-[680px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {activeSession ? activeSession.title : `${scenario} (${language})`}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeSession ? `${activeSession.language} · ${activeSession.difficulty}` : `${language} · ${difficulty}`}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Ready to practice {language} ({scenario})
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                  Start a new scenario session so your AI partner opens the conversation, or type a message directly below.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const currentLang = activeSession?.language || language;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                        {!isUser && ttsAvailable && (
                          <button
                            type="button"
                            onClick={() => speakText(msg.text, currentLang)}
                            aria-label="Listen to response"
                            className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {!isUser && msg.translation && (
                        <p className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                          {msg.translation}
                        </p>
                      )}
                    </div>

                    {/* Grammar Feedback & Vocabulary */}
                    {!isUser && (msg.correction || msg.explanation || msg.naturalSuggestion || msg.vocabularyUsed?.length > 0) && (
                      <div className="mt-2 max-w-[88%] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 text-xs space-y-2">
                        {msg.correction && (
                          <div>
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              Grammar Check:{' '}
                            </span>
                            <span className="text-slate-800 dark:text-slate-200">{msg.correction}</span>
                          </div>
                        )}
                        {msg.explanation && (
                          <div className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              Why:{' '}
                            </span>
                            {msg.explanation}
                          </div>
                        )}
                        {msg.naturalSuggestion && (
                          <div className="flex items-start gap-1.5 text-indigo-700 dark:text-indigo-300">
                            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong>More natural:</strong> {msg.naturalSuggestion}
                            </span>
                          </div>
                        )}
                        {msg.vocabularyUsed && msg.vocabularyUsed.length > 0 && (
                          <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                            <div className="font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                              Vocabulary in this turn:
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {msg.vocabularyUsed.map((token) => (
                                <button
                                  key={token}
                                  type="button"
                                  disabled={savedVocabKeys[token]}
                                  onClick={() => void handleSaveVocabToken(token, currentLang)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-700 dark:text-slate-300 hover:border-indigo-400 cursor-pointer disabled:opacity-60"
                                >
                                  <BookmarkPlus className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                                  <span>{savedVocabKeys[token] ? `Saved: ${token}` : token}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>Partner is replying...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Reply in ${activeSession?.language || language}...`}
              maxLength={1000}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
