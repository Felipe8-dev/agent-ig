import type { User } from "@supabase/supabase-js";

// Demo visitors sign in anonymously (Supabase anonymous auth) and are wiped after DEMO_TTL_MS.
export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;
export const DEMO_MAX_BOTS = 3;
export const DEMO_MAX_TEST_MESSAGES = 40;

export const DEMO_BLOCKED = "En el demo no se puede hacer esto. Crea tu cuenta para conectar tu propio Instagram.";

export function isDemoUser(user: User) {
  return user.is_anonymous === true;
}
