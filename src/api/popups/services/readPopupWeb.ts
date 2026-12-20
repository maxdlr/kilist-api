import PopupEventEntity from "@/entities/PopupEventEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import { EntityManager } from "typeorm";
import findPopupByCode from "./findPopupByCode";

const RECENT_EVENTS = 30;

const readPopupWeb = async (code: unknown, memberId: number | null, m: EntityManager) => {
  const { popup, members, freeNames } = await findPopupByCode(code, m);
  const me = members.find((member) => member.id === memberId && member.userId === null && member.status === "joined") ?? null;
  if (!me) return { popup, members, freeNames, me: null, items: [], events: [] };
  const items = await m.find(PopupItemEntity, { where: { popupId: popup.id }, order: { id: "ASC" } });
  const events = await m.find(PopupEventEntity, { where: { popupId: popup.id }, order: { id: "DESC" }, take: RECENT_EVENTS });
  return { popup, members, freeNames, me, items, events: events.reverse() };
};

export type PopupWebData = Awaited<ReturnType<typeof readPopupWeb>>;

export default readPopupWeb;
