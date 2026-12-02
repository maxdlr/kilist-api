import UserEntity from "@/entities/UserEntity";
import { hasPrize, isPremium, PRIZES } from "./catalog";

export const userRef = (userId: number) => ({ id: userId }) as UserEntity;

export const buildCounter = (balance: number, owned: Set<string>, isAdmin = false, reserved = 0) => ({
  balance,
  reserved: Math.min(balance, reserved),
  premium: isPremium(owned),
  prizes: PRIZES.map((prize) => {
    const isOwned = hasPrize(prize, owned);
    return { ...prize, owned: isOwned, wearable: isOwned || isAdmin };
  }),
});
