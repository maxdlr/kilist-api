import UnlockEntity from "@/entities/UnlockEntity";
import UnlockRepository from "@/repositories/UnlockRepository";
import findManager from "@/utils/findManager";
import { EntityManager, In } from "typeorm";
import { FEATURES, PREMIUM_ID, PRIZES } from "../catalog";

const findOwnedPrizeIds = async (userId: number, manager?: EntityManager) => {
  const unlocks = await findManager(UnlockRepository, manager).find(UnlockEntity, {
    where: { user: { id: userId }, prizeId: In([...PRIZES.map((prize) => prize.id), ...FEATURES.map((feature) => feature.id), PREMIUM_ID]) },
  });
  return new Set(unlocks.map((unlock) => unlock.prizeId));
};

export default findOwnedPrizeIds;
