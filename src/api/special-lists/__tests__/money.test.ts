import { describe, expect, it } from "vitest";
import { computeDebts, isSettled, openDebts, planDebts, shareOut, splitTotals } from "../helpers";

const MAXIME = 1;
const LEA = 2;
const TOM = 3;
const SAM = 4;

const members = [MAXIME, LEA, TOM, SAM].map((id) => ({ id, status: "joined" }));
const bought = (holderId: number, price: number, shared = true) => ({ status: "bought", price, shared, holderId });

const biarritz = [bought(MAXIME, 43190), bought(TOM, 17760), bought(LEA, 1440), bought(SAM, 16130), bought(TOM, 999, false)];

describe("special list money", () => {
  it("splits the shared spending equally and leaves personal items out", () => {
    const { total, share } = splitTotals(members, biarritz);
    expect(total).toBe(78520);
    expect(share).toBe(19630);
  });

  it("pays the one creditor back with the fewest payments", () => {
    expect(computeDebts(members, biarritz)).toEqual([
      { fromId: LEA, toId: MAXIME, amount: 18190 },
      { fromId: SAM, toId: MAXIME, amount: 3500 },
      { fromId: TOM, toId: MAXIME, amount: 1870 },
    ]);
  });

  it("spreads leftover cents over the lowest member ids", () => {
    expect([...shareOut(100, [3, 1, 2]).entries()]).toEqual([
      [1, 34],
      [2, 33],
      [3, 33],
    ]);
  });

  it("keeps a member who left in the split only if they paid", () => {
    const left = [...members, { id: 5, status: "left" }, { id: 6, status: "left" }];
    const { ids } = splitTotals(left, [...biarritz, bought(5, 400)]);
    expect(ids).toEqual([MAXIME, LEA, TOM, SAM, 5]);
  });

  it("matches several creditors deterministically", () => {
    const debts = planDebts(new Map([[1, 500], [2, 300], [3, -600], [4, -200]]));
    expect(debts).toEqual([
      { fromId: 3, toId: 1, amount: 500 },
      { fromId: 3, toId: 2, amount: 100 },
      { fromId: 4, toId: 2, amount: 200 },
    ]);
  });

  it("closes a debt only with confirmed payments", () => {
    const debts = [{ fromId: SAM, toId: MAXIME, amount: 3500 }];
    const part = { fromId: SAM, toId: MAXIME, amount: 2000, status: "confirmed" };
    expect(openDebts(debts, [part])[0]!.open).toBe(1500);
    expect(isSettled(debts, [part])).toBe(false);
    const rest = { ...part, amount: 1500, status: "claimed" };
    expect(isSettled(debts, [part, rest])).toBe(false);
    expect(isSettled(debts, [part, { ...rest, status: "confirmed" }])).toBe(true);
  });
});
