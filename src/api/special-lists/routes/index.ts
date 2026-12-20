import authenticate from "@/middlewares/authenticate";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import joinSpecialListCode from "../controllers/joinSpecialListCode";
import readSpecialListCode from "../controllers/readSpecialListCode";

const router = Router();

const codeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/code/:code", codeLimiter, authenticate, [readSpecialListCode]);
router.post("/code/:code/join", codeLimiter, authenticate, [joinSpecialListCode]);

export default router;
