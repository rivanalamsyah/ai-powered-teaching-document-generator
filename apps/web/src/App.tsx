import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { Loader2 } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AdminRoute, AuthProvider, ProtectedRoute, PublicOnlyRoute } from '@/components/auth/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';
import { AuthCallbackPage, SessionExpiredPage, UnauthorizedPage } from '@/pages/auth/AuthStatusPages';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Lazy-loaded feature pages for optimal bundle splitting
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const GeneratorsHubPage = lazy(() => import('@/pages/generators/GeneratorsHubPage').then((m) => ({ default: m.GeneratorsHubPage })));
const ModuleGeneratorPage = lazy(() => import('@/pages/generators/ModuleGeneratorPage').then((m) => ({ default: m.ModuleGeneratorPage })));
const DocumentsPage = lazy(() => import('@/pages/documents/DocumentsPage').then((m) => ({ default: m.DocumentsPage })));
const DocumentEditorPage = lazy(() => import('@/pages/documents/DocumentEditorPage').then((m) => ({ default: m.DocumentEditorPage })));
const QuestionBankPage = lazy(() => import('@/pages/assessments/QuestionBankPage').then((m) => ({ default: m.QuestionBankPage })));
const AcademicPlannerPage = lazy(() => import('@/pages/planner/AcademicPlannerPage').then((m) => ({ default: m.AcademicPlannerPage })));
const StudentReportsPage = lazy(() => import('@/pages/reports/StudentReportsPage').then((m) => ({ default: m.StudentReportsPage })));
const TemplatesPage = lazy(() => import('@/pages/templates/TemplatesPage').then((m) => ({ default: m.TemplatesPage })));
const ReferencesPage = lazy(() => import('@/pages/references/ReferencesPage').then((m) => ({ default: m.ReferencesPage })));
const TeachingAssistantPage = lazy(() => import('@/pages/assistant/TeachingAssistantPage').then((m) => ({ default: m.TeachingAssistantPage })));
const HistoryPage = lazy(() => import('@/pages/history/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const ProfileAndSettingsPage = lazy(() => import('@/pages/settings/ProfileAndSettingsPage').then((m) => ({ default: m.ProfileAndSettingsPage })));
const AdminPanelPage = lazy(() => import('@/pages/admin/AdminPanelPage').then((m) => ({ default: m.AdminPanelPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-2.5 text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <span className="text-xs font-medium">Memuat halaman...</span>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={200}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Public & Status Auth Routes */}
                    <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
                    <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                    <Route path="/session-expired" element={<SessionExpiredPage />} />
                    <Route path="/unauthorized" element={<UnauthorizedPage />} />

                    {/* Protected Workspace Routes */}
                    <Route
                      element={
                        <ProtectedRoute>
                          <AppShell />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/generators" element={<GeneratorsHubPage />} />
                      <Route path="/generators/:moduleId" element={<ModuleGeneratorPage />} />
                      <Route path="/documents" element={<DocumentsPage />} />
                      <Route path="/documents/:documentId" element={<DocumentEditorPage />} />
                      <Route path="/question-bank" element={<QuestionBankPage />} />
                      <Route path="/academic-planner" element={<AcademicPlannerPage />} />
                      <Route path="/student-reports" element={<StudentReportsPage />} />
                      <Route path="/templates" element={<TemplatesPage />} />
                      <Route path="/references" element={<ReferencesPage />} />
                      <Route path="/assistant" element={<TeachingAssistantPage />} />
                      <Route path="/history" element={<HistoryPage />} />
                      <Route path="/settings" element={<ProfileAndSettingsPage />} />
                      <Route
                        path="/admin"
                        element={
                          <AdminRoute>
                            <AdminPanelPage />
                          </AdminRoute>
                        }
                      />
                    </Route>

                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
              <Toaster
                position="top-right"
                richColors
                toastOptions={{
                  className: 'rounded-xl border border-border shadow-md font-sans text-xs',
                }}
              />
            </AuthProvider>
          </QueryClientProvider>
        </TooltipProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
