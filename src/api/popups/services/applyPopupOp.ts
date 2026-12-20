import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import addPopupItem from "./addPopupItem";
import adminPopupItem from "./adminPopupItem";
import answerPopupInvite from "./answerPopupInvite";
import changePopupItem from "./changePopupItem";
import changePopupMember from "./changePopupMember";
import closePopup from "./closePopup";
import createPopup from "./createPopup";
import editPopupDates from "./editPopupDates";
import editPopupSettings from "./editPopupSettings";
import invitePopupMember from "./invitePopupMember";
import leavePopup from "./leavePopup";
import markPopupSeen from "./markPopupSeen";
import settlePopupPayment from "./settlePopupPayment";

type PopupOp = { type: string; payload?: Record<string, any> };

const applyPopupOp = async (
  user: UserEntity,
  op: PopupOp,
  at: Date,
  resolve: (value: unknown) => number,
  m: EntityManager,
): Promise<Record<string, number> | null> => {
  const p = op.payload ?? {};
  const optional = (value: unknown) => (value === undefined || value === null ? undefined : resolve(value));
  if (op.type === "popup.create") return createPopup(user, p, at, m);
  const popupId = resolve(p.popupId);

  switch (op.type) {
    case "popup.invite":
      return invitePopupMember(user, popupId, p, at, m);
    case "popup.member":
      await changePopupMember(user, popupId, resolve(p.memberId), p, at, m);
      return null;
    case "popup.answer":
      await answerPopupInvite(user, popupId, p, at, m);
      return null;
    case "popup.leave":
      await leavePopup(user, popupId, optional(p.handTo) ?? null, at, m);
      return null;
    case "popup.item.add":
      return addPopupItem(user, popupId, p, at, m);
    case "popup.item":
      await changePopupItem(user, popupId, resolve(p.itemId), p, at, m);
      return null;
    case "popup.item.admin":
      await adminPopupItem(user, popupId, resolve(p.itemId), { ...p, memberId: optional(p.memberId) }, at, m);
      return null;
    case "popup.settings":
      await editPopupSettings(user, popupId, p, at, m);
      return null;
    case "popup.dates":
      await editPopupDates(user, popupId, p, at, m);
      return null;
    case "popup.close":
      await closePopup(user, popupId, p.step, at, m);
      return null;
    case "popup.pay":
      return settlePopupPayment(
        user,
        popupId,
        { ...p, toId: optional(p.toId), fromId: optional(p.fromId), paymentId: optional(p.paymentId) },
        at,
        m,
      );
    case "popup.seen":
      await markPopupSeen(user, popupId, p.eventId, m);
      return null;
    default:
      throw invalid();
  }
};

export default applyPopupOp;
