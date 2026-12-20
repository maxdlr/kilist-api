import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import findSpecialListFor from "./findSpecialListFor";

const markSpecialListSeen = async (user: UserEntity, specialListId: number, eventId: unknown, m: EntityManager) => {
  const { me } = await findSpecialListFor(user.id, specialListId, m, { invited: true });
  const seen = Number(eventId);
  if (Number.isInteger(seen) && seen > me.seenEventId) await m.update(SpecialListMemberEntity, me.id, { seenEventId: seen });
};

export default markSpecialListSeen;
