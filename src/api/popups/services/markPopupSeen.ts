import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import findPopupFor from "./findPopupFor";

const markPopupSeen = async (user: UserEntity, popupId: number, eventId: unknown, m: EntityManager) => {
  const { me } = await findPopupFor(user.id, popupId, m, { invited: true });
  const seen = Number(eventId);
  if (Number.isInteger(seen) && seen > me.seenEventId) await m.update(PopupMemberEntity, me.id, { seenEventId: seen });
};

export default markPopupSeen;
