import PopupEntity from "@/entities/PopupEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { POPUP_LIMITS } from "../catalog";
import { cleanText, invalid, isPreset, requireText, settingsFor } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import findPopupFor from "./findPopupFor";

const editPopupSettings = async (user: UserEntity, popupId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { popup, me } = await findPopupFor(user.id, popupId, m, { admin: true, status: ["open"] });
  const event = (kind: string, data: Record<string, unknown>) => addPopupEvent(m, popup.id, kind, at, { actorId: me.id, data });

  if (payload.preset !== undefined || payload.settings !== undefined) {
    const preset = payload.preset ?? popup.preset;
    if (!isPreset(preset)) throw invalid();
    const settings = settingsFor(preset, popup.settings, payload.settings ?? popup.settings);
    if (!popup.shared && settings.split) settings.split = false;
    await m.update(PopupEntity, popup.id, { preset, settings });
    await event("settings", { preset, settings });
  }
  if (payload.welcome !== undefined) {
    const welcome = cleanText(payload.welcome, POPUP_LIMITS.welcomeLength);
    await m.update(PopupEntity, popup.id, { welcome });
    await event("welcome", { welcome });
  }
  if (payload.title !== undefined) {
    const title = requireText(payload.title, POPUP_LIMITS.titleLength);
    await m.update(PopupEntity, popup.id, { title });
    await event("titled", { from: popup.title, to: title });
  }
  if (payload.currency !== undefined) {
    if (!POPUP_LIMITS.currencies.includes(payload.currency)) throw invalid();
    await m.update(PopupEntity, popup.id, { currency: payload.currency });
  }
};

export default editPopupSettings;
