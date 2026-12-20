import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";
import returnClaims from "./returnClaims";

const leavePopup = async (user: UserEntity, popupId: number, handTo: number | null, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m);
  const otherAdmins = members.filter((member) => member.id !== me.id && member.status === "joined" && member.role === "admin");
  if (me.role === "admin" && otherAdmins.length === 0) {
    const heir = members.find((member) => member.id === handTo && member.id !== me.id && member.status === "joined");
    const anyoneElse = members.some((member) => member.id !== me.id && member.status === "joined");
    if (anyoneElse && !heir) throw UserError(409, "popups.lastAdmin");
    if (heir) {
      await m.update(PopupMemberEntity, heir.id, { role: "admin" });
      await addPopupEvent(m, popup.id, "role", at, { actorId: me.id, targetId: heir.id, data: { role: "admin" } });
    }
  } else if (handTo !== null && !members.some((member) => member.id === handTo)) {
    throw invalid();
  }
  const returned = popup.status === "open" ? await returnClaims(m, popup.id, me.id) : 0;
  await m.update(PopupMemberEntity, me.id, { status: "left", role: "member" });
  await addPopupEvent(m, popup.id, "left", at, { actorId: me.id, data: { returned } });
};

export default leavePopup;
