import UserEntity from "@/entities/UserEntity";
import { FEATURES, hasFeature, hasPrize, isPremium, PRIZES } from "./catalog";

export const userRef = (userId: number) => ({ id: userId }) as UserEntity;

export const buildCounter = (balance: number, owned: Set<string>, isAdmin = false, reserved = 0) => ({
  balance,
  reserved: Math.min(balance, reserved),
  premium: isPremium(owned),
  features: Object.fromEntries(FEATURES.map((feature) => [feature.feature, hasFeature(feature, owned, isAdmin)])),
  prizes: PRIZES.map((prize) => {
    const isOwned = hasPrize(prize, owned);
    return { ...prize, owned: isOwned, wearable: isOwned || isAdmin };
  }),
});
