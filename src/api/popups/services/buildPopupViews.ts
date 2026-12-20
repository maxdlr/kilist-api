import PopupEntity from "@/entities/PopupEntity";
import PopupEventEntity from "@/entities/PopupEventEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import PopupPaymentEntity from "@/entities/PopupPaymentEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager, In, IsNull } from "typeorm";
import { isOver } from "../helpers";
import endDuePopup from "./endDuePopup";

const BRINGER_EVENTS = ["took", "tookFrom", "bought", "fromHome", "gaveBack", "item.bring", "item.bought", "item.home", "countedAt", "dropped"];

const byPopup = <T extends { popupId: number }>(rows: T[]) => {
  const map = new Map<number, T[]>();
  for (const row of rows) map.set(row.popupId, [...(map.get(row.popupId) ?? []), row]);
  return map;
};

const buildPopupViews = async (user: UserEntity, m: EntityManager) => {
  if (user.email) {
    await m.update(PopupMemberEntity, { email: user.email.toLowerCase(), userId: IsNull(), status: "invited" }, { userId: user.id });
  }
  const mine = await m.find(PopupMemberEntity, { where: { userId: user.id, status: In(["invited", "joined"]) } });
  const ids = [...new Set(mine.map((member) => member.popupId))];
  if (ids.length === 0) return [];

  const now = new Date();
  let popups = await m.find(PopupEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  const due = popups.filter((popup) => popup.status === "open" && isOver(popup.endsOn, now));
  if (due.length) {
    for (const popup of due) await endDuePopup(m, popup.id, now);
    popups = await m.find(PopupEntity, { where: { id: In(ids) }, order: { id: "ASC" } });
  }

  const shown = popups.map((popup) => popup.id);
  const members = byPopup(await m.find(PopupMemberEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const items = byPopup(await m.find(PopupItemEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const events = byPopup(await m.find(PopupEventEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));
  const payments = byPopup(await m.find(PopupPaymentEntity, { where: { popupId: In(shown) }, order: { id: "ASC" } }));

  return popups.map((popup) => {
    const me = mine.find((member) => member.popupId === popup.id)!;
    const admin = me.role === "admin" && me.status === "joined";
    const hideBringers = popup.settings.hideBringers && !admin;
    const hidePrices = !popup.settings.showPrices && !admin;
    const holder = (id: number | null) => (hideBringers && id !== me.id ? null : id);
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
      items: (items.get(popup.id) ?? []).map((item) => ({
        id: item.id,
        name: item.name,
        note: item.note,
        estimate: hidePrices ? null : item.estimate,
        price: hidePrices ? null : item.price,
        shared: item.shared,
        status: item.status,
        holderId: holder(item.holderId),
        addedById: item.addedById,
        boughtAt: item.boughtAt,
        createdAt: item.createdAt,
      })),
      events: (events.get(popup.id) ?? []).map((event) => ({
        id: event.id,
        kind: event.kind,
        actorId: hideBringers && BRINGER_EVENTS.includes(event.kind) ? holder(event.actorId) : event.actorId,
        itemId: event.itemId,
        targetId: event.targetId,
        data: hidePrices && event.data ? { ...event.data, price: null, estimate: null, from: null, to: null } : event.data,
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
};

export default buildPopupViews;
