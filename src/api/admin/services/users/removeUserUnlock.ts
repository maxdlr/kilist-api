import { findUnlock } from "@/api/unlocks/catalog";
import UnlockEntity from "@/entities/UnlockEntity";
import UserEntity from "@/entities/UserEntity";
import inTransaction from "@/helpers/inTransaction";
import { EntityManager } from "typeorm";
import logAction from "../actions/logAction";
import loadUser from "./loadUser";

const removeUserUnlock = (admin: UserEntity, id: number, prizeId: string, manager?: EntityManager) =>
  inTransaction(manager, async (m) => {
    const user = await loadUser(id, m);
    const result = await m.delete(UnlockEntity, { user: { id }, prizeId });
    if (!result.affected) throw Missing(`${user.username} doesn't have ${prizeId}`);
    await logAction(admin, "user", id, `Took back ${findUnlock(prizeId)?.feature ?? prizeId} from ${user.username}`, m);
    return { removed: prizeId };
  });

export default removeUserUnlock;
