import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { deleteAccountAndCloudData, requestGoogleIdToken } from '../services/accountService';

interface AuthContextType {
  user: FirebaseAuthTypes.User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: '326705425735-bugms1bph56ll70b59u4afuie4dnkk5n.apps.googleusercontent.com',
    });

    const unsubscribe = auth().onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const credential = auth.GoogleAuthProvider.credential(await requestGoogleIdToken());
    await auth().signInWithCredential(credential);
  }, []);

  const signOut = useCallback(async () => {
    await auth().signOut();
    try { await GoogleSignin.revokeAccess(); } catch { /* ignore */ }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOut, deleteAccount: deleteAccountAndCloudData }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
