export type Unlock = { id: string; feature: "customTheme"; price: number; currency: "EUR" };

export const CUSTOM_THEME_ID = "feature:customTheme";

export const UNLOCKS: Unlock[] = [{ id: CUSTOM_THEME_ID, feature: "customTheme", price: 99, currency: "EUR" }];

export const findUnlock = (id: unknown) => UNLOCKS.find((unlock) => unlock.id === id);
