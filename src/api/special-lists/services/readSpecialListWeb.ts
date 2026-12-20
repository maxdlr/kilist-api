import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import { EntityManager } from "typeorm";
import findSpecialListByCode, { isInvitedByEmail } from "./findSpecialListByCode";
import specialListMask from "./specialListMask";

const RECENT_EVENTS = 30;

const readSpecialListWeb = async (code: unknown, memberId: number | null, invitedId: number | null, m: EntityManager) => {
  const { specialList, members, freeNames } = await findSpecialListByCode(code, m);
  const me = members.find((member) => member.id === memberId && member.userId === null && member.status === "joined") ?? null;
  if (!me) {
    const invited = members.find((member) => member.id === invitedId && isInvitedByEmail(member));
    const names = invited ? [{ id: invited.id, name: invited.name }] : freeNames;
    return { specialList, members, freeNames: names, invited: Boolean(invited), me: null, items: [], events: [] };
  }
  const mask = specialListMask(specialList, me);
  const items = await m.find(SpecialListItemEntity, { where: { specialListId: specialList.id }, order: { id: "ASC" } });
  const events = await m.find(SpecialListEventEntity, { where: { specialListId: specialList.id }, order: { id: "DESC" }, take: RECENT_EVENTS });
  return { specialList, members, freeNames, invited: false, me, items: items.map(mask.item), events: events.reverse().map(mask.event) };
};

export type SpecialListWebData = Awaited<ReturnType<typeof readSpecialListWeb>>;

export default readSpecialListWeb;
