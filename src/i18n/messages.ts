import { DEFAULT_LANG, Lang } from ".";

const MESSAGES = {
  "errors.generic": {
    en: "Something went wrong. Try again.",
    fr: "Un problème est survenu. Réessaie.",
  },
  "code.invalid": {
    en: "That code isn't right. Check it and try again.",
    fr: "Ce code n'est pas bon. Vérifie-le et réessaie.",
  },
  "code.expired": {
    en: "That code has expired. Ask for a new one.",
    fr: "Ce code a expiré. Demandes-en un nouveau.",
  },
  "code.tooManyAttempts": {
    en: "Too many tries. Ask for a new code.",
    fr: "Trop d'essais. Demande un nouveau code.",
  },
  "product.badCode": {
    en: "That barcode can't be read. Type the name instead.",
    fr: "Ce code-barres est illisible. Tape plutôt le nom.",
  },
  "product.notFound": {
    en: "We don't know that product. Type its name instead.",
    fr: "On ne connaît pas ce produit. Tape plutôt son nom.",
  },
  "product.unavailable": {
    en: "The product lookup isn't answering. Type the name instead.",
    fr: "La recherche de produit ne répond pas. Tape plutôt le nom.",
  },
  "notifications.invalid": {
    en: "That notification choice isn't available.",
    fr: "Ce choix de notification n'est pas disponible.",
  },
  "auth.badCredentials": {
    en: "Wrong email or password.",
    fr: "E-mail ou mot de passe incorrect.",
  },
  "auth.required": {
    en: "Please log in again.",
    fr: "Reconnecte-toi.",
  },
  "auth.forbidden": {
    en: "You can't do that.",
    fr: "Tu ne peux pas faire ça.",
  },
  "auth.googleUnavailable": {
    en: "Google sign-in isn't available right now.",
    fr: "La connexion avec Google n'est pas disponible pour le moment.",
  },
  "auth.googleInvalid": {
    en: "Google couldn't confirm your account. Try again.",
    fr: "Google n'a pas pu confirmer ton compte. Réessaie.",
  },
  "auth.userExists": {
    en: "An account already uses this email or username.",
    fr: "Un compte utilise déjà cet e-mail ou ce nom.",
  },
  "account.adminUndeletable": {
    en: "The admin account can't be deleted.",
    fr: "Le compte admin ne peut pas être supprimé.",
  },
  "household.codeNotFound": {
    en: "No household uses this code.",
    fr: "Aucun foyer n'utilise ce code.",
  },
  "email.unconfirmed": {
    en: "Confirm your email first.",
    fr: "Confirme d'abord ton e-mail.",
  },
  "household.alreadyMember": {
    en: "You're already in this household.",
    fr: "Tu fais déjà partie de ce foyer.",
  },
  "skins.unknown": {
    en: "This look doesn't exist.",
    fr: "Ce style n'existe pas.",
  },
  "skins.locked": {
    en: "Unlock this look first.",
    fr: "Débloque d'abord ce style.",
  },
  "prizes.notEnough": {
    en: "Not enough points yet.",
    fr: "Pas encore assez de points.",
  },
  "prizes.needsPrevious": {
    en: "Unlock the look before this one first.",
    fr: "Débloque d'abord le style d'avant.",
  },
  "prizes.alreadyOwned": {
    en: "You already have this one.",
    fr: "Tu l'as déjà.",
  },
  "race.finished": {
    en: "You already finished today's race.",
    fr: "Tu as déjà fini la course du jour.",
  },
  "race.notInRace": {
    en: "This item isn't in today's race.",
    fr: "Ce produit ne fait pas partie de la course du jour.",
  },
  "shop.completed": {
    en: "This shopping trip is already over.",
    fr: "Ces courses sont déjà terminées.",
  },
  "validation.username.required": {
    en: "Pick a name.",
    fr: "Choisis un nom.",
  },
  "validation.username.short": {
    en: "Your name needs at least 3 characters.",
    fr: "Ton nom doit faire au moins 3 caractères.",
  },
  "validation.username.long": {
    en: "Your name can be 30 characters at most.",
    fr: "Ton nom peut faire 30 caractères au plus.",
  },
  "auth.usernameTaken": {
    en: "Someone already uses this name.",
    fr: "Quelqu'un utilise déjà ce nom.",
  },
  "validation.email.invalid": {
    en: "That doesn't look like an email.",
    fr: "Cet e-mail n'a pas l'air valide.",
  },
  "validation.password.weak": {
    en: "Your password needs 8 characters, including a number and a symbol.",
    fr: "Ton mot de passe doit faire 8 caractères, avec un chiffre et un symbole.",
  },
  "validation.name.required": {
    en: "Give it a name.",
    fr: "Donne-lui un nom.",
  },
  "validation.name.long": {
    en: "The name can be 40 characters at most.",
    fr: "Le nom peut faire 40 caractères au plus.",
  },
  "validation.url.invalid": {
    en: "That link isn't valid.",
    fr: "Ce lien n'est pas valide.",
  },
  "specialLists.locked": {
    en: "Creating special lists needs Premium or the special list unlock.",
    fr: "Créer des listes spéciales demande Premium ou le déblocage liste spéciale.",
  },
  "specialLists.notFound": {
    en: "This special list doesn't exist anymore.",
    fr: "Cette liste spéciale n'existe plus.",
  },
  "specialLists.notAdmin": {
    en: "Only the special list's admins can do that.",
    fr: "Seuls les admins de la liste spéciale peuvent faire ça.",
  },
  "specialLists.notJoined": {
    en: "Join the special list first.",
    fr: "Rejoins d'abord la liste spéciale.",
  },
  "specialLists.closed": {
    en: "This special list is past that step.",
    fr: "Cette liste spéciale a passé cette étape.",
  },
  "specialLists.invalid": {
    en: "Something in this special list change isn't valid.",
    fr: "Quelque chose dans ce changement n'est pas valide.",
  },
  "specialLists.nameTaken": {
    en: "Someone in this special list already has that name.",
    fr: "Quelqu'un dans cette liste spéciale porte déjà ce nom.",
  },
  "specialLists.lastAdmin": {
    en: "Hand the admin role to someone before leaving.",
    fr: "Donne le rôle d'admin à quelqu'un avant de partir.",
  },
  "specialLists.itemTaken": {
    en: "Someone already took this item.",
    fr: "Quelqu'un a déjà pris cet article.",
  },
} satisfies Record<string, Record<Lang, string>>;

export type MessageCode = keyof typeof MESSAGES;

export const isMessageCode = (value: unknown): value is MessageCode =>
  typeof value === "string" && value in MESSAGES;

export const translate = (code: MessageCode, lang: Lang = DEFAULT_LANG) =>
  MESSAGES[code][lang];
