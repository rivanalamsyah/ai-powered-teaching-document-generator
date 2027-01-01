import {
  applyActionCode,
  browserLocalPersistence,
  browserSessionPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type User as FirebaseUser,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type { EducatorType, UserProfile, UserRecord, UserSettings } from '@edudoc/shared';
import { auth, db, storage } from '@/config/firebase';
import { callBackend, compressImageToDataUrl, IS_FIREBASE_STORAGE_ENABLED } from '@/services/backendClient';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  educatorType: EducatorType;
  institutionName?: string;
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah. Silakan periksa kembali.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan masuk atau reset kata sandi.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa menit lalu coba lagi.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses selesai.';
    case 'auth/unauthorized-domain':
      return 'Domain ini belum terdaftar di Firebase Authorized Domains. Hubungi administrator.';
    case 'auth/expired-action-code':
      return 'Tautan sudah kedaluwarsa. Silakan minta tautan baru.';
    case 'auth/invalid-action-code':
      return 'Tautan tidak valid atau sudah pernah digunakan.';
    case 'auth/requires-recent-login':
      return 'Demi keamanan, silakan masukkan ulang kata sandi Anda atau login kembali.';
    default:
      return err instanceof Error ? err.message : 'Terjadi kesalahan autentikasi.';
  }
}

async function ensureUserDocuments(
  firebaseUser: FirebaseUser,
  defaults?: { displayName?: string; educatorType?: EducatorType; institutionName?: string },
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
      ...(firebaseUser.photoURL ? { photoURL: firebaseUser.photoURL } : {}),
      role: 'user',
      plan: 'free',
      status: 'active',
      onboardingCompleted: Boolean(defaults?.institutionName),
      createdAt: now,
      updatedAt: now,
      metadata: {
        provider: firebaseUser.providerData[0]?.providerId ?? 'password',
        emailVerified: firebaseUser.emailVerified,
      },
    };
    await setDoc(userRef, userRecord);
  }

  let userProfile: UserProfile;
  if (profileSnap.exists()) {
    userProfile = { id: profileSnap.id, ...(profileSnap.data() as Omit<UserProfile, 'id'>) };
  } else {
    const educatorType = defaults?.educatorType ?? 'teacher';
    userProfile = {
      id: uid,
      ownerId: uid,
      createdBy: uid,
      educatorType,
      institutionName: defaults?.institutionName ?? '',
      nipNuptk: '',
      educationLevelCode: educatorType === 'lecturer' ? 'pt' : educatorType === 'instructor' ? 'kursus' : 'sma',
      defaultSubjects: [],
      teachingClasses: [],
      curriculumPreference: educatorType === 'lecturer' ? 'obe_pt' : 'kurikulum_merdeka',
      city: '',
      signatureName: userRecord.displayName,
      signatureTitle:
        educatorType === 'lecturer'
          ? 'Dosen Pengampu'
          : educatorType === 'instructor'
            ? 'Instruktur'
            : 'Guru Mata Pelajaran',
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
  async loginWithEmail(email: string, password: string, rememberMe = true) {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return ensureUserDocuments(cred.user);
  },

  async registerWithEmail(payload: RegisterPayload) {
    const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    await updateProfile(cred.user, { displayName: payload.displayName });
    try {
      const continueUrl = `${window.location.origin}/verify-email`;
      await sendEmailVerification(cred.user, { url: continueUrl });
    } catch {
      // Non-fatal if email verification delivery fails in offline dev
    }
    return ensureUserDocuments(cred.user, {
      displayName: payload.displayName,
      educatorType: payload.educatorType,
      institutionName: payload.institutionName,
    });
  },

  async loginWithGoogle() {
    const cred = await signInWithPopup(auth, googleProvider);
    return ensureUserDocuments(cred.user);
  },

  async sendPasswordReset(email: string) {
    const continueUrl = `${window.location.origin}/reset-password`;
    await sendPasswordResetEmail(auth, email, { url: continueUrl });
  },

  async verifyResetCode(oobCode: string): Promise<string> {
    return verifyPasswordResetCode(auth, oobCode);
  },

  async confirmResetPassword(oobCode: string, newPassword: string): Promise<void> {
    await confirmPasswordReset(auth, oobCode, newPassword);
  },

  async sendVerificationEmail(): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sesi pengguna tidak ditemukan.');
    await sendEmailVerification(user, { url: `${window.location.origin}/verify-email` });
  },

  async applyEmailVerificationCode(oobCode: string): Promise<void> {
    await applyActionCode(auth, oobCode);
    if (auth.currentUser) {
      await auth.currentUser.reload();
    }
  },

  async reloadCurrentUser(): Promise<FirebaseUser | null> {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    return auth.currentUser;
  },

  async uploadProfilePhoto(uid: string, file: File): Promise<string> {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      throw new Error('Format foto harus JPG, PNG, atau WEBP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Ukuran foto profil maksimal 5 MB.');
    }

    let photoURL: string;
    if (IS_FIREBASE_STORAGE_ENABLED) {
      const ext = file.name.split('.').pop() || 'jpg';
      const storagePath = `users/${uid}/avatar/profile_${Date.now()}.${ext}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: file.type });
      photoURL = await getDownloadURL(storageRef);
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL });
      }
    } else {
      // Spark Plan compatible avatar: compressed 256x256 JPEG stored directly in Firestore users/{uid}
      photoURL = await compressImageToDataUrl(file, 256);
    }

    await setDoc(
      doc(db, 'users', uid),
      { photoURL, updatedAt: new Date().toISOString() },
      { merge: true },
    );

    return photoURL;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('Pengguna tidak terautentikasi.');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  },

  async deleteAccount(confirmationText: string, currentPassword?: string): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Pengguna tidak terautentikasi.');

    const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
    if (hasPasswordProvider && currentPassword && user.email) {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
    }

    try {
      await callBackend<{ confirmationText: string }, { deleted: boolean }>(
        'deleteUserAccount',
        { confirmationText },
      );
    } catch {
      // Fallback cleanup if Cloud Functions are not deployed yet
      await Promise.allSettled([
        deleteDoc(doc(db, 'userProfiles', user.uid)),
        deleteDoc(doc(db, 'userSettings', user.uid)),
      ]);
      await deleteUser(user);
    }
    await signOut(auth).catch(() => {});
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
    if (auth.currentUser && auth.currentUser.displayName !== displayName) {
      await updateProfile(auth.currentUser, { displayName });
    }
    await setDoc(
      doc(db, 'users', uid),
      { displayName, onboardingCompleted: true, updatedAt: now },
      { merge: true },
    );
  },
};
