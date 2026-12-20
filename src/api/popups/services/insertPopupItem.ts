import PopupEntity from "@/entities/PopupEntity";
import PopupItemEntity, { PopupItemStatus } from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import { POPUP_LIMITS } from "../catalog";
import { cents, cleanText, invalid, optionalCents, requireText } from "../helpers";
import addPopupEvent from "./addPopupEvent";

const MODES: Record<string, PopupItemStatus> = { pile: "pile", bring: "claimed", bought: "bought", home: "home" };

const insertPopupItem = async (
  m: EntityManager,
  popup: PopupEntity,
  me: PopupMemberEntity,
  input: Record<string, unknown>,
  at: Date,
) => {
  const status = MODES[String(input.mode ?? "pile")];
  if (!status) throw invalid();
  if ((await m.count(PopupItemEntity, { where: { popupId: popup.id } })) >= POPUP_LIMITS.maxItems) throw invalid();
  const price = status === "bought" ? cents(input.price) : null;
  const item = await m.save(PopupItemEntity, {
    popupId: popup.id,
    name: requireText(input.name, POPUP_LIMITS.itemNameLength),
    note: cleanText(input.note, POPUP_LIMITS.noteLength),
    barcode: cleanText(input.barcode, 20),
    estimate: optionalCents(input.estimate),
    price,
    shared: popup.settings.split && input.shared !== false,
    status,
    holderId: status === "pile" ? null : me.id,
    addedById: me.id,
    boughtAt: status === "bought" ? at : null,
  });
  await addPopupEvent(m, popup.id, `item.${input.mode ?? "pile"}`, at, {
    actorId: me.id,
    itemId: item.id,
    data: { name: item.name, estimate: item.estimate, price, shared: item.shared },
  });
  return item;
};

export default insertPopupItem;
