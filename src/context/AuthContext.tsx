import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { getStoredDisplayName, saveStoredDisplayName, syncAuthUserApi } from '../utils/guest';

interface AuthContextValue {
  user: User | null;
  idToken: string | null;
  loading: boolean;
  isOwner: boolean;
  signInWithGoogle: () => Promise<string | null>;
  signOutUser: () => Promise<void>;
  getFreshToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIdToken(null);
        setIsOwner(false);
        setLoading(false);
        return;
      }

      try {
        const token = await nextUser.getIdToken();
        setIdToken(token);
        const preferredName = getStoredDisplayName() || nextUser.displayName || '';
        if (preferredName && !getStoredDisplayName()) {
          saveStoredDisplayName(preferredName);
        }
        const synced = await syncAuthUserApi(token, preferredName).catch(() => null);
        setIsOwner(Boolean(synced?.isCurator));
      } catch {
        setIdToken(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const token = await credential.user.getIdToken();
    setUser(credential.user);
    setIdToken(token);

    const preferredName = getStoredDisplayName() || credential.user.displayName || '';
    if (preferredName && !getStoredDisplayName()) {
      saveStoredDisplayName(preferredName);
    }

    const synced = await syncAuthUserApi(token, preferredName).catch(() => null);
    setIsOwner(Boolean(synced?.isCurator));
    return token;
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setIdToken(null);
    setIsOwner(false);
  }, []);

  const getFreshToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    setIdToken(token);
    return token;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      idToken,
      loading,
      isOwner,
      signInWithGoogle,
      signOutUser,
      getFreshToken,
    }),
    [user, idToken, loading, isOwner, signInWithGoogle, signOutUser, getFreshToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
