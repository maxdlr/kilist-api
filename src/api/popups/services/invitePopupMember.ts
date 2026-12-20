import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import addPopupEvent from "./addPopupEvent";
import addPopupInvitee from "./addPopupInvitee";
import findPopupFor from "./findPopupFor";

const invitePopupMember = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m, { admin: true, status: ["open"] });
  if (!popup.shared) throw UserError(409, "popups.closed");
  const member = await addPopupInvitee(m, popup, members, { member: me, language: user.language }, payload, at);
  await addPopupEvent(m, popup.id, "invited", at, { actorId: me.id, data: { memberIds: [member.id] } });
  return { [String(payload.tempId)]: member.id };
};

export default invitePopupMember;
