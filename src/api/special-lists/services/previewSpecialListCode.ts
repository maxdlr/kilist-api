import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { isActive } from "../helpers";
import findSpecialListByCode from "./findSpecialListByCode";

const previewSpecialListCode = async (user: UserEntity, code: unknown, m: EntityManager) => {
  const { specialList, members, freeNames } = await findSpecialListByCode(code, m);
  const mine = members.find((member) => member.userId === user.id && isActive(member));
  return {
    id: specialList.id,
    title: specialList.title,
    startsOn: specialList.startsOn,
    endsOn: specialList.endsOn,
    admin: members.find((member) => member.role === "admin" && member.status === "joined")?.name ?? null,
    people: members.filter(isActive).length,
    freeNames,
    memberId: mine?.id ?? null,
  };
};

export default previewSpecialListCode;
