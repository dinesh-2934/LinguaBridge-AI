import { useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  Copy,
  Eraser,
  History,
  Languages,
  Loader2,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../constants/languages';
import { useApp } from '../context/AppContext';
import { translateText, type TranslateResponse } from '../services/aiService';
import type { TranslationStyle } from '../types';
import { isSpeechSynthesisSupported, speakText } from '../utils/speech';

export function TranslatorPage() {
  const {
    profile,
    translations,
    saveTranslationRecord,
    deleteTranslationRecord,
    addVocabularyItem,
    recordActivity,
  } = useApp();

  const [sourceLanguage, setSourceLanguage] = useState('Auto-detect');
  const [targetLanguage, setTargetLanguage] = useState(profile?.targetLanguage || 'Spanish');
  const [style, setStyle] = useState<TranslationStyle>('neutral');
  const [sourceText, setSourceText] = useState('');
  const [result, setResult] = useState<TranslateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedVocab, setSavedVocab] = useState(false);

  const ttsAvailable = isSpeechSynthesisSupported();

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setLoading(true);
    setError(null);
    setSavedVocab(false);
    try {
      const data = await translateText({
        text: sourceText.trim(),
        sourceLanguage,
        targetLanguage,
        style,
      });
      setResult(data);

      await saveTranslationRecord({
        sourceText: sourceText.trim(),
        translatedText: data.translatedText,
        sourceLanguage,
        detectedLanguage: data.detectedLanguage,
        targetLanguage,
        style,
        contextNote: data.contextNote,
        alternatives: data.alternatives ?? [],
      });

      await recordActivity({
        type: 'translation',
        title: `Translated to ${targetLanguage}`,
        language: targetLanguage,
        xpEarned: 15,
        detail: `${style} style · ${sourceText.trim().slice(0, 60)}`,
        minutesStudied: 2,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete translation.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwapLanguages = () => {
    if (sourceLanguage === 'Auto-detect') {
      const detected = result?.detectedLanguage || profile?.nativeLanguage || 'English';
      setSourceLanguage(targetLanguage);
      setTargetLanguage(detected);
    } else {
      const prevSource = sourceLanguage;
      setSourceLanguage(targetLanguage);
      setTargetLanguage(prevSource);
    }
    if (result?.translatedText) {
      setSourceText(result.translatedText);
      setResult(null);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    try {
      await navigator.clipboard.writeText(result.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleClear = () => {
    setSourceText('');
    setResult(null);
    setError(null);
    setSavedVocab(false);
  };

  const handleSaveToVocabulary = async () => {
    if (!result?.translatedText || !sourceText.trim()) return;
    await addVocabularyItem({
      word: result.translatedText.slice(0, 150),
      translation: sourceText.trim().slice(0, 250),
      language: targetLanguage,
      sourceLanguage: result.detectedLanguage || sourceLanguage,
      category: 'Everyday Essentials',
      partOfSpeech: 'Phrase',
      pronunciation: result.pronunciationGuide || '',
      meaning: result.contextNote || `Translated in ${style} register.`,
      exampleSentence: result.translatedText.slice(0, 500),
      exampleTranslation: sourceText.trim().slice(0, 500),
      learned: false,
      favorite: false,
    });
    setSavedVocab(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            AI Translation Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Context-aware translations with tone control, alternative phrasings, and pronunciation.
          </p>
        </div>

        {/* Register / Style Selector */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl self-start">
          {(['neutral', 'formal', 'informal'] as TranslationStyle[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyle(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                style === s
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Translation Workspace Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Language Controls Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1">
            <select
              aria-label="Source language"
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Auto-detect">Auto-detect language</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSwapLanguages}
              aria-label="Swap source and target languages"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <select
              aria-label="Target language"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={handleTranslate}
              disabled={loading || !sourceText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? (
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
        </div>

        {/* Side-by-Side Panes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Source Input */}
          <div className="p-5 flex flex-col justify-between min-h-[240px]">
            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              maxLength={5000}
              placeholder="Enter text to translate..."
              className="w-full flex-1 bg-transparent text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
            />
            <div className="pt-3 flex items-center justify-between text-xs text-slate-400">
              <span>
                {result?.detectedLanguage && sourceLanguage === 'Auto-detect'
                  ? `Detected: ${result.detectedLanguage}`
                  : sourceLanguage}
              </span>
              <div className="flex items-center gap-3">
                {ttsAvailable && sourceText.trim() && sourceLanguage !== 'Auto-detect' && (
                  <button
                    type="button"
                    onClick={() => speakText(sourceText, sourceLanguage)}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak</span>
                  </button>
                )}
                <span className="tabular-nums">{sourceText.length} / 5000</span>
              </div>
            </div>
          </div>

          {/* Translated Output */}
          <div className="p-5 flex flex-col justify-between min-h-[240px] bg-slate-50/40 dark:bg-slate-950/30">
            {loading ? (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500 gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>Generating {style} translation...</span>
              </div>
            ) : error ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300">
                {error}
              </div>
            ) : result ? (
              <div className="space-y-4">
                <p className="text-base sm:text-lg font-medium text-slate-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                  {result.translatedText}
                </p>
                {result.pronunciationGuide && (
                  <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                    Pronunciation: {result.pronunciationGuide}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                Your translation, alternatives, and cultural context will appear here.
              </div>
            )}

            {result && !loading && (
              <div className="pt-4 mt-4 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {targetLanguage} · {style} register
                </span>
                <div className="flex items-center gap-2">
                  {ttsAvailable && (
                    <button
                      type="button"
                      onClick={() => speakText(result.translatedText, targetLanguage)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToVocabulary}
                    disabled={savedVocab}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 disabled:opacity-70 cursor-pointer"
                  >
                    {savedVocab ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    <span>{savedVocab ? 'Saved to Deck' : 'Save Word'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Context & Alternatives */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
              Context &amp; Usage Note
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {result.contextNote || 'No special idiomatic caveats for this phrase.'}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
              Alternative Phrasings
            </h2>
            {result.alternatives?.length ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {result.alternatives.map((alt, idx) => (
                  <li key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-700 dark:text-slate-200">{alt}</span>
                    {ttsAvailable && (
                      <button
                        type="button"
                        onClick={() => speakText(alt, targetLanguage)}
                        aria-label={`Listen to ${alt}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No alternative variations returned.</p>
            )}
          </div>
        </div>
      )}

      {/* Translation History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Translation History
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">({translations.length})</span>
        </div>

        {translations.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
            Translations you perform will be saved here for quick reference.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {translations.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSourceText(item.sourceText);
                    setTargetLanguage(item.targetLanguage);
                    setStyle(item.style);
                    setResult({
                      detectedLanguage: item.detectedLanguage,
                      translatedText: item.translatedText,
                      alternatives: item.alternatives,
                      contextNote: item.contextNote,
                      pronunciationGuide: '',
                    });
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {item.detectedLanguage || item.sourceLanguage} → {item.targetLanguage} · {item.style}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.sourceText}
                  </div>
                  <div className="text-sm text-indigo-600 dark:text-indigo-400 truncate">
                    {item.translatedText}
                  </div>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  {ttsAvailable && (
                    <button
                      type="button"
                      onClick={() => speakText(item.translatedText, item.targetLanguage)}
                      aria-label="Play translation audio"
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteTranslationRecord(item.id)}
                    aria-label="Delete translation history item"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
