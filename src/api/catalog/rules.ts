export const RULES = {
  suggestions: {
    everyDays: 2,
    retryDays: 30,
    maxDeclines: 2,
  },
  swipe: {
    deckSize: 10,
    eligibleBelow: 0.75,
    restHours: 24,
    staleDays: 7,
    bigPackStaleDays: 10,
    bigPackSize: 1000,
    historyLimit: 30,
    onboardingScore: 0.5,
  },
  score: {
    defaultCycleDays: 10,
    bigPackCycleDays: 20,
    halfLifeShare: 0.5,
    minHalfLifeDays: 1,
    trust: { declared: 4, perPurchaseGap: 1, pack: 1, fallback: 1 },
    frequencyDays: { min: 1, max: 365 },
  },
  rhythm: {
    minPurchases: 3,
    keep: 8,
    share: 0.5,
    minDays: 2,
    sameBuyHours: 12,
  },
  shop: {
    buyBelow: 0.375,
  },
  products: {
    maxBarcodes: 20,
    quantityLength: 40,
    noteLength: 300,
  },
  aisleGroups: {
    maxItems: 3,
    families: [
      { key: "market", aisles: ["produce", "bakery", "meat", "fish"] },
      { key: "cold", aisles: ["dairy", "meals", "frozen"] },
      { key: "groceries", aisles: ["pantry", "sweet", "drinks"] },
      { key: "nonFood", aisles: ["household", "baby", "pets"] },
    ],
  },
  summary: {
    minPurchases: 3,
    maxSpread: 0.5,
    staleFactor: 3,
    staleExtraDays: 14,
    buckets: [
      { maxDays: 1.5, key: "daily", hedged: true },
      { maxDays: 2.5, key: "otherDay", hedged: false },
      { maxDays: 4.5, key: "twiceWeek", hedged: false },
      { maxDays: 9, key: "weekly", hedged: false },
      { maxDays: 12, key: "weekOrTwo", hedged: true },
      { maxDays: 18, key: "twoWeeks", hedged: false },
      { maxDays: 25, key: "threeWeeks", hedged: false },
      { maxDays: 45, key: "monthly", hedged: false },
      { maxDays: 75, key: "monthOrTwo", hedged: true },
      { maxDays: 120, key: "fewMonths", hedged: true },
    ],
  },
  accounts: {
    usernameMin: 3,
    usernameMax: 30,
    password: {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
  },
};

export type Rules = typeof RULES;
