import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import { normaliseCode } from "../helpers";

/** Anyone holding the code may take a placeholder name. Members invited by email only through their own signed link, and a claimed name never again. */
export const isPlaceholder = (member: PopupMemberEntity) => member.userId === null && member.email === null && member.status === "invited";

export const isInvitedByEmail = (member: PopupMemberEntity) => member.userId === null && member.email !== null && member.status === "invited";

const findPopupByCode = async (code: unknown, m: EntityManager, lock = false) => {
  const popup = await m.findOne(PopupEntity, {
    where: { code: normaliseCode(code) },
    ...(lock && { lock: { mode: "pessimistic_write" as const } }),
  });
  if (!popup || popup.status === "archived" || !popup.shared) throw UserError(404, "popups.notFound");
  const members = await m.find(PopupMemberEntity, { where: { popupId: popup.id }, order: { id: "ASC" } });
  const freeNames = members.filter(isPlaceholder).map((member) => ({ id: member.id, name: member.name }));
  return { popup, members, freeNames };
};

export default findPopupByCode;
