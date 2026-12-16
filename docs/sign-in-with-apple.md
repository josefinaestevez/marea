# Sign in with Apple

The sign-in window and the sign-in page offer **Continue with Apple** next to Google (#218). It goes through Supabase's Apple provider and comes back through the same `/auth/callback` route as Google, so nothing in the app's code needs Apple keys: everything below is set up in the Apple Developer account and the Supabase dashboard. The button shows only when `NEXT_PUBLIC_APPLE_SIGN_IN` is `1`, because until the provider is enabled it would open Supabase's "provider is not enabled" error: set the variable last (step 11).

Supabase's own guide: [Login with Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple).

## Setup

You need the Apple Developer Program membership and access to the Supabase project's dashboard. `<project-ref>` is the Supabase project's ref (the subdomain of `NEXT_PUBLIC_SUPABASE_URL`).

In [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list):

1. **Team ID.** Note the 10-character Team ID shown at the top right of the developer account (also under **Membership details**).
2. **App ID.** Identifiers → **+** → **App IDs** → **App**. Description `Marea Astrology`, Bundle ID (explicit) for example `app.phase.ios`, the same one the iOS app will use. Under Capabilities, tick **Sign in with Apple** (leave it as a primary App ID, and leave the server-to-server notification endpoint empty: Supabase doesn't support it). Register.
3. **Services ID** (the web client). Identifiers → **+** → **Services IDs**. Description `Marea Astrology web`, Identifier for example `app.phase.web`. Register, then open it, tick **Sign in with Apple**, and **Configure**:
   - Primary App ID: the App ID from step 2.
   - Domains and Subdomains: `<project-ref>.supabase.co` (not the Vercel domain: Apple returns to Supabase, which then returns to the app).
   - Return URLs: `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Next, Done, Continue, **Save**.
4. **Key.** Keys → **+**. Name `Marea Astrology Sign in with Apple`, tick **Sign in with Apple**, **Configure** with the App ID from step 2, Save, Continue, Register. Download `AuthKey_<KEY_ID>.p8` (Apple lets you download it only once) and note the **Key ID**. Keep the `.p8` file in a password manager, never in the repository.
5. **Client secret.** Generate it with the generator at the bottom of the web section of [Supabase's guide](https://supabase.com/docs/guides/auth/social-login/auth-apple#configuration-web-oauth) (it runs in the browser; use Chrome or Firefox, not Safari), from the Team ID, the Services ID, the Key ID and the `.p8` file. The result is a long JWT that expires after 6 months.
6. **Hide My Email (optional).** Readers can sign in with a private relay address (`…@privaterelay.appleid.com`). The app only emails email-and-password accounts, so this needs nothing today. If the app ever emails Apple accounts, register the sending domain under **Services → Sign in with Apple for Email Communication**, or the relay drops those emails.

In the Supabase dashboard, **Authentication → Sign In / Providers → Apple**:

7. Turn on **Enable Sign in with Apple**.
8. **Client IDs**: the Services ID (`app.phase.web`) first. When the iOS app comes, add its App ID after it (`app.phase.web,app.phase.ios`): the web flow uses the first one, and the native flow accepts any.
9. **Secret Key (for OAuth)**: the JWT from step 5. Save.
10. The Redirect URLs need nothing new: Apple uses the same `<origin>/auth/callback**` entries as Google.

In Vercel, **Settings → Environment Variables**:

11. Add `NEXT_PUBLIC_APPLE_SIGN_IN` = `1` for Production and Preview, then redeploy (it's read at build time).

Then try it on production in a private window: **Sign in → Continue with Apple** should come back to the same page, signed in, in English and on an `/es` page.

## Renewing the client secret every 6 months

Apple rejects the client secret 6 months after it was generated, and **Continue with Apple** then fails with "Couldn't finish signing in" (Google and email keep working). Put a reminder in the calendar about 5 months after each renewal, and:

1. Generate a new secret as in step 5 with the same `.p8` key.
2. Paste it into **Secret Key (for OAuth)** in the Apple provider settings and save.

If the `.p8` file is lost or leaked, revoke the key under **Keys**, create a new one (step 4) and generate a secret from it. Native sign-in in the iOS app doesn't use the secret, so it keeps working meanwhile.

## What the app does with Apple accounts

- **Email.** Apple's email is verified, so the account counts as confirmed (`isConfirmed()`) at once. With **Hide My Email** it's a relay address, which the account menu shows as it is. An Apple account and a Google or email account with the same real address are linked by Supabase into one; one with a relay address is a separate account.
- **Name.** Apple sends the reader's name only the first time, and not at all in the web OAuth flow. The app doesn't read names from the auth account (saved people have their own names), so nothing is lost.
- **Deleting the account.** **Delete my account** on the account page (Your account) deletes the Supabase user as for any account. Removing the app under **Settings → Apple Account → Sign in with Apple** on a device only stops Apple sign-in: it doesn't delete the app account or its data, and the app isn't told (Supabase has no server-to-server notification endpoint). Deleting the account doesn't revoke the Apple authorization either; App Review expects the iOS app to revoke it when an Apple account is deleted (guideline 5.1.1(v)), so plan that for #215.

## The iOS app (later, #215)

The app should use the native sheet rather than the web flow: `expo-apple-authentication` returns an identity token, and `supabase.auth.signInWithIdToken({ provider: "apple", token, nonce })` turns it into the same Supabase account as on the web. It needs the App ID from step 2 in the **Client IDs** list (step 8) and no client secret. Save `credential.fullName` with `supabase.auth.updateUser` on the first sign-in if the app ever needs the name.
