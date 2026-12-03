import type { ProficiencyLevel, QuizQuestion, TranslationStyle } from '../types';

async function postAiJson<T>(endpoint: string, body: unknown): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export interface TranslateResponse {
  detectedLanguage: string;
  translatedText: string;
  alternatives: string[];
  contextNote: string;
  pronunciationGuide: string;
}

export function translateText(params: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  style: TranslationStyle;
}) {
  return postAiJson<TranslateResponse>('/api/ai/translate', params);
}

export interface ConversationTurnResponse {
  reply: string;
  replyTranslation: string;
  correction: string;
  explanation: string;
  naturalSuggestion: string;
  vocabularyUsed: string[];
}

export function sendConversationTurn(params: {
  language: string;
  difficulty: ProficiencyLevel;
  scenario: string;
  explanationLanguage: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  userMessage: string;
}) {
  return postAiJson<ConversationTurnResponse>('/api/ai/conversation', params);
}

export interface TutorResponse {
  answer: string;
  keyRule: string;
  examples: { phrase: string; translation: string; note: string }[];
  practicePrompt: string;
  practiceHint: string;
  practiceAnswer: string;
}

export function askLanguageTutor(params: {
  targetLanguage: string;
  explanationLanguage: string;
  mode: string;
  question: string;
  history?: { role: 'user' | 'assistant'; text: string }[];
}) {
  return postAiJson<TutorResponse>('/api/ai/tutor', params);
}

export interface VocabEnrichResponse {
  word: string;
  translation: string;
  partOfSpeech: string;
  pronunciation: string;
  meaning: string;
  exampleSentence: string;
  exampleTranslation: string;
}

export function enrichVocabularyWord(params: {
  word: string;
  language: string;
  sourceLanguage: string;
  category: string;
}) {
  return postAiJson<VocabEnrichResponse>('/api/ai/vocabulary', {
    action: 'enrich',
    ...params,
  });
}

export function generateDailyVocabChallenge(params: {
  language: string;
  sourceLanguage: string;
  category: string;
  level: ProficiencyLevel;
}) {
  return postAiJson<{ items: VocabEnrichResponse[] }>('/api/ai/vocabulary', {
    action: 'daily_challenge',
    ...params,
  });
}

export interface QuizResponse {
  title: string;
  questions: QuizQuestion[];
}

export function generateLanguageQuiz(params: {
  language: string;
  nativeLanguage: string;
  topic: 'vocabulary' | 'grammar' | 'translation' | 'mixed';
  difficulty: ProficiencyLevel;
  count: number;
}) {
  return postAiJson<QuizResponse>('/api/ai/quiz', params);
}

export interface PronunciationAnalysisResponse {
  phoneticIpa: string;
  syllableBreakdown: string;
  articulationTips: string[];
  transcriptFeedback: string;
  matchSummary: string;
}

export function analyzePronunciation(params: {
  language: string;
  text: string;
  spokenTranscript?: string;
}) {
  return postAiJson<PronunciationAnalysisResponse>('/api/ai/pronunciation', {
    mode: 'analyze',
    ...params,
  });
}

export interface PronunciationPhraseItem {
  text: string;
  translation: string;
  phonetic: string;
  tip: string;
}

export function generatePronunciationPhrases(language: string) {
  return postAiJson<{ phrases: PronunciationPhraseItem[] }>('/api/ai/pronunciation', {
    mode: 'phrases',
    language,
  });
}

export interface DocumentTranslationResponse {
  detectedLanguage: string;
  translatedText: string;
  summary: string;
  keyTerms: { term: string; translation: string }[];
}

export function translateDocumentText(params: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  style: TranslationStyle;
}) {
  return postAiJson<DocumentTranslationResponse>('/api/ai/translate-document', params);
}
