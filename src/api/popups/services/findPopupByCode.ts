import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import { normaliseCode } from "../helpers";

const findPopupByCode = async (code: unknown, m: EntityManager, lock = false) => {
  const popup = await m.findOne(PopupEntity, {
    where: { code: normaliseCode(code) },
    ...(lock && { lock: { mode: "pessimistic_write" as const } }),
  });
  if (!popup || popup.status === "archived" || !popup.shared) throw UserError(404, "popups.notFound");
  const members = await m.find(PopupMemberEntity, { where: { popupId: popup.id }, order: { id: "ASC" } });
  const freeNames = members
    .filter((member) => member.userId === null && (member.status === "invited" || member.status === "joined"))
    .map((member) => ({ id: member.id, name: member.name }));
  return { popup, members, freeNames };
};

export default findPopupByCode;
