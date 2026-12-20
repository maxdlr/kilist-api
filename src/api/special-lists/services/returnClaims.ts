import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import { EntityManager } from "typeorm";

const returnClaims = async (m: EntityManager, specialListId: number, memberId: number) => {
  const result = await m.update(SpecialListItemEntity, { specialListId, holderId: memberId, status: "claimed" }, { status: "pile", holderId: null });
  return result.affected ?? 0;
};

export default returnClaims;
