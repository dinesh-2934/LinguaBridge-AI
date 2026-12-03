import type { BadgeDefinition, LanguageOption, VocabularyItem } from '../types';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { name: 'English', nativeName: 'English', code: 'en', bcp47: 'en-US', scriptNote: 'Latin' },
  { name: 'Tamil', nativeName: 'தமிழ்', code: 'ta', bcp47: 'ta-IN', scriptNote: 'Tamil' },
  { name: 'Hindi', nativeName: 'हिन्दी', code: 'hi', bcp47: 'hi-IN', scriptNote: 'Devanagari' },
  { name: 'Spanish', nativeName: 'Español', code: 'es', bcp47: 'es-ES', scriptNote: 'Latin' },
  { name: 'French', nativeName: 'Français', code: 'fr', bcp47: 'fr-FR', scriptNote: 'Latin' },
  { name: 'German', nativeName: 'Deutsch', code: 'de', bcp47: 'de-DE', scriptNote: 'Latin' },
  { name: 'Japanese', nativeName: '日本語', code: 'ja', bcp47: 'ja-JP', scriptNote: 'Kana & Kanji' },
  { name: 'Korean', nativeName: '한국어', code: 'ko', bcp47: 'ko-KR', scriptNote: 'Hangul' },
  { name: 'Chinese', nativeName: '中文', code: 'zh', bcp47: 'zh-CN', scriptNote: 'Simplified Han' },
  { name: 'Arabic', nativeName: 'العربية', code: 'ar', bcp47: 'ar-SA', scriptNote: 'Arabic (RTL)' },
  { name: 'Portuguese', nativeName: 'Português', code: 'pt', bcp47: 'pt-BR', scriptNote: 'Latin' },
  { name: 'Italian', nativeName: 'Italiano', code: 'it', bcp47: 'it-IT', scriptNote: 'Latin' },
];

export const CONVERSATION_SCENARIOS = [
  { id: 'everyday', label: 'Everyday conversation', description: 'Casual daily small talk and routines' },
  { id: 'restaurant', label: 'Restaurant', description: 'Ordering meals, dietary needs, and paying the bill' },
  { id: 'shopping', label: 'Shopping', description: 'Asking prices, sizes, and making purchases' },
  { id: 'travel', label: 'Travel', description: 'Directions, hotel check-in, and transit' },
  { id: 'school', label: 'School', description: 'Classroom discussions, schedules, and study topics' },
  { id: 'job_interview', label: 'Job interview', description: 'Professional background, strengths, and role questions' },
  { id: 'meeting_people', label: 'Meeting new people', description: 'Introductions, hobbies, and cultural exchange' },
] as const;

export const VOCAB_CATEGORIES = [
  'Everyday Essentials',
  'Travel & Transit',
  'Food & Dining',
  'Business & Career',
  'Academic & Study',
  'Culture & Idioms',
] as const;

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_bridge',
    title: 'First Bridge',
    description: 'Completed your first AI translation or vocabulary entry.',
    requirementLabel: '1+ activity logged',
    xpBonus: 50,
  },
  {
    id: 'polyglot_spark',
    title: 'Multi-Script Explorer',
    description: 'Practiced across two or more target languages.',
    requirementLabel: '2+ languages active',
    xpBonus: 100,
  },
  {
    id: 'lexicon_builder',
    title: 'Lexicon Builder',
    description: 'Mastered at least 5 vocabulary words in your deck.',
    requirementLabel: '5+ words learned',
    xpBonus: 120,
  },
  {
    id: 'quiz_scholar',
    title: 'Quiz Scholar',
    description: 'Completed 3 interactive AI language quizzes.',
    requirementLabel: '3+ quizzes completed',
    xpBonus: 150,
  },
  {
    id: 'streak_keeper',
    title: 'Steady Momentum',
    description: 'Maintained a 3-day or longer daily study streak.',
    requirementLabel: '3+ day streak',
    xpBonus: 150,
  },
  {
    id: 'conversationalist',
    title: 'Conversationalist',
    description: 'Completed 5+ learning sessions across practice modules.',
    requirementLabel: '5+ lessons completed',
    xpBonus: 200,
  },
];

export const DEFAULT_STARTER_VOCAB: Omit<VocabularyItem, 'userId'>[] = [
  {
    id: 'starter_es_1',
    word: 'Sobremesa',
    translation: 'After-meal conversation',
    language: 'Spanish',
    sourceLanguage: 'English',
    category: 'Culture & Idioms',
    partOfSpeech: 'Noun',
    pronunciation: 'soh-breh-MEH-sah',
    meaning: 'The relaxed time spent talking around the table after finishing a meal.',
    exampleSentence: 'Disfrutamos de una larga sobremesa con café.',
    exampleTranslation: 'We enjoyed a long conversation after dinner with coffee.',
    learned: false,
    favorite: true,
  },
  {
    id: 'starter_fr_1',
    word: 'Dépaysement',
    translation: 'Change of scenery',
    language: 'French',
    sourceLanguage: 'English',
    category: 'Travel & Transit',
    partOfSpeech: 'Noun',
    pronunciation: 'day-pay-eez-mahn',
    meaning: 'The refreshing feeling of being in an unfamiliar place or culture.',
    exampleSentence: 'Ce voyage au Japon était un vrai dépaysement.',
    exampleTranslation: 'This trip to Japan was a true change of scenery.',
    learned: false,
    favorite: false,
  },
  {
    id: 'starter_ta_1',
    word: 'நன்றி',
    translation: 'Thank you',
    language: 'Tamil',
    sourceLanguage: 'English',
    category: 'Everyday Essentials',
    partOfSpeech: 'Expression',
    pronunciation: 'Nan-ri',
    meaning: 'Polite expression of gratitude used in both casual and formal settings.',
    exampleSentence: 'உங்கள் உதவிக்கு மிக்க நன்றி.',
    exampleTranslation: 'Thank you very much for your help.',
    learned: true,
    favorite: true,
  },
  {
    id: 'starter_ja_1',
    word: 'よろしくお願いします',
    translation: 'Please treat me kindly / Nice to meet you',
    language: 'Japanese',
    sourceLanguage: 'English',
    category: 'Business & Career',
    partOfSpeech: 'Phrase',
    pronunciation: 'Yo-ro-shi-ku o-ne-gai shi-ma-su',
    meaning: 'Essential polite phrase for introductions, teamwork, and making requests.',
    exampleSentence: '今日から新しいチームで働きます。よろしくお願いします。',
    exampleTranslation: 'I am starting in the new team today. Nice to work with you.',
    learned: false,
    favorite: true,
  },
];

export function getBcp47ForLanguage(languageName: string): string {
  const found = SUPPORTED_LANGUAGES.find(
    (l) => l.name.toLowerCase() === languageName.toLowerCase()
  );
  return found?.bcp47 ?? 'en-US';
}
