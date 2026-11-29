import { useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { toFriendlyError } from '../lib/errors';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      return;
    }
    const unsub = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setLoading(false);
      },
      (err) => {
        setAuthError(
          toFriendlyError(err, 'Could not verify your session. Please try again.'),
        );
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('Sign-in is not available right now. Please try again later.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        toFriendlyError(err, 'Could not sign in with Google. Please try again.'),
      );
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    if (!auth) return;
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(
        toFriendlyError(err, 'Could not sign out. Please try again.'),
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        signInWithGoogle,
        signOutUser,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
