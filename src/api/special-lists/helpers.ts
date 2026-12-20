import { emailSettings } from "@/api/emails/helpers";
import { SpecialListDebt, SpecialListSettings } from "@/entities/SpecialListEntity";
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { CUSTOM_PRESET, SPECIAL_LIST_LIMITS, SPECIAL_LIST_PRESETS } from "./catalog";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

export const specialListWebBase = () => process.env.SPECIAL_LIST_WEB_URL ?? `${emailSettings().appUrl ?? ""}/p`;

export const formatMoney = (amount: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency }).format(amount / 100);

export const formatCode = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;

export const datesLabel = (startsOn: string, endsOn: string, lang: string) => {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const day = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(new Date(`${value}T00:00:00Z`));
  const sameMonth = startsOn.slice(0, 7) === endsOn.slice(0, 7);
  if (lang === "fr") return `${day(startsOn, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })} → ${day(endsOn, { day: "numeric", month: "short" })}`;
  return `${day(startsOn, { day: "numeric", month: "short" })} → ${day(endsOn, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })}`;
};

export const isActive = (member: { status: string }) => member.status === "invited" || member.status === "joined";

export const nameTaken = (members: { id: number; name: string; status: string }[], name: string, except?: number) =>
  members.some((member) => member.id !== except && isActive(member) && member.name.toLowerCase() === name.toLowerCase());

export const invalid = () => UserError(400, "specialLists.invalid");

export const cleanText = (value: unknown, max: number) => {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
};

export const requireText = (value: unknown, max: number) => {
  const text = cleanText(value, max);
  if (!text) throw invalid();
  return text;
};

export const cleanEmail = (value: unknown) => {
  const email = cleanText(value, 255)?.toLowerCase() ?? null;
  if (email && !EMAIL_PATTERN.test(email)) throw invalid();
  return email;
};

export const cents = (value: unknown) => {
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 0 || amount > SPECIAL_LIST_LIMITS.maxCents) throw invalid();
  return amount;
};

export const optionalCents = (value: unknown) => (value === null || value === undefined ? null : cents(value));

export const isDay = (value: unknown): value is string =>
  typeof value === "string" && DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const dayOf = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (day: string, days: number) =>
  dayOf(new Date(Date.parse(`${day}T00:00:00Z`) + days * 86400000));

export const checkDates = (startsOn: unknown, endsOn: unknown) => {
  if (!isDay(startsOn) || !isDay(endsOn) || endsOn < startsOn) throw invalid();
  if (endsOn > addDays(startsOn, SPECIAL_LIST_LIMITS.maxDays)) throw invalid();
  return { startsOn, endsOn };
};

export const isOver = (endsOn: string, now: Date) => dayOf(now) > endsOn;

export const newCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

export const normaliseCode = (value: unknown) =>
  typeof value === "string" ? value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH) : "";

const signMember = (memberId: number) =>
  createHmac("sha256", process.env.COOKIE_SECRET || "kilist").update(`specialList-member:${memberId}`).digest("base64url").slice(0, 22);

export const memberToken = (memberId: number) => `${memberId}.${signMember(memberId)}`;

export const memberFromToken = (value: unknown) => {
  if (typeof value !== "string") return null;
  const [id, signature] = value.split(".");
  const memberId = Number(id);
  if (!Number.isInteger(memberId) || memberId <= 0 || !signature) return null;
  const expected = Buffer.from(signMember(memberId));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? memberId : null;
};

export const settingsFor =(preset: string, current?: SpecialListSettings, changes?: unknown): SpecialListSettings => {
  const base: SpecialListSettings = { ...(SPECIAL_LIST_PRESETS[preset] ?? current ?? SPECIAL_LIST_PRESETS.friends!) };
  if (preset !== CUSTOM_PRESET || !changes || typeof changes !== "object") return base;
  for (const key of Object.keys(base) as (keyof SpecialListSettings)[]) {
    const value = (changes as Record<string, unknown>)[key];
    if (typeof value === "boolean") base[key] = value;
  }
  return base;
};

export const isPreset = (value: unknown): value is string =>
  typeof value === "string" && (value === CUSTOM_PRESET || value in SPECIAL_LIST_PRESETS);

type MoneyMember = { id: number; status: string };
type MoneyItem = { status: string; price: number | null; shared: boolean; holderId: number | null };
type MoneyPayment = { fromId: number; toId: number; amount: number; status: string };

export const spentBy = (items: MoneyItem[]) => {
  const paid = new Map<number, number>();
  for (const item of items) {
    if (item.status !== "bought" || !item.shared || item.holderId === null) continue;
    paid.set(item.holderId, (paid.get(item.holderId) ?? 0) + (item.price ?? 0));
  }
  return paid;
};

export const shareOut = (total: number, ids: number[]) => {
  const sorted = [...ids].sort((a, b) => a - b);
  const base = sorted.length ? Math.floor(total / sorted.length) : 0;
  const rest = total - base * sorted.length;
  return new Map(sorted.map((id, index) => [id, base + (index < rest ? 1 : 0)]));
};

export const splitTotals = (members: MoneyMember[], items: MoneyItem[]) => {
  const paid = spentBy(items);
  const ids = members
    .filter((member) => member.status === "joined" || (paid.get(member.id) ?? 0) > 0)
    .map((member) => member.id);
  const total = [...paid.values()].reduce((sum, amount) => sum + amount, 0);
  const shares = shareOut(total, ids);
  return { total, share: ids.length ? Math.floor(total / ids.length) : 0, paid, shares, ids };
};

export const planDebts = (balances: Map<number, number>): SpecialListDebt[] => {
  type Side = { id: number; left: number };
  const order = (list: Side[]) => list.sort((a, b) => b.left - a.left || a.id - b.id);
  const debtors = order([...balances].filter(([, value]) => value < 0).map(([id, value]) => ({ id, left: -value })));
  const creditors = order([...balances].filter(([, value]) => value > 0).map(([id, value]) => ({ id, left: value })));
  const debts: SpecialListDebt[] = [];
  for (let d = 0, c = 0; d < debtors.length && c < creditors.length; ) {
    const debtor = debtors[d]!;
    const creditor = creditors[c]!;
    const amount = Math.min(debtor.left, creditor.left);
    if (amount > 0) debts.push({ fromId: debtor.id, toId: creditor.id, amount });
    debtor.left -= amount;
    creditor.left -= amount;
    if (debtor.left === 0) d += 1;
    if (creditor.left === 0) c += 1;
  }
  return debts;
};

export const computeDebts = (members: MoneyMember[], items: MoneyItem[]) => {
  const { paid, shares } = splitTotals(members, items);
  const balances = new Map<number, number>();
  for (const [id, share] of shares) balances.set(id, (paid.get(id) ?? 0) - share);
  return planDebts(balances);
};

export const openDebts = (debts: SpecialListDebt[], payments: MoneyPayment[]) =>
  debts.map((debt) => {
    const settled = payments
      .filter((p) => p.status === "confirmed" && p.fromId === debt.fromId && p.toId === debt.toId)
      .reduce((sum, p) => sum + p.amount, 0);
    return { ...debt, open: Math.max(0, debt.amount - settled) };
  });

export const isSettled = (debts: SpecialListDebt[], payments: MoneyPayment[]) =>
  openDebts(debts, payments).every((debt) => debt.open === 0) &&
  !payments.some((payment) => payment.status === "claimed");
