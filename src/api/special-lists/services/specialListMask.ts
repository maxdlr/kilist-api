import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListEventEntity from "@/entities/SpecialListEventEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";

const ACTOR_BRINGS = ["took", "tookFrom", "bought", "fromHome", "gaveBack", "item.bring", "item.bought", "item.home", "countedAt", "dropped"];
const TARGET_BRINGS = ["tookFrom", "reassigned"];
const PRICE_FIELDS = ["price", "estimate"];

type Viewer = Pick<SpecialListMemberEntity, "id" | "role" | "status">;

/** What one member may see of a special list: the one place `hideBringers` and `showPrices` are applied, for the app and the web page alike. */
const specialListMask = (specialList: Pick<SpecialListEntity, "settings">, viewer: Viewer) => {
  const admin = viewer.role === "admin" && viewer.status === "joined";
  const hideBringers = specialList.settings.hideBringers && !admin;
  const hidePrices = !specialList.settings.showPrices && !admin;
  const holder = (id: number | null) => (hideBringers && id !== viewer.id ? null : id);

  const data = (kind: string, value: SpecialListEventEntity["data"]) => {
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
    item: <T extends Pick<SpecialListItemEntity, "estimate" | "price" | "holderId">>(item: T): T => ({
      ...item,
      estimate: hidePrices ? null : item.estimate,
      price: hidePrices ? null : item.price,
      holderId: holder(item.holderId),
    }),
    event: <T extends Pick<SpecialListEventEntity, "kind" | "actorId" | "targetId" | "data">>(event: T): T => ({
      ...event,
      actorId: ACTOR_BRINGS.includes(event.kind) ? holder(event.actorId) : event.actorId,
      targetId: TARGET_BRINGS.includes(event.kind) ? holder(event.targetId) : event.targetId,
      data: data(event.kind, event.data),
    }),
  };
};

export default specialListMask;
