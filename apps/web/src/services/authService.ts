import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserProfile, UserRecord, UserRole, UserSettings } from '@edudoc/shared';
import { auth, db } from '@/config/firebase';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  role: Exclude<UserRole, 'admin'>;
  institutionName?: string;
}

async function ensureUserDocuments(
  firebaseUser: FirebaseUser,
  defaults?: { displayName?: string; role?: Exclude<UserRole, 'admin'>; institutionName?: string },
): Promise<{ userRecord: UserRecord; userProfile: UserProfile; userSettings: UserSettings }> {
  const uid = firebaseUser.uid;
  const now = new Date().toISOString();

  const userRef = doc(db, 'users', uid);
  const profileRef = doc(db, 'userProfiles', uid);
  const settingsRef = doc(db, 'userSettings', uid);

  const [userSnap, profileSnap, settingsSnap] = await Promise.all([
    getDoc(userRef),
    getDoc(profileRef),
    getDoc(settingsRef),
  ]);

  let userRecord: UserRecord;
  if (userSnap.exists()) {
    userRecord = { id: userSnap.id, ...(userSnap.data() as Omit<UserRecord, 'id'>) };
  } else {
    userRecord = {
      id: uid,
      ownerId: uid,
      createdBy: uid,
      email: firebaseUser.email ?? '',
      displayName: defaults?.displayName ?? firebaseUser.displayName ?? 'Pendidik EduDoc',
      photoURL: firebaseUser.photoURL ?? undefined,
      role: defaults?.role ?? 'teacher',
      plan: 'free',
      status: 'active',
      onboardingCompleted: Boolean(defaults?.institutionName),
      createdAt: now,
      updatedAt: now,
      metadata: { provider: firebaseUser.providerData[0]?.providerId ?? 'password' },
    };
    await setDoc(userRef, userRecord);
  }

  let userProfile: UserProfile;
  if (profileSnap.exists()) {
    userProfile = { id: profileSnap.id, ...(profileSnap.data() as Omit<UserProfile, 'id'>) };
  } else {
    userProfile = {
      id: uid,
      ownerId: uid,
      createdBy: uid,
      institutionName: defaults?.institutionName ?? '',
      nipNuptk: '',
      educationLevelCode: 'sma',
      defaultSubjects: [],
      teachingClasses: [],
      curriculumPreference: 'kurikulum_merdeka',
      city: '',
      signatureName: userRecord.displayName,
      signatureTitle: userRecord.role === 'lecturer' ? 'Dosen Pengampu' : 'Guru Mata Pelajaran',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    };
    await setDoc(profileRef, userProfile);
  }

  let userSettings: UserSettings;
  if (settingsSnap.exists()) {
    userSettings = { id: settingsSnap.id, ...(settingsSnap.data() as Omit<UserSettings, 'id'>) };
  } else {
    userSettings = {
      id: uid,
      ownerId: uid,
      createdBy: uid,
      theme: 'light',
      language: 'id',
      defaultExportFormat: 'docx',
      emailNotifications: true,
      autoSaveIntervalSec: 30,
      favoriteTemplateIds: [],
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    };
    await setDoc(settingsRef, userSettings);
  }

  return { userRecord, userProfile, userSettings };
}

export const authService = {
  async loginWithEmail(email: string, password: string) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return ensureUserDocuments(cred.user);
  },

  async registerWithEmail(payload: RegisterPayload) {
    const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    await updateProfile(cred.user, { displayName: payload.displayName });
    return ensureUserDocuments(cred.user, {
      displayName: payload.displayName,
      role: payload.role,
      institutionName: payload.institutionName,
    });
  },

  async loginWithGoogle() {
    const cred = await signInWithPopup(auth, googleProvider);
    return ensureUserDocuments(cred.user);
  },

  async sendPasswordReset(email: string) {
    await sendPasswordResetEmail(auth, email);
  },

  async logout() {
    await signOut(auth);
  },

  async loadSession(firebaseUser: FirebaseUser) {
    return ensureUserDocuments(firebaseUser);
  },

  async updateUserProfile(uid: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const now = new Date().toISOString();
    const profileRef = doc(db, 'userProfiles', uid);
    await setDoc(profileRef, { ...patch, updatedAt: now }, { merge: true });
    const snap = await getDoc(profileRef);
    return { id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) };
  },

  async updateUserSettings(uid: string, patch: Partial<UserSettings>): Promise<UserSettings> {
    const now = new Date().toISOString();
    const settingsRef = doc(db, 'userSettings', uid);
    await setDoc(settingsRef, { ...patch, updatedAt: now }, { merge: true });
    const snap = await getDoc(settingsRef);
    return { id: snap.id, ...(snap.data() as Omit<UserSettings, 'id'>) };
  },

  async completeOnboarding(uid: string, displayName: string): Promise<void> {
    const now = new Date().toISOString();
    await setDoc(
      doc(db, 'users', uid),
      { displayName, onboardingCompleted: true, updatedAt: now },
      { merge: true },
    );
  },
};
