import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import { EntityManager } from "typeorm";

type EventFields = { actorId?: number | null; itemId?: number | null; targetId?: number | null; data?: Record<string, unknown> | null };

const addSpecialListEvent = (m: EntityManager, specialListId: number, kind: string, at: Date, fields: EventFields = {}) =>
  m.save(SpecialListEventEntity, {
    specialListId,
    kind,
    at,
    actorId: fields.actorId ?? null,
    itemId: fields.itemId ?? null,
    targetId: fields.targetId ?? null,
    data: fields.data ?? null,
  });

export default addSpecialListEvent;
