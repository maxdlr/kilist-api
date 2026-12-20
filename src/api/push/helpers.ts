import { formatMoney } from "@/api/popups/helpers";
import { Lang } from "@/i18n";

export const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
export const PUSH_BATCH = 100;
const TOKEN_PATTERN = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,200}\]$/;

const INSTALL_PATTERN = /^[0-9a-f-]{16,64}$/i;

export const isPushToken = (value: unknown): value is string =>
  typeof value === "string" && TOKEN_PATTERN.test(value);

export const isInstallId = (value: unknown): value is string =>
  typeof value === "string" && INSTALL_PATTERN.test(value);

type PushVars = Record<string, unknown>;
type PushText = (vars: PushVars) => { title: string; body: string; url: string };

const skinName = (skin: unknown) => (skin === "roast" ? "Roast" : skin === "versus" ? "Versus" : String(skin));

const popupLink = (v: PushVars) => `/popups/${v.popupId}`;
const money = (v: PushVars, lang: Lang) => formatMoney(Number(v.amount ?? 0), String(v.currency ?? "EUR"), lang);

const POPUP_ACTIVITY: Record<Lang, (v: PushVars) => string> = {
  en: (v) =>
    ({
      backUp: `${v.item} is up for grabs again`,
      takenFrom: `${v.actor} took ${v.item} from you`,
      corrected: `${v.actor} changed ${v.item}`,
      removed: `${v.actor} removed you from the pop-up`,
      admin: `You're now an admin`,
      deleted: `${v.actor} deleted the pop-up`,
      joined: `${v.actor} joined`,
    })[String(v.kind)] ?? "",
  fr: (v) =>
    ({
      backUp: `${v.item} est de nouveau à prendre`,
      takenFrom: `${v.actor} t'a pris ${v.item}`,
      corrected: `${v.actor} a modifié ${v.item}`,
      removed: `${v.actor} t'a retiré de la pop-up`,
      admin: `Tu es maintenant admin`,
      deleted: `${v.actor} a supprimé la pop-up`,
      joined: `${v.actor} a rejoint`,
    })[String(v.kind)] ?? "",
};

const POPUP_MONEY: Record<Lang, (v: PushVars) => string> = {
  en: (v) =>
    ({
      paid: `${v.actor} says they paid you ${money(v, "en")}`,
      cancel: `${v.actor} asks to cancel ${money(v, "en")}: “${v.reason}”`,
      confirmed: `${v.actor} confirmed your ${money(v, "en")}`,
      refused: `${v.actor} says your ${money(v, "en")} hasn't arrived`,
    })[String(v.kind)] ?? "",
  fr: (v) =>
    ({
      paid: `${v.actor} dit t'avoir payé ${money(v, "fr")}`,
      cancel: `${v.actor} demande d'annuler ${money(v, "fr")} : « ${v.reason} »`,
      confirmed: `${v.actor} a confirmé tes ${money(v, "fr")}`,
      refused: `${v.actor} n'a pas reçu tes ${money(v, "fr")}`,
    })[String(v.kind)] ?? "",
};

export const PUSH_TEXT: Record<Lang, Record<string, PushText>> = {
  en: {
    memberJoined: (v) => ({ title: "New housemate", body: `${v.member} joined ${v.household}.`, url: "/account" }),
    memberLeft: (v) => ({ title: "Household change", body: `${v.member} left ${v.household}.`, url: "/account" }),
    skinUnlock: (v) => ({ title: "Skin unlocked", body: `${skinName(v.skin)} is yours. Try it on.`, url: "/account" }),
    productNews: (v) => ({ title: "Kilist news", body: String(v.subject ?? ""), url: "/" }),
    popupInvite: (v) => ({ title: String(v.popup), body: `${v.actor} invited you. Have a look.`, url: popupLink(v) }),
    popupActivity: (v) => ({ title: String(v.popup), body: POPUP_ACTIVITY.en(v), url: popupLink(v) }),
    popupReminder: (v) => ({ title: String(v.popup), body: `Don't forget: you took ${v.items}.`, url: popupLink(v) }),
    popupMoney: (v) => ({ title: String(v.popup), body: POPUP_MONEY.en(v), url: popupLink(v) }),
    popupEnded: (v) => ({ title: String(v.popup), body: "It's over. Here is who owes whom.", url: popupLink(v) }),
  },
  fr: {
    memberJoined: (v) => ({ title: "Nouveau membre", body: `${v.member} a rejoint ${v.household}.`, url: "/account" }),
    memberLeft: (v) => ({ title: "Changement de foyer", body: `${v.member} a quitté ${v.household}.`, url: "/account" }),
    skinUnlock: (v) => ({ title: "Skin débloqué", body: `${skinName(v.skin)} est à toi. Essaie-le.`, url: "/account" }),
    productNews: (v) => ({ title: "Nouveautés Kilist", body: String(v.subject ?? ""), url: "/" }),
    popupInvite: (v) => ({ title: String(v.popup), body: `${v.actor} t'a invité. Jette un œil.`, url: popupLink(v) }),
    popupActivity: (v) => ({ title: String(v.popup), body: POPUP_ACTIVITY.fr(v), url: popupLink(v) }),
    popupReminder: (v) => ({ title: String(v.popup), body: `N'oublie pas : tu as pris ${v.items}.`, url: popupLink(v) }),
    popupMoney: (v) => ({ title: String(v.popup), body: POPUP_MONEY.fr(v), url: popupLink(v) }),
    popupEnded: (v) => ({ title: String(v.popup), body: "C'est fini. Voici qui doit quoi à qui.", url: popupLink(v) }),
  },
};
