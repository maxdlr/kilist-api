import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";

const answerSpecialListInvite = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me } = await findSpecialListFor(user.id, specialListId, m, { invited: true });
  if (me.status === "joined") return;
  if (specialList.status === "archived") throw UserError(409, "specialLists.closed");
  if (payload.join === true) {
    await m.update(SpecialListMemberEntity, me.id, { status: "joined", joinedAt: at });
    await addSpecialListEvent(m, specialList.id, "joined", at, { actorId: me.id, data: { via: payload.via === "code" ? "code" : "home" } });
    return;
  }
  await m.update(SpecialListMemberEntity, me.id, { userId: null, email: null });
  await addSpecialListEvent(m, specialList.id, "notMe", at, { targetId: me.id });
};

export default answerSpecialListInvite;
