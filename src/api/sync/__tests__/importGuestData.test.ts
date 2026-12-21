import createUser from "@/api/users/services/createUser";
import findUser from "@/api/users/services/findUser";
import getSwipeGame from "@/api/swipe-list/services/getSwipeGame";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import ListEntity from "@/entities/ListEntity";
import UserEntity from "@/entities/UserEntity";
import FoodRepository from "@/repositories/FoodRepository";
import ListRepository from "@/repositories/ListRepository";
import { AppDataSource } from "@/services/database/datasource";
import doTransaction from "@/utils/doTransaction";
import { beforeEach, describe, expect, it } from "vitest";
import importGuestData, { GuestData } from "../services/importGuestData";

let user: UserEntity;
let list: ListEntity;

const ago = (days: number) => new Date(Date.now() - days * 24 * 3600000).toISOString();

const guestData = (overrides: Partial<GuestData> = {}): GuestData => ({
  importId: "guest-1",
  sentAt: new Date().toISOString(),
  tzOffset: 0,
  foods: [
    {
      id: -2,
      name: "Butter",
      icon: "cheese",
      inStockScore: 0.5,
      onList: true,
      histories: [
        { isInStock: true, at: ago(100) },
        { isInStock: false, at: ago(50) },
      ],
    },
    { id: -3, name: "Cheese", inStockScore: 0.5, onList: true, lastBoughtAt: ago(10) },
    { id: -4, name: "Jam", inStockScore: 0.5, onList: true },
    { id: -5, name: "Removed", inStockScore: 1, onList: false },
  ],
  playedAt: [ago(300), ago(200), ago(1)],
  runs: [{ buyLog: [{ foodId: -3, at: ago(20) }] }],
  language: "fr",
  ...overrides,
});

const run = (data: GuestData, options?: { withPreferences?: boolean }, target = user) =>
  doTransaction((m) => importGuestData(target, data, m, options));

const foodNamed = (name: string) =>
  FoodRepository.findOneOrFail({ where: { name, household: { id: user.household.id } } });

beforeEach(async () => {
  user = await createUser({
    username: "guesty",
    email: "guesty@example.com",
    password: "Str0ng!Passw0rd",
    householdChoice: "create",
  });
  list = await ListRepository.findOneByOrFail({ household: { id: user.household.id }, isMain: true });
});

describe("importing a guest's phone", () => {
  it("keeps foods, scores, icons and original dates", async () => {
    await run(guestData());

    const butter = await foodNamed("Butter");
    expect(butter.inStockScore).toBe(0.5);
    expect(butter.icon).toBe("cheese");
    const histories = await AppDataSource.manager.find(FoodHistoryEntity, {
      where: { food: { id: butter.id } },
      order: { createdAt: "ASC" },
    });
    expect(histories.map((entry) => entry.isInStock)).toEqual([true, false]);
    expect(Math.abs(histories[0]!.createdAt!.getTime() - Date.parse(ago(100)))).toBeLessThan(5000);
  });

  it("keeps a removed food off the list", async () => {
    await run(guestData());

    const after = await ListRepository.findOneOrFail({ where: { id: list.id }, relations: { foods: true } });
    expect(after.foods.map((food) => food.name).sort()).toEqual(["Butter", "Cheese", "Jam"]);
    expect(await foodNamed("Removed")).toBeTruthy();
  });

  it("keeps days played and the level", async () => {
    await run(guestData());

    const game = await getSwipeGame(user.id, user.household.id, 0);
    expect(game.level).toBe(4);
    expect(game.playedToday).toBe(false);
  });

  it("keeps purchase dates, including those of older builds' shop runs", async () => {
    await run(guestData());

    const cheese = await foodNamed("Cheese");
    const daysAgo = cheese.boughtDates!.map((date) => Math.round((Date.now() - Date.parse(date)) / (24 * 3600000)));
    expect(daysAgo).toEqual([20, 10]);
  });

  it("only applies preferences at signup", async () => {
    await run(guestData());
    expect((await findUser({ id: user.id })).language).toBeNull();

    await run(guestData({ importId: "guest-2", foods: [] }), { withPreferences: true });
    expect((await findUser({ id: user.id })).language).toBe("fr");
  });

  it("can be retried safely after a lost response", async () => {
    expect(await run(guestData())).toBe(true);
    expect(await run(guestData())).toBe(false);

    expect(await FoodRepository.countBy({ household: { id: user.household.id } })).toBe(4);
  });

  it("rolls everything back when any part fails", async () => {
    await expect(
      run(guestData({ runs: "broken" as unknown as GuestData["runs"] })),
    ).rejects.toMatchObject({ status: 400 });

    expect(await FoodRepository.countBy({ household: { id: user.household.id } })).toBe(0);
  });
});

describe("merging into an existing household", () => {
  beforeEach(async () => {
    await FoodRepository.save({
      name: "butter",
      inStockScore: 0.75,
      household: user.household,
      lists: [list],
      lastBoughtAt: new Date(Date.parse(ago(60))),
    });
  });

  it("merges same-name foods instead of duplicating them", async () => {
    await run(guestData());

    expect(await FoodRepository.countBy({ household: { id: user.household.id } })).toBe(4);
  });

  it("ignores guest answers older than the household's last purchase", async () => {
    await run(guestData());

    const butter = await FoodRepository.findOneOrFail({
      where: { name: "butter", household: { id: user.household.id } },
    });
    const histories = await AppDataSource.manager.find(FoodHistoryEntity, {
      where: { food: { id: butter.id } },
    });
    expect(histories.map((entry) => entry.isInStock)).toEqual([false]);
    expect(butter.inStockScore).toBe(0);
  });

  it("counts one round per day across the household", async () => {
    await run(guestData({ playedAt: [ago(1), ago(1)] }));

    expect((await getSwipeGame(user.id, user.household.id, 0)).level).toBe(2);
  });

  it("never touches another household", async () => {
    const stranger = await createUser({
      username: "stranger",
      email: "stranger@example.com",
      password: "Str0ng!Passw0rd",
      householdChoice: "create",
    });

    await run(guestData(), undefined, stranger);

    expect(await FoodRepository.countBy({ household: { id: user.household.id } })).toBe(1);
    expect(await FoodRepository.countBy({ household: { id: stranger.household.id } })).toBe(4);
  });
});
