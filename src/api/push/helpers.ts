import { formatMoney } from "@/api/special-lists/helpers";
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

const specialListLink = (v: PushVars) => `/special-lists/${v.specialListId}`;
const money = (v: PushVars, lang: Lang) => formatMoney(Number(v.amount ?? 0), String(v.currency ?? "EUR"), lang);

const SPECIAL_LIST_ACTIVITY: Record<Lang, (v: PushVars) => string> = {
  en: (v) =>
    ({
      backUp: `${v.item} is up for grabs again`,
      takenFrom: `${v.actor} took ${v.item} from you`,
      corrected: `${v.actor} changed ${v.item}`,
      removed: `${v.actor} removed you from the special list`,
      admin: `You're now an admin`,
      deleted: `${v.actor} deleted the special list`,
      joined: `${v.actor} joined`,
    })[String(v.kind)] ?? "",
  fr: (v) =>
    ({
      backUp: `${v.item} est de nouveau à prendre`,
      takenFrom: `${v.actor} t'a pris ${v.item}`,
      corrected: `${v.actor} a modifié ${v.item}`,
      removed: `${v.actor} t'a retiré de la liste spéciale`,
      admin: `Tu es maintenant admin`,
      deleted: `${v.actor} a supprimé la liste spéciale`,
      joined: `${v.actor} a rejoint`,
    })[String(v.kind)] ?? "",
};

const SPECIAL_LIST_MONEY: Record<Lang, (v: PushVars) => string> = {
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
    specialListInvite: (v) => ({ title: String(v.specialList), body: `${v.actor} invited you. Have a look.`, url: specialListLink(v) }),
    specialListActivity: (v) => ({ title: String(v.specialList), body: SPECIAL_LIST_ACTIVITY.en(v), url: specialListLink(v) }),
    specialListReminder: (v) => ({ title: String(v.specialList), body: `Don't forget: you took ${v.items}.`, url: specialListLink(v) }),
    specialListMoney: (v) => ({ title: String(v.specialList), body: SPECIAL_LIST_MONEY.en(v), url: specialListLink(v) }),
    specialListEnded: (v) => ({ title: String(v.specialList), body: "It's over. Here is who owes whom.", url: specialListLink(v) }),
  },
  fr: {
    memberJoined: (v) => ({ title: "Nouveau membre", body: `${v.member} a rejoint ${v.household}.`, url: "/account" }),
    memberLeft: (v) => ({ title: "Changement de foyer", body: `${v.member} a quitté ${v.household}.`, url: "/account" }),
    skinUnlock: (v) => ({ title: "Skin débloqué", body: `${skinName(v.skin)} est à toi. Essaie-le.`, url: "/account" }),
    productNews: (v) => ({ title: "Nouveautés Kilist", body: String(v.subject ?? ""), url: "/" }),
    specialListInvite: (v) => ({ title: String(v.specialList), body: `${v.actor} t'a invité. Jette un œil.`, url: specialListLink(v) }),
    specialListActivity: (v) => ({ title: String(v.specialList), body: SPECIAL_LIST_ACTIVITY.fr(v), url: specialListLink(v) }),
    specialListReminder: (v) => ({ title: String(v.specialList), body: `N'oublie pas : tu as pris ${v.items}.`, url: specialListLink(v) }),
    specialListMoney: (v) => ({ title: String(v.specialList), body: SPECIAL_LIST_MONEY.fr(v), url: specialListLink(v) }),
    specialListEnded: (v) => ({ title: String(v.specialList), body: "C'est fini. Voici qui doit quoi à qui.", url: specialListLink(v) }),
  },
};
