import { cache } from "react";
import { createClient } from "./server";

export type CurrentUser = { id: string; email?: string };

/**
 * The signed-in user, or null. Uses getClaims(), which verifies the JWT locally (cached JWKS) instead of
 * calling the Supabase Auth server like getUser() does, and is memoised per request so the layout and the
 * page share one check. Mutations that need a server-side revocation check should keep using getUser().
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  return claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined } : null;
});
