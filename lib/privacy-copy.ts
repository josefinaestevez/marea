import type { Language } from "./language";
import { APP_NAME, MAKER_NAME } from "@/lib/brand";

/**
 * The privacy page (#419). Each statement describes what the code does today; change it here when that changes:
 * guest details (`lib/guest-sky.ts`, `lib/handover.ts`), account data (`supabase/migrations/`), place search
 * (`app/api/geocode/route.ts`), feedback (`lib/feedback-email.ts`), rate limits (`lib/shared-limit.ts`), analytics
 * (`lib/analytics.ts`) and cookies (`lib/language.ts`, `lib/supabase/`). What an account keeps reuses the account
 * page's list (`profilesCopy.stored`), so the two can't disagree.
 */
export interface PrivacySection {
  /** An anchor for the section, the same in both languages. */
  id: string;
  title: string;
  paragraphs: string[];
  items?: string[];
}

const en = {
  title: "Privacy",
  /** The link under the account page's "Privacy and data" list. */
  accountLink: "Everything about your data, account or not",
  metaDescription: `What ${APP_NAME} keeps about you, what it sends to other services, and how to delete it. Readings work without an account.`,
  intro: `What ${APP_NAME} keeps about you, where it goes and how to delete it. Every reading works without an account.`,
  updated: "Last updated 23 December 2026.",
  guest: {
    id: "without-an-account",
    title: "Without an account",
    paragraphs: [
      `The birth details you enter are sent to ${APP_NAME}’s server to calculate your reading. The server doesn’t keep them.`,
      "In your browser they stay only in the open page, so reloading or closing it clears them. They aren’t put in the address, a cookie or browser storage.",
      "Two exceptions: if you save a reading or create an account while signed out, that reading or your details wait in this browser for up to an hour, so they’re there when you come back signed in. They’re removed once used, or after the hour.",
      "Your browser also remembers a few display choices, such as the wheel or the table and the chart settings.",
    ],
  } satisfies PrivacySection,
  account: {
    id: "with-an-account",
    title: "With an account",
    paragraphs: [
      `An account keeps the following, in a database in the European Union (Supabase, in Stockholm). Only you can read it.`,
    ],
    afterList: [
      "If you sign in with Google or Apple, they share your email address, and may share your name, with the sign-in service, which keeps them with your account.",
      "Everything stays until you delete it. In your account you can delete one person, all your data, or the whole account, and in My journal each reading.",
    ],
  },
  services: {
    id: "other-services",
    title: "Other services",
    paragraphs: [`${APP_NAME} uses a few services to run. None of them is used for advertising.`],
    items: [
      `Vercel hosts ${APP_NAME} and runs the calculations, on servers that can be outside the European Union. Like any web host, it keeps request logs, including IP addresses, for a limited time.`,
      `Place search: the place name you type is sent to Open-Meteo’s geocoding service from ${APP_NAME}’s server, not from your browser, so Open-Meteo doesn’t see your IP address.`,
      "Feedback: your message and your email address are sent by email through Resend. If you’re signed in, that’s your account’s address, with the name on your own chart if you’ve added one.",
      "Account emails, such as confirming your address or resetting your password, are sent through Resend too. It receives your email address to deliver them.",
      `To stop abuse, ${APP_NAME} counts requests per IP address for up to ten minutes, in Upstash Redis. The address is stored scrambled (hashed), not as it is.`,
      `Vercel Web Analytics and Speed Insights count page visits and measure how fast pages load. On the home page, they also count how many people press Start and how many finish the birth details form, but not what they enter. They use no cookies, keep only the page’s address or the step’s name without anything that could identify you, and aren’t linked to your account.`,
    ],
  } satisfies PrivacySection,
  cookies: {
    id: "cookies",
    title: "Cookies",
    paragraphs: [`${APP_NAME} only sets cookies it needs to work. There are no advertising or tracking cookies.`],
    items: [
      "Sign-in cookies keep you signed in. They’re only set once you sign in, and a password reset sets one for a short time.",
      "A language cookie remembers whether you read in English or Spanish, for a year. It’s set when you pick a language, or when you open a page in the other one.",
    ],
  } satisfies PrivacySection,
  contact: {
    id: "contact",
    title: "Who looks after your data",
    maker: `${APP_NAME} is made by ${MAKER_NAME}, who is responsible for the data described here.`,
    before: "To ask anything about your data, or for a copy of it, write through the ",
    link: "Feedback",
    after: " page and leave your email address so we can reply.",
  },
};

