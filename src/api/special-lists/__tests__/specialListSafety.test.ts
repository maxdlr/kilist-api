import { SPECIAL_LISTS_ID } from "@/api/prizes/catalog";
import { SyncOpInput } from "@/api/sync/helpers";
import runSync from "@/api/sync/services/runSync";
import createUser from "@/api/users/services/createUser";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import { AppDataSource } from "@/services/database/datasource";
import doTransaction from "@/utils/doTransaction";
import { randomUUID } from "crypto";
import { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pickSpecialListWebName from "../controllers/pickSpecialListWebName";
import { memberToken } from "../helpers";
import joinSpecialListByCode from "../services/joinSpecialListByCode";
import specialListMask from "../services/specialListMask";
import previewSpecialListCode from "../services/previewSpecialListCode";
import readSpecialListWeb from "../services/readSpecialListWeb";
import { renderSpecialListWeb } from "../web";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
});

const op = (type: string, payload: Record<string, unknown>): SyncOpInput => ({ id: randomUUID(), type, at: new Date().toISOString(), payload });
const sync = (user: UserEntity, ops: SyncOpInput[]) => runSync(user, { ops, sentAt: new Date().toISOString() }) as Promise<any>;
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const users = () => AppDataSource.getRepository(UserEntity);
const members = () => AppDataSource.getRepository(SpecialListMemberEntity);

const make = async (username: string, confirmed: boolean) => {
  const email = `${username}@example.com`;
  await createUser({ username, email, password: "Str0ng!Passw0rd", householdChoice: "create" });
  if (confirmed) await users().update({ email }, { emailConfirmedAt: new Date() });
  return users().findOneOrFail({ where: { email }, relations: { household: true } });
};

let maxime: UserEntity;
let lea: UserEntity;

const createSpecialList = async (template = "trip", items: Record<string, unknown>[] = []) => {
  const created = await sync(maxime, [
    op("specialList.create", {
      tempId: -2,
      title: "Weekend",
      startsOn: day(0),
      endsOn: day(3),
      template,
      members: [{ tempId: -3, name: "Léa", email: "lea@example.com" }, { tempId: -4, name: "Sam" }],
      items,
    }),
  ]);
  const specialList = created.snapshot.specialLists[0];
  const byName = (name: string) => specialList.members.find((member: any) => member.name === name).id as number;
  return { specialListId: created.ids["-2"] as number, code: specialList.code as string, ids: created.ids, lea: byName("Léa"), sam: byName("Sam") };
};

beforeEach(async () => {
  maxime = await make("maxime", true);
  lea = await make("lea", false);
  await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: SPECIAL_LISTS_ID, source: "gift" });
});

describe("special list invitations and the shared code", () => {
  it("only hands an email invitation to an account that confirmed the address", async () => {
    const { lea: leaId } = await createSpecialList();
    expect((await sync(lea, [])).snapshot.specialLists).toEqual([]);
    expect((await members().findOneByOrFail({ id: leaId })).userId).toBeNull();

    await users().update(lea.id, { emailConfirmedAt: new Date() });
    const confirmed = await users().findOneOrFail({ where: { id: lea.id }, relations: { household: true } });
    expect((await sync(confirmed, [])).snapshot.specialLists).toHaveLength(1);
  });

  it("offers only names added without an email to whoever holds the code", async () => {
    const { code, sam } = await createSpecialList();
    const preview = await doTransaction((m) => previewSpecialListCode(lea, code, m));
    expect(preview.freeNames).toEqual([{ id: sam, name: "Sam" }]);
  });

  it("refuses to claim an email invitee without their link, and lets the link through", async () => {
    const { code, lea: leaId } = await createSpecialList();
    await expect(doTransaction((m) => joinSpecialListByCode(code, { memberId: leaId }, m, null, "web"))).rejects.toMatchObject({ status: 400 });
    await expect(doTransaction((m) => joinSpecialListByCode(code, { token: memberToken(leaId + 100) }, m, null, "web"))).rejects.toMatchObject({ status: 400 });
    await expect(doTransaction((m) => joinSpecialListByCode(code, { token: `${leaId}.forged` }, m, null, "web"))).rejects.toMatchObject({ status: 400 });

    const joined = await doTransaction((m) => joinSpecialListByCode(code, { token: memberToken(leaId) }, m, null, "web"));
    expect(joined.memberId).toBe(leaId);
    expect((await members().findOneByOrFail({ id: leaId })).status).toBe("joined");
  });

  it("never lets a second person take a name someone already picked", async () => {
    const { code, sam } = await createSpecialList();
    await doTransaction((m) => joinSpecialListByCode(code, { memberId: sam }, m, null, "web"));
    await expect(doTransaction((m) => joinSpecialListByCode(code, { memberId: sam }, m, null, "web"))).rejects.toMatchObject({ status: 400 });
    const confirmed = await make("noa", true);
    await expect(doTransaction((m) => joinSpecialListByCode(code, { memberId: sam }, m, confirmed, "code"))).rejects.toMatchObject({ status: 400 });
  });

  it("shows an email invitee only their own name on the page their link opens", async () => {
    const { code, lea: leaId } = await createSpecialList();
    const data = await doTransaction((m) => readSpecialListWeb(code, null, leaId, m));
    expect(data.freeNames).toEqual([{ id: leaId, name: "Léa" }]);
    const html = renderSpecialListWeb(data, "en", null, memberToken(leaId));
    expect(html).toContain(`name="token" value="${memberToken(leaId)}"`);
    expect(html).not.toContain('name="name"');
  });
});

