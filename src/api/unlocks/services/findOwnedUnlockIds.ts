import UnlockEntity from "@/entities/UnlockEntity";
import UnlockRepository from "@/repositories/UnlockRepository";
import findManager from "@/utils/findManager";
import { EntityManager, In } from "typeorm";
import { UNLOCKS } from "../catalog";

const findOwnedUnlockIds = async (userId: number, manager?: EntityManager) => {
  const unlocks = await findManager(UnlockRepository, manager).find(UnlockEntity, {
    where: { user: { id: userId }, prizeId: In(UNLOCKS.map((unlock) => unlock.id)) },
  });
  return unlocks.map((unlock) => unlock.prizeId);
};

export default findOwnedUnlockIds;
