import { SPECIAL_LISTS_ID } from "@/api/prizes/catalog";
import createUser from "@/api/users/services/createUser";
import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import { AppDataSource } from "@/services/database/datasource";
import { randomUUID } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SyncOpInput } from "@/api/sync/helpers";
import runSync from "@/api/sync/services/runSync";
import runSpecialListLoop from "../services/runSpecialListLoop";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
});

let maxime: UserEntity;
let lea: UserEntity;

const op = (type: string, payload: Record<string, unknown>): SyncOpInput => ({ id: randomUUID(), type, at: new Date().toISOString(), payload });

const sync = (user: UserEntity, ops: SyncOpInput[]) => runSync(user, { ops, sentAt: new Date().toISOString() }) as Promise<any>;

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const load = async (email: string) =>
  AppDataSource.getRepository(UserEntity).findOneOrFail({ where: { email }, relations: { household: true } });

const make = async (username: string) => {
  await createUser({ username, email: `${username}@example.com`, password: "Str0ng!Passw0rd", householdChoice: "create" });
  await AppDataSource.getRepository(UserEntity).update({ email: `${username}@example.com` }, { emailConfirmedAt: new Date() });
  return load(`${username}@example.com`);
};

const specialListOf = (response: any) => response.snapshot.specialLists[0];

beforeEach(async () => {
  maxime = await make("maxime");
  lea = await make("lea");
});

describe("special lists", () => {
  it("refuses to create without premium or the special list unlock", async () => {
    const response = await sync(maxime, [op("specialList.create", { tempId: -2, title: "Biarritz", startsOn: day(0), endsOn: day(3) })]);
    expect(response.acks[0].status).toBe("rejected");
    expect(response.snapshot.specialLists).toEqual([]);
    expect(response.snapshot.prizes.features.specialLists).toBe(false);
  });

  it("runs a whole special list: invite, join, take, buy, end, pay, archive", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: SPECIAL_LISTS_ID, source: "purchase" });

    const created = await sync(maxime, [
      op("specialList.create", {
        tempId: -2,
        title: "Biarritz week",
        startsOn: day(0),
        endsOn: day(3),
        template: "trip",
        members: [{ tempId: -3, name: "Léa", email: "lea@example.com" }, { tempId: -4, name: "Sam" }],
        items: [{ tempId: -5, name: "Charcoal", estimate: 700 }],
      }),
      op("specialList.item.add", { specialListId: -2, tempId: -6, name: "Rental house", mode: "bought", price: 42000 }),
    ]);
    expect(created.acks.map((ack: any) => ack.status)).toEqual(["applied", "applied"]);
    const specialListId = created.ids["-2"];
    const charcoal = created.ids["-5"];
    expect(specialListOf(created).code).toMatch(/^[A-Z2-9]{6}$/);
    expect(specialListOf(created).members.map((member: any) => member.status)).toEqual(["joined", "invited", "invited"]);

    const invited = await sync(lea, []);
    expect(specialListOf(invited).members.find((member: any) => member.id === specialListOf(invited).meId).name).toBe("Léa");
    expect(specialListOf(invited).code).toBeNull();

    const joined = await sync(lea, [
      op("specialList.answer", { specialListId, join: true }),
      op("specialList.item", { specialListId, itemId: charcoal, action: "take" }),
      op("specialList.item", { specialListId, itemId: charcoal, action: "buy", price: 1000 }),
    ]);
    expect(joined.acks.every((ack: any) => ack.status === "applied")).toBe(true);
    const kinds = specialListOf(joined).events.map((event: any) => event.kind);
    expect(kinds).toEqual(["created", "invited", "item.pile", "item.bought", "joined", "took", "bought"]);

    const again = await sync(lea, [op("specialList.item", { specialListId, itemId: charcoal, action: "take" })]);
    expect(again.acks[0].status).toBe("rejected");

    const ended = await sync(maxime, [op("specialList.close", { specialListId, step: "end" })]);
    const specialList = specialListOf(ended);
    expect(specialList.status).toBe("settling");
    const leaId = specialList.members.find((member: any) => member.name === "Léa").id;
    expect(specialList.debts).toEqual([{ fromId: leaId, toId: specialList.meId, amount: 20500 }]);

    await sync(lea, [op("specialList.pay", { specialListId, tempId: -7, kind: "pay", toId: specialList.meId, amount: 20500, method: "transfer" })]);
    const paymentId = specialListOf(await sync(maxime, [])).payments[0].id;
    const settled = await sync(maxime, [op("specialList.pay", { specialListId, paymentId, accept: true })]);
    expect(specialListOf(settled).status).toBe("archived");
  });

  it("stops sending a special list 30 days after it was archived or 60 days after its last event, and lists it as kept", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: SPECIAL_LISTS_ID, source: "gift" });
    const created = await sync(maxime, [
      op("specialList.create", { tempId: -2, title: "Archived", startsOn: day(0), endsOn: day(1) }),
      op("specialList.create", { tempId: -3, title: "Idle", startsOn: day(0), endsOn: day(1) }),
      op("specialList.create", { tempId: -4, title: "Recent", startsOn: day(0), endsOn: day(1) }),
    ]);
    const [archived, idle, recent] = [created.ids["-2"], created.ids["-3"], created.ids["-4"]];
    await AppDataSource.getRepository(SpecialListEntity).update(archived, { status: "archived", archivedAt: new Date(Date.now() - 31 * 86400000) });
    await AppDataSource.getRepository(SpecialListEventEntity).update({ specialListId: idle }, { at: new Date(Date.now() - 61 * 86400000) });
    await AppDataSource.getRepository(SpecialListEntity).update(recent, { status: "archived", archivedAt: new Date(Date.now() - 29 * 86400000) });

    const snapshot = (await sync(maxime, [])).snapshot;
    expect(snapshot.specialLists.map((specialList: any) => specialList.id)).toEqual([recent]);
    expect(snapshot.specialListsKept).toEqual([archived, idle]);
  });

  it("ends special lists whose end date has passed", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: SPECIAL_LISTS_ID, source: "gift" });
    const created = await sync(maxime, [op("specialList.create", { tempId: -2, title: "Solo", startsOn: day(0), endsOn: day(0), shared: false })]);
    await AppDataSource.getRepository(SpecialListEntity).update(created.ids["-2"], { startsOn: day(-3), endsOn: day(-1) });
    await runSpecialListLoop();
    const specialList = await AppDataSource.getRepository(SpecialListEntity).findOneByOrFail({ id: created.ids["-2"] });
    expect(specialList.status).toBe("archived");
  });
});
