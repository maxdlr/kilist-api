import PopupEntity, { PopupStatus } from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";

export type PopupNeed = { admin?: boolean; invited?: boolean; status?: PopupStatus[] };

export type PopupContext = { popup: PopupEntity; me: PopupMemberEntity; members: PopupMemberEntity[] };

const findPopupFor = async (userId: number, popupId: number, m: EntityManager, need: PopupNeed = {}): Promise<PopupContext> => {
  const popup = await m.findOne(PopupEntity, { where: { id: popupId }, lock: { mode: "pessimistic_write" } });
  if (!popup) throw UserError(404, "popups.notFound");
  const members = await m.find(PopupMemberEntity, { where: { popupId }, order: { id: "ASC" } });
  const me = members.find(
    (member) => member.userId === userId && (member.status === "joined" || (need.invited && member.status === "invited")),
  );
  if (!me) {
    const invited = members.some((member) => member.userId === userId && member.status === "invited");
    throw invited ? UserError(403, "popups.notJoined") : UserError(404, "popups.notFound");
  }
  if (need.admin && me.role !== "admin") throw UserError(403, "popups.notAdmin");
  if (need.status && !need.status.includes(popup.status)) throw UserError(409, "popups.closed");
  return { popup, me, members };
};

export default findPopupFor;
