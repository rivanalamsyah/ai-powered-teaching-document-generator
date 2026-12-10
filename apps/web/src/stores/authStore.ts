import { create } from 'zustand';
import type { User as FirebaseUser } from 'firebase/auth';
import type { UserProfile, UserRecord, UserSettings } from '@edudoc/shared';

interface AuthState {
  firebaseUser: FirebaseUser | null;
  userRecord: UserRecord | null;
  userProfile: UserProfile | null;
  userSettings: UserSettings | null;
  initialized: boolean;
  loading: boolean;
  setAuthSession: (payload: {
    firebaseUser: FirebaseUser | null;
    userRecord: UserRecord | null;
    userProfile: UserProfile | null;
    userSettings: UserSettings | null;
  }) => void;
  setUserProfile: (profile: UserProfile) => void;
  setUserSettings: (settings: UserSettings) => void;
  setUserRecord: (record: UserRecord) => void;
  setLoading: (loading: boolean) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  firebaseUser: null,
  userRecord: null,
  userProfile: null,
  userSettings: null,
  initialized: false,
  loading: true,
  setAuthSession: (payload) =>
    set({
      ...payload,
      initialized: true,
      loading: false,
    }),
  setUserProfile: (userProfile) => set({ userProfile }),
  setUserSettings: (userSettings) => set({ userSettings }),
  setUserRecord: (userRecord) => set({ userRecord }),
  setLoading: (loading) => set({ loading }),
  clearSession: () =>
    set({
      firebaseUser: null,
      userRecord: null,
      userProfile: null,
      userSettings: null,
      initialized: true,
      loading: false,
    }),
}));
