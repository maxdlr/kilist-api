import { UNLOCKS } from "@/api/unlocks/catalog";
import FoodEntity from "@/entities/FoodEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import ListEntity from "@/entities/ListEntity";
import RefreshTokenEntity from "@/entities/RefreshTokenEntity";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import UserRepository from "@/repositories/UserRepository";
import findManager from "@/utils/findManager";
import { EntityManager, IsNull, MoreThan } from "typeorm";
import recentActions from "../actions/recentActions";
import lastActiveByUser from "./lastActiveByUser";
import loadUser from "./loadUser";

const readAdminUser = async (id: number, manager?: EntityManager) => {
  const m = findManager(UserRepository, manager);
  const user = await loadUser(id, m);
  const householdId = user.household.id;

  const [answers, unlocks, sessions, lastActive, members, foods, lists] = await Promise.all([
    m.count(FoodHistoryEntity, { where: { user: { id } } }),
    m.find(UnlockEntity, { where: { user: { id } }, order: { createdAt: "ASC" } }),
    m.count(RefreshTokenEntity, { where: { userId: id, revokedOn: IsNull(), expireOn: MoreThan(new Date()) } }),
    lastActiveByUser([id], m),
    m.count(UserEntity, { where: { household: { id: householdId } } }),
    m.count(FoodEntity, { where: { household: { id: householdId } } }),
    m.count(ListEntity, { where: { household: { id: householdId } } }),
  ]);

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    type: user.type,
    language: user.language,
    deviceLanguage: user.deviceLanguage,
    createdAt: user.createdAt,
    lastActive: lastActive.get(id) ?? null,
    stats: { answers, sessions },
    household: { id: householdId, name: user.household.name ?? null, members, foods, lists },
    features: UNLOCKS.map((feature) => {
      const unlock = unlocks.find((entry) => entry.prizeId === feature.id);
      return { featureId: feature.id, feature: feature.feature, price: feature.price, owned: !!unlock, source: unlock?.source ?? null, at: unlock?.createdAt ?? null };
    }),
    actions: await recentActions("user", id, m),
  };
};

export default readAdminUser;
