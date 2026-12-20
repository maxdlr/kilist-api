import PopupEntity from "@/entities/PopupEntity";
import PopupEventEntity from "@/entities/PopupEventEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import PopupPaymentEntity from "@/entities/PopupPaymentEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager, In, IsNull } from "typeorm";
import { SNAPSHOT_DAYS } from "../catalog";
import { isOver } from "../helpers";
import endDuePopup from "./endDuePopup";
import popupMask from "./popupMask";

const byPopup = <T extends { popupId: number }>(rows: T[]) => {
  const map = new Map<number, T[]>();
  for (const row of rows) map.set(row.popupId, [...(map.get(row.popupId) ?? []), row]);
  return map;
};

const DAY_MS = 86400000;

const lastActivity = async (m: EntityManager, ids: number[]) => {
  const rows = await m
    .createQueryBuilder(PopupEventEntity, "event")
    .select("event.popupId", "popupId")
    .addSelect("MAX(event.at)", "at")
    .where("event.popupId IN (:...ids)", { ids })
    .groupBy("event.popupId")
    .getRawMany<{ popupId: number | string; at: Date | string }>();
  return new Map(rows.map((row) => [Number(row.popupId), new Date(row.at)]));
};

const isStale = (popup: PopupEntity, last: Date | undefined, now: Date) =>
  (popup.archivedAt !== null && now.getTime() - new Date(popup.archivedAt).getTime() > SNAPSHOT_DAYS.afterArchive * DAY_MS) ||
  now.getTime() - (last ?? popup.createdAt ?? now).getTime() > SNAPSHOT_DAYS.idle * DAY_MS;

const buildPopupViews = async (user: UserEntity, m: EntityManager) => {
  if (user.email && user.emailConfirmedAt) {
    await m.update(PopupMemberEntity, { email: user.email.toLowerCase(), userId: IsNull(), status: "invited" }, { userId: user.id });
  }
  const mine = await m.find(PopupMemberEntity, { where: { userId: user.id, status: In(["invited", "joined"]) } });
  const ids = [...new Set(mine.map((member) => member.popupId))];
  if (ids.length === 0) return { popups: [], kept: [] };

  const now = new Date();
  let popups = await m.find(PopupEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  const due = popups.filter((popup) => popup.status === "open" && isOver(popup.endsOn, now));
  if (due.length) {
    for (const popup of due) await endDuePopup(m, popup.id, now);
    popups = await m.find(PopupEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  }

  const last = await lastActivity(m, popups.map((popup) => popup.id));
  const kept = popups.filter((popup) => isStale(popup, last.get(popup.id), now)).map((popup) => popup.id);
  popups = popups.filter((popup) => !kept.includes(popup.id));
  const shown = popups.map((popup) => popup.id);
  if (shown.length === 0) return { popups: [], kept };
  const members = byPopup(await m.find(PopupMemberEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const items = byPopup(await m.find(PopupItemEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const events = byPopup(await m.find(PopupEventEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const payments = byPopup(await m.find(PopupPaymentEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));

  const views = popups.map((popup) => {
    const me = mine.find((member) => member.popupId === popup.id)!;
    const mask = popupMask(popup, me);
    const admin = mask.admin;
    return {
      id: popup.id,
      title: popup.title,
      startsOn: popup.startsOn,
      endsOn: popup.endsOn,
      shared: popup.shared,
      template: popup.template,
      preset: popup.preset,
      settings: popup.settings,
      welcome: popup.welcome,
      currency: popup.currency,
      code: admin ? popup.code : null,
      status: popup.status,
      createdAt: popup.createdAt,
      endedAt: popup.endedAt,
      archivedAt: popup.archivedAt,
      debts: popup.debts ?? [],
      meId: me.id,
      seenEventId: me.seenEventId,
      members: (members.get(popup.id) ?? []).map((member) => ({
        id: member.id,
        name: member.name,
        role: member.role,
        status: member.status,
        onKilist: member.userId !== null,
        email: admin ? member.email : null,
        joinedAt: member.joinedAt,
        invitedAt: member.invitedAt,
      })),
      items: (items.get(popup.id) ?? []).map(mask.item).map((item) => ({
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
      events: (events.get(popup.id) ?? []).map(mask.event).map((event) => ({
        id: event.id,
        kind: event.kind,
        actorId: event.actorId,
        itemId: event.itemId,
        targetId: event.targetId,
        data: event.data,
        at: event.at,
      })),
      payments: (payments.get(popup.id) ?? []).map((payment) => ({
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
  return { popups: views, kept };
};

export default buildPopupViews;
