import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { cleanEmail, invalid, nameTaken, requireText } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";
import notifySpecialListMembers from "./notifySpecialListMembers";
import returnClaims from "./returnClaims";
import findConfirmedUser from "./findConfirmedUser";
import sendSpecialListInvite from "./sendSpecialListInvite";

const changeSpecialListMember = async (user: UserEntity, specialListId: number, memberId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { admin: true });
  if (specialList.status === "archived") throw UserError(409, "specialLists.closed");
  const target = members.find((member) => member.id === memberId);
  if (!target || target.status === "left" || target.status === "removed" || target.status === "declined") throw UserError(404, "specialLists.notFound");
  const event = (kind: string, data?: Record<string, unknown>) =>
    addSpecialListEvent(m, specialList.id, kind, at, { actorId: me.id, targetId: target.id, data });
  const notify = (kind: string) =>
    notifySpecialListMembers(m, specialList, [target], "specialListActivity", () => ({ kind, actor: me.name, specialList: specialList.title, specialListId: specialList.id }));

  switch (payload.action) {
    case "rename": {
      const name = requireText(payload.name, SPECIAL_LIST_LIMITS.nameLength);
      if (nameTaken(members, name, target.id)) throw UserError(409, "specialLists.nameTaken");
      await event("renamed", { from: target.name, to: name });
      await m.update(SpecialListMemberEntity, target.id, { name });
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
      await m.update(SpecialListMemberEntity, target.id, { email, userId, invitedAt: at });
      sendSpecialListInvite(m, specialList, members, me.name, target, user.language);
      await event("resent");
      return;
    }
    case "admin":
    case "member": {
      if (target.status !== "joined" || target.id === me.id) throw invalid();
      await m.update(SpecialListMemberEntity, target.id, { role: payload.action });
      await event("role", { role: payload.action });
      if (payload.action === "admin") notify("admin");
      return;
    }
    case "remove": {
      if (target.id === me.id) throw invalid();
      const returned = await returnClaims(m, specialList.id, target.id);
      await m.update(SpecialListMemberEntity, target.id, { status: "removed", role: "member" });
      await event("removed", { returned });
      notify("removed");
      return;
    }
    default:
      throw invalid();
  }
};

export default changeSpecialListMember;
