import { localSupabase } from "./local-supabase";

/** Fails the run early, with how to start it, when this app's local Supabase isn't running. */
export default function globalSetup() {
  localSupabase();
}
