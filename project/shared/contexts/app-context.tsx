/**
 * App Context - Application-wide state management
 *
 * Provides unified access to authentication and user-related data throughout the app.
 * Consolidates Firebase auth with user profile data from the API.
 */

"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
  useMemo,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { auth } from "@/shared/services/firebase/config";
import {
  authenticatedFetch,
  authenticatedFetchJson as baseAuthenticatedFetchJson,
} from "@/shared/services/api/authenticated-fetch";
import { addTimezoneHeader } from "@/shared/utils/api/add-timezone-header";
import { debugLog } from "@/shared/utils/debug";
import { useRouter } from "next/navigation";

/**
 * User profile data from the API
 */
export interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  role: string | null;
  timezone: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * App context type definition
 */
interface AppContextType {
  // Authentication state (from Firebase)
  /** Current authenticated Firebase user or null */
  user: User | null;
  /** Whether authentication state is being determined */
  authLoading: boolean;
  /** Whether user profile is being fetched */
  profileLoading: boolean;
  /** User profile data from API or null */
  profile: UserProfile | null;
  /** Error message if profile fetch fails */
  profileError: string | null;
  /** Whether the user authenticated via OAuth (Google, etc.) */
  isOAuthUser: boolean;

  // Authentication methods (from Firebase)
  /** Sign in with email and password */
  signIn: (email: string, password: string) => Promise<void>;
  /** Sign up with email, password, and optional display name */
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  /** Sign in with Google OAuth popup */
  signInWithGoogle: () => Promise<void>;
  /** Sign out current user */
  logout: () => Promise<void>;

