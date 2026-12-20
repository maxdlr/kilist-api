import SpecialListEntity from "@/entities/SpecialListEntity";
import { EntityManager } from "typeorm";
import addSpecialListEvent from "./addSpecialListEvent";

const archiveSpecialList = async (m: EntityManager, specialList: SpecialListEntity, at: Date, settled: boolean, actorId: number | null = null) => {
  specialList.status = "archived";
  specialList.archivedAt = at;
  await m.update(SpecialListEntity, specialList.id, { status: "archived", archivedAt: at });
  await addSpecialListEvent(m, specialList.id, "archived", at, { actorId, data: { settled } });
};

export default archiveSpecialList;
