import { useEffect, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Navigate, useLocation } from 'react-router-dom';
import { auth } from '@/config/firebase';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { applyThemeToDOM, useUIStore } from '@/stores/uiStore';
import { Loader2 } from 'lucide-react';

export function AuthProvider({ children }: { children: ReactNode }) {
  const setAuthSession = useAuthStore((s) => s.setAuthSession);
  const clearSession = useAuthStore((s) => s.clearSession);
  const setTheme = useUIStore((s) => s.setTheme);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        clearSession();
        return;
      }
      try {
        const { userRecord, userProfile, userSettings } = await authService.loadSession(firebaseUser);
        setAuthSession({ firebaseUser, userRecord, userProfile, userSettings });
        if (userSettings?.theme) {
          setTheme(userSettings.theme);
          applyThemeToDOM(userSettings.theme);
        }
      } catch (err) {
        console.error('[AuthProvider] Failed to load user session:', err);
        setAuthSession({ firebaseUser, userRecord: null, userProfile: null, userSettings: null });
      }
    });
    return () => unsubscribe();
  }, [clearSession, setAuthSession, setTheme]);

  return <>{children}</>;
}

function FullscreenLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Memverifikasi sesi EduDoc AI...</p>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { firebaseUser, initialized } = useAuthStore();
  const location = useLocation();

  if (!initialized) return <FullscreenLoader />;
  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { firebaseUser, initialized } = useAuthStore();
  if (!initialized) return <FullscreenLoader />;
  if (firebaseUser) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { firebaseUser, userRecord, initialized } = useAuthStore();
  if (!initialized) return <FullscreenLoader />;
  if (!firebaseUser) return <Navigate to="/login" replace />;
  if (userRecord?.role !== 'admin') {
    return <Navigate to="/unauthorized" replace />;
  }
  return <>{children}</>;
}
