import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import addSpecialListEvent from "./addSpecialListEvent";
import addSpecialListInvitee from "./addSpecialListInvitee";
import findSpecialListFor from "./findSpecialListFor";

const inviteSpecialListMember = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { admin: true, status: ["open"] });
  if (!specialList.shared) throw UserError(409, "specialLists.closed");
  const member = await addSpecialListInvitee(m, specialList, members, { member: me, language: user.language }, payload, at);
  await addSpecialListEvent(m, specialList.id, "invited", at, { actorId: me.id, data: { memberIds: [member.id] } });
  return { [String(payload.tempId)]: member.id };
};

export default inviteSpecialListMember;
