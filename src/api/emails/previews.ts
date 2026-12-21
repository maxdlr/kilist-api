import { Lang } from "@/i18n";
import { EmailId, EmailVars, renderEmail } from "./templates";

const recipient = { name: "Camille", email: "camille@example.com" };
const household = { member: "Sam", household: "The Fridge Raiders" };
export const PREVIEWS: { [K in keyof EmailVars]: EmailVars[K] } = {
  passwordReset: { ...recipient, code: "482917", minutes: 15 },
  signupConfirm: { ...recipient, code: "295064", minutes: 30 },
  memberJoined: { ...recipient, ...household, players: 2 },
  accountDeleted: { ...recipient, lastInHousehold: true },
  releaseUpdate: {
    email: recipient.email,
    subject: "New in Kilist: every item on one screen",
    version: "1.2",
    items: [
      "Your shopping list is now the home screen",
      "Sort as many cards as you like, 10 at a time",
      "Pick your own theme color",
    ],
    unsubscribeUrl: "https://example.com/unsubscribe",
  },
  memberLeft: { ...recipient, ...household, players: 1 },
  purchaseConfirm: {
    ...recipient,
    item: "Custom color",
    price: "0,99 €",
    date: "2026-11-08",
    orderId: "GPA.1234-5678",
    store: "Google Play",
  },
};

const PREVIEW_SETTINGS = {
  from: "Kilist <hello@example.com>",
  support: "support@example.com",
  appUrl: "https://example.com",
  smtp: null,
};

export const EMAIL_IDS = Object.keys(PREVIEWS) as EmailId[];

export const isEmailId = (value: unknown): value is EmailId =>
  typeof value === "string" && (EMAIL_IDS as string[]).includes(value);

export const renderPreview = (id: EmailId, lang: Lang) => renderEmail(id, PREVIEWS[id], lang, PREVIEW_SETTINGS);
