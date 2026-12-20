import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import { EntityManager } from "typeorm";

const findSpecialListItem = async (m: EntityManager, specialListId: number, itemId: number) => {
  const item = await m.findOne(SpecialListItemEntity, { where: { id: itemId, specialListId } });
  if (!item || item.status === "removed") throw UserError(404, "specialLists.notFound");
  return item;
};

export default findSpecialListItem;
