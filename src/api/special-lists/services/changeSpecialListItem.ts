import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { cents, cleanText, invalid } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";
import findSpecialListItem from "./findSpecialListItem";
import notifySpecialListMembers from "./notifySpecialListMembers";

const changeSpecialListItem = async (user: UserEntity, specialListId: number, itemId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { status: ["open"] });
  const item = await findSpecialListItem(m, specialList.id, itemId);
  const mine = item.holderId === me.id;
  const admin = me.role === "admin";
  const event = (kind: string, data?: Record<string, unknown>, targetId?: number | null) =>
    addSpecialListEvent(m, specialList.id, kind, at, { actorId: me.id, itemId: item.id, targetId, data: { name: item.name, ...data } });
  const others = members.filter((member) => member.status === "joined" && member.id !== me.id);

  switch (payload.action) {
    case "take":
      if (item.status !== "pile") throw UserError(409, "specialLists.itemTaken");
      await m.update(SpecialListItemEntity, item.id, { status: "claimed", holderId: me.id });
      await event("took");
      return;
    case "takeFrom": {
      if (item.status !== "claimed" || mine) throw invalid();
      const previous = members.find((member) => member.id === item.holderId);
      await m.update(SpecialListItemEntity, item.id, { holderId: me.id });
      await event("tookFrom", undefined, item.holderId);
      if (previous) {
        notifySpecialListMembers(m, specialList, [previous], "specialListActivity", () => ({ kind: "takenFrom", actor: me.name, item: item.name, specialList: specialList.title, specialListId: specialList.id }));
      }
      return;
    }
    case "giveBack": {
      if (item.status !== "claimed" || (!mine && !admin)) throw invalid();
      await m.update(SpecialListItemEntity, item.id, { status: "pile", holderId: null });
      await event("gaveBack", { reason: cleanText(payload.reason, SPECIAL_LIST_LIMITS.reasonLength) });
      notifySpecialListMembers(m, specialList, others, "specialListActivity", () => ({ kind: "backUp", item: item.name, specialList: specialList.title, specialListId: specialList.id }));
      return;
    }
    case "buy": {
      if (item.status === "claimed" ? !mine && !admin : item.status !== "pile") throw invalid();
      const price = cents(payload.price);
      const shared = specialList.settings.split && payload.shared !== false;
      await m.update(SpecialListItemEntity, item.id, { status: "bought", holderId: mine || item.status === "pile" ? me.id : item.holderId, price, shared, boughtAt: at });
      await event("bought", { price, shared });
      return;
    }
    case "home":
      if (item.status === "claimed" ? !mine : item.status !== "pile") throw invalid();
      await m.update(SpecialListItemEntity, item.id, { status: "home", holderId: me.id, price: null });
      await event("fromHome");
      return;
    case "note": {
      const note = cleanText(payload.note, SPECIAL_LIST_LIMITS.noteLength);
      await m.update(SpecialListItemEntity, item.id, { note });
      await event("noted", { note });
      return;
    }
    default:
      throw invalid();
  }
};

export default changeSpecialListItem;