export const privacyCopy: Record<Language, typeof en> = {
  en,
  es: {
    title: "Privacidad",
    accountLink: "Todo sobre tus datos, con cuenta o sin ella",
    metaDescription: `Qué guarda ${APP_NAME} sobre ti, qué envía a otros servicios y cómo eliminarlo. Las lecturas funcionan sin cuenta.`,
    intro: `Qué guarda ${APP_NAME} sobre ti, adónde va y cómo eliminarlo. Todas las lecturas funcionan sin cuenta.`,
    updated: "Última actualización: 23 de diciembre de 2026.",
    guest: {
      id: "without-an-account",
      title: "Sin cuenta",
      paragraphs: [
        `Los datos de nacimiento que introduces se envían al servidor de ${APP_NAME} para calcular tu lectura. El servidor no los guarda.`,
        "En tu navegador solo se quedan en la página abierta, así que al recargarla o cerrarla se borran. No se ponen en la dirección, en una cookie ni en el almacenamiento del navegador.",
        "Hay dos excepciones: si guardas una lectura o creas una cuenta sin haber iniciado sesión, esa lectura o tus datos esperan en este navegador hasta una hora, para que estén ahí cuando vuelvas con la sesión iniciada. Se eliminan en cuanto se usan, o pasada la hora.",
        "Tu navegador también recuerda algunas preferencias de visualización, como la rueda o la tabla y los ajustes de la carta.",
      ],
    },
    account: {
      id: "with-an-account",
      title: "Con cuenta",
      paragraphs: [
        "Una cuenta guarda lo siguiente, en una base de datos en la Unión Europea (Supabase, en Estocolmo). Solo tú puedes leerlo.",
      ],
      afterList: [
        "Si inicias sesión con Google o Apple, comparten tu correo electrónico, y quizá tu nombre, con el servicio de inicio de sesión, que los guarda con tu cuenta.",
        "Todo se queda hasta que lo eliminas. En tu cuenta puedes eliminar a una persona, todos tus datos o la cuenta entera, y en Mi diario, cada lectura.",
      ],
    },
    services: {
      id: "other-services",
      title: "Otros servicios",
      paragraphs: [`${APP_NAME} usa algunos servicios para funcionar. Ninguno se usa para publicidad.`],
      items: [
        `Vercel aloja ${APP_NAME} y hace los cálculos, en servidores que pueden estar fuera de la Unión Europea. Como cualquier alojamiento web, guarda registros de las peticiones, con direcciones IP, durante un tiempo limitado.`,
        `Búsqueda de lugares: el nombre del lugar que escribes se envía al servicio de geocodificación de Open-Meteo desde el servidor de ${APP_NAME}, no desde tu navegador, así que Open-Meteo no ve tu dirección IP.`,
        "Comentarios: tu mensaje y tu correo se envían por correo electrónico a través de Resend. Si has iniciado sesión, es el correo de tu cuenta, con el nombre de tu propia carta si lo has añadido.",
        "Los correos de la cuenta, como el de confirmar tu dirección o restablecer tu contraseña, también se envían a través de Resend, que recibe tu correo para entregarlos.",
        `Para evitar abusos, ${APP_NAME} cuenta las peticiones por dirección IP durante un máximo de diez minutos, en Upstash Redis. La dirección no se guarda tal cual, sino convertida en un código (un hash).`,
        "Vercel Web Analytics y Speed Insights cuentan las visitas a las páginas y miden lo rápido que cargan. En la página de inicio también cuentan cuántas personas pulsan Empezar y cuántas completan el formulario de datos de nacimiento, pero no lo que escriben. No usan cookies, solo guardan la dirección de la página o el nombre del paso sin nada que pueda identificarte y no se vinculan con tu cuenta.",
      ],
    },
    cookies: {
      id: "cookies",
      title: "Cookies",
      paragraphs: [
        `${APP_NAME} solo usa las cookies que necesita para funcionar. No hay cookies de publicidad ni de seguimiento.`,
      ],
      items: [
        "Las cookies de inicio de sesión mantienen tu sesión abierta. Solo se crean cuando inicias sesión, y al restablecer la contraseña se crea una durante poco tiempo.",
        "Una cookie de idioma recuerda si lees en inglés o en español, durante un año. Se crea cuando eliges un idioma o cuando abres una página en el otro.",
      ],
    },
    contact: {
      id: "contact",
      title: "Quién cuida tus datos",
      maker: `${APP_NAME} lo hace ${MAKER_NAME}, responsable de los datos que se describen aquí.`,
      before: "Para preguntar cualquier cosa sobre tus datos, o pedir una copia, escribe desde la página de ",
      link: "Comentarios",
      after: " y deja tu correo para que podamos responderte.",
    },
  },
};
