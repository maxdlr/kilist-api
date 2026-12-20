import PopupEntity from "@/entities/PopupEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import notifyPopupMembers from "./notifyPopupMembers";

const remindPopupHolders = async (m: EntityManager, popupId: number, today: string) => {
  const popup = await m.findOne(PopupEntity, { where: { id: popupId }, lock: { mode: "pessimistic_write" } });
  if (!popup || popup.status !== "open" || popup.remindedOn === today) return;
  await m.update(PopupEntity, popup.id, { remindedOn: today });
  if (!popup.settings.remind) return;
  const items = await m.find(PopupItemEntity, { where: { popupId, status: "claimed" } });
  const members = await m.find(PopupMemberEntity, { where: { popupId, status: "joined" } });
  for (const member of members) {
    const names = items.filter((item) => item.holderId === member.id).map((item) => item.name);
    if (names.length === 0) continue;
    notifyPopupMembers(m, popup, [member], "popupReminder", () => ({ items: names.join(", "), popup: popup.title, popupId: popup.id }));
  }
};

export default remindPopupHolders;
