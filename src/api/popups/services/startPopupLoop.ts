import { POPUP_LOOP_MS } from "../catalog";
import runPopupLoop from "./runPopupLoop";

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

const tick = async () => {
  if (running) return;
  running = true;
  try {
    await runPopupLoop();
  } catch (error) {
    console.error("Pop-up loop failed", (error as Error)?.message ?? error);
  } finally {
    running = false;
  }
};

const startPopupLoop = () => {
  if (timer) return;
  timer = setInterval(tick, POPUP_LOOP_MS);
  timer.unref?.();
  tick();
};

export default startPopupLoop;
