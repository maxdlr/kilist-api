import { PREMIUM_ID } from "@/api/prizes/catalog";
import skinAccess from "@/api/prizes/services/skinAccess";
import updateUserColumns from "@/api/users/services/updateUserColumns";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity, { DEFAULT_SKIN } from "@/entities/UserEntity";
import inTransaction from "@/helpers/inTransaction";
import { EntityManager } from "typeorm";
import logAction from "../actions/logAction";
import loadUser from "./loadUser";

const removeUserPremium = (admin: UserEntity, id: number, manager?: EntityManager) =>
  inTransaction(manager, async (m) => {
    const user = await loadUser(id, m);
    const result = await m.delete(UnlockEntity, { user: { id }, prizeId: PREMIUM_ID });
    if (!result.affected) throw Missing(`${user.username} doesn't have premium`);
    const reset = (await skinAccess(id, user.skin, m, user.type === "admin")) === "locked";
    if (reset) await updateUserColumns(id, { skin: DEFAULT_SKIN }, m);
    await logAction(admin, "user", id, `Took premium back from ${user.username}${reset ? " and switched them to Calm" : ""}`, m);
    return { premium: false };
  });

export default removeUserPremium;
