import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { invalid, isActive, memberFromToken, nameTaken, requireText } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListByCode, { isInvitedByEmail, isPlaceholder } from "./findSpecialListByCode";

const joinSpecialListByCode = async (
  code: unknown,
  body: { memberId?: unknown; name?: unknown; token?: unknown },
  m: EntityManager,
  user: UserEntity | null,
  via: "code" | "web",
) => {
  const { specialList, members } = await findSpecialListByCode(code, m, true);
  const at = new Date();
  const mine = user && members.find((member) => member.userId === user.id && isActive(member));
  if (mine) {
    if (mine.status !== "joined") {
      await m.update(SpecialListMemberEntity, mine.id, { status: "joined", joinedAt: at });
      await addSpecialListEvent(m, specialList.id, "joined", at, { actorId: mine.id, data: { via } });
    }
    return { specialListId: specialList.id, memberId: mine.id };
  }

  const invitedId = memberFromToken(body.token);
  const picked = body.memberId !== undefined && body.memberId !== null ? Number(body.memberId) : invitedId;
  if (picked !== null) {
    const member = members.find(
      (entry) => entry.id === picked && (isPlaceholder(entry) || (entry.id === invitedId && isInvitedByEmail(entry))),
    );
    if (!member) throw invalid();
    await m.update(SpecialListMemberEntity, member.id, { userId: user?.id ?? null, status: "joined", joinedAt: at });
    await addSpecialListEvent(m, specialList.id, "joined", at, { actorId: member.id, data: { via } });
    return { specialListId: specialList.id, memberId: member.id };
  }

  const name = requireText(body.name, SPECIAL_LIST_LIMITS.nameLength);
  if (nameTaken(members, name)) throw UserError(409, "specialLists.nameTaken");
  if (members.filter(isActive).length >= SPECIAL_LIST_LIMITS.maxMembers) throw invalid();
  const member = await m.save(SpecialListMemberEntity, {
    specialListId: specialList.id,
    userId: user?.id ?? null,
    name,
    email: null,
    role: "member",
    status: "joined",
    joinedAt: at,
    invitedAt: null,
    seenEventId: 0,
  });
  await addSpecialListEvent(m, specialList.id, "joined", at, { actorId: member.id, data: { via, added: true } });
  return { specialListId: specialList.id, memberId: member.id };
};

export default joinSpecialListByCode;
