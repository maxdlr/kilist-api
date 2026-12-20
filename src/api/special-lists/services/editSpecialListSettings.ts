import SpecialListEntity from "@/entities/SpecialListEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { SPECIAL_LIST_LIMITS } from "../catalog";
import { cleanText, invalid, isPreset, requireText, settingsFor } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import findSpecialListFor from "./findSpecialListFor";

const editSpecialListSettings = async (user: UserEntity, specialListId: number, payload: Record<string, any>, at: Date, m: EntityManager) => {
  const { specialList, me } = await findSpecialListFor(user.id, specialListId, m, { admin: true, status: ["open"] });
  const event = (kind: string, data: Record<string, unknown>) => addSpecialListEvent(m, specialList.id, kind, at, { actorId: me.id, data });

  if (payload.preset !== undefined || payload.settings !== undefined) {
    const preset = payload.preset ?? specialList.preset;
    if (!isPreset(preset)) throw invalid();
    const settings = settingsFor(preset, specialList.settings, payload.settings ?? specialList.settings);
    if (!specialList.shared && settings.split) settings.split = false;
    await m.update(SpecialListEntity, specialList.id, { preset, settings });
    await event("settings", { preset, settings });
  }
  if (payload.welcome !== undefined) {
    const welcome = cleanText(payload.welcome, SPECIAL_LIST_LIMITS.welcomeLength);
    await m.update(SpecialListEntity, specialList.id, { welcome });
    await event("welcome", { welcome });
  }
  if (payload.title !== undefined) {
    const title = requireText(payload.title, SPECIAL_LIST_LIMITS.titleLength);
    await m.update(SpecialListEntity, specialList.id, { title });
    await event("titled", { from: specialList.title, to: title });
  }
  if (payload.currency !== undefined) {
    if (!SPECIAL_LIST_LIMITS.currencies.includes(payload.currency)) throw invalid();
    await m.update(SpecialListEntity, specialList.id, { currency: payload.currency });
  }
};

export default editSpecialListSettings;
