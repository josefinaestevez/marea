import type { SignInMethod } from "@/lib/sign-in-methods";

/** The account page (/account): its title, sections and the sign-in settings. Saved people and the deletes are in profiles-copy.ts. */
export const accountCopy = {
  en: {
    title: "Your account",
    loading: "Loading your account…",
    you: "You",
    noSelf:
      "Your birth details aren’t saved yet. Add them here, or choose “You” under “Whose chart?” on any reading form.",
    noOthers: "You haven’t saved anyone else yet. Add someone to open their transits and birth chart in one tap.",
    signIn: "Sign-in",
    email: "Email",
    method: "Signs in with",
    methods: { email: "Email and password", google: "Google", apple: "Apple" } satisfies Record<SignInMethod, string>,
    changePassword: "Change password",
    currentPassword: "Current password",
    currentPasswordWrong: "That isn’t your current password.",
    noPassword: (methods: string) => `You sign in with ${methods}, so there’s no password to change here.`,
    passwordChanged: "Your password was changed. Use it next time you sign in.",
    passwordRejected: "Try a stronger password, one you haven’t used for this account before.",
    passwordReauthenticate: "For your security, sign out and sign in again, then change your password.",
    passwordFailed: "Couldn’t change your password. Try again.",
    privacy: "Privacy and data",
  },
  es: {
    title: "Tu cuenta",
    loading: "Cargando tu cuenta…",
    you: "Tú",
    noSelf:
      "Todavía no has guardado tus datos de nacimiento. Añádelos aquí o elige “Tú” en “¿De quién es la carta?” en cualquier formulario de lectura.",
    noOthers:
      "Todavía no has guardado a nadie más. Añade a alguien para abrir sus tránsitos y su carta natal con un toque.",
    signIn: "Inicio de sesión",
    email: "Correo electrónico",
    method: "Inicias sesión con",
    methods: {
      email: "Correo y contraseña",
      google: "Google",
      apple: "Apple",
    } satisfies Record<SignInMethod, string>,
    changePassword: "Cambiar la contraseña",
    currentPassword: "Contraseña actual",
    currentPasswordWrong: "Esa no es tu contraseña actual.",
    noPassword: (methods: string) =>
      `Inicias sesión con ${methods}, así que aquí no hay ninguna contraseña que cambiar.`,
    passwordChanged: "Se ha cambiado tu contraseña. Úsala la próxima vez que inicies sesión.",
    passwordRejected: "Prueba con una contraseña más segura que no hayas usado antes en esta cuenta.",
    passwordReauthenticate: "Por tu seguridad, cierra sesión y vuelve a iniciarla; después cambia la contraseña.",
    passwordFailed: "No hemos podido cambiar tu contraseña. Inténtalo de nuevo.",
    privacy: "Privacidad y datos",
  },
} as const;
