import SpecialListRepository from "@/repositories/SpecialListRepository";
import doTransaction from "@/utils/doTransaction";
import { LessThan } from "typeorm";
import { REMIND_HOUR_UTC } from "../catalog";
import { dayOf } from "../helpers";
import endDueSpecialList from "./endDueSpecialList";
import remindSpecialListHolders from "./remindSpecialListHolders";

const runSpecialListLoop = async (now = new Date()) => {
  const today = dayOf(now);
  const due = await SpecialListRepository.find({ where: { status: "open", endsOn: LessThan(today) }, select: { id: true } });
  for (const { id } of due) await doTransaction((m) => endDueSpecialList(m, id, now));
  if (now.getUTCHours() < REMIND_HOUR_UTC) return;
  const toRemind = await SpecialListRepository.createQueryBuilder("specialList")
    .select("specialList.id", "id")
    .where("specialList.status = 'open'")
    .andWhere("(specialList.startsOn = :today OR specialList.endsOn = :today)", { today })
    .andWhere("(specialList.remindedOn IS NULL OR specialList.remindedOn <> :today)", { today })
    .getRawMany<{ id: number }>();
  for (const { id } of toRemind) await doTransaction((m) => remindSpecialListHolders(m, Number(id), today));
};

export default runSpecialListLoop;
