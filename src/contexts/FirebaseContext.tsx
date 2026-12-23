import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  checkIsAdmin,
  fetchUserPreferredRole,
  isBootstrappedAdmin,
  syncUserProfileOnLogin,
} from '../lib/firestoreSync';
import type { AppRole } from '../types/pulseclub';

function formatAuthErrorFr(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Veuillez réessayer dans quelques minutes.';
    case 'auth/operation-not-allowed':
      return 'La connexion E-mail/Mot de passe n’est pas encore activée dans le service Cloud (Authentication → Sign-in method).';
    case 'auth/popup-blocked':
      return 'La fenêtre Google a été bloquée par le navigateur. Autorisez les fenêtres pop-up.';
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet.';
    case 'auth/requires-recent-login':
      return 'Par sécurité, déconnectez-vous puis reconnectez-vous avant de supprimer votre compte.';
    case 'auth/popup-closed-by-user':
      return '';
    default:
      return (err instanceof Error ? err.message : 'Une erreur d’authentification est survenue.').replace(/Firebase/gi, 'Cloud').replace(/Firestore/gi, 'Cloud');
  }
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  adminResolved: boolean;
  userPreferredRole: AppRole | null;
  userPreferredRoleResolved: boolean;
  firestoreOnline: boolean;
  authError: string | null;
  signingIn: boolean;
  clearAuthError: () => void;
  signInWithGoogle: (preferredRole?: AppRole) => Promise<User | null>;
  signInWithEmail: (email: string, password: string, preferredRole?: AppRole) => Promise<User | null>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string,
    preferredRole?: AppRole
  ) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshAuthUser: (preferredRole?: AppRole) => Promise<User | null>;
  updateAuthProfile: (displayName: string, photoURL?: string) => Promise<void>;
  deleteAuthAccount: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [adminResolved, setAdminResolved] = useState(false);
  const [userPreferredRole, setUserPreferredRole] = useState<AppRole | null>(null);
  const [userPreferredRoleResolved, setUserPreferredRoleResolved] = useState(false);
  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const resolvedRoleUidRef = React.useRef<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    void testFirestoreConnection().then((ok) => setFirestoreOnline(ok));
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const primary = isBootstrappedAdmin(nextUser);
        setIsPrimaryAdmin(primary);
        if (primary) {
          setIsAdmin(true);
          setAdminResolved(true);
          setUserPreferredRole('admin');
          setUserPreferredRoleResolved(true);
          resolvedRoleUidRef.current = nextUser.uid;
        } else {
          setAdminResolved(false);
          if (resolvedRoleUidRef.current !== nextUser.uid) {
            setUserPreferredRoleResolved(false);
            void fetchUserPreferredRole(nextUser).then((role) => {
              if (resolvedRoleUidRef.current !== nextUser.uid) {
                resolvedRoleUidRef.current = nextUser.uid;
                setUserPreferredRole(role);
                setUserPreferredRoleResolved(true);
              }
            });
          }
          void checkIsAdmin(nextUser).then((flag) => {
            setIsAdmin(flag);
            setAdminResolved(true);
            if (flag) {
              resolvedRoleUidRef.current = nextUser.uid;
              setUserPreferredRole('admin');
              setUserPreferredRoleResolved(true);
            }
          });
        }
      } else {
        resolvedRoleUidRef.current = null;
        setIsPrimaryAdmin(false);
        setIsAdmin(false);
        setAdminResolved(true);
        setUserPreferredRole(null);
        setUserPreferredRoleResolved(false);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (preferredRole: AppRole = 'visiteur') => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const safeRole: AppRole = preferredRole === 'admin' ? 'visiteur' : preferredRole;
      const syncedRole = await syncUserProfileOnLogin(cred.user, safeRole);
      const adminFlag = await checkIsAdmin(cred.user);
      setIsPrimaryAdmin(isBootstrappedAdmin(cred.user));
      setIsAdmin(adminFlag);
      setAdminResolved(true);
      resolvedRoleUidRef.current = cred.user.uid;
      setUserPreferredRole(adminFlag ? 'admin' : syncedRole);
      setUserPreferredRoleResolved(true);
      setUser(cred.user);
      return cred.user;
    } catch (err: unknown) {
      const msg = formatAuthErrorFr(err);
      if (msg) setAuthError(msg);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string, preferredRole: AppRole = 'visiteur') => {
      setSigningIn(true);
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const safeRole: AppRole = preferredRole === 'admin' ? 'visiteur' : preferredRole;
        const syncedRole = await syncUserProfileOnLogin(cred.user, safeRole);
        const adminFlag = await checkIsAdmin(cred.user);
        setIsPrimaryAdmin(isBootstrappedAdmin(cred.user));
        setIsAdmin(adminFlag);
        setAdminResolved(true);
        resolvedRoleUidRef.current = cred.user.uid;
        setUserPreferredRole(adminFlag ? 'admin' : syncedRole);
        setUserPreferredRoleResolved(true);
        setUser(cred.user);
        return cred.user;
      } catch (err: unknown) {
        const msg = formatAuthErrorFr(err);
        if (msg) setAuthError(msg);
        return null;
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      _preferredRole: AppRole = 'visiteur'
    ) => {
      setSigningIn(true);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const trimmedName = fullName.trim().slice(0, 100);
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
        }
        await sendEmailVerification(cred.user);
        const syncedRole = await syncUserProfileOnLogin(cred.user, 'visiteur');
        resolvedRoleUidRef.current = cred.user.uid;
        setUserPreferredRole(syncedRole);
        setUserPreferredRoleResolved(true);
        setUser(auth.currentUser);
        setIsAdmin(false);
        return auth.currentUser || cred.user;
      } catch (err: unknown) {
        const msg = formatAuthErrorFr(err);
        if (msg) setAuthError(msg);
        return null;
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err: unknown) {
      const msg = formatAuthErrorFr(err);
      if (msg) setAuthError(msg);
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return false;
    setSigningIn(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err: unknown) {
      const msg = formatAuthErrorFr(err);
      if (msg) setAuthError(msg);
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const refreshAuthUser = useCallback(async (preferredRole: AppRole = 'visiteur') => {
    if (!auth.currentUser) return null;
    setSigningIn(true);
    setAuthError(null);
    try {
      await reload(auth.currentUser);
      const fresh = auth.currentUser;
      if (fresh) {
        await fresh.getIdToken(true);
        const safeRole: AppRole = preferredRole === 'admin' ? 'visiteur' : preferredRole;
        const syncedRole = await syncUserProfileOnLogin(fresh, safeRole);
        const adminFlag = await checkIsAdmin(fresh);
        setIsPrimaryAdmin(isBootstrappedAdmin(fresh));
        setIsAdmin(adminFlag);
        setAdminResolved(true);
        resolvedRoleUidRef.current = fresh.uid;
        setUserPreferredRole(adminFlag ? 'admin' : syncedRole);
        setUserPreferredRoleResolved(true);
        // Trigger React update with refreshed user reference
        setUser(Object.assign(Object.create(Object.getPrototypeOf(fresh)), fresh));
      }
      return fresh;
    } catch (err: unknown) {
      const msg = formatAuthErrorFr(err);
      if (msg) setAuthError(msg);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const updateAuthProfile = useCallback(async (displayName: string, photoURL?: string) => {
    if (!auth.currentUser) return;
    const trimmedPhoto = photoURL?.trim() ?? undefined;
    const safePhoto =
      trimmedPhoto &&
      trimmedPhoto.length <= 500 &&
      (trimmedPhoto.startsWith('https://') || trimmedPhoto.startsWith('http://'))
        ? trimmedPhoto
        : trimmedPhoto === ''
        ? ''
        : undefined;
    await updateProfile(auth.currentUser, {
      displayName: displayName.trim().slice(0, 100),
      ...(safePhoto !== undefined ? { photoURL: safePhoto } : {}),
    });
    const fresh = auth.currentUser;
    if (fresh) {
      setUser(Object.assign(Object.create(Object.getPrototypeOf(fresh)), fresh));
    }
  }, []);

  const deleteAuthAccount = useCallback(async () => {
    if (!auth.currentUser) return false;
    setSigningIn(true);
    setAuthError(null);
    try {
      await deleteUser(auth.currentUser);
      setUser(null);
      setIsAdmin(false);
      return true;
    } catch (err: unknown) {
      const msg = formatAuthErrorFr(err);
      if (msg) setAuthError(msg);
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        isPrimaryAdmin,
        adminResolved,
        userPreferredRole,
        userPreferredRoleResolved,
        firestoreOnline,
        authError,
        signingIn,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        updateAuthProfile,
        deleteAuthAccount,
        signOutUser,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
