import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider } from '../lib/firebase';
import {
  checkUsernameAvailable,
  createUserProfileWithUsername,
  getUserProfile,
  updateOwnUserProfile,
} from '../services/firestoreService';
import { BleppTrack, UserProfile } from '../types/blepp';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isGuest: boolean;
  isEmailVerified: boolean;
  isSuspended: boolean;
  isAdmin: boolean;
  needsUsernameSetup: boolean;
  loginWithGoogle: () => Promise<void>;
  registerWithEmail: (params: {
    email: string;
    username: string;
    password: string;
    targetTrack: BleppTrack;
  }) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  completeGoogleOnboarding: (username: string, targetTrack: BleppTrack) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  updateProfileSettings: (updates: {
    username: string;
    displayName: string;
    targetTrack: BleppTrack;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const loadProfileForUser = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const p = await getUserProfile(user.uid);
      setProfile(p);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadProfileForUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadProfileForUser]);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await loadProfileForUser(firebaseUser);
    }
  }, [firebaseUser, loadProfileForUser]);

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(cred.user);
    await loadProfileForUser(cred.user);
  };

  const registerWithEmail = async (params: {
    email: string;
    username: string;
    password: string;
    targetTrack: BleppTrack;
  }) => {
    const available = await checkUsernameAvailable(params.username);
    if (!available) {
      throw new Error('This username is already taken. Please choose another.');
    }

    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    try {
      const created = await createUserProfileWithUsername({
        uid: cred.user.uid,
        email: params.email.trim(),
        username: params.username.trim(),
        displayName: params.username.trim(),
        authProvider: 'password',
        targetTrack: params.targetTrack,
      });
      setFirebaseUser(cred.user);
      setProfile(created);
      await sendEmailVerification(cred.user);
    } catch (err) {
      throw err;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setFirebaseUser(cred.user);
    await loadProfileForUser(cred.user);
  };

  const completeGoogleOnboarding = async (username: string, targetTrack: BleppTrack) => {
    if (!firebaseUser) throw new Error('Not authenticated.');
    const available = await checkUsernameAvailable(username);
    if (!available) {
      throw new Error('This username is already taken. Please choose another.');
    }
    const created = await createUserProfileWithUsername({
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      username: username.trim(),
      displayName: firebaseUser.displayName || username.trim(),
      authProvider: 'google',
      targetTrack,
    });
    setProfile(created);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!firebaseUser) return;
    await sendEmailVerification(firebaseUser);
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    setFirebaseUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  };

  const updateProfileSettings = async (updates: {
    username: string;
    displayName: string;
    targetTrack: BleppTrack;
  }) => {
    if (!firebaseUser || !profile) throw new Error('Profile not loaded.');
    if (updates.username.trim().toLowerCase() !== profile.username.toLowerCase()) {
      const available = await checkUsernameAvailable(updates.username);
      if (!available) {
        throw new Error('That username is already in use. Please choose another.');
      }
    }
    await updateOwnUserProfile(firebaseUser.uid, profile.username, updates);
    await refreshProfile();
  };

  const logout = async () => {
    try {
      sessionStorage.removeItem('blepp_admin_passcode_uid');
    } catch {
      // ignore storage errors
    }
    await signOut(auth);
    setFirebaseUser(null);
    setProfile(null);
  };

  const isGuest = !firebaseUser;
  const isEmailVerified = Boolean(firebaseUser?.emailVerified);
  const isSuspended = profile?.accountStatus === 'suspended';
  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  const needsUsernameSetup = Boolean(firebaseUser && !profile && authReady);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isGuest,
        isEmailVerified,
        isSuspended,
        isAdmin,
        needsUsernameSetup,
        loginWithGoogle,
        registerWithEmail,
        loginWithEmail,
        completeGoogleOnboarding,
        requestPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        updateProfileSettings,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
