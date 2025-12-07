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
import { authenticatedFetchJson as baseAuthenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { addTimezoneHeader } from "@/shared/utils/api/add-timezone-header";
import { debugLog } from "@/shared/utils/debug";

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

const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * Hook to access app context.
 * Must be used within an AppProvider.
 *
 * @throws Error if used outside of AppProvider
 * @returns App context with auth and user profile state
 */
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}

/**
 * Props for the AppProvider component.
 */
interface AppProviderProps {
  /** Child components that will have access to app context */
  children: ReactNode;
}

/**
 * App provider component.
 * Provides Firebase authentication and user profile data from API.
 */
export function AppProvider({ children }: AppProviderProps) {
  // Firebase auth state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // User profile state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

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
    });
    return unsubscribe;
  }, []);

  // Firebase auth methods
  const signIn = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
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
  }, []);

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
    []
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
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
  }, []);

  const logout = useCallback(async () => {
    try {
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

  /**
   * Fetches user profile data from API
   */
  const fetchProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    try {
      setProfileLoading(true);
      setProfileError(null);

      const response = await authenticatedFetchJson<{
        data: {
          profile: UserProfile;
          isOAuthUser: boolean;
        };
      }>("/api/customer/profile");

      // Debug: Log the response structure to understand what we're receiving
      debugLog.debug(
        "Profile API response received",
        { service: "app-context", operation: "fetchProfile" },
        {
          response,
          hasData: !!response.data,
          hasProfile: !!response.data?.profile,
        }
      );

      // Unwrap the data property from the standardized API response
      // Handle both wrapped (data) and direct response formats for compatibility
      const profileData =
        response.data?.profile ||
        (response as unknown as { profile?: UserProfile }).profile;

      if (!profileData) {
        debugLog.error(
          "Profile data not found in response",
          { service: "app-context", operation: "fetchProfile" },
          { response, responseKeys: Object.keys(response || {}) }
        );
        throw new Error("Profile data not found in response");
      }

      setProfile(profileData);
      debugLog.info("User profile loaded successfully", {
        service: "app-context",
        operation: "fetchProfile",
        userId: profileData.id,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch user profile";
      setProfileError(errorMessage);
      setProfile(null);

      debugLog.error(
        "Failed to fetch user profile",
        {
          service: "app-context",
          operation: "fetchProfile",
          userId: user?.uid,
        },
        error
      );
    } finally {
      setProfileLoading(false);
    }
  }, [user, authenticatedFetchJson]);

  /**
   * Refreshes user profile data
   */
  const refreshProfile = useCallback(async () => {
    await fetchProfile();
  }, [fetchProfile]);

  /**
   * Updates user profile data
   */
  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user || !profile) {
        throw new Error("User must be authenticated to update profile");
      }

      try {
        setProfileLoading(true);
        setProfileError(null);

        const response = await authenticatedFetchJson<{
          data: {
            message: string;
            profile: UserProfile;
          };
        }>("/api/customer/profile", {
          method: "PUT",
          body: JSON.stringify(updates),
        });

        // Unwrap the data property from the standardized API response
        if (!response.data?.profile) {
          throw new Error("Profile data not found in response");
        }

        setProfile(response.data.profile);
        debugLog.info("User profile updated successfully", {
          service: "app-context",
          operation: "updateProfile",
          userId: profile.id,
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to update user profile";
        setProfileError(errorMessage);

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
      } finally {
        setProfileLoading(false);
      }
    },
    [user, profile, authenticatedFetchJson]
  );

  // Fetch profile when user changes
  useEffect(() => {
    if (user && !authLoading) {
      fetchProfile();
    } else if (!user) {
      // Clear profile when user logs out
      setProfile(null);
      setProfileError(null);
    }
  }, [user, authLoading, fetchProfile]);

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
