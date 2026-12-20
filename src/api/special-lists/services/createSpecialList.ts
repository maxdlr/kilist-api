import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UserEntity from "@/entities/UserEntity";
import { EntityManager } from "typeorm";
import { findTemplate, SPECIAL_LIST_LIMITS } from "../catalog";
import { checkDates, newCode, requireText, settingsFor } from "../helpers";
import addSpecialListEvent from "./addSpecialListEvent";
import addSpecialListInvitee from "./addSpecialListInvitee";
import insertSpecialListItem from "./insertSpecialListItem";
import specialListAccess from "./specialListAccess";

const CODE_TRIES = 5;

const uniqueCode = async (m: EntityManager) => {
  for (let attempt = 0; attempt < CODE_TRIES; attempt += 1) {
    const code = newCode();
    if (!(await m.exists(SpecialListEntity, { where: { code }, withDeleted: true }))) return code;
  }
  throw ApiError(500, "Could not pick a special list code");
};

const list = (value: unknown) => (Array.isArray(value) ? value.slice(0, SPECIAL_LIST_LIMITS.maxMembers) : []);

const createSpecialList = async (user: UserEntity, payload: Record<string, any>, at: Date, m: EntityManager) => {
  if (!(await specialListAccess(user.id, m, user.type === "admin"))) throw UserError(403, "specialLists.locked");
  const title = requireText(payload.title, SPECIAL_LIST_LIMITS.titleLength);
  const { startsOn, endsOn } = checkDates(payload.startsOn, payload.endsOn);
  const template = findTemplate(payload.template) ?? findTemplate("blank")!;
  const shared = payload.shared !== false;
  const specialList = await m.save(SpecialListEntity, {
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
  const me = await m.save(SpecialListMemberEntity, {
    specialListId: specialList.id,
    userId: user.id,
    name: user.username.slice(0, SPECIAL_LIST_LIMITS.nameLength),
    email: null,
    role: "admin",
    status: "joined",
    joinedAt: at,
    invitedAt: null,
    seenEventId: 0,
  });
  const ids: Record<string, number> = { [String(payload.tempId)]: specialList.id };
  await addSpecialListEvent(m, specialList.id, "created", at, { actorId: me.id, data: { title, startsOn, endsOn } });

  if (shared) {
    const members = [me];
    const invited: number[] = [];
    for (const input of list(payload.members)) {
      const member = await addSpecialListInvitee(m, specialList, members, { member: me, language: user.language }, input, at);
      invited.push(member.id);
      ids[String(input.tempId)] = member.id;
    }
    if (invited.length) await addSpecialListEvent(m, specialList.id, "invited", at, { actorId: me.id, data: { memberIds: invited } });
  }

  for (const input of Array.isArray(payload.items) ? payload.items.slice(0, SPECIAL_LIST_LIMITS.maxItems) : []) {
    const item = await insertSpecialListItem(m, specialList, me, { ...input, mode: "pile" }, at);
    ids[String(input.tempId)] = item.id;
  }
  return ids;
};

export default createSpecialList;
