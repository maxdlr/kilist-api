import { PREMIUM_ID } from "@/api/prizes/catalog";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import inTransaction from "@/helpers/inTransaction";
import { EntityManager } from "typeorm";
import logAction from "../actions/logAction";
import loadUser from "./loadUser";

const giveUserPremium = (admin: UserEntity, id: number, manager?: EntityManager) =>
  inTransaction(manager, async (m) => {
    const user = await loadUser(id, m);
    if (await m.exists(UnlockEntity, { where: { user: { id }, prizeId: PREMIUM_ID } })) {
      throw ApiError(409, `${user.username} already has premium`);
    }
    await m.save(UnlockEntity, { user: { id } as UserEntity, prizeId: PREMIUM_ID, source: "gift" });
    await logAction(admin, "user", id, `Gave premium to ${user.username}`, m);
    return { premium: true };
  });

export default giveUserPremium;
