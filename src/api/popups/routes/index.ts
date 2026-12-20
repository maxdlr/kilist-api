import authenticate from "@/middlewares/authenticate";
import { Router } from "express";
import joinPopupCode from "../controllers/joinPopupCode";
import readPopupCode from "../controllers/readPopupCode";

const router = Router();

router.get("/code/:code", authenticate, [readPopupCode]);
router.post("/code/:code/join", authenticate, [joinPopupCode]);

export default router;
