/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RequireAdmin, RequireRegistered } from './components/ProtectedRoutes';
import { AuthProvider } from './contexts/AuthContext';
import { BookmarksPage } from './pages/BookmarksPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExamHistoryPage } from './pages/ExamHistoryPage';
import { FlaggedQuestionsPage } from './pages/FlaggedQuestionsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MockExamInterfacePage } from './pages/MockExamInterfacePage';
import { MockExamResultsPage } from './pages/MockExamResultsPage';
import { MockExamReviewPage } from './pages/MockExamReviewPage';
import { MockExamSetupPage } from './pages/MockExamSetupPage';
import { MockExamsSelectionPage } from './pages/MockExamsSelectionPage';
import { MyNotesPage } from './pages/MyNotesPage';
import { PerformanceAnalyticsPage } from './pages/PerformanceAnalyticsPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReviewerPage } from './pages/ReviewerPage';
import { StudyModePage } from './pages/StudyModePage';
import { SubjectTopicsPage } from './pages/SubjectTopicsPage';
import { AdminFlagsPage } from './pages/admin/AdminFlagsPage';
import { AdminMockExamsPage } from './pages/admin/AdminMockExamsPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminQuestionBankPage } from './pages/admin/AdminQuestionBankPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              {/* Public & Guest Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Mock Exam Routes (Guest & Registered) */}
              <Route path="/mock-exams" element={<MockExamsSelectionPage />} />
              <Route path="/mock-exams/:examId/setup" element={<MockExamSetupPage />} />
              <Route path="/mock-exams/:examId/take" element={<MockExamInterfacePage />} />
              <Route path="/mock-exams/:examId/results" element={<MockExamResultsPage />} />
              <Route path="/mock-exams/:examId/review" element={<MockExamReviewPage />} />

              {/* Registered User Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <RequireRegistered>
                    <DashboardPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/reviewer"
                element={
                  <RequireRegistered>
                    <ReviewerPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/reviewer/:subjectId"
                element={
                  <RequireRegistered>
                    <SubjectTopicsPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/study"
                element={
                  <RequireRegistered>
                    <StudyModePage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/bookmarks"
                element={
                  <RequireRegistered>
                    <BookmarksPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/notes"
                element={
                  <RequireRegistered>
                    <MyNotesPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/flagged"
                element={
                  <RequireRegistered>
                    <FlaggedQuestionsPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/history"
                element={
                  <RequireRegistered>
                    <ExamHistoryPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/progress"
                element={
                  <RequireRegistered>
                    <PerformanceAnalyticsPage />
                  </RequireRegistered>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireRegistered>
                    <ProfileSettingsPage />
                  </RequireRegistered>
                }
              />

              {/* Non-advertised Hidden Admin Console Routes */}
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminOverviewPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RequireAdmin>
                    <AdminUsersPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/questions"
                element={
                  <RequireAdmin>
                    <AdminQuestionBankPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/mock-exams"
                element={
                  <RequireAdmin>
                    <AdminMockExamsPage />
                  </RequireAdmin>
                }
              />
              <Route
                path="/admin/flags"
                element={
                  <RequireAdmin>
                    <AdminFlagsPage />
                  </RequireAdmin>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
