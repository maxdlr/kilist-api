import { findFeature } from "@/api/prizes/catalog";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import inTransaction from "@/helpers/inTransaction";
import { EntityManager } from "typeorm";
import logAction from "../actions/logAction";
import loadUser from "./loadUser";

const giveUserFeature = (admin: UserEntity, id: number, featureId: unknown, manager?: EntityManager) =>
  inTransaction(manager, async (m) => {
    const feature = findFeature(featureId);
    if (!feature) throw ApiError(400, "Unknown feature");
    const user = await loadUser(id, m);
    if (await m.exists(UnlockEntity, { where: { user: { id }, prizeId: feature.id } })) {
      throw ApiError(409, `${user.username} already has ${feature.feature}`);
    }
    await m.save(UnlockEntity, { user: { id } as UserEntity, prizeId: feature.id, source: "gift" });
    await logAction(admin, "user", id, `Gave ${feature.feature} to ${user.username}`, m);
    return { featureId: feature.id };
  });

export default giveUserFeature;
