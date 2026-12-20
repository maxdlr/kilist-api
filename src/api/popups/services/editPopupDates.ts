import PopupEntity from "@/entities/PopupEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { checkDates } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";

const editPopupDates = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me } = await findPopupFor(user.id, popupId, m, { admin: true, status: ["open"] });
  const { startsOn, endsOn } = checkDates(payload.startsOn, payload.endsOn);
  if (startsOn === popup.startsOn && endsOn === popup.endsOn) return;
  await m.update(PopupEntity, popup.id, { startsOn, endsOn, remindedOn: null });
  await addPopupEvent(m, popup.id, "dates", at, {
    actorId: me.id,
    data: { startsOn, endsOn, fromStartsOn: popup.startsOn, fromEndsOn: popup.endsOn },
  });
};

export default editPopupDates;
