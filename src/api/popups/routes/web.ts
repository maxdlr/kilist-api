import { Router } from "express";
import pickPopupWebName from "../controllers/pickPopupWebName";
import readPopupWebPage from "../controllers/readPopupWebPage";

const router = Router();

router.get("/:code", [readPopupWebPage]);
router.post("/:code", [pickPopupWebName]);

export default router;
