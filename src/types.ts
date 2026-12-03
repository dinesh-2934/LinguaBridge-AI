export type NavSection =
  | 'dashboard'
  | 'translator'
  | 'conversation'
  | 'tutor'
  | 'vocabulary'
  | 'quizzes'
  | 'pronunciation'
  | 'documents'
  | 'progress'
  | 'settings';

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type TranslationStyle = 'formal' | 'informal' | 'neutral';

export interface LanguageOption {
  name: string;
  nativeName: string;
  code: string;
  bcp47: string;
  scriptNote: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  nativeLanguage: string;
  targetLanguage: string;
  languagesLearning: string[];
  level: ProficiencyLevel;
  dailyGoalMinutes: number;
  streakDays: number;
  xp: number;
  lessonsCompleted: number;
  quizzesCompleted: number;
  weeklyMinutes: number;
  unlockedBadges: string[];
  lastActiveDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VocabularyItem {
  id: string;
  userId: string;
  word: string;
  translation: string;
  language: string;
  sourceLanguage: string;
  category: string;
  partOfSpeech: string;
  pronunciation: string;
  meaning: string;
  exampleSentence: string;
  exampleTranslation: string;
  learned: boolean;
  favorite: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TranslationRecord {
  id: string;
  userId: string;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  detectedLanguage: string;
  targetLanguage: string;
  style: TranslationStyle;
  contextNote: string;
  alternatives: string[];
  createdAt?: unknown;
}

export interface ConversationSession {
  id: string;
  userId: string;
  title: string;
  language: string;
  difficulty: ProficiencyLevel;
  scenario: string;
  messageCount: number;
  lastMessagePreview: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationMessage {
  id: string;
  userId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  text: string;
  translation: string;
  correction: string;
  explanation: string;
  naturalSuggestion: string;
  vocabularyUsed: string[];
  createdAt?: unknown;
}

export type ActivityType =
  | 'translation'
  | 'conversation'
  | 'tutor'
  | 'vocabulary'
  | 'quiz'
  | 'pronunciation'
  | 'document';

export interface LearningActivity {
  id: string;
  userId: string;
  type: ActivityType;
  title: string;
  language: string;
  xpEarned: number;
  detail: string;
  createdAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'fill-in-the-blank' | 'translation';
  prompt: string;
  context: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  xpBonus: number;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}
