import checkRefreshToken from "@/api/auth/services/checkRefreshToken";
import createRefreshToken from "@/api/auth/services/createRefreshToken";
import deliverJwtToken from "@/api/auth/services/deliverJwtToken";
import revokeAllRefreshTokenByUserId from "@/api/auth/services/revokeAllRefreshTokenByUserId";
import rotateRefreshToken from "@/api/auth/services/rotateRefreshToken";
import getSwipeGame from "@/api/swipe-list/services/getSwipeGame";
import createUser from "@/api/users/services/createUser";
import FoodEntity from "@/entities/FoodEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import ListEntity from "@/entities/ListEntity";
import UserEntity from "@/entities/UserEntity";
import FoodHistoryRepository from "@/repositories/FoodHistoryRepository";
import FoodRepository from "@/repositories/FoodRepository";
import ListRepository from "@/repositories/ListRepository";
import { AppDataSource } from "@/services/database/datasource";
import { randomUUID } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SyncOpInput } from "../helpers";
import runSync from "../services/runSync";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
});

let user: UserEntity;
let list: ListEntity;
let milk: FoodEntity;
let eggs: FoodEntity;

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

const op = (type: string, payload: Record<string, unknown>, at = new Date().toISOString()): SyncOpInput => ({
  id: randomUUID(),
  type,
  at,
  payload,
});

const sync = (ops: SyncOpInput[], knownHash?: string, sentAt = new Date().toISOString()) =>
  runSync(user, { ops, sentAt, knownHash }) as Promise<any>;

const historiesOf = (food: FoodEntity) =>
  FoodHistoryRepository.find({ where: { food: { id: food.id } } });

const scoreOf = async (food: FoodEntity) =>
  (await FoodRepository.findOneByOrFail({ id: food.id })).inStockScore;

beforeEach(async () => {
  user = await createUser({
    username: "offline",
    email: "offline@example.com",
    password: "Str0ng!Passw0rd",
    householdChoice: "create",
  });
  list = await ListRepository.findOneByOrFail({ household: { id: user.household.id }, isMain: true });
  [milk, eggs] = (await FoodRepository.save(
    ["Milk", "Eggs"].map((name) => ({ name, inStockScore: 0.25, household: user.household, lists: [list] })),
  )) as [FoodEntity, FoodEntity];
});

describe("setting a food's level", () => {
  it("rewrites the history so the food lands on the chosen level", async () => {
    await sync([op("swipe", { foodId: milk.id, isInStock: true }, minutesAgo(10))]);
    await sync([op("food.setLevel", { foodId: milk.id, level: 0.25 }, minutesAgo(1))]);

    expect(await scoreOf(milk)).toBe(0.25);
    expect(await historiesOf(milk)).toHaveLength(4);
  });

  it("keeps answers given after the level was set", async () => {
    await sync([
      op("swipe", { foodId: eggs.id, isInStock: false }, minutesAgo(1)),
      op("food.setLevel", { foodId: eggs.id, level: 1 }, minutesAgo(5)),
    ]);

    expect(await historiesOf(eggs)).toHaveLength(5);
    expect(await scoreOf(eggs)).toBe(0.8);
  });

  it("rejects a level that isn't one of the five", async () => {
    const result = await sync([op("food.setLevel", { foodId: milk.id, level: 0.3 })]);

    expect(result.acks[0]?.status).toBe("rejected");
    expect(await scoreOf(milk)).toBe(0.25);
  });
});

