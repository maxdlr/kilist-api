import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import notifySpecialListMembers from "./notifySpecialListMembers";

const remindSpecialListHolders = async (m: EntityManager, specialListId: number, today: string) => {
  const specialList = await m.findOne(SpecialListEntity, { where: { id: specialListId }, lock: { mode: "pessimistic_write" } });
  if (!specialList || specialList.status !== "open" || specialList.remindedOn === today) return;
  await m.update(SpecialListEntity, specialList.id, { remindedOn: today });
  if (!specialList.settings.remind) return;
  const items = await m.find(SpecialListItemEntity, { where: { specialListId, status: "claimed" } });
  const members = await m.find(SpecialListMemberEntity, { where: { specialListId, status: "joined" } });
  for (const member of members) {
    const names = items.filter((item) => item.holderId === member.id).map((item) => item.name);
    if (names.length === 0) continue;
    notifySpecialListMembers(m, specialList, [member], "specialListReminder", () => ({ items: names.join(", "), specialList: specialList.title, specialListId: specialList.id }));
  }
};

export default remindSpecialListHolders;
