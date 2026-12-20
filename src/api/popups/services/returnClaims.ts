import PopupItemEntity from "@/entities/PopupItemEntity";
import { EntityManager } from "typeorm";

const returnClaims = async (m: EntityManager, popupId: number, memberId: number) => {
  const result = await m.update(PopupItemEntity, { popupId, holderId: memberId, status: "claimed" }, { status: "pile", holderId: null });
  return result.affected ?? 0;
};

export default returnClaims;