describe("replaying operations", () => {
  it("applies a re-sent operation only once", async () => {
    const swipe = op("swipe", { foodId: milk.id, isInStock: false });

    await sync([swipe]);
    const again = await sync([swipe]);

    expect(again.acks).toEqual([{ id: swipe.id, status: "applied" }]);
    expect(await historiesOf(milk)).toHaveLength(1);
  });

  it("lets a same-day replay replace the earlier answer without counting a purchase", async () => {
    await sync([op("swipe", { foodId: milk.id, isInStock: false }, minutesAgo(60))]);
    await sync([op("swipe", { foodId: milk.id, isInStock: true, replay: true }, minutesAgo(5))]);
    await sync([op("swipe", { foodId: eggs.id, isInStock: true, replay: true }, minutesAgo(4))]);

    const histories = await historiesOf(milk);
    expect(histories).toHaveLength(1);
    expect(histories[0]!.isInStock).toBe(true);
    expect(await scoreOf(milk)).toBe(1);
    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).boughtDates ?? []).toEqual([]);
  });

  it("rejects a bad operation without blocking the ones behind it", async () => {
    const bad = op("swipe", { foodId: 999999, isInStock: false });
    const good = op("swipe", { foodId: milk.id, isInStock: false });

    const result = await sync([bad, good]);

    expect(result.acks).toEqual([
      { id: bad.id, status: "rejected" },
      { id: good.id, status: "applied" },
    ]);
    expect(result.retry).toBe(false);
  });

  it("rolls back everything a rejected operation started", async () => {
    const bad = op("food.remove", { listId: list.id, foodIds: [milk.id, -77] });

    await sync([bad]);

    const after = await ListRepository.findOneOrFail({ where: { id: list.id }, relations: { foods: true } });
    expect(after.foods.map((food) => food.id)).toContain(milk.id);
  });

  it("rejects an operation older than the limit", async () => {
    const old = op("swipe", { foodId: milk.id, isInStock: false }, minutesAgo(31 * 24 * 60));

    const result = await sync([old]);

    expect(result.acks[0]?.status).toBe("rejected");
    expect(await historiesOf(milk)).toHaveLength(0);
  });
});

describe("action times", () => {
  it("dates a swipe when it happened, not when it arrived", async () => {
    const at = minutesAgo(180);

    await sync([op("swipe", { foodId: milk.id, isInStock: false }, at)]);

    const [history] = await historiesOf(milk);
    expect(Math.abs(history!.createdAt!.getTime() - Date.parse(at))).toBeLessThan(1000);
  });

  it("corrects a phone clock that runs fast", async () => {
    const twoHoursFast = new Date(Date.now() + 2 * 3600000);
    const happened = new Date(twoHoursFast.getTime() - 3600000).toISOString();

    await sync(
      [op("swipe", { foodId: milk.id, isInStock: false }, happened)],
      undefined,
      twoHoursFast.toISOString(),
    );

    const [history] = await historiesOf(milk);
    expect(Math.abs(Date.now() - 3600000 - history!.createdAt!.getTime())).toBeLessThan(2000);
  });

  it("counts an offline round on the day it was played", async () => {
    const yesterday = new Date(Date.now() - 24 * 3600000).toISOString();

    await sync([op("swipe.complete", { tzOffset: 0 }, yesterday)]);

    const game = await getSwipeGame(user.id, user.household.id, 0);
    expect(game.playedToday).toBe(false);
    expect(game.level).toBe(2);
  });

  it("counts a household's round once when two phones finish the same day", async () => {
    await sync([op("swipe.complete", { tzOffset: 0 })]);
    await sync([op("swipe.complete", { tzOffset: 0 })]);

    expect((await getSwipeGame(user.id, user.household.id, 0)).level).toBe(1);
  });
});

