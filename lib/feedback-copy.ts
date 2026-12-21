import type { Language } from "@/lib/language";

import { APP_NAME } from "@/lib/brand";
const en = {
  title: "Feedback",
  intro: `Report a bug, suggest an idea, or tell us how ${APP_NAME} feels to use.`,
  /** Footer link to the page. */
  link: "Feedback",
  type: "What kind of feedback?",
  types: { bug: "Bug", idea: "Idea", general: "General" },
  message: "Your message",
  messageHint: "At least 3 characters.",
  messageError: "Write at least 3 characters.",
  email: "Your email",
  emailHint: "So we can reply. We use it for nothing else.",
  emailError: "Add your email, so we can reply.",
  /** Signed in: no email field, just where the reply goes (#442). */
  replyTo: (email: string) => `We’ll reply to ${email}.`,
  submit: "Send feedback",
  sending: "Sending…",
  error: "Something went wrong, so your feedback wasn’t sent. Please try again in a moment.",
  successTitle: "Thank you",
  successMessage: "Your feedback reached us. We read every message.",
  back: `Back to ${APP_NAME}`,
};

export const feedbackCopy: Record<Language, typeof en> = {
  en,
  es: {
    title: "Comentarios",
    intro: `Cuéntanos un error, una idea, o cómo te resulta usar ${APP_NAME}.`,
    link: "Comentarios",
    type: "¿Qué tipo de comentario?",
    types: { bug: "Error", idea: "Idea", general: "General" },
    message: "Tu mensaje",
    messageHint: "Al menos 3 caracteres.",
    messageError: "Escribe al menos 3 caracteres.",
    email: "Tu correo",
    emailHint: "Para poder responderte. No lo usamos para nada más.",
    emailError: "Escribe tu correo para que podamos responderte.",
    replyTo: (email: string) => `Te responderemos a ${email}.`,
    submit: "Enviar comentarios",
    sending: "Enviando…",
    error: "Algo salió mal y no se han enviado tus comentarios. Inténtalo de nuevo en un momento.",
    successTitle: "Gracias",
    successMessage: "Nos han llegado tus comentarios. Leemos cada mensaje.",
    back: `Volver a ${APP_NAME}`,
  },
};
