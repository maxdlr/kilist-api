import { SPECIAL_LIST_LOOP_MS } from "../catalog";
import runSpecialListLoop from "./runSpecialListLoop";

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

const tick = async () => {
  if (running) return;
  running = true;
  try {
    await runSpecialListLoop();
  } catch (error) {
    console.error("Special list loop failed", (error as Error)?.message ?? error);
  } finally {
    running = false;
  }
};

const startSpecialListLoop = () => {
  if (timer) return;
  timer = setInterval(tick, SPECIAL_LIST_LOOP_MS);
  timer.unref?.();
  tick();
};

export default startSpecialListLoop;
