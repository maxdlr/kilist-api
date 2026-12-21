import doTransaction from "@/utils/doTransaction";
import { Request, Response } from "express";
import { EntityManager } from "typeorm";
import applySwipe from "../services/applySwipe";

const editFoods = async ({ body, params, user }: Request, res: Response) => {
  const foodId = Number(params.id);

  if (!Number.isInteger(foodId)) {
    throw ApiError("A food id is required");
  }

  await doTransaction((m: EntityManager) =>
    applySwipe(
      { userId: user!.id, householdId: user!.household.id, foodId, isInStock: body?.isInStock, at: new Date() },
      m,
    ),
  );

  return res.status(200).json({});
};

export default editFoods;
