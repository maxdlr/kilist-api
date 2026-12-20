import { POPUPS_ID } from "@/api/prizes/catalog";
import createUser from "@/api/users/services/createUser";
import PopupEntity from "@/entities/PopupEntity";
import PopupEventEntity from "@/entities/PopupEventEntity";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import { AppDataSource } from "@/services/database/datasource";
import { randomUUID } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SyncOpInput } from "@/api/sync/helpers";
import runSync from "@/api/sync/services/runSync";
import runPopupLoop from "../services/runPopupLoop";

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

const popupOf = (response: any) => response.snapshot.popups[0];

beforeEach(async () => {
  maxime = await make("maxime");
  lea = await make("lea");
});

describe("pop-up lists", () => {
  it("refuses to create without premium or the pop-up unlock", async () => {
    const response = await sync(maxime, [op("popup.create", { tempId: -2, title: "Biarritz", startsOn: day(0), endsOn: day(3) })]);
    expect(response.acks[0].status).toBe("rejected");
    expect(response.snapshot.popups).toEqual([]);
    expect(response.snapshot.prizes.features.popups).toBe(false);
  });

  it("runs a whole pop-up: invite, join, take, buy, end, pay, archive", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: POPUPS_ID, source: "purchase" });

    const created = await sync(maxime, [
      op("popup.create", {
        tempId: -2,
        title: "Biarritz week",
        startsOn: day(0),
        endsOn: day(3),
        template: "trip",
        members: [{ tempId: -3, name: "Léa", email: "lea@example.com" }, { tempId: -4, name: "Sam" }],
        items: [{ tempId: -5, name: "Charcoal", estimate: 700 }],
      }),
      op("popup.item.add", { popupId: -2, tempId: -6, name: "Rental house", mode: "bought", price: 42000 }),
    ]);
    expect(created.acks.map((ack: any) => ack.status)).toEqual(["applied", "applied"]);
    const popupId = created.ids["-2"];
    const charcoal = created.ids["-5"];
    expect(popupOf(created).code).toMatch(/^[A-Z2-9]{6}$/);
    expect(popupOf(created).members.map((member: any) => member.status)).toEqual(["joined", "invited", "invited"]);

    const invited = await sync(lea, []);
    expect(popupOf(invited).members.find((member: any) => member.id === popupOf(invited).meId).name).toBe("Léa");
    expect(popupOf(invited).code).toBeNull();

    const joined = await sync(lea, [
      op("popup.answer", { popupId, join: true }),
      op("popup.item", { popupId, itemId: charcoal, action: "take" }),
      op("popup.item", { popupId, itemId: charcoal, action: "buy", price: 1000 }),
    ]);
    expect(joined.acks.every((ack: any) => ack.status === "applied")).toBe(true);
    const kinds = popupOf(joined).events.map((event: any) => event.kind);
    expect(kinds).toEqual(["created", "invited", "item.pile", "item.bought", "joined", "took", "bought"]);

    const again = await sync(lea, [op("popup.item", { popupId, itemId: charcoal, action: "take" })]);
    expect(again.acks[0].status).toBe("rejected");

    const ended = await sync(maxime, [op("popup.close", { popupId, step: "end" })]);
    const popup = popupOf(ended);
    expect(popup.status).toBe("settling");
    const leaId = popup.members.find((member: any) => member.name === "Léa").id;
    expect(popup.debts).toEqual([{ fromId: leaId, toId: popup.meId, amount: 20500 }]);

    await sync(lea, [op("popup.pay", { popupId, tempId: -7, kind: "pay", toId: popup.meId, amount: 20500, method: "transfer" })]);
    const paymentId = popupOf(await sync(maxime, [])).payments[0].id;
    const settled = await sync(maxime, [op("popup.pay", { popupId, paymentId, accept: true })]);
    expect(popupOf(settled).status).toBe("archived");
  });

  it("stops sending a pop-up 30 days after it was archived or 60 days after its last event, and lists it as kept", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: POPUPS_ID, source: "gift" });
    const created = await sync(maxime, [
      op("popup.create", { tempId: -2, title: "Archived", startsOn: day(0), endsOn: day(1) }),
      op("popup.create", { tempId: -3, title: "Idle", startsOn: day(0), endsOn: day(1) }),
      op("popup.create", { tempId: -4, title: "Recent", startsOn: day(0), endsOn: day(1) }),
    ]);
    const [archived, idle, recent] = [created.ids["-2"], created.ids["-3"], created.ids["-4"]];
    await AppDataSource.getRepository(PopupEntity).update(archived, { status: "archived", archivedAt: new Date(Date.now() - 31 * 86400000) });
    await AppDataSource.getRepository(PopupEventEntity).update({ popupId: idle }, { at: new Date(Date.now() - 61 * 86400000) });
    await AppDataSource.getRepository(PopupEntity).update(recent, { status: "archived", archivedAt: new Date(Date.now() - 29 * 86400000) });

    const snapshot = (await sync(maxime, [])).snapshot;
    expect(snapshot.popups.map((popup: any) => popup.id)).toEqual([recent]);
    expect(snapshot.popupsKept).toEqual([archived, idle]);
  });

  it("ends pop-ups whose end date has passed", async () => {
    await AppDataSource.getRepository(UnlockEntity).save({ user: { id: maxime.id } as UserEntity, prizeId: POPUPS_ID, source: "gift" });
    const created = await sync(maxime, [op("popup.create", { tempId: -2, title: "Solo", startsOn: day(0), endsOn: day(0), shared: false })]);
    await AppDataSource.getRepository(PopupEntity).update(created.ids["-2"], { startsOn: day(-3), endsOn: day(-1) });
    await runPopupLoop();
    const popup = await AppDataSource.getRepository(PopupEntity).findOneByOrFail({ id: created.ids["-2"] });
    expect(popup.status).toBe("archived");
  });
});