describe("restocking through the game", () => {
  const daysAgo = (days: number) => minutesAgo(days * 24 * 60);
  const reload = () => FoodRepository.findOneByOrFail({ id: milk.id });

  it("counts a food answered in after being answered out as bought then", async () => {
    const at = daysAgo(1);
    await sync([
      op("swipe", { foodId: milk.id, isInStock: false }, daysAgo(3)),
      op("swipe", { foodId: milk.id, isInStock: null }, daysAgo(2)),
      op("swipe", { foodId: milk.id, isInStock: true }, at),
    ]);

    const after = await reload();
    expect(after.boughtDates).toHaveLength(1);
    expect(Math.abs(after.lastBoughtAt!.getTime() - Date.parse(at))).toBeLessThan(1000);
    expect((await historiesOf(milk)).map((entry) => entry.isInStock)).toEqual([true]);
    expect(await scoreOf(milk)).toBe(1);
  });

  it("does not count a food that was already in", async () => {
    await sync([
      op("swipe", { foodId: milk.id, isInStock: true }, daysAgo(3)),
      op("swipe", { foodId: milk.id, isInStock: true }, daysAgo(1)),
    ]);

    expect((await reload()).boughtDates ?? []).toEqual([]);
  });

  it("counts a housemate's out answer", async () => {
    const housemate = await createUser({
      username: "housemate",
      email: "housemate@example.com",
      password: "Str0ng!Passw0rd",
      householdChoice: "join",
      joinCode: user.household.joinCode,
    });
    await runSync(housemate, {
      ops: [op("swipe", { foodId: milk.id, isInStock: false }, daysAgo(2))],
      sentAt: new Date().toISOString(),
    });

    await sync([op("swipe", { foodId: milk.id, isInStock: true }, daysAgo(1))]);

    expect((await reload()).boughtDates).toHaveLength(1);
  });

  it("ignores an answer older than the purchase that syncs late", async () => {
    await sync([
      op("swipe", { foodId: milk.id, isInStock: false }, daysAgo(3)),
      op("swipe", { foodId: milk.id, isInStock: true }, daysAgo(1)),
    ]);
    const bought = await reload();

    await sync([op("swipe", { foodId: milk.id, isInStock: false }, daysAgo(2))]);

    expect((await historiesOf(milk)).map((entry) => entry.isInStock)).toEqual([true]);
    expect((await reload()).lastBoughtAt).toEqual(bought.lastBoughtAt);
  });
});

describe("foods created offline", () => {
  it("maps a temporary id and accepts operations that use it", async () => {
    const create = op("food.create", { tempId: -5, name: "Oat milk", listId: list.id });
    const swipe = op("swipe", { foodId: -5, isInStock: false });

    const result = await sync([create, swipe]);

    expect(result.ids["-5"]).toBeGreaterThan(0);
    expect(result.acks.map((ack: { status: string }) => ack.status)).toEqual(["applied", "applied"]);
    const again = await sync([create, swipe]);
    expect(again.ids["-5"]).toBe(result.ids["-5"]);
    expect(await FoodRepository.countBy({ name: "Oat milk" })).toBe(1);
  });

  it("keeps the scanned product on a new food and on an existing one", async () => {
    const product = { barcode: "3017620422003", quantity: "750 g", icon: "pasta" };
    await sync([op("food.create", { tempId: -6, name: "Spread", listId: list.id, product })]);
    await sync([op("food.create", { tempId: -7, name: "spread", listId: list.id, product: { barcode: "8076800195057", icon: "rice" } })]);

    const food = await FoodRepository.findOneByOrFail({ name: "Spread" });
    expect(food).toMatchObject({ barcodes: ["3017620422003", "8076800195057"], quantity: "750 g", icon: "pasta" });
  });

  it("merges a food two housemates added under the same name", async () => {
    const result = await sync([op("food.create", { tempId: -5, name: " MILK ", listId: list.id })]);

    expect(result.ids["-5"]).toBe(milk.id);
    expect(await FoodRepository.countBy({ household: { id: user.household.id } })).toBe(2);
  });

  it("rejects an operation on a food whose creation was rejected", async () => {
    const result = await sync([op("swipe", { foodId: -5, isInStock: false })]);

    expect(result.acks[0]?.status).toBe("rejected");
  });
});

