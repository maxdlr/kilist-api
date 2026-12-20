import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import { normaliseCode } from "../helpers";

/** Anyone holding the code may take a placeholder name. Members invited by email only through their own signed link, and a claimed name never again. */
export const isPlaceholder = (member: SpecialListMemberEntity) => member.userId === null && member.email === null && member.status === "invited";

export const isInvitedByEmail = (member: SpecialListMemberEntity) => member.userId === null && member.email !== null && member.status === "invited";

const findSpecialListByCode = async (code: unknown, m: EntityManager, lock = false) => {
  const specialList = await m.findOne(SpecialListEntity, {
    where: { code: normaliseCode(code) },
    ...(lock && { lock: { mode: "pessimistic_write" as const } }),
  });
  if (!specialList || specialList.status === "archived" || !specialList.shared) throw UserError(404, "specialLists.notFound");
  const members = await m.find(SpecialListMemberEntity, { where: { specialListId: specialList.id }, order: { id: "ASC" } });
  const freeNames = members.filter(isPlaceholder).map((member) => ({ id: member.id, name: member.name }));
  return { specialList, members, freeNames };
};

export default findSpecialListByCode;
