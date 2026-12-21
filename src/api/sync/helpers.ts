export const MAX_OPS_PER_SYNC = 100;
export const MAX_OP_AGE_MS = 30 * 24 * 3600000;
export const OP_RETENTION_MS = 60 * 24 * 3600000;

/** Ops of features removed in 1.1.0 that older builds may still have queued. */
export const RETIRED_OPS = ["race.answer", "shop.start", "shop.clock", "shop.buy", "shop.snooze", "shop.cancel", "me.skin"];

export const isRetiredOp = (type: string) => RETIRED_OPS.includes(type) || type.startsWith("specialList.");

export type SyncOpInput = {
  id: string;
  type: string;
  at: string;
  payload?: Record<string, any>;
};

export type SyncAck = {
  id: string;
  status: "applied" | "rejected";
};

export const resolveOpTime = (rawAt: unknown, skewMs: number, nowMs: number) => {
  const at = Date.parse(String(rawAt));
  if (Number.isNaN(at)) return new Date(nowMs);
  return new Date(Math.min(at + skewMs, nowMs));
};

export const clockSkew = (sentAt: unknown, nowMs: number) => {
  const sent = Date.parse(String(sentAt));
  return Number.isNaN(sent) ? 0 : nowMs - sent;
};

export const isRejection = (error: unknown) =>
  isApiError(error) && error.status >= 400 && error.status < 500;
