import { SpecialListSettings } from "@/entities/SpecialListEntity";

export const SPECIAL_LIST_PRESETS: Record<string, SpecialListSettings> = {
  friends: { canAdd: true, split: true, showPrices: true, hideBringers: false, remind: true },
  family: { canAdd: true, split: false, showPrices: true, hideBringers: false, remind: true },
  gift: { canAdd: false, split: false, showPrices: false, hideBringers: true, remind: true },
};

export const CUSTOM_PRESET = "custom";

export type SpecialListTemplateItem = { name: Record<"en" | "fr", string>; estimate: number };

const item = (en: string, fr: string, estimate: number): SpecialListTemplateItem => ({ name: { en, fr }, estimate });

export const SPECIAL_LIST_TEMPLATES: { id: string; preset: string; items: SpecialListTemplateItem[] }[] = [
  {
    id: "trip",
    preset: "friends",
    items: [
      item("Sunscreen", "Crème solaire", 800),
      item("Charcoal", "Charbon", 700),
      item("Coffee", "Café", 600),
      item("Bag of ice", "Sac de glaçons", 400),
      item("Beach towels", "Serviettes de plage", 0),
      item("Speaker", "Enceinte", 0),
      item("Croissants", "Croissants", 900),
      item("First-aid kit", "Trousse de secours", 1200),
      item("Bin bags", "Sacs poubelle", 300),
      item("Board games", "Jeux de société", 0),
    ],
  },
  {
    id: "party",
    preset: "friends",
    items: [
      item("Crisps", "Chips", 500),
      item("Soft drinks", "Sodas", 800),
      item("Beer", "Bière", 1500),
      item("Bag of ice", "Sac de glaçons", 400),
      item("Cups", "Gobelets", 300),
      item("Napkins", "Serviettes", 200),
      item("Cake", "Gâteau", 2000),
      item("Candles", "Bougies", 300),
      item("Speaker", "Enceinte", 0),
      item("Bin bags", "Sacs poubelle", 300),
    ],
  },
  {
    id: "christmas",
    preset: "family",
    items: [
      item("Turkey", "Dinde", 4000),
      item("Chestnuts", "Marrons", 600),
      item("Yule log", "Bûche", 2500),
      item("Foie gras", "Foie gras", 3000),
      item("Champagne", "Champagne", 3500),
      item("Oysters", "Huîtres", 3000),
      item("Smoked salmon", "Saumon fumé", 1800),
      item("Clementines", "Clémentines", 500),
      item("Wrapping paper", "Papier cadeau", 600),
      item("Candles", "Bougies", 400),
    ],
  },
  {
    id: "wedding",
    preset: "gift",
    items: [
      item("Toaster", "Grille-pain", 4000),
      item("Bed linen", "Linge de lit", 8000),
      item("Wine glasses", "Verres à vin", 5000),
      item("Cookbook", "Livre de cuisine", 3000),
      item("Plant", "Plante", 3500),
      item("Picnic basket", "Panier pique-nique", 6000),
    ],
  },
  {
    id: "moving",
    preset: "family",
    items: [
      item("Boxes", "Cartons", 3000),
      item("Packing tape", "Ruban adhésif", 800),
      item("Bin bags", "Sacs poubelle", 300),
      item("Pizza", "Pizzas", 4000),
      item("Drinks", "Boissons", 1500),
      item("Cleaning spray", "Spray nettoyant", 400),
      item("Light bulbs", "Ampoules", 1000),
      item("Toolbox", "Boîte à outils", 0),
    ],
  },
  { id: "blank", preset: "friends", items: [] },
];

export const findTemplate = (id: unknown) => SPECIAL_LIST_TEMPLATES.find((template) => template.id === id);

export const GIVE_BACK_REASONS = ["noCar", "notFound", "tooExpensive"] as const;
export const CANCEL_REASONS = ["evenOtherWay", "gift"] as const;
export const PAY_METHODS = ["transfer", "cash", "app", "other"] as const;

export const SPECIAL_LIST_LIMITS = {
  titleLength: 60,
  nameLength: 40,
  itemNameLength: 60,
  noteLength: 200,
  reasonLength: 200,
  welcomeLength: 200,
  maxMembers: 50,
  maxItems: 300,
  maxCents: 10_000_000,
  maxDays: 366,
  currencies: ["EUR", "USD", "GBP", "CHF", "CAD"],
};

export const SPECIAL_LIST_LOOP_MS = 10 * 60 * 1000;

/** The snapshot stops carrying a special list this long after it was archived, or after its last event; phones keep their copy. */
export const SNAPSHOT_DAYS = { afterArchive: 30, idle: 60 };
export const REMIND_HOUR_UTC = 8;

export const SPECIAL_LIST_CATALOG = {
  presets: SPECIAL_LIST_PRESETS,
  templates: SPECIAL_LIST_TEMPLATES,
  giveBackReasons: GIVE_BACK_REASONS,
  cancelReasons: CANCEL_REASONS,
  payMethods: PAY_METHODS,
  limits: SPECIAL_LIST_LIMITS,
};
