import PopupEntity from "@/entities/PopupEntity";
import PopupEventEntity from "@/entities/PopupEventEntity";
import PopupItemEntity from "@/entities/PopupItemEntity";
import PopupMemberEntity from "@/entities/PopupMemberEntity";

const ACTOR_BRINGS = ["took", "tookFrom", "bought", "fromHome", "gaveBack", "item.bring", "item.bought", "item.home", "countedAt", "dropped"];
const TARGET_BRINGS = ["tookFrom", "reassigned"];
const PRICE_FIELDS = ["price", "estimate"];

type Viewer = Pick<PopupMemberEntity, "id" | "role" | "status">;

/** What one member may see of a pop-up: the one place `hideBringers` and `showPrices` are applied, for the app and the web page alike. */
const popupMask = (popup: Pick<PopupEntity, "settings">, viewer: Viewer) => {
  const admin = viewer.role === "admin" && viewer.status === "joined";
  const hideBringers = popup.settings.hideBringers && !admin;
  const hidePrices = !popup.settings.showPrices && !admin;
  const holder = (id: number | null) => (hideBringers && id !== viewer.id ? null : id);

  const data = (kind: string, value: PopupEventEntity["data"]) => {
    if (!value) return value;
    const copy: Record<string, unknown> = { ...value };
    if (hidePrices) {
      for (const field of PRICE_FIELDS) if (field in copy) copy[field] = null;
      if (kind === "corrected") copy.from = copy.to = null;
    }
    if (hideBringers && kind === "reassigned" && typeof copy.from === "number") copy.from = holder(copy.from);
    return copy;
  };

  return {
    admin,
    item: <T extends Pick<PopupItemEntity, "estimate" | "price" | "holderId">>(item: T): T => ({
      ...item,
      estimate: hidePrices ? null : item.estimate,
      price: hidePrices ? null : item.price,
      holderId: holder(item.holderId),
    }),
    event: <T extends Pick<PopupEventEntity, "kind" | "actorId" | "targetId" | "data">>(event: T): T => ({
      ...event,
      actorId: ACTOR_BRINGS.includes(event.kind) ? holder(event.actorId) : event.actorId,
      targetId: TARGET_BRINGS.includes(event.kind) ? holder(event.targetId) : event.targetId,
      data: data(event.kind, event.data),
    }),
  };
};

export default popupMask;
