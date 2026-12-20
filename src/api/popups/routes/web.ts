import { Router } from "express";
import rateLimit from "express-rate-limit";
import pickPopupWebName from "../controllers/pickPopupWebName";
import readPopupWebPage from "../controllers/readPopupWebPage";

const router = Router();

const pageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
});

const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/:code", pageLimiter, [readPopupWebPage]);
router.post("/:code", joinLimiter, [pickPopupWebName]);

export default router;
