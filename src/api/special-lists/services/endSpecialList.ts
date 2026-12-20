import SpecialListEntity from "@/entities/SpecialListEntity";
import SpecialListItemEntity from "@/entities/SpecialListItemEntity";
import SpecialListMemberEntity from "@/entities/SpecialListMemberEntity";
import { EntityManager } from "typeorm";
import addSpecialListEvent from "./addSpecialListEvent";
import archiveSpecialList from "./archiveSpecialList";
import countSpecialList from "./countSpecialList";

const endSpecialList = async (m: EntityManager, specialList: SpecialListEntity, members: SpecialListMemberEntity[], at: Date, actorId: number | null = null) => {
  if (specialList.status !== "open") return;
  specialList.endedAt = at;
  await m.update(SpecialListEntity, specialList.id, { endedAt: at });
  await addSpecialListEvent(m, specialList.id, "ended", at, { actorId });
  if (!specialList.shared || !specialList.settings.split) {
    await archiveSpecialList(m, specialList, at, true);
    return;
  }
  if (await m.exists(SpecialListItemEntity, { where: { specialListId: specialList.id, status: "claimed" } })) {
    specialList.status = "counting";
    await m.update(SpecialListEntity, specialList.id, { status: "counting" });
    return;
  }
  await countSpecialList(m, specialList, members, at);
};

export default endSpecialList;
