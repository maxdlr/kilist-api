import { RULES } from "@/api/catalog/rules";

export type Prize = {
  id: string;
  kind: "skin";
  skin: string;
  price: number;
  accountOnly?: boolean;
  requires?: string;
  inPremium?: boolean;
};

export const PREMIUM_FOR_EVERYONE = false;

export const PREMIUM_ID = "premium";

export const isPremium = (owned: Set<string>) => PREMIUM_FOR_EVERYONE || owned.has(PREMIUM_ID);

export type Feature = { id: string; feature: "specialLists"; price: number; currency: string; inPremium: true };

export const SPECIAL_LISTS_ID = "feature:specialLists";

export const FEATURES: Feature[] = [{ id: SPECIAL_LISTS_ID, feature: "specialLists", price: 200, currency: "EUR", inPremium: true }];

export const findFeature = (id: unknown) => FEATURES.find((feature) => feature.id === id);

export const hasFeature = (feature: Feature, owned: Set<string>, isAdmin = false) =>
  isAdmin || owned.has(feature.id) || isPremium(owned);

export const SWIPE_TICKETS = RULES.tickets.perSwipe;
export const SPEED_BONUS_TICKETS = RULES.tickets.speedBonus;
export const SPEED_WINDOW_MS = RULES.tickets.speedWindowMs;

export const swipePay = (paidBefore: number, firstGame: boolean) => {
  const { deckSize, firstDeckSize } = RULES.swipe;
  const first = firstGame ? firstDeckSize : deckSize;
  const game = paidBefore < first ? 0 : 1 + Math.floor((paidBefore - first) / deckSize);
  const factor = 2 ** game;
  return {
    perSwipe: Math.floor(SWIPE_TICKETS / factor),
    speedBonus: Math.floor(SPEED_BONUS_TICKETS / factor),
  };
};

export const PRIZES: Prize[] = [
  { id: "skin:calm", kind: "skin", skin: "calm", price: 0 },
  { id: "skin:roast", kind: "skin", skin: "roast", price: 5000 },
  {
    id: "skin:versus",
    kind: "skin",
    skin: "versus",
    price: 5000,
    accountOnly: true,
    requires: "skin:roast",
    inPremium: true,
  },
];

export const findPrize = (id: string) => PRIZES.find((prize) => prize.id === id);

export const prizeForSkin = (skin: string) =>
  PRIZES.find((prize) => prize.kind === "skin" && prize.skin === skin);

export const hasPrize = (prize: Prize, owned: Set<string>) =>
  prize.price === 0 || owned.has(prize.id) || (!!prize.inPremium && isPremium(owned));

export const canEarn = (prize: Prize, owned: Set<string>) => {
  const required = prize.requires ? findPrize(prize.requires) : undefined;
  return !required || hasPrize(required, owned);
};
