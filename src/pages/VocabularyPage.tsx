import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Heart,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, VOCAB_CATEGORIES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import {
  enrichVocabularyWord,
  generateDailyVocabChallenge,
} from '../services/aiService';
import { isSpeechSynthesisSupported, speakText } from '../utils/speech';

export function VocabularyPage() {
  const {
    profile,
    vocabulary,
    addVocabularyItem,
    updateVocabularyItem,
    deleteVocabularyItem,
    recordActivity,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterMode, setFilterMode] = useState<'all' | 'learned' | 'favorites'>('all');
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Add word form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newLang, setNewLang] = useState(profile?.targetLanguage || 'Spanish');
  const [newCategory, setNewCategory] = useState<string>(VOCAB_CATEGORIES[0]);
  const [newTranslation, setNewTranslation] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ttsAvailable = isSpeechSynthesisSupported();

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vocabulary.filter((item) => {
      if (filterCategory !== 'All' && item.category !== filterCategory) return false;
      if (filterMode === 'learned' && !item.learned) return false;
      if (filterMode === 'favorites' && !item.favorite) return false;
      if (q) {
        return (
          item.word.toLowerCase().includes(q) ||
          item.translation.toLowerCase().includes(q) ||
          item.meaning.toLowerCase().includes(q) ||
          item.language.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filterCategory, filterMode, searchQuery, vocabulary]);

  const activeCard = filteredVocab[cardIndex % Math.max(1, filteredVocab.length)];

  const handleAutoFillAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    setAiBusy(true);
    setError(null);
    try {
      if (!newTranslation.trim() || !newMeaning.trim()) {
        const enriched = await enrichVocabularyWord({
          word: newWord.trim(),
          language: newLang,
          sourceLanguage: profile?.nativeLanguage || 'English',
          category: newCategory,
        });
        await addVocabularyItem({
          word: enriched.word || newWord.trim(),
          translation: newTranslation.trim() || enriched.translation,
          language: newLang,
          sourceLanguage: profile?.nativeLanguage || 'English',
          category: newCategory,
          partOfSpeech: enriched.partOfSpeech || 'Word',
          pronunciation: enriched.pronunciation || '',
          meaning: newMeaning.trim() || enriched.meaning,
          exampleSentence: newExample.trim() || enriched.exampleSentence,
          exampleTranslation: enriched.exampleTranslation || '',
          learned: false,
          favorite: false,
        });
      } else {
        await addVocabularyItem({
          word: newWord.trim(),
          translation: newTranslation.trim(),
          language: newLang,
          sourceLanguage: profile?.nativeLanguage || 'English',
          category: newCategory,
          partOfSpeech: 'Word',
          pronunciation: '',
          meaning: newMeaning.trim(),
          exampleSentence: newExample.trim(),
          exampleTranslation: '',
          learned: false,
          favorite: false,
        });
      }

      await recordActivity({
        type: 'vocabulary',
        title: `Added "${newWord.trim()}"`,
        language: newLang,
        xpEarned: 15,
        detail: newCategory,
        minutesStudied: 2,
      });

      setNewWord('');
      setNewTranslation('');
      setNewMeaning('');
      setNewExample('');
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add vocabulary word.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleDailyChallenge = async () => {
    setAiBusy(true);
    setError(null);
    try {
      const targetLang = profile?.targetLanguage || newLang;
      const challenge = await generateDailyVocabChallenge({
        language: targetLang,
        sourceLanguage: profile?.nativeLanguage || 'English',
        category: filterCategory === 'All' ? VOCAB_CATEGORIES[0] : filterCategory,
        level: profile?.level || 'Beginner',
      });

      for (const item of challenge.items.slice(0, 5)) {
        await addVocabularyItem({
          word: item.word,
          translation: item.translation,
          language: targetLang,
          sourceLanguage: profile?.nativeLanguage || 'English',
          category: filterCategory === 'All' ? VOCAB_CATEGORIES[0] : filterCategory,
          partOfSpeech: item.partOfSpeech,
          pronunciation: item.pronunciation,
          meaning: item.meaning,
          exampleSentence: item.exampleSentence,
          exampleTranslation: item.exampleTranslation,
          learned: false,
          favorite: false,
        });
      }

      await recordActivity({
        type: 'vocabulary',
        title: `Daily Vocabulary Challenge (${targetLang})`,
        language: targetLang,
        xpEarned: 35,
        detail: `Added ${challenge.items.length} new challenge words`,
        minutesStudied: 5,
        incrementLessons: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate daily challenge.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Vocabulary Builder
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Organize words by category, practice with reveal flashcards, and unlock daily challenges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setFlashcardMode((m) => !m);
              setRevealed(false);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              flashcardMode
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>{flashcardMode ? 'List View' : 'Flashcard Mode'}</span>
          </button>

          <button
            type="button"
            onClick={handleDailyChallenge}
            disabled={aiBusy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Daily Challenge (+5 Words)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-medium transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Word</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Add Word Panel */}
      {showAddForm && (
        <form
          onSubmit={handleAutoFillAndAdd}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Add New Vocabulary
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Leave translation/meaning blank to auto-fill with Gemini AI
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Word or Phrase *
              </span>
              <input
                type="text"
                required
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="e.g. Madrugada"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Language
              </span>
              <select
                value={newLang}
                onChange={(e) => setNewLang(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Category
              </span>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {VOCAB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              value={newTranslation}
              onChange={(e) => setNewTranslation(e.target.value)}
              placeholder="Translation (optional — AI fills)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="Meaning / definition (optional)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Example sentence (optional)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={aiBusy || !newWord.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
            >
              {aiBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save to Deck</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vocabulary by word, translation, or language..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCardIndex(0);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="All">All Categories</option>
            {VOCAB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['all', 'learned', 'favorites'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setFilterMode(m);
                  setCardIndex(0);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  filterMode === m
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Flashcard Mode or Grid List */}
      {filteredVocab.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No vocabulary words match this filter.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add a new word or click Daily Challenge to populate your deck.
          </p>
        </div>
      ) : flashcardMode && activeCard ? (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {activeCard.language} · {activeCard.category}
            </span>
            <span className="tabular-nums">
              Card {(cardIndex % filteredVocab.length) + 1} of {filteredVocab.length}
            </span>
          </div>

          <div className="py-6">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              {activeCard.word}
            </h2>
            {activeCard.pronunciation && (
              <p className="mt-2 text-sm font-mono text-indigo-600 dark:text-indigo-400">
                /{activeCard.pronunciation}/
              </p>
            )}
            {ttsAvailable && (
              <button
                type="button"
                onClick={() => speakText(activeCard.word, activeCard.language)}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Pronounce</span>
              </button>
            )}
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              Reveal Answer
            </button>
          ) : (
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3 text-left">
              <div>
                <div className="text-xs text-slate-400">Translation</div>
                <div className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">
                  {activeCard.translation}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Meaning</div>
                <div className="text-sm text-slate-700 dark:text-slate-300">{activeCard.meaning}</div>
              </div>
              {activeCard.exampleSentence && (
                <div>
                  <div className="text-xs text-slate-400">Example</div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {activeCard.exampleSentence}
                  </div>
                  {activeCard.exampleTranslation && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {activeCard.exampleTranslation}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    void updateVocabularyItem(activeCard.id, { learned: !activeCard.learned })
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    activeCard.learned
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{activeCard.learned ? 'Learned' : 'Mark as Learned'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCardIndex((i) => (i - 1 + filteredVocab.length) % filteredVocab.length);
                      setRevealed(false);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardIndex((i) => (i + 1) % filteredVocab.length);
                      setRevealed(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Next Card
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredVocab.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.language} · {item.category}
                      {item.partOfSpeech ? ` · ${item.partOfSpeech}` : ''}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                      {item.word}
                    </h3>
                    <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                      {item.translation}
                    </div>
                    {item.pronunciation && (
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        /{item.pronunciation}/
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {ttsAvailable && (
                      <button
                        type="button"
                        onClick={() => speakText(item.word, item.language)}
                        aria-label={`Pronounce ${item.word}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void updateVocabularyItem(item.id, { favorite: !item.favorite })
                      }
                      aria-label="Toggle favorite"
                      className={`p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                        item.favorite ? 'text-rose-500' : 'text-slate-400'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${item.favorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteVocabularyItem(item.id)}
                      aria-label="Delete word"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.meaning}
                </p>

                {item.exampleSentence && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-0.5">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      &ldquo;{item.exampleSentence}&rdquo;
                    </div>
                    {item.exampleTranslation && (
                      <div className="text-slate-500 dark:text-slate-400">
                        {item.exampleTranslation}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    void updateVocabularyItem(item.id, { learned: !item.learned })
                  }
                  className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                    item.learned
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{item.learned ? 'Mastered' : 'Mark as learned'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
