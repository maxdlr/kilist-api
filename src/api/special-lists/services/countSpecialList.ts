import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager, In } from "typeorm";
import { computeDebts, formatMoney, invalid, splitTotals } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import archiveSpecialList from "./archiveSpecialList";
import notifySpecialListMembers from "./notifySpecialListMembers";

const countSpecialList = async (m: EntityManager, specialList: SpecialListEntity, members: SpecialListMemberEntity[], at: Date, actorId: number | null = null) => {
  const items = await m.find(SpecialListItemEntity, { where: { specialListId: specialList.id } });
  if (items.some((item) => item.status === "claimed")) throw invalid();
  await m.update(SpecialListItemEntity, { specialListId: specialList.id, status: In(["pile"]) }, { status: "dropped" });
  const { total, share } = splitTotals(members, items);
  const debts = computeDebts(members, items);
  specialList.status = "settling";
  specialList.debts = debts;
  await m.update(SpecialListEntity, specialList.id, { status: "settling", debts });
  await addSpecialListEvent(m, specialList.id, "counted", at, { actorId, data: { total, share, debts } });

  const name = (id: number) => members.find((member) => member.id === id)?.name ?? "?";
  notifySpecialListMembers(m, specialList, members.filter((member) => member.status === "joined"), "specialListEnded", (user) => {
    const lang = user.language === "fr" ? "fr" : "en";
    const money = (amount: number) => formatMoney(amount, specialList.currency, lang);
    return {
      email: user.email,
      specialList: specialList.title,
      specialListId: specialList.id,
      total: money(total),
      share: money(share),
      debts: debts.map((debt) => ({ label: `${name(debt.fromId)} → ${name(debt.toId)}`, value: money(debt.amount) })),
    };
  });
  if (debts.length === 0) await archiveSpecialList(m, specialList, at, true);
};

export default countSpecialList;
