import { EntityManager } from "typeorm";

const pending = new WeakMap<EntityManager, (() => void)[]>();

/** Runs `task` once the transaction behind `m` has committed; never if it rolls back. Outside a transaction it runs at once. */
export const afterCommit = (m: EntityManager, task: () => void) => {
  if (!m.queryRunner?.isTransactionActive) return task();
  const tasks = pending.get(m);
  if (tasks) tasks.push(task);
  else pending.set(m, [task]);
};

export const takeAfterCommit = (m: EntityManager) => {
  const tasks = pending.get(m) ?? [];
  pending.delete(m);
  return tasks;
};
