import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import findPopupFor from "./findPopupFor";
import insertPopupItem from "./insertPopupItem";

const addPopupItem = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me } = await findPopupFor(user.id, popupId, m, { status: ["open"] });
  if (!popup.settings.canAdd && me.role !== "admin") throw UserError(403, "popups.notAdmin");
  const item = await insertPopupItem(m, popup, me, payload, at);
  return { [String(payload.tempId)]: item.id };
};

export default addPopupItem;
