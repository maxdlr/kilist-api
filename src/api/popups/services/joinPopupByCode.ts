import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { POPUP_LIMITS } from "../catalog";
import { invalid, isActive, memberFromToken, nameTaken, requireText } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupByCode, { isInvitedByEmail, isPlaceholder } from "./findPopupByCode";

const joinPopupByCode = async (
  code: unknown,
  body: { memberId?: unknown; name?: unknown; token?: unknown },
  m: EntityManager,
  user: UserEntity | null,
  via: "code" | "web",
) => {
  const { popup, members } = await findPopupByCode(code, m, true);
  const at = new Date();
  const mine = user && members.find((member) => member.userId === user.id && isActive(member));
  if (mine) {
    if (mine.status !== "joined") {
      await m.update(PopupMemberEntity, mine.id, { status: "joined", joinedAt: at });
      await addPopupEvent(m, popup.id, "joined", at, { actorId: mine.id, data: { via } });
    }
    return { popupId: popup.id, memberId: mine.id };
  }

  const invitedId = memberFromToken(body.token);
  const picked = body.memberId !== undefined && body.memberId !== null ? Number(body.memberId) : invitedId;
  if (picked !== null) {
    const member = members.find(
      (entry) => entry.id === picked && (isPlaceholder(entry) || (entry.id === invitedId && isInvitedByEmail(entry))),
    );
    if (!member) throw invalid();
    await m.update(PopupMemberEntity, member.id, { userId: user?.id ?? null, status: "joined", joinedAt: at });
    await addPopupEvent(m, popup.id, "joined", at, { actorId: member.id, data: { via } });
    return { popupId: popup.id, memberId: member.id };
  }

  const name = requireText(body.name, POPUP_LIMITS.nameLength);
  if (nameTaken(members, name)) throw UserError(409, "popups.nameTaken");
  if (members.filter(isActive).length >= POPUP_LIMITS.maxMembers) throw invalid();
  const member = await m.save(PopupMemberEntity, {
    popupId: popup.id,
    userId: user?.id ?? null,
    name,
    email: null,
    role: "member",
    status: "joined",
    joinedAt: at,
    invitedAt: null,
    seenEventId: 0,
  });
  await addPopupEvent(m, popup.id, "joined", at, { actorId: member.id, data: { via, added: true } });
  return { popupId: popup.id, memberId: member.id };
};

export default joinPopupByCode;
