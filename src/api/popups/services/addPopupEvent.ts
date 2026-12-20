import PopupEventEntity from "@/entities/PopupEventEntity";
import { EntityManager } from "typeorm";

type EventFields = { actorId?: number | null; itemId?: number | null; targetId?: number | null; data?: Record<string, unknown> | null };

const addPopupEvent = (m: EntityManager, popupId: number, kind: string, at: Date, fields: EventFields = {}) =>
  m.save(PopupEventEntity, {
    popupId,
    kind,
    at,
    actorId: fields.actorId ?? null,
    itemId: fields.itemId ?? null,
    targetId: fields.targetId ?? null,
    data: fields.data ?? null,
  });

export default addPopupEvent;
