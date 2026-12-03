/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Loader2 } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SidebarLayout } from './components/SidebarLayout';
import { AppProvider, useApp } from './context/AppContext';
import { ConversationPage } from './pages/ConversationPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ProgressPage } from './pages/ProgressPage';
import { PronunciationPage } from './pages/PronunciationPage';
import { QuizzesPage } from './pages/QuizzesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TranslatorPage } from './pages/TranslatorPage';
import { TutorPage } from './pages/TutorPage';
import { VocabularyPage } from './pages/VocabularyPage';

function WorkspaceRouter() {
  const { authReady, storageMode, activePage } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120]">
        <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span>Loading LinguaBridge AI...</span>
        </div>
      </div>
    );
  }

  if (storageMode === 'signed_out') {
    return <AuthScreen />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'translator':
        return <TranslatorPage />;
      case 'conversation':
        return <ConversationPage />;
      case 'tutor':
        return <TutorPage />;
      case 'vocabulary':
        return <VocabularyPage />;
      case 'quizzes':
        return <QuizzesPage />;
      case 'pronunciation':
        return <PronunciationPage />;
      case 'documents':
        return <DocumentsPage />;
      case 'progress':
        return <ProgressPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <SidebarLayout>{renderPage()}</SidebarLayout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
