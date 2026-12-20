import SpecialListEntity from "@/entities/SpecialListEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import archiveSpecialList from "./archiveSpecialList";
import countSpecialList from "./countSpecialList";
import endSpecialList from "./endSpecialList";
import findSpecialListFor from "./findSpecialListFor";
import notifySpecialListMembers from "./notifySpecialListMembers";

const closeSpecialList = async (user: UserEntity, specialListId: number, step: string, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { admin: true });
  switch (step) {
    case "end":
      if (specialList.status !== "open") throw UserError(409, "specialLists.closed");
      return endSpecialList(m, specialList, members, at, me.id);
    case "count":
      if (specialList.status !== "counting") throw UserError(409, "specialLists.closed");
      return countSpecialList(m, specialList, members, at, me.id);
    case "archive":
      if (specialList.status !== "settling") throw UserError(409, "specialLists.closed");
      return archiveSpecialList(m, specialList, at, false, me.id);
    case "delete": {
      const others = members.filter((member) => member.id !== me.id && (member.status === "joined" || member.status === "invited"));
      notifySpecialListMembers(m, specialList, others, "specialListActivity", () => ({ kind: "deleted", actor: me.name, specialList: specialList.title, specialListId: specialList.id }));
      await m.softDelete(SpecialListEntity, specialList.id);
      return;
    }
    default:
      throw invalid();
  }
};

export default closeSpecialList;
