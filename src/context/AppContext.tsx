import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../lib/firebase';
import {
  BADGE_DEFINITIONS,
  DEFAULT_STARTER_VOCAB,
} from '../constants/languages';
import type {
  ActivityType,
  AppNotification,
  ConversationMessage,
  ConversationSession,
  LearningActivity,
  NavSection,
  ProficiencyLevel,
  TranslationRecord,
  UserProfile,
  VocabularyItem,
} from '../types';

export type StorageMode = 'firebase' | 'demo' | 'signed_out';

interface DemoStoreState {
  profile: UserProfile;
  vocabulary: VocabularyItem[];
  translations: TranslationRecord[];
  conversations: ConversationSession[];
  messages: Record<string, ConversationMessage[]>;
  activities: LearningActivity[];
}

const DEMO_STORAGE_KEY = 'linguabridge_demo_state_v1';
const THEME_STORAGE_KEY = 'linguabridge_theme';
const DEMO_ACTIVE_KEY = 'linguabridge_demo_active';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function createInitialProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}): UserProfile {
  return {
    uid: params.uid,
    displayName: params.displayName.slice(0, 100) || 'Learner',
    email: params.email.slice(0, 150) || '',
    photoURL:
      params.photoURL.slice(0, 500) ||
      '/src/assets/images/avatar_learner_portrait_1796273304270.jpg',
    nativeLanguage: 'English',
    targetLanguage: 'Spanish',
    languagesLearning: ['Spanish', 'French', 'Japanese'],
    level: 'Beginner',
    dailyGoalMinutes: 20,
    streakDays: 1,
    xp: 120,
    lessonsCompleted: 1,
    quizzesCompleted: 0,
    weeklyMinutes: 25,
    unlockedBadges: ['first_bridge'],
    lastActiveDate: todayIsoDate(),
  };
}

