import { AISLES } from "@/api/food-bank/aisles";
import { FOOD_BANKS } from "@/api/food-bank/foodBank";
import { FOOD_NAMES } from "@/api/food-bank/foodNames";
import { EATER_PROFILES } from "@/api/food-bank/profiles";
import { ALWAYS_EMAIL, NOTIFICATION_EVENTS } from "@/api/notifications/catalog";
import { RULES } from "@/api/catalog/rules";
import { POPUP_CATALOG } from "@/api/popups/catalog";
import { popupWebBase } from "@/api/popups/helpers";
import { FEATURES, PRIZES } from "@/api/prizes/catalog";
import { Request, Response } from "express";

const readCatalog = (_req: Request, res: Response) =>
  res.status(200).json({
    foodBanks: FOOD_BANKS,
    foodNames: FOOD_NAMES,
    aisles: AISLES,
    profiles: EATER_PROFILES,
    prizes: PRIZES,
    features: FEATURES,
    popups: { ...POPUP_CATALOG, webUrl: popupWebBase() },
    rules: RULES,
    notifications: { events: NOTIFICATION_EVENTS, alwaysEmail: ALWAYS_EMAIL },
  });

export default readCatalog;
