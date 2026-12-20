import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { cleanEmail, invalid, isActive, nameTaken, requireText } from "../helpers";
import findConfirmedUser from "./findConfirmedUser";
import sendSpecialListInvite from "./sendSpecialListInvite";

type Inviter = { member: SpecialListMemberEntity; language?: string | null };

const addSpecialListInvitee = async (
  m: EntityManager,
  specialList: SpecialListEntity,
  members: SpecialListMemberEntity[],
  inviter: Inviter,
  input: { name?: unknown; email?: unknown },
  at: Date,
) => {
  const name = requireText(input.name, SPECIAL_LIST_LIMITS.nameLength);
  const email = cleanEmail(input.email);
  if (members.filter(isActive).length >= SPECIAL_LIST_LIMITS.maxMembers) throw invalid();
  if (nameTaken(members, name)) throw UserError(409, "specialLists.nameTaken");
  const user = email ? await findConfirmedUser(m, email) : null;
  const linked = user && !members.some((member) => member.userId === user.id && isActive(member)) ? user.id : null;
  const member = await m.save(SpecialListMemberEntity, {
    specialListId: specialList.id,
    userId: linked,
    name,
    email,
    role: "member",
    status: "invited",
    invitedAt: email ? at : null,
    joinedAt: null,
    seenEventId: 0,
  });
  members.push(member);
  sendSpecialListInvite(m, specialList, members, inviter.member.name, member, inviter.language);
  return member;
};

export default addSpecialListInvitee;
