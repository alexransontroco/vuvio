import { onAuthStateChanged } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase.js';
import { creatorProfiles } from '../data/creatorProfiles.js';
import {
  createUserProfileIfMissing,
  getUserProfile,
  handleGoogleRedirectResult,
  parseAuthError,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  updateUserProfile,
  isDemoAccount,
} from '../services/authService.js';
import { seedProductsCollection } from '../services/seedProducts.js';
import { analyticsService } from '../services/analytics/analyticsService.ts';
import { setCurrentAuthUid } from '../services/profileService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,            setUser]            = useState(null);
  const [userProfile,     setUserProfile]     = useState(null);
  const [authLoading,     setAuthLoading]     = useState(true);
  const [profileLoading,  setProfileLoading]  = useState(false);
  const [currentUid,      setCurrentUid]      = useState(null);

  const loadProfile = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setCurrentAuthUid(null);
      setUserProfile(null);
      setCurrentUid(null);
      setProfileLoading(false);
      return;
    }

    const uid = firebaseUser.uid;
    setCurrentAuthUid(uid);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      setUserProfile(null);
      setCurrentUid(uid);
      setProfileLoading(false);
      return;
    }
    console.count('[Auth] loadProfile called');
    console.time('[Auth] profile Firestore read');
    setProfileLoading(true);
    setCurrentUid(uid);

    try {
      if (isDemoAccount(firebaseUser.email)) {
        console.log('[Auth] Loading demo account profile for Thomas Mercier');
        const { getOwnCreatorProfile } = await import('../services/profileService.js');
        const savedProfile = getOwnCreatorProfile();
        if (savedProfile && savedProfile.id) {
          setUserProfile(savedProfile);
        } else {
          const demoProfile = creatorProfiles['thomas-mercier'];
          setUserProfile({ id: uid, ...demoProfile });
        }
        console.timeEnd('[Auth] profile Firestore read');
        return;
      }

      let profile = await getUserProfile(uid);
      console.timeEnd('[Auth] profile Firestore read');

      if (!profile) {
        console.log('[Auth] profile missing, creating via AuthContext');
        await createUserProfileIfMissing(firebaseUser);
        profile = await getUserProfile(uid);
        analyticsService.trackSignUp();
      }

      // Merge locally-saved edits on top of Firestore data so changes survive page refresh
      try {
        const stored = localStorage.getItem('vuvio:ownCreatorProfile');
        if (stored && profile) {
          const local = JSON.parse(stored);
          if (local.uid === uid || local.id === uid) {
            profile = {
              ...profile,
              displayName: local.displayName || profile.displayName,
              bio: local.bio ?? profile.bio,
              profession: local.profession ?? profile.profession,
              city: local.city ?? profile.city,
              country: local.country ?? profile.country,
              avatarUrl: local.avatarUrl ?? profile.avatarUrl,
              coverUrl: local.coverUrl ?? profile.coverUrl,
              languages: local.languages ?? profile.languages,
              categories: local.categories ?? profile.categories,
              websiteUrl: local.websiteUrl ?? profile.websiteUrl,
              instagramUrl: local.instagramUrl ?? profile.instagramUrl,
              youtubeUrl: local.youtubeUrl ?? profile.youtubeUrl,
              playlists: local.playlists ?? profile.playlists,
            };
          }
        }
      } catch {}

      console.log('[Auth] profile loaded for', uid.slice(0, 8), profile ? 'exists' : 'null');
      setUserProfile(profile);
    } catch (err) {
      console.timeEnd('[Auth] profile Firestore read');
      console.error('[Auth] profile load error:', err.code || err.message);
      setUserProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    console.count('[Auth] onAuthStateChanged setup');
    let startTime = performance.now();

    let unsubscribe = () => {};
    let mounted = true;
    let authStateListenerReady = false;

    const setupAuth = async () => {
      try {
        // Handle Google Sign-In redirect result first (mobile/PWA)
        let redirectHandled = false;
        try {
          console.log('[Auth] Checking for redirect result...');
          const redirectUser = await handleGoogleRedirectResult();
          if (redirectUser && mounted) {
            console.log('[Auth] Redirect user authenticated successfully:', redirectUser.uid.slice(0, 8));
            redirectHandled = true;
            // Process the redirect user immediately while waiting for onAuthStateChanged
            setUser(redirectUser);
            await loadProfile(redirectUser);
            setAuthLoading(false);
          } else {
            console.log('[Auth] No redirect result found');
          }
        } catch (redirectErr) {
          console.error('[Auth] Redirect result error:', redirectErr.code || 'unknown', redirectErr.message);
          // Don't stop auth flow - just log and continue
        }

        if (!mounted) return;

        // Set up auth state listener
        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          console.count('[Auth] onAuthStateChanged callback');
          console.log('[Auth] auth state changed:', firebaseUser ? `${firebaseUser.uid.slice(0, 8)} (email: ${firebaseUser.email})` : 'null');
          if (mounted) {
            setUser(firebaseUser);
            analyticsService.setUserId(firebaseUser?.uid ?? null);
            if (!authStateListenerReady) {
              setAuthLoading(false);
              authStateListenerReady = true;
              const elapsed = performance.now() - startTime;
              console.log(`[Auth] restore session: ${elapsed.toFixed(2)}ms`);
            }
            loadProfile(firebaseUser);

            // Seed products collection on first auth (background, non-blocking)
            if (firebaseUser && !window.location.pathname.startsWith('/admin')) {
              seedProductsCollection().catch(err => {
                console.error('[Auth] Product seeding error:', err);
              });
            }

          }
        }, (err) => {
          console.error('[Auth] onAuthStateChanged error:', err);
          if (mounted && !authStateListenerReady) {
            setAuthLoading(false);
            authStateListenerReady = true;
          }
        });
      } catch (err) {
        console.error('[Auth] setupAuth error:', err);
        if (mounted && !authStateListenerReady) {
          setAuthLoading(false);
          authStateListenerReady = true;
        }
      }
    };

    setupAuth();

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadProfile]);

  const refreshUserProfile = useCallback(async () => {
    if (user) await loadProfile(user);
  }, [user, loadProfile]);

  const setLocalUserProfile = useCallback((data) => {
    setUserProfile((prev) => ({ ...prev, ...data }));
  }, []);

  const signUp = useCallback(async (email, password, displayName) => {
    try {
      const firebaseUser = await signUpWithEmail(email, password, displayName);
      await loadProfile(firebaseUser);
      return { success: true };
    } catch (err) {
      return { success: false, error: parseAuthError(err) };
    }
  }, [loadProfile]);

  const signIn = useCallback(async (email, password) => {
    try {
      const firebaseUser = await signInWithEmail(email, password);
      if (!window.location.pathname.startsWith('/admin')) await loadProfile(firebaseUser);
      return { success: true };
    } catch (err) {
      return { success: false, error: parseAuthError(err) };
    }
  }, [loadProfile]);

  const googleSignIn = useCallback(async () => {
    try {
      const firebaseUser = await signInWithGoogle();
      if (!window.location.pathname.startsWith('/admin')) await loadProfile(firebaseUser);
      return firebaseUser;
    } catch (err) {
      const message = parseAuthError(err);
      throw new Error(message);
    }
  }, [loadProfile]);

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setUserProfile(null);
  }, []);

  const sendReset = useCallback(async (email) => {
    try {
      await sendPasswordReset(email);
      return { success: true };
    } catch (err) {
      return { success: false, error: parseAuthError(err) };
    }
  }, []);

  const updateProfile = useCallback(async (data) => {
    if (!user) return;
    await updateUserProfile(user.uid, data);
    await loadProfile(user);
  }, [user, loadProfile]);

  const value = {
    user,
    userProfile,
    authLoading,
    profileLoading,
    isAuthenticated: Boolean(user),
    signUp,
    signIn,
    signInWithGoogle: googleSignIn,
    logout,
    sendReset,
    updateProfile,
    refreshUserProfile,
    setLocalUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