describe("editing foods", () => {
  it("keeps the latest edit when an older one syncs after it", async () => {
    await sync([op("food.edit", { foodId: milk.id, name: "New name" }, minutesAgo(1))]);
    await sync([op("food.edit", { foodId: milk.id, name: "Old name" }, minutesAgo(60))]);

    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).name).toBe("New name");
  });

  it("sets an aisle from a food edit", async () => {
    await sync([op("food.edit", { foodId: milk.id, aisle: "dairy" })]);

    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).aisle).toBe("dairy");
  });

  it("sets and clears a declared frequency", async () => {
    await sync([op("food.edit", { foodId: milk.id, frequencyDays: 7 }, minutesAgo(2))]);
    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).frequencyDays).toBe(7);

    await sync([op("food.edit", { foodId: milk.id, frequencyDays: 9999 }, minutesAgo(1))]);
    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).frequencyDays).toBe(7);

    await sync([op("food.edit", { foodId: milk.id, frequencyDays: null })]);
    expect((await FoodRepository.findOneByOrFail({ id: milk.id })).frequencyDays).toBeNull();
  });

  it("creates a food with a declared frequency", async () => {
    await sync([op("food.create", { tempId: -50, name: "Yogurt", listId: list.id, frequencyDays: 14 })]);

    expect((await FoodRepository.findOneByOrFail({ name: "Yogurt" })).frequencyDays).toBe(14);
  });

  it("edits a note and a quantity one field at a time", async () => {
    await sync([op("food.edit", { foodId: milk.id, quantity: "1 L" }, minutesAgo(2))]);
    await sync([op("food.edit", { foodId: milk.id, note: "Blue cap" }, minutesAgo(1))]);

    const edited = await FoodRepository.findOneByOrFail({ id: milk.id });
    expect(edited).toMatchObject({ quantity: "1 L", note: "Blue cap", name: "Milk" });

    await sync([op("food.edit", { foodId: milk.id, note: null, quantity: null })]);
    expect(await FoodRepository.findOneByOrFail({ id: milk.id })).toMatchObject({ quantity: null, note: null });
  });

  it("creates a food with a note and a quantity", async () => {
    await sync([op("food.create", { tempId: -51, name: "Butter", listId: list.id, note: "Salted", quantity: "250 g" })]);

    expect(await FoodRepository.findOneByOrFail({ name: "Butter" })).toMatchObject({ note: "Salted", quantity: "250 g" });
  });
});

describe("pulling the household", () => {
  it("returns the snapshot only when it changed", async () => {
    const first = await sync([]);
    const unchanged = await sync([], first.hash);
    const changed = await sync([op("swipe", { foodId: milk.id, isInStock: false })], first.hash);

    expect(first.snapshot?.foods.map((food: FoodEntity) => food.name)).toEqual(["Milk", "Eggs"]);
    expect(unchanged).not.toHaveProperty("snapshot");
    expect(changed.snapshot?.foods[0]?.histories).toHaveLength(1);
    expect(changed.snapshot?.foods[0]?.histories[0]).toMatchObject({ by: user.id });
  });

  it("includes a housemate's changes made outside of sync", async () => {
    const first = await sync([]);
    await AppDataSource.manager.save(FoodHistoryEntity, { food: { id: milk.id }, isInStock: false });

    expect((await sync([], first.hash)).snapshot).toBeDefined();
  });

  it("never exposes another household's foods", async () => {
    const stranger = await createUser({
      username: "stranger",
      email: "stranger@example.com",
      password: "Str0ng!Passw0rd",
      householdChoice: "create",
    });

    const result = (await runSync(stranger, {
      ops: [op("swipe", { foodId: milk.id, isInStock: false })],
      sentAt: new Date().toISOString(),
    })) as any;

    expect(result.acks[0]?.status).toBe("rejected");
    expect(result.snapshot?.foods).toEqual([]);
  });
});

