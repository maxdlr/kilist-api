import PopupEventEntity from "@/entities/PopupEventEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import { EntityManager } from "typeorm";
import findPopupByCode, { isInvitedByEmail } from "./findPopupByCode";
import popupMask from "./popupMask";

const RECENT_EVENTS = 30;

const readPopupWeb = async (code: unknown, memberId: number | null, invitedId: number | null, m: EntityManager) => {
  const { popup, members, freeNames } = await findPopupByCode(code, m);
  const me = members.find((member) => member.id === memberId && member.userId === null && member.status === "joined") ?? null;
  if (!me) {
    const invited = members.find((member) => member.id === invitedId && isInvitedByEmail(member));
    const names = invited ? [{ id: invited.id, name: invited.name }] : freeNames;
    return { popup, members, freeNames: names, invited: Boolean(invited), me: null, items: [], events: [] };
  }
  const mask = popupMask(popup, me);
  const items = await m.find(PopupItemEntity, { where: { popupId: popup.id }, order: { id: "ASC" } });
  const events = await m.find(PopupEventEntity, { where: { popupId: popup.id }, order: { id: "DESC" }, take: RECENT_EVENTS });
  return { popup, members, freeNames, invited: false, me, items: items.map(mask.item), events: events.reverse().map(mask.event) };
};

export type PopupWebData = Awaited<ReturnType<typeof readPopupWeb>>;

export default readPopupWeb;
