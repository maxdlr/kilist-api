import SpecialListEntity, { SpecialListStatus } from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";

export type SpecialListNeed = { admin?: boolean; invited?: boolean; status?: SpecialListStatus[] };

export type SpecialListContext = { specialList: SpecialListEntity; me: SpecialListMemberEntity; members: SpecialListMemberEntity[] };

const findSpecialListFor = async (userId: number, specialListId: number, m: EntityManager, need: SpecialListNeed = {}): Promise<SpecialListContext> => {
  const specialList = await m.findOne(SpecialListEntity, { where: { id: specialListId }, lock: { mode: "pessimistic_write" } });
  if (!specialList) throw UserError(404, "specialLists.notFound");
  const members = await m.find(SpecialListMemberEntity, { where: { specialListId }, order: { id: "ASC" } });
  const me = members.find(
    (member) => member.userId === userId && (member.status === "joined" || (need.invited && member.status === "invited")),
  );
  if (!me) {
    const invited = members.some((member) => member.userId === userId && member.status === "invited");
    throw invited ? UserError(403, "specialLists.notJoined") : UserError(404, "specialLists.notFound");
  }
  if (need.admin && me.role !== "admin") throw UserError(403, "specialLists.notAdmin");
  if (need.status && !need.status.includes(specialList.status)) throw UserError(409, "specialLists.closed");
  return { specialList, me, members };
};

export default findSpecialListFor;
