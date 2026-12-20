import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { POPUP_LIMITS } from "../catalog";
import { cleanEmail, invalid, isActive, nameTaken, requireText } from "../helpers";
import sendPopupInvite from "./sendPopupInvite";

type Inviter = { member: PopupMemberEntity; language?: string | null };

const addPopupInvitee = async (
  m: EntityManager,
  popup: PopupEntity,
  members: PopupMemberEntity[],
  inviter: Inviter,
  input: { name?: unknown; email?: unknown },
  at: Date,
) => {
  const name = requireText(input.name, POPUP_LIMITS.nameLength);
  const email = cleanEmail(input.email);
  if (members.filter(isActive).length >= POPUP_LIMITS.maxMembers) throw invalid();
  if (nameTaken(members, name)) throw UserError(409, "popups.nameTaken");
  const user = email ? await m.findOne(UserEntity, { where: { email }, select: { id: true } }) : null;
  const linked = user && !members.some((member) => member.userId === user.id && isActive(member)) ? user.id : null;
  const member = await m.save(PopupMemberEntity, {
    popupId: popup.id,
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
  sendPopupInvite(popup, members, inviter.member.name, member, inviter.language);
  return member;
};

export default addPopupInvitee;
