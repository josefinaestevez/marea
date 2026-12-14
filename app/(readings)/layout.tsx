import { cookies } from "next/headers";
import TransitsView from "@/components/TransitsView";
import { hasAuthSessionCookie } from "@/lib/supabase/browser";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * /transits, /chart and /solar-return share one TransitsView, kept mounted by this layout, so moving
 * between the pages keeps the entered details and results without storing them anywhere.
 */
export default async function ReadingsLayout({ children }: { children: React.ReactNode }) {
  // A reader with a session cookie is likely signed in: the page waits for their saved people instead of showing
  // the guest form first. Only a hint: the browser still checks the session.
  const sessionCookie = supabaseConfig ? hasAuthSessionCookie((await cookies()).toString(), supabaseConfig.url) : false;
  return (
    <>
      <TransitsView sessionCookie={sessionCookie} />
      {children}
    </>
  );
}
