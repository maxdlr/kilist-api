import { Router } from "express";
import rateLimit from "express-rate-limit";
import pickSpecialListWebName from "../controllers/pickSpecialListWebName";
import readSpecialListWebPage from "../controllers/readSpecialListWebPage";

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

router.get("/:code", pageLimiter, [readSpecialListWebPage]);
router.post("/:code", joinLimiter, [pickSpecialListWebName]);

export default router;
