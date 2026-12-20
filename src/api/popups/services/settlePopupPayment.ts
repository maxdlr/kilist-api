import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import PopupPaymentEntity, { PopupPaymentKind } from "@/entities/PopupPaymentEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { PAY_METHODS, POPUP_LIMITS } from "../catalog";
import { cents, cleanText, invalid, isSettled, openDebts, requireText } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import archivePopup from "./archivePopup";
import findPopupFor from "./findPopupFor";
import notifyPopupMembers from "./notifyPopupMembers";

const archiveIfSettled = async (m: EntityManager, popup: PopupEntity, at: Date) => {
  const payments = await m.find(PopupPaymentEntity, { where: { popupId: popup.id } });
  if (isSettled(popup.debts ?? [], payments)) await archivePopup(m, popup, at, true);
};

const tell = (m: EntityManager, popup: PopupEntity, member: PopupMemberEntity | undefined, vars: Record<string, unknown>) =>
  member && notifyPopupMembers(m, popup, [member], "popupMoney", () => ({ ...vars, popup: popup.title, popupId: popup.id, currency: popup.currency }));

const settlePopupPayment = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m, { status: ["settling"] });
  const payments = await m.find(PopupPaymentEntity, { where: { popupId: popup.id } });

  if (payload.paymentId !== undefined) {
    const payment = payments.find((entry) => entry.id === Number(payload.paymentId));
    if (!payment || payment.status !== "claimed") throw invalid();
    if (payment.toId !== me.id && me.role !== "admin") throw UserError(403, "popups.notAdmin");
    const status = payload.accept === true ? "confirmed" : "refused";
    await m.update(PopupPaymentEntity, payment.id, { status, answeredAt: at });
    await addPopupEvent(m, popup.id, "answered", at, {
      actorId: me.id,
      targetId: payment.fromId,
      data: { paymentId: payment.id, kind: payment.kind, amount: payment.amount, accept: status === "confirmed" },
    });
    tell(m, popup, members.find((member) => member.id === payment.fromId), { kind: status, actor: me.name, amount: payment.amount });
    await archiveIfSettled(m, popup, at);
    return null;
  }

  const kind = payload.kind as PopupPaymentKind;
  const fromId = kind === "outside" ? Number(payload.fromId) : me.id;
  const toId = Number(payload.toId);
  if (kind === "outside" && toId !== me.id && me.role !== "admin") throw UserError(403, "popups.notAdmin");
  const debt = openDebts(popup.debts ?? [], payments).find((entry) => entry.fromId === fromId && entry.toId === toId);
  const pending = payments
    .filter((entry) => entry.status === "claimed" && entry.fromId === fromId && entry.toId === toId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const available = debt ? debt.open - pending : 0;
  if (available <= 0) throw invalid();

  const amount = kind === "pay" ? cents(payload.amount) : available;
  if (amount <= 0 || amount > available || !["pay", "cancel", "outside"].includes(kind)) throw invalid();
  const method = kind === "pay" && PAY_METHODS.includes(payload.method) ? payload.method : null;
  const reason = kind === "cancel" ? requireText(payload.reason, POPUP_LIMITS.reasonLength) : cleanText(payload.reason, POPUP_LIMITS.reasonLength);
  const payment = await m.save(PopupPaymentEntity, {
    popupId: popup.id,
    fromId,
    toId,
    amount,
    kind,
    method,
    reason,
    status: kind === "outside" ? "confirmed" : "claimed",
    at,
    answeredAt: kind === "outside" ? at : null,
  });
  await addPopupEvent(m, popup.id, kind === "pay" ? "paid" : kind === "cancel" ? "cancelled" : "settledOutside", at, {
    actorId: me.id,
    targetId: kind === "outside" ? fromId : toId,
    data: { paymentId: payment.id, amount, of: available, method, reason },
  });
  if (kind !== "outside") {
    tell(m, popup, members.find((member) => member.id === toId), { kind: kind === "pay" ? "paid" : "cancel", actor: me.name, amount, reason });
  }
  await archiveIfSettled(m, popup, at);
  return { [String(payload.tempId)]: payment.id };
};

export default settlePopupPayment;
