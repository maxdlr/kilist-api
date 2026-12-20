import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { POPUP_LIMITS } from "../catalog";
import { cleanEmail, invalid, nameTaken, requireText } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";
import notifyPopupMembers from "./notifyPopupMembers";
import returnClaims from "./returnClaims";
import findConfirmedUser from "./findConfirmedUser";
import sendPopupInvite from "./sendPopupInvite";

const changePopupMember = async (user: UserEntity, popupId: number, memberId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m, { admin: true });
  if (popup.status === "archived") throw UserError(409, "popups.closed");
  const target = members.find((member) => member.id === memberId);
  if (!target || target.status === "left" || target.status === "removed" || target.status === "declined") throw UserError(404, "popups.notFound");
  const event = (kind: string, data?: Record<string, unknown>) =>
    addPopupEvent(m, popup.id, kind, at, { actorId: me.id, targetId: target.id, data });
  const notify = (kind: string) =>
    notifyPopupMembers(m, popup, [target], "popupActivity", () => ({ kind, actor: me.name, popup: popup.title, popupId: popup.id }));

  switch (payload.action) {
    case "rename": {
      const name = requireText(payload.name, POPUP_LIMITS.nameLength);
      if (nameTaken(members, name, target.id)) throw UserError(409, "popups.nameTaken");
      await event("renamed", { from: target.name, to: name });
      await m.update(PopupMemberEntity, target.id, { name });
      return;
    }
    case "email":
    case "resend": {
      if (target.status !== "invited") throw invalid();
      const email = payload.action === "email" ? cleanEmail(payload.email) : target.email;
      if (!email) throw invalid();
      const found = await findConfirmedUser(m, email);
      const userId = found && !members.some((member) => member.userId === found.id && member.id !== target.id) ? found.id : null;
      Object.assign(target, { email, userId, invitedAt: at });
      await m.update(PopupMemberEntity, target.id, { email, userId, invitedAt: at });
      sendPopupInvite(m, popup, members, me.name, target, user.language);
      await event("resent");
      return;
    }
    case "admin":
    case "member": {
      if (target.status !== "joined" || target.id === me.id) throw invalid();
      await m.update(PopupMemberEntity, target.id, { role: payload.action });
      await event("role", { role: payload.action });
      if (payload.action === "admin") notify("admin");
      return;
    }
    case "remove": {
      if (target.id === me.id) throw invalid();
      const returned = await returnClaims(m, popup.id, target.id);
      await m.update(PopupMemberEntity, target.id, { status: "removed", role: "member" });
      await event("removed", { returned });
      notify("removed");
      return;
    }
    default:
      throw invalid();
  }
};

export default changePopupMember;