describe("refresh tokens on a bad connection", () => {
  const issue = async () => {
    const token = deliverJwtToken(
      { id: user.id, email: `${"long-address".repeat(10)}@example.com`, username: user.username },
      "15d",
      process.env.JWT_REFRESH_SECRET,
    );
    await createRefreshToken(token, user.id);
    return token;
  };

  it("accepts the old token again when the replacement never arrived", async () => {
    const lost = await issue();
    await rotateRefreshToken(lost, "token-replaced");

    await expect(checkRefreshToken(lost)).resolves.toBeDefined();
    const retried = await rotateRefreshToken(lost, "token-replaced");
    await expect(checkRefreshToken(retried.newRefreshToken)).resolves.toBeDefined();
  });

  it("rejects the old token once its replacement has been used", async () => {
    const old = await issue();
    const next = await rotateRefreshToken(old, "token-replaced");
    await rotateRefreshToken(next.newRefreshToken, "token-replaced");

    await expect(checkRefreshToken(old)).rejects.toMatchObject({ status: 401 });
  });

  it("rejects every token after a logout", async () => {
    const old = await issue();
    await rotateRefreshToken(old, "token-replaced");
    await revokeAllRefreshTokenByUserId(user.id, "user-logout");

    await expect(checkRefreshToken(old)).rejects.toMatchObject({ status: 401 });
  });

  it("answers 401 for a garbage token", async () => {
    await expect(checkRefreshToken("garbage")).rejects.toMatchObject({ status: 401 });
  });
});

describe("inventory without maintenance", () => {
  it("adds a food as needed", async () => {
    const result = await sync([op("food.create", { tempId: -5, name: "Oat milk", listId: list.id, needed: true })]);

    const created = await FoodRepository.findOneByOrFail({ id: result.ids["-5"] });
    expect(created.inStockScore).toBe(0);
  });

  it("marks an existing food as needed when it is added again", async () => {
    await FoodRepository.update(milk.id, { inStockScore: 1 });

    const result = await sync([op("food.create", { tempId: -6, name: "milk", listId: list.id, needed: true })]);

    expect(result.ids["-6"]).toBe(milk.id);
    expect(await scoreOf(milk)).toBe(0);
  });

  it("acknowledges operations of removed features without applying them", async () => {
    const retired = [
      op("shop.start", { tempId: -7, foodIds: [milk.id] }),
      op("shop.buy", { shopListId: -7, foodId: milk.id }),
      op("race.answer", { raceId: -1, foodId: milk.id, answer: "out", ms: 900 }),
      op("me.skin", { skin: "roast" }),
      op("specialList.create", { tempId: -8, name: "Trip" }),
    ];

    const result = await sync(retired);

    expect(result.acks.map((ack: { status: string }) => ack.status)).toEqual(retired.map(() => "applied"));
    expect(await historiesOf(milk)).toHaveLength(0);
    expect(await scoreOf(milk)).toBe(0.25);
  });

  it("stores the household's eater profiles, ignoring unknown ones", async () => {
    const result = await sync([op("household.profiles", { profiles: ["meat", "cat", "nonsense", "meat"] })]);

    expect(result.snapshot.household.eaterProfiles).toEqual(["meat", "cat"]);
  });

  it("counts each time a suggestion is declined", async () => {
    await sync([op("suggestion.decline", { name: " Oat Milk " }, minutesAgo(5))]);
    const result = await sync([op("suggestion.decline", { name: "oat milk" }, minutesAgo(1))]);

    expect(result.snapshot.household.declinedSuggestions["oat milk"].count).toBe(2);
  });
});

describe("join codes", () => {
  it("hides the join code until the email is confirmed", async () => {
    const before = await sync([]);
    await AppDataSource.manager.update(UserEntity, user.id, { emailConfirmedAt: new Date() });
    user = await AppDataSource.manager.findOneOrFail(UserEntity, { where: { id: user.id }, relations: ["household"] });
    const after = await sync([]);

    expect(before.snapshot.household.joinCode).toBe("");
    expect(before.snapshot.user.household.joinCode).toBe("");
    expect(after.snapshot.household.joinCode).toBe(user.household.joinCode);
  });
});
