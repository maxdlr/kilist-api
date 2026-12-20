import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";
import returnClaims from "./returnClaims";

const leaveSpecialList = async (user: UserEntity, specialListId: number, handTo: number | null, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m);
  const otherAdmins = members.filter((member) => member.id !== me.id && member.status === "joined" && member.role === "admin");
  if (me.role === "admin" && otherAdmins.length === 0) {
    const heir = members.find((member) => member.id === handTo && member.id !== me.id && member.status === "joined");
    const anyoneElse = members.some((member) => member.id !== me.id && member.status === "joined");
    if (anyoneElse && !heir) throw UserError(409, "specialLists.lastAdmin");
    if (heir) {
      await m.update(SpecialListMemberEntity, heir.id, { role: "admin" });
      await addSpecialListEvent(m, specialList.id, "role", at, { actorId: me.id, targetId: heir.id, data: { role: "admin" } });
    }
  } else if (handTo !== null && !members.some((member) => member.id === handTo)) {
    throw invalid();
  }
  const returned = specialList.status === "open" ? await returnClaims(m, specialList.id, me.id) : 0;
  await m.update(SpecialListMemberEntity, me.id, { status: "left", role: "member" });
  await addSpecialListEvent(m, specialList.id, "left", at, { actorId: me.id, data: { returned } });
};

export default leaveSpecialList;
