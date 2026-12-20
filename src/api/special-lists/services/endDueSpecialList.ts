import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import { isOver } from "../helpers";
import endSpecialList from "./endSpecialList";

const endDueSpecialList = async (m: EntityManager, specialListId: number, now: Date) => {
  const specialList = await m.findOne(SpecialListEntity, { where: { id: specialListId }, lock: { mode: "pessimistic_write" } });
  if (!specialList || specialList.status !== "open" || !isOver(specialList.endsOn, now)) return;
  const members = await m.find(SpecialListMemberEntity, { where: { specialListId }, order: { id: "ASC" } });
  await endSpecialList(m, specialList, members, now);
};

export default endDueSpecialList;
