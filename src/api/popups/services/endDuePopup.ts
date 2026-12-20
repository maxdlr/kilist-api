import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import { isOver } from "../helpers";
import endPopup from "./endPopup";

const endDuePopup = async (m: EntityManager, popupId: number, now: Date) => {
  const popup = await m.findOne(PopupEntity, { where: { id: popupId }, lock: { mode: "pessimistic_write" } });
  if (!popup || popup.status !== "open" || !isOver(popup.endsOn, now)) return;
  const members = await m.find(PopupMemberEntity, { where: { popupId }, order: { id: "ASC" } });
  await endPopup(m, popup, members, now);
};

export default endDuePopup;
