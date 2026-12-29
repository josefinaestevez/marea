import { createAuthCallbackHandler } from "@josefinaestevez/auth/supabase/callback";
import { authFailurePath } from "@/lib/safe-redirect";
import { supabaseConfig } from "@/lib/supabase/config";

export const GET = createAuthCallbackHandler({
  // null when the settings are missing or invalid, so the package doesn't read them from the environment itself.
  // A getter, read on each request: the tests change the settings.
  get config() {
    return supabaseConfig && { url: supabaseConfig.url, key: supabaseConfig.publishableKey };
  },
  // A failure on the way to a private page goes back to the sign-in page, which shows it (authFailurePath); without
  // the Supabase settings that page can't work either.
  errorPath: (next) => (supabaseConfig ? authFailurePath(next) : "/?auth_error=1"),
});
