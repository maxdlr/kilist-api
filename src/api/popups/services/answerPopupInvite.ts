import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";

const answerPopupInvite = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me } = await findPopupFor(user.id, popupId, m, { invited: true });
  if (me.status === "joined") return;
  if (popup.status === "archived") throw UserError(409, "popups.closed");
  if (payload.join === true) {
    await m.update(PopupMemberEntity, me.id, { status: "joined", joinedAt: at });
    await addPopupEvent(m, popup.id, "joined", at, { actorId: me.id, data: { via: payload.via === "code" ? "code" : "home" } });
    return;
  }
  await m.update(PopupMemberEntity, me.id, { userId: null, email: null });
  await addPopupEvent(m, popup.id, "notMe", at, { targetId: me.id });
};

export default answerPopupInvite;
