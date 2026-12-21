import { describe, expect, it, vi } from "vitest";
import { afterCommit } from "../afterCommit";
import doTransaction from "../doTransaction";

describe("afterCommit", () => {
  it("runs once the transaction has committed", async () => {
    const task = vi.fn();
    await doTransaction(async (m) => {
      afterCommit(m, task);
      expect(task).not.toHaveBeenCalled();
    });
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("never runs when the transaction rolls back", async () => {
    const task = vi.fn();
    await expect(
      doTransaction(async (m) => {
        afterCommit(m, task);
        throw UserError(400, "validation.name.required");
      }),
    ).rejects.toMatchObject({ status: 400 });
    expect(task).not.toHaveBeenCalled();
  });

  it("keeps the committed result when a task fails", async () => {
    const result = await doTransaction(async (m) => {
      afterCommit(m, () => {
        throw new Error("push down");
      });
      return 42;
    });
    expect(result).toBe(42);
  });
});
