import PopupItemEntity from "@/entities/PopupItemEntity";
import { EntityManager } from "typeorm";

const findPopupItem = async (m: EntityManager, popupId: number, itemId: number) => {
  const item = await m.findOne(PopupItemEntity, { where: { id: itemId, popupId } });
  if (!item || item.status === "removed") throw UserError(404, "popups.notFound");
  return item;
};

export default findPopupItem;
