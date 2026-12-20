import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import SpecialListPaymentEntity, { SpecialListPaymentKind } from "@/entities/SpecialListPaymentEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { PAY_METHODS, SPECIAL_LIST_LIMITS } from "../catalog";
import { cents, cleanText, invalid, isSettled, openDebts, requireText } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import archiveSpecialList from "./archiveSpecialList";
import findSpecialListFor from "./findSpecialListFor";
import notifySpecialListMembers from "./notifySpecialListMembers";

const archiveIfSettled = async (m: EntityManager, specialList: SpecialListEntity, at: Date) => {
  const payments = await m.find(SpecialListPaymentEntity, { where: { specialListId: specialList.id } });
  if (isSettled(specialList.debts ?? [], payments)) await archiveSpecialList(m, specialList, at, true);
};

const tell = (m: EntityManager, specialList: SpecialListEntity, member: SpecialListMemberEntity | undefined, vars: Record<string, unknown>) =>
  member && notifySpecialListMembers(m, specialList, [member], "specialListMoney", () => ({ ...vars, specialList: specialList.title, specialListId: specialList.id, currency: specialList.currency }));

const settleSpecialListPayment = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me, members } = await findSpecialListFor(user.id, specialListId, m, { status: ["settling"] });
  const payments = await m.find(SpecialListPaymentEntity, { where: { specialListId: specialList.id } });

  if (payload.paymentId !== undefined) {
    const payment = payments.find((entry) => entry.id === Number(payload.paymentId));
    if (!payment || payment.status !== "claimed") throw invalid();
    if (payment.toId !== me.id && me.role !== "admin") throw UserError(403, "specialLists.notAdmin");
    const status = payload.accept === true ? "confirmed" : "refused";
    await m.update(SpecialListPaymentEntity, payment.id, { status, answeredAt: at });
    await addSpecialListEvent(m, specialList.id, "answered", at, {
      actorId: me.id,
      targetId: payment.fromId,
      data: { paymentId: payment.id, kind: payment.kind, amount: payment.amount, accept: status === "confirmed" },
    });
    tell(m, specialList, members.find((member) => member.id === payment.fromId), { kind: status, actor: me.name, amount: payment.amount });
    await archiveIfSettled(m, specialList, at);
    return null;
  }

  const kind = payload.kind as SpecialListPaymentKind;
  const fromId = kind === "outside" ? Number(payload.fromId) : me.id;
  const toId = Number(payload.toId);
  if (kind === "outside" && toId !== me.id && me.role !== "admin") throw UserError(403, "specialLists.notAdmin");
  const debt = openDebts(specialList.debts ?? [], payments).find((entry) => entry.fromId === fromId && entry.toId === toId);
  const pending = payments
    .filter((entry) => entry.status === "claimed" && entry.fromId === fromId && entry.toId === toId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const available = debt ? debt.open - pending : 0;
  if (available <= 0) throw invalid();

  const amount = kind === "pay" ? cents(payload.amount) : available;
  if (amount <= 0 || amount > available || !["pay", "cancel", "outside"].includes(kind)) throw invalid();
  const method = kind === "pay" && PAY_METHODS.includes(payload.method) ? payload.method : null;
  const reason = kind === "cancel" ? requireText(payload.reason, SPECIAL_LIST_LIMITS.reasonLength) : cleanText(payload.reason, SPECIAL_LIST_LIMITS.reasonLength);
  const payment = await m.save(SpecialListPaymentEntity, {
    specialListId: specialList.id,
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
  await addSpecialListEvent(m, specialList.id, kind === "pay" ? "paid" : kind === "cancel" ? "cancelled" : "settledOutside", at, {
    actorId: me.id,
    targetId: kind === "outside" ? fromId : toId,
    data: { paymentId: payment.id, amount, of: available, method, reason },
  });
  if (kind !== "outside") {
    tell(m, specialList, members.find((member) => member.id === toId), { kind: kind === "pay" ? "paid" : "cancel", actor: me.name, amount, reason });
  }
  await archiveIfSettled(m, specialList, at);
  return { [String(payload.tempId)]: payment.id };
};

export default settleSpecialListPayment;
