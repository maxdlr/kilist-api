import { cleanAisle } from "@/api/food-bank/aisles";
import { cleanFrequencyDays } from "@/api/foods/scoring";
import playedRounds from "@/api/swipe-list/services/playedRounds";
import { findEvent } from "@/api/notifications/catalog";
import updateFoodInStockScore from "@/api/foods/services/updateFoodInStockScore";
import limitFoodHistories from "@/api/foodHistories/services/limitFoodHistories";
import createFoodHistory from "@/api/foodHistories/services/createFoodHistory";
import updateUserColumns from "@/api/users/services/updateUserColumns";
import { foodKeyOf } from "@/api/food-bank/foodBank";
import { cleanProfiles } from "@/api/food-bank/profiles";
import { addBoughtDates, cleanNote, isBarcode, MAX_BARCODES, productChanges, QUANTITY_LENGTH } from "@/api/foods/helpers";
import { MAX_DECLINED, suggestionKey } from "@/api/households/helpers";
import FoodEntity from "@/entities/FoodEntity";
import HouseholdEntity from "@/entities/HouseholdEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import ListEntity from "@/entities/ListEntity";
import SwipeListEntity, { SwipeListStatus } from "@/entities/SwipeListEntity";
import SyncOpEntity from "@/entities/SyncOpEntity";
import UserEntity from "@/entities/UserEntity";
import { parseTzOffset, toLocalDay } from "@/helpers/localDay";
import { isLang } from "@/i18n";
import { EntityManager } from "typeorm";
import { clockSkew, resolveOpTime } from "../helpers";

const MAX_ITEMS = 50000;
const NAME_LENGTH = 255;
const CHUNK = 200;
const IMPORT_TYPE = "guest.import";

type GuestFood = {
  id: number;
  name: string;
  note?: string | null;
  icon?: string | null;
  imageUrl?: string | null;
  barcodes?: string[];
  quantity?: string | null;
  aisle?: string | null;
  inStockScore: number;
  lastBoughtAt?: string | null;
  boughtDates?: string[];
  frequencyDays?: number | null;
  onList: boolean;
  histories?: { isInStock: boolean | null; at: string }[];
};

/** Shop runs from builds before 1.1.0: only their purchases are kept. */
type GuestRun = { buyLog?: { foodId: number; at: string }[] };

export type GuestData = {
  importId: string;
  sentAt?: string;
  tzOffset?: number;
  foods?: GuestFood[];
  playedAt?: string[];
  runs?: GuestRun[];
  language?: string | null;
  notifications?: Record<string, unknown> | null;
  eaterProfiles?: string[];
  declinedSuggestions?: Record<string, { at: string; count: number }>;
};

const scanned = (guest: GuestFood) => (Array.isArray(guest.barcodes) ? guest.barcodes.filter(isBarcode) : []);

const listOf = <T>(value: T[] | undefined, label: string): T[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw ApiError(`${label} must be an array`);
  if (value.length > MAX_ITEMS) throw ApiError(`Too many ${label}`);
  return value;
};

