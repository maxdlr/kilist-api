import { AppDataSource } from "@/services/database/datasource";
import { EntityManager } from "typeorm";
import { takeAfterCommit } from "./afterCommit";

const doTransaction = async <T>(
  transaction: (manager: EntityManager) => Promise<T>,
) => {
  let tasks: (() => void)[] = [];
  let result: T;
  try {
    result = await AppDataSource.manager.transaction(async (m) => {
      const value = await transaction(m);
      tasks = takeAfterCommit(m);
      return value;
    });
  } catch (error: any) {
    if (isApiError(error)) {
      throw error;
    }

    throw ApiError(
      500,
      error?.message || "An error occurred during the transaction",
    );
  }
  for (const task of tasks) {
    try {
      task();
    } catch (error) {
      console.error("After-commit task failed", (error as Error)?.message ?? error);
    }
  }
  return result;
};

export default doTransaction;
