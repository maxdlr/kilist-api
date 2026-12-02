import { EntityManager } from "typeorm";
import { hasPrize, prizeForSkin } from "../catalog";
import findOwnedPrizeIds from "./findOwnedPrizeIds";

export type SkinAccess = "unknown" | "locked" | "allowed";

const skinAccess = async (
  userId: number,
  skin: string,
  manager?: EntityManager,
  isAdmin = false,
): Promise<SkinAccess> => {
  const prize = prizeForSkin(skin);
  if (!prize) return "unknown";
  if (isAdmin || hasPrize(prize, new Set())) return "allowed";
  return hasPrize(prize, await findOwnedPrizeIds(userId, manager))
    ? "allowed"
    : "locked";
};

export default skinAccess;
