import { findFeature, hasFeature, POPUPS_ID } from "@/api/prizes/catalog";
import findOwnedPrizeIds from "@/api/prizes/services/findOwnedPrizeIds";
import { EntityManager } from "typeorm";

const popupAccess = async (userId: number, m: EntityManager, isAdmin = false) =>
  hasFeature(findFeature(POPUPS_ID)!, await findOwnedPrizeIds(userId, m), isAdmin);

export default popupAccess;
