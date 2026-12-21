import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import FoodHistoryRepository from "@/repositories/FoodHistoryRepository";
import findManager from "@/utils/findManager";
import { EntityManager, FindOptionsWhere } from "typeorm";
import findFoodHistory from "./findFoodHistory";

const removeFoodHistories = async (
  where: FindOptionsWhere<FoodHistoryEntity>,
  manager?: EntityManager,
) => {
  const m = findManager(FoodHistoryRepository, manager);

  const foundFoodHistory = await findFoodHistory(where, m);

  if (!foundFoodHistory) {
    throw ServiceError("Food history not found");
  }

  await m.delete(FoodHistoryEntity, foundFoodHistory.id);
};
export default removeFoodHistories;
