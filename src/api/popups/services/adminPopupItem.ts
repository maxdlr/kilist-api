import PopupItemEntity from "@/entities/PopupItemEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { cents, invalid } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";
import findPopupItem from "./findPopupItem";
import notifyPopupMembers from "./notifyPopupMembers";

const adminPopupItem = async (user: UserEntity, popupId: number, itemId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m, { admin: true, status: ["open", "counting"] });
  const item = await findPopupItem(m, popup.id, itemId);
  const counting = popup.status === "counting";
  const event = (kind: string, data?: Record<string, unknown>, targetId?: number | null) =>
    addPopupEvent(m, popup.id, kind, at, { actorId: me.id, itemId: item.id, targetId, data: { name: item.name, ...data } });
  const holder = members.find((member) => member.id === item.holderId && member.id !== me.id);
  const tellHolder = () =>
    holder && notifyPopupMembers(m, popup, [holder], "popupActivity", () => ({ kind: "corrected", actor: me.name, item: item.name, popup: popup.title, popupId: popup.id }));

  switch (payload.action) {
    case "price": {
      if (item.status !== "bought") throw invalid();
      const price = cents(payload.price);
      await m.update(PopupItemEntity, item.id, { price });
      await event("corrected", { from: item.price, to: price });
      tellHolder();
      return;
    }
    case "holder": {
      const target = members.find((member) => member.id === Number(payload.memberId) && member.status === "joined");
      if (!target || item.status === "pile") throw invalid();
      await m.update(PopupItemEntity, item.id, { holderId: target.id });
      await event("reassigned", { from: item.holderId }, target.id);
      return;
    }
    case "shared": {
      if (item.status !== "bought" || !popup.settings.split) throw invalid();
      const shared = payload.shared === true;
      await m.update(PopupItemEntity, item.id, { shared });
      await event("shared", { shared });
      tellHolder();
      return;
    }
    case "remove":
      await m.update(PopupItemEntity, item.id, { status: "removed" });
      await event("itemRemoved");
      tellHolder();
      return;
    case "drop":
      if (!counting || item.status !== "claimed") throw invalid();
      await m.update(PopupItemEntity, item.id, { status: "dropped" });
      await event("dropped");
      return;
    case "count": {
      if (!counting || item.status !== "claimed") throw invalid();
      const price = item.estimate ?? 0;
      await m.update(PopupItemEntity, item.id, { status: "bought", price, shared: true, boughtAt: at });
      await event("countedAt", { price });
      return;
    }
    default:
      throw invalid();
  }
};

export default adminPopupItem;