describe("special list web page", () => {
  it("hides who brings what on the web page when the special list hides bringers", async () => {
    const { code, specialListId, ids } = await createSpecialList("wedding", [{ tempId: -5, name: "Toaster" }]);
    await users().update(lea.id, { emailConfirmedAt: new Date() });
    const confirmed = await users().findOneOrFail({ where: { id: lea.id }, relations: { household: true } });
    await sync(confirmed, []);
    const took = await sync(confirmed, [op("specialList.answer", { specialListId, join: true }), op("specialList.item", { specialListId, itemId: ids["-5"], action: "take" })]);
    expect(took.acks.map((ack: any) => ack.status)).toEqual(["applied", "applied"]);

    const guest = await doTransaction((m) => joinSpecialListByCode(code, { name: "Zoé" }, m, null, "web"));
    const data = await doTransaction((m) => readSpecialListWeb(code, guest.memberId, null, m));
    const html = renderSpecialListWeb(data, "en", null);
    expect(html).toContain("Toaster");
    expect(html).not.toMatch(/Léa<\/b> took/);
    expect(data.events.find((event) => event.kind === "took")?.actorId).toBeNull();
    expect(data.items.find((item) => item.name === "Toaster")?.holderId).toBeNull();
  });

  it("redirects to the special list's own code, whatever the address said", async () => {
    const { code } = await createSpecialList();
    const res = { cookie: vi.fn(), redirect: vi.fn() } as unknown as Response;
    const req = { params: { code: `//${code.toLowerCase()}.evil.example` }, body: { name: "Zoé" } } as unknown as Request;
    await pickSpecialListWebName(req, res);
    expect(res.redirect).toHaveBeenCalledWith(303, code);
  });
});

describe("special list masking", () => {
  const specialList = { settings: { canAdd: true, split: false, showPrices: false, hideBringers: true, remind: true } };
  const event = (kind: string, fields: Record<string, unknown>) =>
    ({ kind, actorId: 1, targetId: null, data: null, ...fields }) as Parameters<ReturnType<typeof specialListMask>["event"]>[0];

  it("hides the holder named as the target of a hand-over or a reassignment", () => {
    const mask = specialListMask(specialList, { id: 3, role: "member", status: "joined" });
    expect(mask.event(event("tookFrom", { actorId: 1, targetId: 2 })).targetId).toBeNull();
    expect(mask.event(event("reassigned", { actorId: 1, targetId: 2, data: { from: 4 } })).data).toEqual({ from: null });
    expect(mask.event(event("tookFrom", { actorId: 1, targetId: 3 })).targetId).toBe(3);
  });

  it("hides prices but keeps renames readable", () => {
    const mask = specialListMask(specialList, { id: 3, role: "member", status: "joined" });
    expect(mask.event(event("bought", { data: { name: "Cake", price: 900 } })).data).toEqual({ name: "Cake", price: null });
    expect(mask.event(event("corrected", { data: { from: 900, to: 1200 } })).data).toEqual({ from: null, to: null });
    expect(mask.event(event("renamed", { data: { from: "Sam", to: "Samuel" } })).data).toEqual({ from: "Sam", to: "Samuel" });
  });

  it("shows the admin everything", () => {
    const mask = specialListMask(specialList, { id: 1, role: "admin", status: "joined" });
    expect(mask.event(event("tookFrom", { actorId: 2, targetId: 4 }))).toMatchObject({ actorId: 2, targetId: 4 });
    expect(mask.item({ estimate: 500, price: 700, holderId: 4 })).toEqual({ estimate: 500, price: 700, holderId: 4 });
  });
});
