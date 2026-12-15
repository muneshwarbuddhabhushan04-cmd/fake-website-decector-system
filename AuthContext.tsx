import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import {
  ensureUserAccountDoc,
  getLatestBodyAnalysis,
  getLatestFaceAnalysis,
  getLatestSkinAnalysis,
  getUserStyleProfile,
  listSavedOutfits,
  listUserPhotoMetadata,
} from '../services/firestoreService';
import type {
  BodyAnalysis,
  FaceAnalysis,
  SavedOutfit,
  SkinColorAnalysis,
  UserPhotoRecord,
  UserStyleProfile,
} from '../types/fitystyle';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserStyleProfile | null;
  photos: UserPhotoRecord[];
  faceAnalysis: FaceAnalysis | null;
  bodyAnalysis: BodyAnalysis | null;
  skinAnalysis: SkinColorAnalysis | null;
  savedOutfits: SavedOutfit[];
  dataLoading: boolean;
  refreshUserData: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserStyleProfile | null>(null);
  const [photos, setPhotos] = useState<UserPhotoRecord[]>([]);
  const [faceAnalysis, setFaceAnalysis] = useState<FaceAnalysis | null>(null);
  const [bodyAnalysis, setBodyAnalysis] = useState<BodyAnalysis | null>(null);
  const [skinAnalysis, setSkinAnalysis] = useState<SkinColorAnalysis | null>(null);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const loadUserWorkspace = useCallback(async (currentUser: User) => {
    setDataLoading(true);
    try {
      await ensureUserAccountDoc(
        currentUser.uid,
        currentUser.email ?? 'member@fitystyle.app',
        currentUser.displayName ?? undefined
      );
      const [p, ph, fa, ba, sa, outfits] = await Promise.all([
        getUserStyleProfile(currentUser.uid).catch(() => null),
        listUserPhotoMetadata(currentUser.uid).catch(() => []),
        getLatestFaceAnalysis(currentUser.uid).catch(() => null),
        getLatestBodyAnalysis(currentUser.uid).catch(() => null),
        getLatestSkinAnalysis(currentUser.uid).catch(() => null),
        listSavedOutfits(currentUser.uid).catch(() => []),
      ]);
      setProfile(p);
      setPhotos(ph);
      setFaceAnalysis(fa);
      setBodyAnalysis(ba);
      setSkinAnalysis(sa);
      setSavedOutfits(outfits);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        void loadUserWorkspace(fbUser);
      } else {
        setProfile(null);
        setPhotos([]);
        setFaceAnalysis(null);
        setBodyAnalysis(null);
        setSkinAnalysis(null);
        setSavedOutfits([]);
      }
    });
    return unsub;
  }, [loadUserWorkspace]);

  const refreshUserData = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserWorkspace(auth.currentUser);
    }
  }, [loadUserWorkspace]);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(cred.user).catch(() => undefined);
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        photos,
        faceAnalysis,
        bodyAnalysis,
        skinAnalysis,
        savedOutfits,
        dataLoading,
        refreshUserData,
        signInWithGoogle,
        signUpWithEmail,
        loginWithEmail,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
