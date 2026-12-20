import PopupEntity from "@/entities/PopupEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager, In } from "typeorm";
import { computeDebts, formatMoney, invalid, splitTotals } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import archivePopup from "./archivePopup";
import notifyPopupMembers from "./notifyPopupMembers";

const countPopup = async (m: EntityManager, popup: PopupEntity, members: PopupMemberEntity[], at: Date, actorId: number | null = null) => {
  const items = await m.find(PopupItemEntity, { where: { popupId: popup.id } });
  if (items.some((item) => item.status === "claimed")) throw invalid();
  await m.update(PopupItemEntity, { popupId: popup.id, status: In(["pile"]) }, { status: "dropped" });
  const { total, share } = splitTotals(members, items);
  const debts = computeDebts(members, items);
  popup.status = "settling";
  popup.debts = debts;
  await m.update(PopupEntity, popup.id, { status: "settling", debts });
  await addPopupEvent(m, popup.id, "counted", at, { actorId, data: { total, share, debts } });

  const name = (id: number) => members.find((member) => member.id === id)?.name ?? "?";
  notifyPopupMembers(m, popup, members.filter((member) => member.status === "joined"), "popupEnded", (user) => {
    const lang = user.language === "fr" ? "fr" : "en";
    const money = (amount: number) => formatMoney(amount, popup.currency, lang);
    return {
      email: user.email,
      popup: popup.title,
      popupId: popup.id,
      total: money(total),
      share: money(share),
      debts: debts.map((debt) => ({ label: `${name(debt.fromId)} → ${name(debt.toId)}`, value: money(debt.amount) })),
    };
  });
  if (debts.length === 0) await archivePopup(m, popup, at, true);
};

export default countPopup;
