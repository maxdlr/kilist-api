import { findFeature, hasFeature, SPECIAL_LISTS_ID } from "@/api/prizes/catalog";
import findOwnedPrizeIds from "@/api/prizes/services/findOwnedPrizeIds";
import { EntityManager } from "typeorm";

const specialListAccess = async (userId: number, m: EntityManager, isAdmin = false) =>
  hasFeature(findFeature(SPECIAL_LISTS_ID)!, await findOwnedPrizeIds(userId, m), isAdmin);

export default specialListAccess;
