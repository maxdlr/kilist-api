import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { isActive } from "../helpers";
import findPopupByCode from "./findPopupByCode";

const previewPopupCode = async (user: UserEntity, code: unknown, m: EntityManager) => {
  const { popup, members, freeNames } = await findPopupByCode(code, m);
  const mine = members.find((member) => member.userId === user.id && isActive(member));
  return {
    id: popup.id,
    title: popup.title,
    startsOn: popup.startsOn,
    endsOn: popup.endsOn,
    admin: members.find((member) => member.role === "admin" && member.status === "joined")?.name ?? null,
    people: members.filter(isActive).length,
    freeNames,
    memberId: mine?.id ?? null,
  };
};

export default previewPopupCode;
