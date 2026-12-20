import PopupEntity from "@/entities/PopupEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import { EntityManager } from "typeorm";
import addPopupEvent from "./addPopupEvent";
import archivePopup from "./archivePopup";
import countPopup from "./countPopup";

const endPopup = async (m: EntityManager, popup: PopupEntity, members: PopupMemberEntity[], at: Date, actorId: number | null = null) => {
  if (popup.status !== "open") return;
  popup.endedAt = at;
  await m.update(PopupEntity, popup.id, { endedAt: at });
  await addPopupEvent(m, popup.id, "ended", at, { actorId });
  if (!popup.shared || !popup.settings.split) {
    await archivePopup(m, popup, at, true);
    return;
  }
  if (await m.exists(PopupItemEntity, { where: { popupId: popup.id, status: "claimed" } })) {
    popup.status = "counting";
    await m.update(PopupEntity, popup.id, { status: "counting" });
    return;
  }
  await countPopup(m, popup, members, at);
};

export default endPopup;
