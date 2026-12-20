import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import findSpecialListFor from "./findSpecialListFor";
import insertSpecialListItem from "./insertSpecialListItem";

const addSpecialListItem = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me } = await findSpecialListFor(user.id, specialListId, m, { status: ["open"] });
  if (!specialList.settings.canAdd && me.role !== "admin") throw UserError(403, "specialLists.notAdmin");
  const item = await insertSpecialListItem(m, specialList, me, payload, at);
  return { [String(payload.tempId)]: item.id };
};

export default addSpecialListItem;
