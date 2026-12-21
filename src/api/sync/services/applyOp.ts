import addOrMergeFood from "@/api/foods/services/addOrMergeFood";
import applySwipe from "@/api/foods/services/applySwipe";
import editFood from "@/api/foods/services/editFood";
import findFood from "@/api/foods/services/findFood";
import setFoodLevel from "@/api/foods/services/setFoodLevel";
import removeFoodsFromList from "@/api/lists/services/removeFoodsFromList";
import declineSuggestion from "@/api/households/services/declineSuggestion";
import setEaterProfiles from "@/api/households/services/setEaterProfiles";
import completeSwipeDay from "@/api/swipe-list/services/completeSwipeDay";
import updateUserColumns from "@/api/users/services/updateUserColumns";
import { choicesFor, findEvent } from "@/api/notifications/catalog";
import FoodEntity from "@/entities/FoodEntity";
import UserEntity from "@/entities/UserEntity";
import { parseTzOffset } from "@/helpers/localDay";
import { isLang } from "@/i18n";
import { EntityManager } from "typeorm";
import { isRetiredOp, SyncOpInput } from "../helpers";

const applyOp = async (
  user: UserEntity,
  op: SyncOpInput,
  at: Date,
  ids: Record<string, number>,
  m: EntityManager,
): Promise<Record<string, number> | null> => {
  const payload = op.payload ?? {};
  const householdId = user.household.id;

  const resolve = (value: unknown) => {
    const id = Number(value);
    if (!Number.isInteger(id)) throw ApiError("A valid id is required");
    if (id >= 0) return id;
    const mapped = ids[String(id)];
    if (mapped === undefined) throw Missing(`Unknown temporary id ${id}`);
    return mapped;
  };

  switch (op.type) {
    case "swipe":
      await applySwipe(
        {
          userId: user.id,
          householdId,
          foodId: resolve(payload.foodId),
          isInStock: payload.isInStock,
          at,
          replay: payload.replay === true,
        },
        m,
      );
      return null;

    case "swipe.complete":
      await completeSwipeDay(householdId, user.id, parseTzOffset(payload.tzOffset), at, m);
      return null;

    case "food.create": {
      const food = await addOrMergeFood(
        householdId,
        resolve(payload.listId),
        {
          name: payload.name,
          note: payload.note,
          quantity: payload.quantity,
          fromOnboarding: payload.fromOnboarding,
          product: payload.product,
          frequencyDays: payload.frequencyDays,
        },
        m,
      );
      if (payload.needed === true) {
        await applySwipe(
          { userId: user.id, householdId, foodId: food.id, isInStock: false, at },
          m,
        );
      }
      return { [String(payload.tempId)]: food.id };
    }

    case "food.edit": {
      const foodId = resolve(payload.foodId);
      const food = await findFood({ id: foodId, household: { id: householdId } }, m);
      if (!food) throw Missing(`Food with id ${foodId} not found`);
      if (food.editedAt && at < food.editedAt) return null;
      await editFood(
        householdId,
        foodId,
        {
          name: payload.name,
          note: payload.note,
          quantity: payload.quantity,
          aisle: payload.aisle,
          frequencyDays: payload.frequencyDays,
        },
        m,
      );
      await m.update(FoodEntity, foodId, { editedAt: at });
      return null;
    }

    case "food.setLevel":
      await setFoodLevel(
        { userId: user.id, householdId, foodId: resolve(payload.foodId), level: payload.level, at },
        m,
      );
      return null;

    case "food.remove":
      await removeFoodsFromList(
        householdId,
        resolve(payload.listId),
        (Array.isArray(payload.foodIds) ? payload.foodIds : []).map(resolve),
        m,
      );
      return null;

    case "me.language": {
      const language = payload.language ?? null;
      if (language !== null && !isLang(language)) {
        throw ApiError("language must be a supported language code or null");
      }
      await updateUserColumns(user.id, { language }, m);
      return null;
    }

    case "me.notifications": {
      const event = findEvent(payload.event);
      if (!event || !choicesFor(event).includes(payload.choice)) {
        throw UserError(400, "notifications.invalid");
      }
      const current = await m.findOne(UserEntity, { where: { id: user.id }, select: { id: true, notifications: true } });
      await updateUserColumns(user.id, { notifications: { ...(current?.notifications ?? {}), [event.id]: payload.choice } }, m);
      return null;
    }

    case "household.profiles":
      await setEaterProfiles(householdId, payload.profiles, m);
      return null;

    case "suggestion.decline":
      await declineSuggestion(householdId, payload.name, at, m);
      return null;

    default:
      if (isRetiredOp(op.type)) return null;
      throw ApiError(`Unknown sync operation ${op.type}`);
  }
};

export default applyOp;
