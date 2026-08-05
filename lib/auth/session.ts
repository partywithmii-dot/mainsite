import "server-only";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "pwm_admin_session";

export async function setSessionCookie(accessToken: string, expiresInSeconds: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: expiresInSeconds,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
