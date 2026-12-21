import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import ListEntity from "@/entities/ListEntity";
import FoodRepository from "@/repositories/FoodRepository";
import findManager from "@/utils/findManager";
import { EntityManager } from "typeorm";
import recentActions from "../actions/recentActions";
import loadFood from "./loadFood";
import { explainScore } from "@/api/foods/scoring";

const readAdminFood = async (id: number, manager?: EntityManager) => {
  const m = findManager(FoodRepository, manager);
  const food = await loadFood(id, m);
  const [histories, answers, lists] = await Promise.all([
    m.find(FoodHistoryEntity, { where: { food: { id } }, relations: { user: true }, order: { createdAt: "DESC" }, take: 10 }),
    m.find(FoodHistoryEntity, { where: { food: { id } }, select: { isInStock: true, createdAt: true } }),
    m.createQueryBuilder(ListEntity, "list").innerJoin("list.foods", "food", "food.id = :id", { id }).getMany(),
  ]);

  return {
    id,
    name: food.name,
    note: food.note ?? "",
    icon: food.icon ?? null,
    inStockScore: food.inStockScore,
    frequencyDays: food.frequencyDays ?? null,
    scoring: explainScore(
      food,
      answers.map((answer) => ({ isInStock: answer.isInStock, at: answer.createdAt ?? new Date() })),
    ),
    createdAt: food.createdAt,
    household: { id: food.household.id, name: food.household.name ?? null },
    history: histories.map((entry) => ({
      user: entry.user?.username ?? null,
      answer: entry.isInStock === null ? "unsure" : entry.isInStock ? "have" : "need",
      at: entry.createdAt,
    })),
    lists: lists.map((list) => ({ id: list.id, title: list.title, isMain: list.isMain })),
    actions: await recentActions("food", id, m),
  };
};

export default readAdminFood;
