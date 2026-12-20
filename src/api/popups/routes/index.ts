import authenticate from "@/middlewares/authenticate";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import joinPopupCode from "../controllers/joinPopupCode";
import readPopupCode from "../controllers/readPopupCode";

const router = Router();

const codeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/code/:code", codeLimiter, authenticate, [readPopupCode]);
router.post("/code/:code/join", codeLimiter, authenticate, [joinPopupCode]);

export default router;
