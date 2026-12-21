import resetFoodHistories from "@/api/foodHistories/services/resetFoodHistories";
import FoodEntity from "@/entities/FoodEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import { EntityManager, IsNull, LessThan, Not } from "typeorm";
import { addBoughtDates } from "../helpers";

/** Without shop sessions, a food answered "in stock" after an "out of stock" answer is taken as bought then. */
const recordRestock = async (food: FoodEntity, at: Date, m: EntityManager): Promise<boolean> => {
  const previous = await m.findOne(FoodHistoryEntity, {
    where: { food: { id: food.id }, isInStock: Not(IsNull()), createdAt: LessThan(at) },
    order: { createdAt: "DESC", id: "DESC" },
  });
  if (previous?.isInStock !== false) return false;

  await resetFoodHistories(food.id, m, at);
  await m.update(FoodEntity, food.id, {
    boughtDates: addBoughtDates(food.boughtDates, [at]),
    ...((!food.lastBoughtAt || at > food.lastBoughtAt) && { lastBoughtAt: at }),
  });
  return true;
};

export default recordRestock;
