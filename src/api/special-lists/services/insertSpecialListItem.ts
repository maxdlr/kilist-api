import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListItemEntity, { SpecialListItemStatus } from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { cents, cleanText, invalid, optionalCents, requireText } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";

const MODES: Record<string, SpecialListItemStatus> = { pile: "pile", bring: "claimed", bought: "bought", home: "home" };

const insertSpecialListItem = async (
  m: EntityManager,
  specialList: SpecialListEntity,
  me: SpecialListMemberEntity,
  input: Record<string, unknown>,
  at: Date,
) => {
  const status = MODES[String(input.mode ?? "pile")];
  if (!status) throw invalid();
  if ((await m.count(SpecialListItemEntity, { where: { specialListId: specialList.id } })) >= SPECIAL_LIST_LIMITS.maxItems) throw invalid();
  const price = status === "bought" ? cents(input.price) : null;
  const item = await m.save(SpecialListItemEntity, {
    specialListId: specialList.id,
    name: requireText(input.name, SPECIAL_LIST_LIMITS.itemNameLength),
    note: cleanText(input.note, SPECIAL_LIST_LIMITS.noteLength),
    barcode: cleanText(input.barcode, 20),
    estimate: optionalCents(input.estimate),
    price,
    shared: specialList.settings.split && input.shared !== false,
    status,
    holderId: status === "pile" ? null : me.id,
    addedById: me.id,
    boughtAt: status === "bought" ? at : null,
  });
  await addSpecialListEvent(m, specialList.id, `item.${input.mode ?? "pile"}`, at, {
    actorId: me.id,
    itemId: item.id,
    data: { name: item.name, estimate: item.estimate, price, shared: item.shared },
  });
  return item;
};

export default insertSpecialListItem;
