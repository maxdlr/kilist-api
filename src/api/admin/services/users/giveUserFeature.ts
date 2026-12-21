import { findUnlock } from "@/api/unlocks/catalog";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import inTransaction from "@/helpers/inTransaction";
import { EntityManager } from "typeorm";
import logAction from "../actions/logAction";
import loadUser from "./loadUser";

const giveUserFeature = (admin: UserEntity, id: number, featureId: unknown, manager?: EntityManager) =>
  inTransaction(manager, async (m) => {
    const unlock = findUnlock(featureId);
    if (!unlock) throw ApiError(400, "Unknown feature");
    const user = await loadUser(id, m);
    if (await m.exists(UnlockEntity, { where: { user: { id }, prizeId: unlock.id } })) {
      throw ApiError(409, `${user.username} already has ${unlock.feature}`);
    }
    await m.save(UnlockEntity, { user: { id } as UserEntity, prizeId: unlock.id, source: "gift" });
    await logAction(admin, "user", id, `Gave ${unlock.feature} to ${user.username}`, m);
    return { featureId: unlock.id };
  });

export default giveUserFeature;
