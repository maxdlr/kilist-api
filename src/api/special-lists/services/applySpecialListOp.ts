import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import addSpecialListItem from "./addSpecialListItem";
import adminSpecialListItem from "./adminSpecialListItem";
import answerSpecialListInvite from "./answerSpecialListInvite";
import changeSpecialListItem from "./changeSpecialListItem";
import changeSpecialListMember from "./changeSpecialListMember";
import closeSpecialList from "./closeSpecialList";
import createSpecialList from "./createSpecialList";
import editSpecialListDates from "./editSpecialListDates";
import editSpecialListSettings from "./editSpecialListSettings";
import inviteSpecialListMember from "./inviteSpecialListMember";
import leaveSpecialList from "./leaveSpecialList";
import markSpecialListSeen from "./markSpecialListSeen";
import settleSpecialListPayment from "./settleSpecialListPayment";

type SpecialListOp = { type: string; payload?: Record<string, any> };

const applySpecialListOp = async (
  user: UserEntity,
  op: SpecialListOp,
  at: Date,
  resolve: (value: unknown) => number,
  m: EntityManager,
): Promise<Record<string, number> | null> => {
  const p = op.payload ?? {};
  const optional = (value: unknown) => (value === undefined || value === null ? undefined : resolve(value));
  if (op.type === "specialList.create") return createSpecialList(user, p, at, m);
  const specialListId = resolve(p.specialListId);

  switch (op.type) {
    case "specialList.invite":
      return inviteSpecialListMember(user, specialListId, p, at, m);
    case "specialList.member":
      await changeSpecialListMember(user, specialListId, resolve(p.memberId), p, at, m);
      return null;
    case "specialList.answer":
      await answerSpecialListInvite(user, specialListId, p, at, m);
      return null;
    case "specialList.leave":
      await leaveSpecialList(user, specialListId, optional(p.handTo) ?? null, at, m);
      return null;
    case "specialList.item.add":
      return addSpecialListItem(user, specialListId, p, at, m);
    case "specialList.item":
      await changeSpecialListItem(user, specialListId, resolve(p.itemId), p, at, m);
      return null;
    case "specialList.item.admin":
      await adminSpecialListItem(user, specialListId, resolve(p.itemId), { ...p, memberId: optional(p.memberId) }, at, m);
      return null;
    case "specialList.settings":
      await editSpecialListSettings(user, specialListId, p, at, m);
      return null;
    case "specialList.dates":
      await editSpecialListDates(user, specialListId, p, at, m);
      return null;
    case "specialList.close":
      await closeSpecialList(user, specialListId, p.step, at, m);
      return null;
    case "specialList.pay":
      return settleSpecialListPayment(
        user,
        specialListId,
        { ...p, toId: optional(p.toId), fromId: optional(p.fromId), paymentId: optional(p.paymentId) },
        at,
        m,
      );
    case "specialList.seen":
      await markSpecialListSeen(user, specialListId, p.eventId, m);
      return null;
    default:
      throw invalid();
  }
};

export default applySpecialListOp;
