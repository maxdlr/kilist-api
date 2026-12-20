import PopupRepository from "@/repositories/PopupRepository";
import doTransaction from "@/utils/doTransaction";
import { LessThan } from "typeorm";
import { REMIND_HOUR_UTC } from "../catalog";
import { dayOf } from "../helpers";
import endDuePopup from "./endDuePopup";
import remindPopupHolders from "./remindPopupHolders";

const runPopupLoop = async (now = new Date()) => {
  const today = dayOf(now);
  const due = await PopupRepository.find({ where: { status: "open", endsOn: LessThan(today) }, select: { id: true } });
  for (const { id } of due) await doTransaction((m) => endDuePopup(m, id, now));
  if (now.getUTCHours() < REMIND_HOUR_UTC) return;
  const toRemind = await PopupRepository.createQueryBuilder("popup")
    .select("popup.id", "id")
    .where("popup.status = 'open'")
    .andWhere("(popup.startsOn = :today OR popup.endsOn = :today)", { today })
    .andWhere("(popup.remindedOn IS NULL OR popup.remindedOn <> :today)", { today })
    .getRawMany<{ id: number }>();
  for (const { id } of toRemind) await doTransaction((m) => remindPopupHolders(m, Number(id), today));
};

export default runPopupLoop;