function createInitialDemoState(): DemoStoreState {
  const demoUid = 'demo_learner';
  const profile = createInitialProfile({
    uid: demoUid,
    displayName: 'Maya Lin',
    email: 'demo@linguabridge.local',
    photoURL: '/src/assets/images/avatar_learner_portrait_1796273304270.jpg',
  });
  return {
    profile,
    vocabulary: DEFAULT_STARTER_VOCAB.map((item) => ({
      ...item,
      userId: demoUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    translations: [],
    conversations: [],
    messages: {},
    activities: [
      {
        id: 'act_welcome',
        userId: demoUid,
        type: 'vocabulary',
        title: 'Starter Vocabulary Deck Loaded',
        language: 'Spanish',
        xpEarned: 20,
        detail: '4 curated starter words added to your deck.',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function loadDemoState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStoreState;
    }
  } catch {
    // ignore storage errors
  }
  const initial = createInitialDemoState();
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function computeUnlockedBadges(
  profile: UserProfile,
  learnedWordsCount: number,
  activitiesCount: number
): string[] {
  const set = new Set(profile.unlockedBadges || []);
  if (activitiesCount >= 1) set.add('first_bridge');
  if ((profile.languagesLearning?.length ?? 0) >= 2) set.add('polyglot_spark');
  if (learnedWordsCount >= 5) set.add('lexicon_builder');
  if ((profile.quizzesCompleted ?? 0) >= 3) set.add('quiz_scholar');
  if ((profile.streakDays ?? 0) >= 3) set.add('streak_keeper');
  if ((profile.lessonsCompleted ?? 0) >= 5) set.add('conversationalist');
  return Array.from(set).slice(0, 24);
}

interface AppContextValue {
  authReady: boolean;
  storageMode: StorageMode;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  vocabulary: VocabularyItem[];
  translations: TranslationRecord[];
  conversations: ConversationSession[];
  activities: LearningActivity[];
  activePage: NavSection;
  setActivePage: (page: NavSection) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  pushNotification: (title: string, message: string) => void;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: (customName?: string) => void;
  logout: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'photoURL'
        | 'nativeLanguage'
        | 'targetLanguage'
        | 'languagesLearning'
        | 'level'
        | 'dailyGoalMinutes'
      >
    >
  ) => Promise<void>;
  recordActivity: (params: {
    type: ActivityType;
    title: string;
    language: string;
    xpEarned: number;
    detail: string;
    minutesStudied?: number;
    incrementLessons?: boolean;
    incrementQuizzes?: boolean;
  }) => Promise<void>;
  addVocabularyItem: (
    item: Omit<VocabularyItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateVocabularyItem: (
    id: string,
    updates: Partial<Pick<VocabularyItem, 'learned' | 'favorite' | 'category' | 'meaning'>>
  ) => Promise<void>;
  deleteVocabularyItem: (id: string) => Promise<void>;
  saveTranslationRecord: (
    record: Omit<TranslationRecord, 'id' | 'userId' | 'createdAt'>
  ) => Promise<void>;
  deleteTranslationRecord: (id: string) => Promise<void>;
  createConversationSession: (params: {
    title: string;
    language: string;
    difficulty: ProficiencyLevel;
    scenario: string;
  }) => Promise<string>;
  addConversationMessage: (
    conversationId: string,
    msg: Omit<ConversationMessage, 'id' | 'userId' | 'conversationId' | 'createdAt'>,
    nextCount: number
  ) => Promise<void>;
  subscribeConversationMessages: (
    conversationId: string,
    onMessages: (msgs: ConversationMessage[]) => void
  ) => () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [demoActive, setDemoActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_ACTIVE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [demoState, setDemoState] = useState<DemoStoreState>(() => loadDemoState());
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudVocabulary, setCloudVocabulary] = useState<VocabularyItem[]>([]);
  const [cloudTranslations, setCloudTranslations] = useState<TranslationRecord[]>([]);
  const [cloudConversations, setCloudConversations] = useState<ConversationSession[]>([]);
  const [cloudActivities, setCloudActivities] = useState<LearningActivity[]>([]);

  const [activePage, setActivePage] = useState<NavSection>('dashboard');
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif_welcome',
      title: 'Welcome to LinguaBridge AI',
      message: 'Pick a target language and try a 5-question quiz or conversation roleplay.',
      timestamp: 'Today',
      read: false,
    },
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const pushNotification = useCallback((title: string, message: string) => {
    setNotifications((prev) => [
      {
        id: makeId('notif'),
        title,
        message,
        timestamp: 'Just now',
        read: false,
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // Persist demo state whenever it updates
  useEffect(() => {
    if (demoActive) {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
      } catch {
        // ignore
      }
    }
  }, [demoActive, demoState]);

  // Listen to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setDemoActive(false);
        try {
          localStorage.removeItem(DEMO_ACTIVE_KEY);
        } catch {
          // ignore
        }
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const initial = createInitialProfile({
              uid: user.uid,
              displayName: user.displayName || 'Learner',
              email: user.email || '',
              photoURL: user.photoURL || '',
            });
            await setDoc(userRef, {
              ...initial,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            // Seed starter vocabulary for new cloud users
            for (const starter of DEFAULT_STARTER_VOCAB) {
              const vocabId = makeId('vocab');
              await setDoc(doc(db, 'users', user.uid, 'vocabulary', vocabId), {
                ...starter,
                id: vocabId,
                userId: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (err) {
          console.error('Failed to initialize user profile:', err);
        }
      } else {
        setCloudProfile(null);
        setCloudVocabulary([]);
        setCloudTranslations([]);
        setCloudConversations([]);
        setCloudActivities([]);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Attach Firestore snapshots only when Firebase user is authenticated
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const vocabPath = `users/${uid}/vocabulary`;
    const unsubVocab = onSnapshot(
      query(
        collection(db, vocabPath),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(150)
      ),
      (snap) => {
        setCloudVocabulary(snap.docs.map((d) => d.data() as VocabularyItem));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, vocabPath)
    );

    const transPath = `users/${uid}/translations`;
    const unsubTrans = onSnapshot(
      query(
        collection(db, transPath),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      ),
      (snap) => {
        setCloudTranslations(snap.docs.map((d) => d.data() as TranslationRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, transPath)
    );

    const convPath = `users/${uid}/conversations`;
    const unsubConv = onSnapshot(
      query(
        collection(db, convPath),
        where('userId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setCloudConversations(snap.docs.map((d) => d.data() as ConversationSession));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, convPath)
    );

    const actPath = `users/${uid}/activities`;
    const unsubAct = onSnapshot(
      query(
        collection(db, actPath),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(40)
      ),
      (snap) => {
        setCloudActivities(snap.docs.map((d) => d.data() as LearningActivity));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, actPath)
    );

    return () => {
      unsubProfile();
      unsubVocab();
      unsubTrans();
      unsubConv();
      unsubAct();
    };
  }, [firebaseUser]);

  const storageMode: StorageMode = firebaseUser
    ? 'firebase'
    : demoActive
      ? 'demo'
      : 'signed_out';

  const profile = storageMode === 'firebase' ? cloudProfile : storageMode === 'demo' ? demoState.profile : null;
  const vocabulary = storageMode === 'firebase' ? cloudVocabulary : storageMode === 'demo' ? demoState.vocabulary : [];
  const translations = storageMode === 'firebase' ? cloudTranslations : storageMode === 'demo' ? demoState.translations : [];
  const conversations = storageMode === 'firebase' ? cloudConversations : storageMode === 'demo' ? demoState.conversations : [];
  const activities = storageMode === 'firebase' ? cloudActivities : storageMode === 'demo' ? demoState.activities : [];

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in failed. Check popup permissions or use Local Demo Mode.';
      setAuthError(msg);
    }
  }, []);

  const enterDemoMode = useCallback((customName?: string) => {
    setAuthError(null);
    setDemoActive(true);
    try {
      localStorage.setItem(DEMO_ACTIVE_KEY, 'true');
    } catch {
      // ignore
    }
    if (customName && customName.trim()) {
      setDemoState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          displayName: customName.trim().slice(0, 100),
        },
      }));
    }
  }, []);

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setDemoActive(false);
    try {
      localStorage.removeItem(DEMO_ACTIVE_KEY);
    } catch {
      // ignore
    }
    setActivePage('dashboard');
  }, [firebaseUser]);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'photoURL'
          | 'nativeLanguage'
          | 'targetLanguage'
          | 'languagesLearning'
          | 'level'
          | 'dailyGoalMinutes'
        >
      >
    ) => {
      if (!profile) return;
      const sanitized: Record<string, unknown> = {};
      if (updates.displayName !== undefined) sanitized.displayName = updates.displayName.trim().slice(0, 100) || 'Learner';
      if (updates.photoURL !== undefined) sanitized.photoURL = updates.photoURL.trim().slice(0, 500);
      if (updates.nativeLanguage !== undefined) sanitized.nativeLanguage = updates.nativeLanguage.slice(0, 40);
      if (updates.targetLanguage !== undefined) sanitized.targetLanguage = updates.targetLanguage.slice(0, 40);
      if (updates.languagesLearning !== undefined) {
        sanitized.languagesLearning = updates.languagesLearning.slice(0, 12).map((l) => l.slice(0, 40));
      }
      if (updates.level !== undefined) sanitized.level = updates.level;
      if (updates.dailyGoalMinutes !== undefined) {
        sanitized.dailyGoalMinutes = Math.min(240, Math.max(5, Math.round(updates.dailyGoalMinutes)));
      }

      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            ...sanitized,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...sanitized },
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const recordActivity = useCallback(
    async (params: {
      type: ActivityType;
      title: string;
      language: string;
      xpEarned: number;
      detail: string;
      minutesStudied?: number;
      incrementLessons?: boolean;
      incrementQuizzes?: boolean;
    }) => {
      if (!profile) return;
      const actId = makeId('act');
      const today = todayIsoDate();
      const learnedCount = vocabulary.filter((v) => v.learned).length;
      const prevDate = profile.lastActiveDate;
      let nextStreak = profile.streakDays || 1;
      if (prevDate && prevDate !== today) {
        const diffDays = Math.round(
          (new Date(today).getTime() - new Date(prevDate).getTime()) / (1000 * 60 * 60 * 24)
        );
        nextStreak = diffDays === 1 ? nextStreak + 1 : 1;
      }

      const nextXp = Math.min(10000000, (profile.xp || 0) + Math.max(0, Math.round(params.xpEarned)));
      const nextLessons = (profile.lessonsCompleted || 0) + (params.incrementLessons ? 1 : 0);
      const nextQuizzes = (profile.quizzesCompleted || 0) + (params.incrementQuizzes ? 1 : 0);
      const nextMinutes = Math.min(10080, (profile.weeklyMinutes || 0) + (params.minutesStudied ?? 4));
      const nextLangs = profile.languagesLearning.includes(params.language)
        ? profile.languagesLearning
        : [...profile.languagesLearning, params.language].slice(0, 12);

      const candidateProfile: UserProfile = {
        ...profile,
        xp: nextXp,
        streakDays: nextStreak,
        lessonsCompleted: nextLessons,
        quizzesCompleted: nextQuizzes,
        weeklyMinutes: nextMinutes,
        languagesLearning: nextLangs,
        lastActiveDate: today,
      };

      const nextBadges = computeUnlockedBadges(
        candidateProfile,
        learnedCount,
        activities.length + 1
      );

      if (nextBadges.length > (profile.unlockedBadges?.length ?? 0)) {
        const newlyUnlocked = nextBadges.find((b) => !profile.unlockedBadges?.includes(b));
        const badgeDef = BADGE_DEFINITIONS.find((b) => b.id === newlyUnlocked);
        if (badgeDef) {
          pushNotification('Badge Unlocked', `You earned "${badgeDef.title}" (+${badgeDef.xpBonus} XP goal).`);
        }
      }

      if (storageMode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(doc(db, 'users', uid, 'activities', actId), {
            id: actId,
            userId: uid,
            type: params.type,
            title: params.title.slice(0, 200),
            language: params.language.slice(0, 40),
            xpEarned: Math.min(1000, Math.max(0, Math.round(params.xpEarned))),
            detail: params.detail.slice(0, 300),
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', uid), {
            xp: nextXp,
            streakDays: nextStreak,
            lessonsCompleted: nextLessons,
            quizzesCompleted: nextQuizzes,
            weeklyMinutes: nextMinutes,
            languagesLearning: nextLangs,
            unlockedBadges: nextBadges,
            lastActiveDate: today,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/activities/${actId}`);
        }
      } else if (storageMode === 'demo') {
        const newAct: LearningActivity = {
          id: actId,
          userId: profile.uid,
          type: params.type,
          title: params.title.slice(0, 200),
          language: params.language.slice(0, 40),
          xpEarned: Math.min(1000, Math.max(0, Math.round(params.xpEarned))),
          detail: params.detail.slice(0, 300),
          createdAt: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          profile: {
            ...candidateProfile,
            unlockedBadges: nextBadges,
          },
          activities: [newAct, ...prev.activities].slice(0, 40),
        }));
      }
    },
    [activities.length, firebaseUser, profile, pushNotification, storageMode, vocabulary]
  );

  const addVocabularyItem = useCallback(
    async (item: Omit<VocabularyItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!profile) return;
      const vocabId = makeId('vocab');
      const payload = {
        id: vocabId,
        userId: profile.uid,
        word: item.word.trim().slice(0, 150),
        translation: item.translation.trim().slice(0, 250),
        language: item.language.slice(0, 40),
        sourceLanguage: item.sourceLanguage.slice(0, 40),
        category: item.category.slice(0, 50),
        partOfSpeech: item.partOfSpeech.slice(0, 40),
        pronunciation: item.pronunciation.slice(0, 150),
        meaning: item.meaning.trim().slice(0, 500),
        exampleSentence: item.exampleSentence.slice(0, 500),
        exampleTranslation: item.exampleTranslation.slice(0, 500),
        learned: Boolean(item.learned),
        favorite: Boolean(item.favorite),
      };

      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/vocabulary/${vocabId}`;
        try {
          await setDoc(doc(db, path), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          vocabulary: [
            { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ...prev.vocabulary,
          ],
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const updateVocabularyItem = useCallback(
    async (
      id: string,
      updates: Partial<Pick<VocabularyItem, 'learned' | 'favorite' | 'category' | 'meaning'>>
    ) => {
      if (!profile) return;
      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/vocabulary/${id}`;
        try {
          await updateDoc(doc(db, path), {
            ...updates,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          vocabulary: prev.vocabulary.map((v) =>
            v.id === id ? { ...v, ...updates, updatedAt: new Date().toISOString() } : v
          ),
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const deleteVocabularyItem = useCallback(
    async (id: string) => {
      if (!profile) return;
      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/vocabulary/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          vocabulary: prev.vocabulary.filter((v) => v.id !== id),
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const saveTranslationRecord = useCallback(
    async (record: Omit<TranslationRecord, 'id' | 'userId' | 'createdAt'>) => {
      if (!profile) return;
      const transId = makeId('tr');
      const payload = {
        id: transId,
        userId: profile.uid,
        sourceText: record.sourceText.slice(0, 5000),
        translatedText: record.translatedText.slice(0, 5000),
        sourceLanguage: record.sourceLanguage.slice(0, 40),
        detectedLanguage: record.detectedLanguage.slice(0, 40),
        targetLanguage: record.targetLanguage.slice(0, 40),
        style: record.style,
        contextNote: record.contextNote.slice(0, 1000),
        alternatives: record.alternatives.slice(0, 6).map((a) => a.slice(0, 500)),
      };

      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/translations/${transId}`;
        try {
          await setDoc(doc(db, path), {
            ...payload,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          translations: [
            { ...payload, createdAt: new Date().toISOString() },
            ...prev.translations,
          ].slice(0, 50),
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const deleteTranslationRecord = useCallback(
    async (id: string) => {
      if (!profile) return;
      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/translations/${id}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          translations: prev.translations.filter((t) => t.id !== id),
        }));
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const createConversationSession = useCallback(
    async (params: {
      title: string;
      language: string;
      difficulty: ProficiencyLevel;
      scenario: string;
    }): Promise<string> => {
      if (!profile) return '';
      const convId = makeId('conv');
      const payload = {
        id: convId,
        userId: profile.uid,
        title: params.title.slice(0, 150),
        language: params.language.slice(0, 40),
        difficulty: params.difficulty,
        scenario: params.scenario.slice(0, 60),
        messageCount: 0,
        lastMessagePreview: 'Session started',
      };

      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/conversations/${convId}`;
        try {
          await setDoc(doc(db, path), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => ({
          ...prev,
          conversations: [
            {
              ...payload,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...prev.conversations,
          ].slice(0, 30),
          messages: {
            ...prev.messages,
            [convId]: [],
          },
        }));
      }
      return convId;
    },
    [firebaseUser, profile, storageMode]
  );

  const addConversationMessage = useCallback(
    async (
      conversationId: string,
      msg: Omit<ConversationMessage, 'id' | 'userId' | 'conversationId' | 'createdAt'>,
      nextCount: number
    ) => {
      if (!profile) return;
      const msgId = makeId('msg');
      const payload = {
        id: msgId,
        userId: profile.uid,
        conversationId,
        role: msg.role,
        text: msg.text.slice(0, 4000),
        translation: msg.translation.slice(0, 4000),
        correction: msg.correction.slice(0, 1000),
        explanation: msg.explanation.slice(0, 1500),
        naturalSuggestion: msg.naturalSuggestion.slice(0, 1000),
        vocabularyUsed: msg.vocabularyUsed.slice(0, 15).map((v) => v.slice(0, 120)),
      };

      if (storageMode === 'firebase' && firebaseUser) {
        const msgPath = `users/${firebaseUser.uid}/conversations/${conversationId}/messages/${msgId}`;
        const convPath = `users/${firebaseUser.uid}/conversations/${conversationId}`;
        try {
          await setDoc(doc(db, msgPath), {
            ...payload,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, convPath), {
            messageCount: Math.min(5000, Math.max(1, nextCount)),
            lastMessagePreview: msg.text.slice(0, 200),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, msgPath);
        }
      } else if (storageMode === 'demo') {
        setDemoState((prev) => {
          const existingMsgs = prev.messages[conversationId] ?? [];
          const newMsg: ConversationMessage = {
            ...payload,
            createdAt: new Date().toISOString(),
          };
          return {
            ...prev,
            messages: {
              ...prev.messages,
              [conversationId]: [...existingMsgs, newMsg],
            },
            conversations: prev.conversations.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    messageCount: existingMsgs.length + 1,
                    lastMessagePreview: msg.text.slice(0, 200),
                    updatedAt: new Date().toISOString(),
                  }
                : c
            ),
          };
        });
      }
    },
    [firebaseUser, profile, storageMode]
  );

  const subscribeConversationMessages = useCallback(
    (conversationId: string, onMessages: (msgs: ConversationMessage[]) => void) => {
      if (!conversationId) {
        onMessages([]);
        return () => {};
      }
      if (storageMode === 'firebase' && firebaseUser) {
        const path = `users/${firebaseUser.uid}/conversations/${conversationId}/messages`;
        const q = query(
          collection(db, path),
          where('userId', '==', firebaseUser.uid),
          orderBy('createdAt', 'asc'),
          limit(100)
        );
        return onSnapshot(
          q,
          (snap) => {
            onMessages(snap.docs.map((d) => d.data() as ConversationMessage));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, path)
        );
      }
      onMessages(demoState.messages[conversationId] ?? []);
      return () => {};
    },
    [demoState.messages, firebaseUser, storageMode]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    setDemoState(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      authReady,
      storageMode,
      firebaseUser,
      profile,
      vocabulary,
      translations,
      conversations,
      activities,
      activePage,
      setActivePage,
      theme,
      toggleTheme,
      notifications,
      markAllNotificationsRead,
      pushNotification,
      authError,
      clearAuthError: () => setAuthError(null),
      signInWithGoogle,
      enterDemoMode,
      logout,
      updateProfile,
      recordActivity,
      addVocabularyItem,
      updateVocabularyItem,
      deleteVocabularyItem,
      saveTranslationRecord,
      deleteTranslationRecord,
      createConversationSession,
      addConversationMessage,
      subscribeConversationMessages,
      resetDemoData,
    }),
    [
      authReady,
      storageMode,
      firebaseUser,
      profile,
      vocabulary,
      translations,
      conversations,
      activities,
      activePage,
      theme,
      toggleTheme,
      notifications,
      markAllNotificationsRead,
      pushNotification,
      authError,
      signInWithGoogle,
      enterDemoMode,
      logout,
      updateProfile,
      recordActivity,
      addVocabularyItem,
      updateVocabularyItem,
      deleteVocabularyItem,
      saveTranslationRecord,
      deleteTranslationRecord,
      createConversationSession,
      addConversationMessage,
      subscribeConversationMessages,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
