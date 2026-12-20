import PopupEntity from "@/entities/PopupEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { invalid } from "../helpers";
import archivePopup from "./archivePopup";
import countPopup from "./countPopup";
import endPopup from "./endPopup";
import findPopupFor from "./findPopupFor";
import notifyPopupMembers from "./notifyPopupMembers";

const closePopup = async (user: UserEntity, popupId: number, step: string, at: Date, m: EntityManager) => {
  const { popup, me, members } = await findPopupFor(user.id, popupId, m, { admin: true });
  switch (step) {
    case "end":
      if (popup.status !== "open") throw UserError(409, "popups.closed");
      return endPopup(m, popup, members, at, me.id);
    case "count":
      if (popup.status !== "counting") throw UserError(409, "popups.closed");
      return countPopup(m, popup, members, at, me.id);
    case "archive":
      if (popup.status !== "settling") throw UserError(409, "popups.closed");
      return archivePopup(m, popup, at, false, me.id);
    case "delete": {
      const others = members.filter((member) => member.id !== me.id && (member.status === "joined" || member.status === "invited"));
      notifyPopupMembers(m, popup, others, "popupActivity", () => ({ kind: "deleted", actor: me.name, popup: popup.title, popupId: popup.id }));
      await m.softDelete(PopupEntity, popup.id);
      return;
    }
    default:
      throw invalid();
  }
};

export default closePopup;
