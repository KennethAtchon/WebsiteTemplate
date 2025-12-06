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
import { User } from "firebase/auth";
import { useAuth } from "@/features/auth/components/firebase-provider";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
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
 * Wraps Firebase auth and provides user profile data from API.
 */
export function AppProvider({ children }: AppProviderProps) {
  // Get Firebase auth state and methods
  const {
    user,
    loading: authLoading,
    signIn,
    signUp,
    signInWithGoogle,
    logout,
  } = useAuth();

  const { authenticatedFetchJson } = useAuthenticatedFetch();

  // User profile state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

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

      const userData = await authenticatedFetchJson<UserProfile>("/api/users/me");

      setProfile(userData);
      debugLog.info("User profile loaded successfully", {
        service: "app-context",
        operation: "fetchProfile",
        userId: userData.id,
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

        const updatedProfile = await authenticatedFetchJson<UserProfile>(
          "/api/users",
          {
            method: "PATCH",
            body: JSON.stringify({ id: profile.id, ...updates }),
          }
        );

        setProfile(updatedProfile);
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
