import PopupEntity from "@/entities/PopupEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { findTemplate, POPUP_LIMITS } from "../catalog";
import { checkDates, newCode, requireText, settingsFor } from "../helpers";
import addPopupEvent from "./addPopupEvent";
import addPopupInvitee from "./addPopupInvitee";
import insertPopupItem from "./insertPopupItem";
import popupAccess from "./popupAccess";

const CODE_TRIES = 5;

const uniqueCode = async (m: EntityManager) => {
  for (let attempt = 0; attempt < CODE_TRIES; attempt += 1) {
    const code = newCode();
    if (!(await m.exists(PopupEntity, { where: { code }, withDeleted: true }))) return code;
  }
  throw ApiError(500, "Could not pick a pop-up code");
};

const list = (value: unknown) => (Array.isArray(value) ? value.slice(0, POPUP_LIMITS.maxMembers) : []);

const createPopup = async (user: UserEntity, payload: Record<string, any>, at: Date, m: EntityManager) => {
  if (!(await popupAccess(user.id, m, user.type === "admin"))) throw UserError(403, "popups.locked");
  const title = requireText(payload.title, POPUP_LIMITS.titleLength);
  const { startsOn, endsOn } = checkDates(payload.startsOn, payload.endsOn);
  const template = findTemplate(payload.template) ?? findTemplate("blank")!;
  const shared = payload.shared !== false;
  const popup = await m.save(PopupEntity, {
    title,
    startsOn,
    endsOn,
    shared,
    template: template.id,
    preset: shared ? template.preset : "family",
    settings: settingsFor(shared ? template.preset : "family"),
    welcome: null,
    currency: "EUR",
    code: await uniqueCode(m),
    status: "open",
    debts: null,
    remindedOn: null,
    endedAt: null,
    archivedAt: null,
    creatorId: user.id,
  });
  const me = await m.save(PopupMemberEntity, {
    popupId: popup.id,
    userId: user.id,
    name: user.username.slice(0, POPUP_LIMITS.nameLength),
    email: null,
    role: "admin",
    status: "joined",
    joinedAt: at,
    invitedAt: null,
    seenEventId: 0,
  });
  const ids: Record<string, number> = { [String(payload.tempId)]: popup.id };
  await addPopupEvent(m, popup.id, "created", at, { actorId: me.id, data: { title, startsOn, endsOn } });

  if (shared) {
    const members = [me];
    const invited: number[] = [];
    for (const input of list(payload.members)) {
      const member = await addPopupInvitee(m, popup, members, { member: me, language: user.language }, input, at);
      invited.push(member.id);
      ids[String(input.tempId)] = member.id;
    }
    if (invited.length) await addPopupEvent(m, popup.id, "invited", at, { actorId: me.id, data: { memberIds: invited } });
  }

  for (const input of Array.isArray(payload.items) ? payload.items.slice(0, POPUP_LIMITS.maxItems) : []) {
    const item = await insertPopupItem(m, popup, me, { ...input, mode: "pile" }, at);
    ids[String(input.tempId)] = item.id;
  }
  return ids;
};

export default createPopup;
