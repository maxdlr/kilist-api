import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import SpecialListPaymentEntity from "@/entities/SpecialListPaymentEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager, In, IsNull } from "typeorm";
import { SNAPSHOT_DAYS } from "../catalog";
import { isOver } from "../helpers";
import endDueSpecialList from "./endDueSpecialList";
import specialListMask from "./specialListMask";

const bySpecialList = <T extends { specialListId: number }>(rows: T[]) => {
  const map = new Map<number, T[]>();
  for (const row of rows) map.set(row.specialListId, [...(map.get(row.specialListId) ?? []), row]);
  return map;
};

const DAY_MS = 86400000;

const lastActivity = async (m: EntityManager, ids: number[]) => {
  const rows = await m
    .createQueryBuilder(SpecialListEventEntity, "event")
    .select("event.specialListId", "specialListId")
    .addSelect("MAX(event.at)", "at")
    .where("event.specialListId IN (:...ids)", { ids })
    .groupBy("event.specialListId")
    .getRawMany<{ specialListId: number | string; at: Date | string }>();
  return new Map(rows.map((row) => [Number(row.specialListId), new Date(row.at)]));
};

const isStale = (specialList: SpecialListEntity, last: Date | undefined, now: Date) =>
  (specialList.archivedAt !== null && now.getTime() - new Date(specialList.archivedAt).getTime() > SNAPSHOT_DAYS.afterArchive * DAY_MS) ||
  now.getTime() - (last ?? specialList.createdAt ?? now).getTime() > SNAPSHOT_DAYS.idle * DAY_MS;

const buildSpecialListViews = async (user: UserEntity, m: EntityManager) => {
  if (user.email && user.emailConfirmedAt) {
    await m.update(SpecialListMemberEntity, { email: user.email.toLowerCase(), userId: IsNull(), status: "invited" }, { userId: user.id });
  }
  const mine = await m.find(SpecialListMemberEntity, { where: { userId: user.id, status: In(["invited", "joined"]) } });
  const ids = [...new Set(mine.map((member) => member.specialListId))];
  if (ids.length === 0) return { specialLists: [], kept: [] };

  const now = new Date();
  let specialLists = await m.find(SpecialListEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  const due = specialLists.filter((specialList) => specialList.status === "open" && isOver(specialList.endsOn, now));
  if (due.length) {
    for (const specialList of due) await endDueSpecialList(m, specialList.id, now);
    specialLists = await m.find(SpecialListEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  }

  const last = await lastActivity(m, specialLists.map((specialList) => specialList.id));
  const kept = specialLists.filter((specialList) => isStale(specialList, last.get(specialList.id), now)).map((specialList) => specialList.id);
  specialLists = specialLists.filter((specialList) => !kept.includes(specialList.id));
  const shown = specialLists.map((specialList) => specialList.id);
  if (shown.length === 0) return { specialLists: [], kept };
  const members = bySpecialList(await m.find(SpecialListMemberEntity, { where: { specialListId: In(shown) }, order: { id: "ASC" } }));
  const items = bySpecialList(await m.find(SpecialListItemEntity, { where: { specialListId: In(shown) }, order: { id: "ASC" } }));
  const events = bySpecialList(await m.find(SpecialListEventEntity, { where: { specialListId: In(shown) }, order: { id: "ASC" } }));
  const payments = bySpecialList(await m.find(SpecialListPaymentEntity, { where: { specialListId: In(shown) }, order: { id: "ASC" } }));

  const views = specialLists.map((specialList) => {
    const me = mine.find((member) => member.specialListId === specialList.id)!;
    const mask = specialListMask(specialList, me);
    const admin = mask.admin;
    return {
      id: specialList.id,
      title: specialList.title,
      startsOn: specialList.startsOn,
      endsOn: specialList.endsOn,
      shared: specialList.shared,
      template: specialList.template,
      preset: specialList.preset,
      settings: specialList.settings,
      welcome: specialList.welcome,
      currency: specialList.currency,
      code: admin ? specialList.code : null,
      status: specialList.status,
      createdAt: specialList.createdAt,
      endedAt: specialList.endedAt,
      archivedAt: specialList.archivedAt,
      debts: specialList.debts ?? [],
      meId: me.id,
      seenEventId: me.seenEventId,
      members: (members.get(specialList.id) ?? []).map((member) => ({
        id: member.id,
        name: member.name,
        role: member.role,
        status: member.status,
        onKilist: member.userId !== null,
        email: admin ? member.email : null,
        joinedAt: member.joinedAt,
        invitedAt: member.invitedAt,
      })),
      items: (items.get(specialList.id) ?? []).map(mask.item).map((item) => ({
        id: item.id,
        name: item.name,
        note: item.note,
        estimate: item.estimate,
        price: item.price,
        shared: item.shared,
        status: item.status,
        holderId: item.holderId,
        addedById: item.addedById,
        boughtAt: item.boughtAt,
        createdAt: item.createdAt,
      })),
      events: (events.get(specialList.id) ?? []).map(mask.event).map((event) => ({
        id: event.id,
        kind: event.kind,
        actorId: event.actorId,
        itemId: event.itemId,
        targetId: event.targetId,
        data: event.data,
        at: event.at,
      })),
      payments: (payments.get(specialList.id) ?? []).map((payment) => ({
        id: payment.id,
        fromId: payment.fromId,
        toId: payment.toId,
        amount: payment.amount,
        kind: payment.kind,
        method: payment.method,
        reason: payment.reason,
        status: payment.status,
        at: payment.at,
        answeredAt: payment.answeredAt,
      })),
    };
  });
  return { specialLists: views, kept };
};

export default buildSpecialListViews;
