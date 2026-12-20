import PopupEntity from "@/entities/PopupEntity";
import { EntityManager } from "typeorm";
import addPopupEvent from "./addPopupEvent";

const archivePopup = async (m: EntityManager, popup: PopupEntity, at: Date, settled: boolean, actorId: number | null = null) => {
  popup.status = "archived";
  popup.archivedAt = at;
  await m.update(PopupEntity, popup.id, { status: "archived", archivedAt: at });
  await addPopupEvent(m, popup.id, "archived", at, { actorId, data: { settled } });
};

export default archivePopup;