const importGuestData = async (
  user: UserEntity,
  data: GuestData,
  m: EntityManager,
  { withPreferences = false }: { withPreferences?: boolean } = {},
): Promise<boolean> => {
  if (typeof data?.importId !== "string" || !data.importId || data.importId.length > 64) {
    throw ApiError("A valid importId is required");
  }

  const done = await m.findOne(SyncOpEntity, {
    where: { user: { id: user.id }, opId: data.importId },
  });
  if (done) return false;

  const nowMs = Date.now();
  const skewMs = clockSkew(data.sentAt, nowMs);
  const when = (value: unknown) => resolveOpTime(value, skewMs, nowMs);
  const householdId = user.household.id;
  const household = { id: householdId };
  const userRef = { id: user.id };

  const list = await m.findOneOrFail(ListEntity, {
    where: { household, isMain: true },
    relations: { foods: true },
  });
  const existing = await m.find(FoodEntity, { where: { household } });
  const byName = new Map(existing.map((food) => [foodKeyOf(food.name), food]));
  const idMap = new Map<number, number>();

  const runDates = new Map<number, Date[]>();
  for (const run of listOf(data.runs, "runs")) {
    for (const entry of listOf(run.buyLog, "buy log")) {
      runDates.set(entry.foodId, [...(runDates.get(entry.foodId) ?? []), when(entry.at)]);
    }
  }

  for (const guest of listOf(data.foods, "foods")) {
    const name = String(guest?.name ?? "").trim().slice(0, NAME_LENGTH);
    if (!name || !Number.isInteger(guest.id)) continue;
    const histories = listOf(guest.histories, "histories");
    const bought = guest.lastBoughtAt ? when(guest.lastBoughtAt) : null;
    const purchases = [
      ...listOf(guest.boughtDates, "bought dates").map(when),
      ...(runDates.get(guest.id) ?? []),
      ...(bought ? [bought] : []),
    ];
    const twin = byName.get(foodKeyOf(name));

    if (twin) {
      idMap.set(guest.id, twin.id);
      if (guest.onList && !list.foods.some((food) => food.id === twin.id)) {
        list.foods.push(twin);
      }
      const update: Partial<FoodEntity> = {};
      if (bought && (!twin.lastBoughtAt || bought > twin.lastBoughtAt)) update.lastBoughtAt = bought;
      if (purchases.length > 0) update.boughtDates = addBoughtDates(twin.boughtDates, purchases);
      const frequencyDays = cleanFrequencyDays(guest.frequencyDays);
      if (frequencyDays && !twin.frequencyDays) update.frequencyDays = frequencyDays;
      const note = cleanNote(guest.note);
      if (note && !twin.note) update.note = note;
      for (const barcode of scanned(guest)) Object.assign(twin, productChanges(twin, { barcode }));
      Object.assign(update, productChanges(twin, { quantity: guest.quantity, aisle: guest.aisle }), { barcodes: twin.barcodes ?? null });
      if (Object.keys(update).length > 0) await m.update(FoodEntity, twin.id, update);
      for (const history of histories) {
        await createFoodHistory(
          { foodId: twin.id, isInStock: history.isInStock ?? null, userId: user.id, at: when(history.at) },
          m,
        );
      }
      if (histories.length > 0) {
        await limitFoodHistories(twin.id, m);
        await updateFoodInStockScore(twin.id, m);
      }
      continue;
    }

    const created = await m.save(FoodEntity, {
      name,
      note: cleanNote(guest.note) ?? null,
      icon: guest.icon ?? null,
      barcodes: scanned(guest).slice(-MAX_BARCODES),
      quantity: typeof guest.quantity === "string" ? guest.quantity.slice(0, QUANTITY_LENGTH) : null,
      aisle: cleanAisle(guest.aisle),
      inStockScore: Number.isFinite(guest.inStockScore) ? guest.inStockScore : 1,
      household,
      lastBoughtAt: bought,
      boughtDates: addBoughtDates([], purchases),
      frequencyDays: cleanFrequencyDays(guest.frequencyDays) ?? null,
    } as Partial<FoodEntity>);
    idMap.set(guest.id, created.id);
    byName.set(foodKeyOf(name), created as FoodEntity);
    if (guest.onList) list.foods.push(created as FoodEntity);
    if (histories.length > 0) {
      await m.save(
        FoodHistoryEntity,
        histories.map((history) => ({
          food: { id: created.id },
          isInStock: history.isInStock ?? null,
          user: userRef,
          createdAt: when(history.at),
        })) as Partial<FoodHistoryEntity>[],
        { chunk: CHUNK },
      );
    }
  }

  await m.save(ListEntity, list);

  const tzOffset = parseTzOffset(data.tzOffset);
  const sessions = await m.find(SwipeListEntity, {
    where: playedRounds(user.id, householdId),
    select: { id: true, endedAt: true },
  });
  const playedDays = new Set(sessions.map((session) => toLocalDay(session.endedAt as Date, tzOffset)));
  const newSessions: Partial<SwipeListEntity>[] = [];
  for (const played of listOf(data.playedAt, "playedAt")) {
    const at = when(played);
    const day = toLocalDay(at, tzOffset);
    if (playedDays.has(day)) continue;
    playedDays.add(day);
    newSessions.push({ status: SwipeListStatus.COMPLETED, endedAt: at, household, user: userRef } as Partial<SwipeListEntity>);
  }
  if (newSessions.length > 0) await m.save(SwipeListEntity, newSessions, { chunk: CHUNK });

  if (withPreferences) {
    const columns: { language?: string | null; notifications?: Record<string, string> } = {};
    if (data.language === null || isLang(data.language)) columns.language = data.language ?? null;
    const notifications = Object.fromEntries(
      Object.entries(data.notifications && typeof data.notifications === "object" ? data.notifications : {}).filter(
        ([id, choice]) => choice === "none" || (choice === "push" && findEvent(id)?.channels.includes("push")),
      ),
    ) as Record<string, string>;
    if (Object.keys(notifications).length > 0) columns.notifications = notifications;
    if (Object.keys(columns).length > 0) await updateUserColumns(user.id, columns, m);
  }

  const current = await m.findOne(HouseholdEntity, { where: { id: householdId } });
  if (current) {
    const profiles = cleanProfiles(data.eaterProfiles);
    const declined = { ...(current.declinedSuggestions ?? {}) };
    const incoming =
      data.declinedSuggestions && typeof data.declinedSuggestions === "object" ? data.declinedSuggestions : {};
    for (const [name, entry] of Object.entries(incoming).slice(0, MAX_DECLINED)) {
      const count = Math.max(1, Math.floor(Number(entry?.count) || 1));
      const key = suggestionKey(name);
      if (!key || Number.isNaN(Date.parse(String(entry?.at))) || declined[key]) continue;
      declined[key] = { at: when(entry.at).toISOString(), count };
    }
    await m.update(HouseholdEntity, householdId, {
      ...(!current.eaterProfiles?.length && profiles.length > 0 && { eaterProfiles: profiles }),
      declinedSuggestions: Object.fromEntries(
        Object.entries(declined)
          .sort(([, a], [, b]) => Date.parse(b.at) - Date.parse(a.at))
          .slice(0, MAX_DECLINED),
      ),
    });
  }

  await m.save(SyncOpEntity, {
    user: userRef,
    opId: data.importId,
    type: IMPORT_TYPE,
    status: "applied",
    ids: null,
  } as SyncOpEntity);

  return true;
};

export default importGuestData;
