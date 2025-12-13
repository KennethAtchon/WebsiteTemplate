import { shouldUseSecureCookies } from "@/shared/utils/config/envUtil";

export const FIREBASE_SESSION_COOKIE_NAME = "firebase-session";

export function getSessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: shouldUseSecureCookies(),
    sameSite: "strict" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}


