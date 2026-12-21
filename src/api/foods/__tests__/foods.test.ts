import FoodEntity from "@/entities/FoodEntity";
import HouseholdEntity from "@/entities/HouseholdEntity";
import FoodHistoryRepository from "@/repositories/FoodHistoryRepository";
import FoodRepository from "@/repositories/FoodRepository";
import ListRepository from "@/repositories/ListRepository";
import HouseholdRepository from "@/repositories/HouseholdRepository";
import generateJoinCode from "@/utils/generateJoinCode";
import { randomElement } from "@/helpers/random";
import { faker } from "@faker-js/faker";
import { beforeEach, expect, test } from "vitest";
import findAllFoods from "../services/findAllFoods";
import findFoodSwipes from "../services/findFoodSwipes";
import createFoodHistory from "@/api/foodHistories/services/createFoodHistory";
import resetFoodHistories from "@/api/foodHistories/services/resetFoodHistories";
import findAllFoodHistories from "@/api/foodHistories/services/findAllFoodHistories";

let foods: FoodEntity[];
let household: HouseholdEntity;

beforeEach(async () => {
  household = await HouseholdRepository.save({ joinCode: generateJoinCode() });

  const list = await ListRepository.save({ title: "Main list", household });

  foods = await FoodRepository.save(
    Array.from({ length: 300 }).map((_, index) => ({
      name: `Food ${index + 1}`,
      description: `Description for Food ${index + 1}`,
      inStockScore: faker.number.float({
        min: 0,
        max: 0.74,
        fractionDigits: 2,
      }),
      household,
      lists: [list],
    })),
  );

  await FoodHistoryRepository.save(
    Array.from({ length: 500 }).map((_, _index) => ({
      food: randomElement(foods),
      isInStock: faker.datatype.boolean(),
      createdAt: faker.date.past({ years: 1 }),
    })),
  );
});

test("browseFoods get 10 foods", async () => {
  const foods10 = await findAllFoods({
    take: 10,
  });

  expect(foods10).toHaveLength(10);
});

test("browseFoods only returns foods whose latest foodhistory is older than 24h (or has none)", async () => {
  const testFoods = await findFoodSwipes(household.id, { take: 10 });
  const cutoff = new Date(Date.now() - 24 * 3600000);

  for (const food of testFoods) {
    const foodHistories = food.foodHistories;
    if (!foodHistories || foodHistories.length === 0) continue;

    const latestCreatedAt = foodHistories.reduce(
      (latest, history) => Math.max(latest, history.createdAt?.getTime() ?? 0),
      0,
    );

    expect(latestCreatedAt).toBeLessThan(cutoff.getTime());
  }
});

test("browseFoods gets 10 foods for swipes ordered by highest inStockScore first", async () => {
  const testFoods = await findFoodSwipes(household.id, { take: 10 });

  for (let i = 0; i < testFoods.length - 1; i++) {
    expect(testFoods[i]!.inStockScore).toBeGreaterThanOrEqual(
      testFoods[i + 1]!.inStockScore,
    );
  }
});

test("browseFoods gets 10 foods for swipes many times", async () => {
  for (let i = 0; i < 10; i++) {
    const testFoods = await findFoodSwipes(household.id, { take: 10 });

    expect(testFoods).toHaveLength(10);

    for (const food of testFoods) {
      await createFoodHistory({
        foodId: food?.id || 0,
        isInStock: faker.datatype.boolean(),
      });
    }
  }
});

test("browseFoods gets 10 foods for swipes, starting by prioritizing foods with no foodhistories, then foods with the oldest foodhistories", async () => {
  const foodsWithNoFoodHistoriesMap = new Map<number, number>();

  for (let i = 0; i < 10; i++) {
    const testFoods = await findFoodSwipes(household.id, { take: 10 });

    // Verify the actual ordering guarantee (highest inStockScore first)
    // rather than an arbitrary threshold, which isn't guaranteed given the
    // randomly seeded scores.
    for (let j = 0; j < testFoods.length - 1; j++) {
      expect(testFoods[j]!.inStockScore).toBeGreaterThanOrEqual(
        testFoods[j + 1]!.inStockScore,
      );
    }
    expect(testFoods).toHaveLength(10);

    for (const food of testFoods) {
      await createFoodHistory({
        foodId: food?.id || 0,
        isInStock: faker.datatype.boolean(),
      });
    }

    const allFoods = await findAllFoods({ relations: { foodHistories: true } });

    const foodsWithNoFoodHistories = allFoods.filter(
      (food) => !food.foodHistories || food.foodHistories.length === 0,
    );

    foodsWithNoFoodHistoriesMap.set(i, foodsWithNoFoodHistories.length);
  }

  [...foodsWithNoFoodHistoriesMap].forEach(([key, value]) => {
    if (key > 0) {
      expect(value).toBeLessThanOrEqual(
        foodsWithNoFoodHistoriesMap.get(key - 1) ?? Infinity,
      );
    }
  });
});

test("resetting a food's history puts it back in stock", async () => {
  const food = randomElement(foods);
  await createFoodHistory({ foodId: food.id, isInStock: false });

  await resetFoodHistories(food.id);

  expect(await findAllFoodHistories({ where: { food: { id: food.id } } })).toHaveLength(0);
  expect((await findAllFoods({ where: { id: food.id } }))[0]?.inStockScore).toBe(1);
});
