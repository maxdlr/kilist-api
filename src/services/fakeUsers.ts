import findFoodIcon from "@/api/food-bank/findFoodIcon";
import { FOOD_ICON_ALIASES } from "@/api/food-bank/foodIconAliases";
import { addBoughtDates } from "@/api/foods/helpers";
import calculateInStockScore from "@/api/foodHistories/services/calculateInStockScore";
import createHousehold from "@/api/households/services/createHousehold";
import FoodEntity from "@/entities/FoodEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import HouseholdEntity from "@/entities/HouseholdEntity";
import ListEntity from "@/entities/ListEntity";
import UserEntity from "@/entities/UserEntity";
import { faker } from "@faker-js/faker";
import { EntityManager } from "typeorm";

const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const PASSWORD = "Password1!";

const HOUSEHOLDS: { name: string; members: string[] }[] = [
  { name: "Les Pilleurs", members: ["Camille", "Hugo", "Lea"] },
  { name: "Coloc Belleville", members: ["Ines", "Karim", "Zoe", "Theo"] },
  { name: "Maison Durand", members: ["Julie", "Antoine"] },
  { name: "Tom & Ana", members: ["Tom", "Ana"] },
  { name: "Jonas", members: ["Jonas"] },
  { name: "Sarah", members: ["Sarah"] },
  { name: "The Flat", members: ["Oliver", "Grace"] },
  { name: "Chez Manon", members: ["Manon"] },
  { name: "Household", members: ["Lucas"] },
  { name: "Les Bernard", members: ["Paul", "Claire", "Emma"] },
  { name: "Noah", members: ["Noah"] },
];

const NO_ICON = ["Sopalin", "Pesto", "Tofu", "Liquide vaisselle", "Kombucha"];
const ICON_NAMES = Object.values(FOOD_ICON_ALIASES).map((aliases) => aliases[0]!.charAt(0).toUpperCase() + aliases[0]!.slice(1));

const pick = <T>(list: T[]) => list[faker.number.int({ min: 0, max: list.length - 1 })]!;
const chance = (probability: number) => Math.random() < probability;
const between = (start: number, end: number) => new Date(faker.number.int({ min: start, max: Math.max(start, end) }));

const makeFoods = async (m: EntityManager, household: HouseholdEntity, list: ListEntity) => {
  const names = [
    ...faker.helpers.shuffle(ICON_NAMES).slice(0, faker.number.int({ min: 8, max: 24 })),
    ...faker.helpers.shuffle(NO_ICON).slice(0, faker.number.int({ min: 0, max: 2 })),
  ];
  const foods = await m.save(
    FoodEntity,
    names.map((name) => m.create(FoodEntity, { name, icon: findFoodIcon(name) ?? null, inStockScore: 1, household })),
  );
  list.foods = foods;
  await m.save(ListEntity, list);
  return foods;
};

const makeActivity = async (m: EntityManager, user: UserEntity, joined: Date, foods: FoodEntity[]) => {
  if (!chance(0.8) || !foods.length) return 0;

  const lastDay = chance(0.6) ? Date.now() : joined.getTime() + faker.number.int({ min: 1, max: 20 }) * DAY;
  const days = Math.max(1, Math.round((Math.min(lastDay, Date.now()) - joined.getTime()) / DAY));
  const playDays = faker.number.int({ min: 1, max: Math.min(days, 30) });
  const histories: FoodHistoryEntity[] = [];
  for (let day = 0; day < playDays; day++) {
    const at = between(joined.getTime(), Math.min(lastDay, Date.now()));
    for (const food of faker.helpers.shuffle(foods).slice(0, Math.min(10, foods.length))) {
      const answer = Math.random();
      histories.push(
        m.create(FoodHistoryEntity, {
          food,
          user,
          isInStock: answer < 0.1 ? null : answer < 0.55,
          createdAt: new Date(at.getTime() + faker.number.int({ min: 0, max: 5 * MINUTE })),
        }),
      );
    }
  }
  await m.save(FoodHistoryEntity, histories, { chunk: 200 });

  const restocks = chance(0.7) ? faker.number.int({ min: 1, max: 6 }) : 0;
  for (let restock = 0; restock < restocks; restock++) {
    const start = between(joined.getTime() + DAY, Math.min(lastDay, Date.now()));
    const bought = faker.helpers.shuffle(foods).slice(0, faker.number.int({ min: 2, max: Math.min(10, foods.length) }));
    for (const food of bought) {
      food.boughtDates = addBoughtDates(food.boughtDates, [start]);
      await m.update(FoodEntity, food.id, { boughtDates: food.boughtDates });
    }
  }

  return histories.length;
};

export const makeFakeUsers = async (m: EntityManager) => {
  let created = 0;

  for (const home of HOUSEHOLDS) {
    const household = await createHousehold(home.name === "Household" ? undefined : home.name, m);
    const list = await m.findOneOrFail(ListEntity, { where: { household: { id: household.id }, isMain: true } });
    const foods = chance(0.9) ? await makeFoods(m, household, list) : [];

    for (const name of home.members) {
      const joined = between(Date.now() - 60 * DAY, Date.now() - 2 * 60 * 60 * 1000);
      const user = m.create(UserEntity, {
        username: name.toLowerCase(),
        email: `${name.toLowerCase()}@kilist.test`,
        household,
        language: pick([null, null, "fr", "fr", "fr", "en"]),
        deviceLanguage: pick(["fr", "fr", "fr", "en", null]),
        createdAt: joined,
      });
      user.password = PASSWORD;
      await m.save(UserEntity, user);

      await makeActivity(m, user, joined, foods);
      created += 1;
    }

    for (const food of foods) {
      const histories = await m.find(FoodHistoryEntity, { where: { food: { id: food.id } } });
      if (histories.length) await m.update(FoodEntity, food.id, { inStockScore: calculateInStockScore(histories) });
    }
  }

  console.log(`${created} fake users created (password: ${PASSWORD})`);
};
