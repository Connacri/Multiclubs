import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase';
import { checkIsAdmin, syncUserProfileOnLogin } from '../lib/firestoreSync';
import type { AppRole } from '../types/pulseclub';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  firestoreOnline: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: (preferredRole?: AppRole) => Promise<User | null>;
  signOutUser: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    void testFirestoreConnection().then((ok) => setFirestoreOnline(ok));
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void checkIsAdmin(nextUser).then((flag) => setIsAdmin(flag));
      } else {
        setIsAdmin(false);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (preferredRole: AppRole = 'client') => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserProfileOnLogin(cred.user, preferredRole);
      const adminFlag = await checkIsAdmin(cred.user);
      setIsAdmin(adminFlag);
      return cred.user;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Échec de la connexion Google.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(message);
      }
      return null;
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
        firestoreOnline,
        authError,
        signingIn,
        signInWithGoogle,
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
