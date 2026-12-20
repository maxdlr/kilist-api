import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { cents, invalid } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";
import findSpecialListItem from "./findSpecialListItem";
import notifySpecialListMembers from "./notifySpecialListMembers";

const adminSpecialListItem = async (user: UserEntity, specialListId: number, itemId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { admin: true, status: ["open", "counting"] });
  const item = await findSpecialListItem(m, specialList.id, itemId);
  const counting = specialList.status === "counting";
  const event = (kind: string, data?: Record<string, unknown>, targetId?: number | null) =>
    addSpecialListEvent(m, specialList.id, kind, at, { actorId: me.id, itemId: item.id, targetId, data: { name: item.name, ...data } });
  const holder = members.find((member) => member.id === item.holderId && member.id !== me.id);
  const tellHolder = () =>
    holder && notifySpecialListMembers(m, specialList, [holder], "specialListActivity", () => ({ kind: "corrected", actor: me.name, item: item.name, specialList: specialList.title, specialListId: specialList.id }));

  switch (payload.action) {
    case "price": {
      if (item.status !== "bought") throw invalid();
      const price = cents(payload.price);
      await m.update(SpecialListItemEntity, item.id, { price });
      await event("corrected", { from: item.price, to: price });
      tellHolder();
      return;
    }
    case "holder": {
      const target = members.find((member) => member.id === Number(payload.memberId) && member.status === "joined");
      if (!target || item.status === "pile") throw invalid();
      await m.update(SpecialListItemEntity, item.id, { holderId: target.id });
      await event("reassigned", { from: item.holderId }, target.id);
      return;
    }
    case "shared": {
      if (item.status !== "bought" || !specialList.settings.split) throw invalid();
      const shared = payload.shared === true;
      await m.update(SpecialListItemEntity, item.id, { shared });
      await event("shared", { shared });
      tellHolder();
      return;
    }
    case "remove":
      await m.update(SpecialListItemEntity, item.id, { status: "removed" });
      await event("itemRemoved");
      tellHolder();
      return;
    case "drop":
      if (!counting || item.status !== "claimed") throw invalid();
      await m.update(SpecialListItemEntity, item.id, { status: "dropped" });
      await event("dropped");
      return;
    case "count": {
      if (!counting || item.status !== "claimed") throw invalid();
      const price = item.estimate ?? 0;
      await m.update(SpecialListItemEntity, item.id, { status: "bought", price, shared: true, boughtAt: at });
      await event("countedAt", { price });
      return;
    }
    default:
      throw invalid();
  }
};

export default adminSpecialListItem;
