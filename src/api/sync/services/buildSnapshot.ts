import { hideJoinCode, visibleJoinCode } from "@/api/households/helpers";
import findHouseholdMembers from "@/api/households/services/findHouseholdMembers";
import findList from "@/api/lists/services/findList";
import playedRounds from "@/api/swipe-list/services/playedRounds";
import findAllSwipeLists from "@/api/swipe-list/services/findAllSwipeLists";
import findUser from "@/api/users/services/findUser";
import FoodEntity from "@/entities/FoodEntity";
import FoodHistoryEntity from "@/entities/FoodHistoryEntity";
import UserEntity from "@/entities/UserEntity";
import findOwnedUnlockIds from "@/api/unlocks/services/findOwnedUnlockIds";
import { EntityManager } from "typeorm";

const buildSnapshot = async (authUser: UserEntity, m: EntityManager) => {
  const householdId = authUser.household.id;
  const user = await findUser({ id: authUser.id }, false, m);

  const members = await findHouseholdMembers(householdId, m);
  const mainList = await findList({ isMain: true, household: { id: householdId } }, m).catch(
    () => null,
  );

  const foods = await m.find(FoodEntity, {
    where: { household: { id: householdId } },
    loadRelationIds: { relations: ["lists"] },
    order: { id: "ASC" },
  });

  const histories = await m.find(FoodHistoryEntity, {
    where: { food: { household: { id: householdId } } },
    loadRelationIds: { relations: ["food", "user"] },
    order: { createdAt: "ASC", id: "ASC" },
  });
  const historiesByFood = new Map<number, { isInStock: boolean | null; at: Date; by: number | null }[]>();
  for (const history of histories) {
    const foodId = history.food as unknown as number;
    historiesByFood.set(foodId, [
      ...(historiesByFood.get(foodId) ?? []),
      {
        isInStock: history.isInStock,
        at: history.createdAt as Date,
        by: (history.user as unknown as number | null) ?? null,
      },
    ]);
  }

  const sessions = await findAllSwipeLists(
    { loadRelationIds: false, where: playedRounds(authUser.id, householdId) },
    m,
  );

  const unlocks = await findOwnedUnlockIds(authUser.id, m);

  return {
    user: hideJoinCode(user),
    household: {
      id: authUser.household.id,
      name: authUser.household.name,
      joinCode: visibleJoinCode(user, authUser.household),
      eaterProfiles: user.household.eaterProfiles ?? [],
      declinedSuggestions: user.household.declinedSuggestions ?? {},
      members: members.map((member) => ({
        id: member.id,
        username: member.username,
        type: member.type,
      })),
    },
    mainList: mainList && {
      id: mainList.id,
      title: mainList.title,
      description: mainList.description,
      isMain: mainList.isMain,
    },
    foods: foods.map((food) => ({
      id: food.id,
      name: food.name,
      note: food.note ?? null,
      imageUrl: food.imageUrl,
      icon: food.icon,
      barcodes: food.barcodes ?? [],
      quantity: food.quantity ?? null,
      aisle: food.aisle ?? null,
      inStockScore: food.inStockScore,
      lastBoughtAt: food.lastBoughtAt,
      boughtDates: food.boughtDates ?? [],
      frequencyDays: food.frequencyDays ?? null,
      lists: food.lists,
      histories: historiesByFood.get(food.id) ?? [],
    })),
    playedAt: sessions.map((session) => session.endedAt as Date),
    unlocks,
  };
};

export default buildSnapshot;
