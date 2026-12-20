import SpecialListEntity from "@/entities/SpecialListEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { checkDates } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";

const editSpecialListDates = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me } = await findSpecialListFor(user.id, specialListId, m, { admin: true, status: ["open"] });
  const { startsOn, endsOn } = checkDates(payload.startsOn, payload.endsOn);
  if (startsOn === specialList.startsOn && endsOn === specialList.endsOn) return;
  await m.update(SpecialListEntity, specialList.id, { startsOn, endsOn, remindedOn: null });
  await addSpecialListEvent(m, specialList.id, "dates", at, {
    actorId: me.id,
    data: { startsOn, endsOn, fromStartsOn: specialList.startsOn, fromEndsOn: specialList.endsOn },
  });
};

export default editSpecialListDates;