  // User profile methods
  /** Refresh user profile data from API */
  refreshProfile: () => Promise<void>;
  /** Update user profile data */
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  /** Check if user is authenticated */
  isAuthenticated: boolean;
  /** Check if user is admin */
  isAdmin: boolean;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * Default context value for when AppProvider is not available (e.g., during static generation).
 * Provides safe no-op methods and default state values.
 */
const defaultContext: AppContextType = {
  // Auth state - all null/false during static generation
  user: null,
  authLoading: false,
  profileLoading: false,
  profile: null,
  profileError: null,
  isOAuthUser: false,

  // Auth methods - no-ops that throw helpful errors if called
  signIn: async () => {
    throw new Error("Cannot sign in: AppProvider not available");
  },
  signUp: async () => {
    throw new Error("Cannot sign up: AppProvider not available");
  },
  signInWithGoogle: async () => {
    throw new Error("Cannot sign in with Google: AppProvider not available");
  },
  logout: async () => {
    throw new Error("Cannot logout: AppProvider not available");
  },

  // Profile methods - no-ops that throw helpful errors if called
  refreshProfile: async () => {
    throw new Error("Cannot refresh profile: AppProvider not available");
  },
  updateProfile: async () => {
    throw new Error("Cannot update profile: AppProvider not available");
  },

  // Computed values - all false during static generation
  isAuthenticated: false,
  isAdmin: false,
};

/**
 * Hook to access app context.
 * Returns default context if AppProvider is not available (e.g., during static generation).
 * This allows components to work during static generation without throwing errors.
 *
 * @returns App context with auth and user profile state, or default context if unavailable
 */
export function useApp(): AppContextType {
  const context = useContext(AppContext);
  // Return default context if AppProvider is not available (e.g., during static generation)
  // This allows components to render safely during SSG without throwing errors
  return context ?? defaultContext;
}

/**
 * Props for the AppProvider component.
 */
interface AppProviderProps {
  /** Child components that will have access to app context */
  children: ReactNode;
  /** Initial profile data from Server Component (optional) */
  initialProfile?: UserProfile | null;
}

/**
 * App provider component.
 * Provides Firebase authentication and user profile data.
 * Profile data should be passed from Server Components when available.
 */
export function AppProvider({
  children,
  initialProfile = null,
}: AppProviderProps) {
  const router = useRouter();
  // Firebase auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // User profile state - use initial profile from Server Component
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [profileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Calculate isOAuthUser based on Firebase user's provider data
  // A user is OAuth if they have any provider that is not "password" (e.g., "google.com", "facebook.com")
  const isOAuthUser = useMemo(() => {
    if (!user || !user.providerData || user.providerData.length === 0) {
      return false;
    }
    // Check if any provider is not password-based (OAuth providers)
    return user.providerData.some(
      (provider) => provider.providerId !== "password"
    );
  }, [user]);

  const ensureServerSession = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;

    try {
      const idToken = await current.getIdToken();
      // Use plain fetch since /api/auth/session is public and skipCSRF: true
      // This avoids unnecessary CSRF token acquisition that could fail and prevent session creation
      await fetch("/api/auth/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ idToken }),
      });
    } catch {
      // Best-effort: session cookie is for SSR convenience; app can still function with client auth
    }
  }, []);

  // Initialize Firebase auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      debugLog.info(
        "Authentication state changed",
        { service: "app-context", operation: "onAuthStateChanged" },
        { userId: user?.uid || "anonymous", isAuthenticated: !!user }
      );
      setUser(user);
      setAuthLoading(false);

      // Establish/refresh SSR session cookie when auth changes (sign-in, token refresh, etc.)
      if (user) {
        void ensureServerSession();
      }
    });
    return unsubscribe;
  }, [ensureServerSession]);

  // Firebase auth methods
  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        await ensureServerSession();
        debugLog.info(
          "User signed in successfully",
          { service: "app-context", operation: "signIn" },
          { email }
        );
      } catch (error) {
        debugLog.error(
          "Sign in failed",
          { service: "app-context", operation: "signIn" },
          error
        );
        throw error;
      }
    },
    [ensureServerSession]
  );

  const signUp = useCallback(
    async (email: string, password: string, name?: string) => {
      try {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        if (name && userCredential.user) {
          await updateFirebaseProfile(userCredential.user, {
            displayName: name,
          });
        }
        await ensureServerSession();
        debugLog.info(
          "User signed up successfully",
          { service: "app-context", operation: "signUp" },
          { email, hasDisplayName: !!name }
        );
      } catch (error) {
        debugLog.error(
          "Sign up failed",
          { service: "app-context", operation: "signUp" },
          error
        );
        throw error;
      }
    },
    [ensureServerSession]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      await ensureServerSession();
      debugLog.info("Google sign in successful", {
        service: "app-context",
        operation: "signInWithGoogle",
      });
    } catch (error) {
      debugLog.error(
        "Google sign in failed",
        { service: "app-context", operation: "signInWithGoogle" },
        error
      );
      throw error;
    }
  }, [ensureServerSession]);

  const logout = useCallback(async () => {
    try {
      // Clear server-side session cookie first (SSR auth)
      try {
        await authenticatedFetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Best-effort; client signOut still runs
      }
      await signOut(auth);
      debugLog.info("User logged out successfully", {
        service: "app-context",
        operation: "logout",
      });
    } catch (error) {
      debugLog.error(
        "Logout failed",
        { service: "app-context", operation: "logout" },
        error
      );
      throw error;
    }
  }, []);

  // Helper function to fetch JSON with timezone header
  // Uses base service directly to avoid circular dependency with useAuthenticatedFetch hook
  const authenticatedFetchJson = useCallback(
    async <T = unknown,>(
      url: string,
      options: RequestInit = {}
    ): Promise<T> => {
      if (!user) {
        throw new Error("User not authenticated");
      }

      return baseAuthenticatedFetchJson<T>(url, addTimezoneHeader(options));
    },
    [user]
  );

  // Update profile when initialProfile changes (from Server Component)
  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
      setProfileError(null);
    }
  }, [initialProfile]);

  /**
   * Refreshes user profile data by refreshing the page
   */
  const refreshProfile = useCallback(async () => {
    router.refresh();
  }, [router]);

  /**
   * Updates user profile data
   * Note: This should use Server Actions instead. This is kept for backward compatibility.
   * Components should use updateProfileAction from Server Actions.
   */
  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user || !profile) {
        throw new Error("User must be authenticated to update profile");
      }

      try {
        const response = await authenticatedFetchJson<{
          message: string;
          profile: UserProfile;
        }>("/api/customer/profile", {
          method: "PUT",
          body: JSON.stringify(updates),
        });

        // Response is auto-unwrapped by authenticatedFetchJson
        if (!response.profile) {
          throw new Error("Profile data not found in response");
        }

        // Update local state with new profile data
        setProfile(response.profile);

        // Refresh the page to get updated data from Server Component
        router.refresh();

        debugLog.info("User profile updated successfully", {
          service: "app-context",
          operation: "updateProfile",
          userId: profile.id,
        });
      } catch (error) {
        debugLog.error(
          "Failed to update user profile",
          {
            service: "app-context",
            operation: "updateProfile",
            userId: profile.id,
          },
          error
        );
        throw error;
      }
    },
    [user, profile, authenticatedFetchJson, router]
  );

  // SWR automatically handles fetching when user changes via the key dependency

  // Computed values
  const isAuthenticated = useMemo(() => !!user && !!profile, [user, profile]);
  const isAdmin = useMemo(
    () => profile?.role === "admin" || false,
    [profile?.role]
  );

  const value: AppContextType = useMemo(
    () => ({
      // Auth state
      user,
      authLoading,
      profileLoading,
      profile,
      profileError,
      isOAuthUser,

      // Auth methods
      signIn,
      signUp,
      signInWithGoogle,
      logout,

      // Profile methods
      refreshProfile,
      updateProfile,

      // Computed
      isAuthenticated,
      isAdmin,
    }),
    [
      user,
      authLoading,
      profileLoading,
      profile,
      profileError,
      isOAuthUser,
      signIn,
      signUp,
      signInWithGoogle,
      logout,
      refreshProfile,
      updateProfile,
      isAuthenticated,
      isAdmin,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}