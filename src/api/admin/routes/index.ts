import authenticate from "@/middlewares/authenticate";
import requireAdmin from "@/middlewares/requireAdmin";
import { Router } from "express";
import addFood from "../controllers/foods/addFood";
import addHousehold from "../controllers/households/addHousehold";
import addList from "../controllers/lists/addList";
import addListFoods from "../controllers/lists/addListFoods";
import addMember from "../controllers/households/addMember";
import addNews from "../controllers/news/addNews";
import browseNews from "../controllers/news/browseNews";
import cancelNews from "../controllers/news/cancelNews";
import editNews from "../controllers/news/editNews";
import readNews from "../controllers/news/readNews";
import testNews from "../controllers/news/testNews";
import addUser from "../controllers/users/addUser";
import browseActions from "../controllers/stats/browseActions";
import browseEmailHistory from "../controllers/emails/browseEmailHistory";
import browseEmailTemplates from "../controllers/emails/browseEmailTemplates";
import readEmailTemplate from "../controllers/emails/readEmailTemplate";
import browseFoods from "../controllers/foods/browseFoods";
import browseHouseholds from "../controllers/households/browseHouseholds";
import browseJobs from "../controllers/jobs/browseJobs";
import browseLists from "../controllers/lists/browseLists";
import browseUsers from "../controllers/users/browseUsers";
import deleteFood from "../controllers/foods/deleteFood";
import deleteHousehold from "../controllers/households/deleteHousehold";
import deleteList from "../controllers/lists/deleteList";
import deleteUser from "../controllers/users/deleteUser";
import editFood from "../controllers/foods/editFood";
import editList from "../controllers/lists/editList";
import editUser from "../controllers/users/editUser";
import logOutUser from "../controllers/users/logOutUser";
import matchIcons from "../controllers/foods/matchIcons";
import moveUser from "../controllers/users/moveUser";
import newJoinCode from "../controllers/households/newJoinCode";
import readFood from "../controllers/foods/readFood";
import readHousehold from "../controllers/households/readHousehold";
import readList from "../controllers/lists/readList";
import readInstallStats from "../controllers/stats/readInstallStats";
import readStats from "../controllers/stats/readStats";
import readUser from "../controllers/users/readUser";
import removeListFood from "../controllers/lists/removeListFood";
import removeMember from "../controllers/households/removeMember";
import removeUnlock from "../controllers/users/removeUnlock";
import giveFeature from "../controllers/users/giveFeature";
import renameHousehold from "../controllers/households/renameHousehold";
import resetFoodScore from "../controllers/foods/resetFoodScore";
import runJob from "../controllers/jobs/runJob";
import setAdmin from "../controllers/users/setAdmin";

const router = Router();
const admin = [authenticate, requireAdmin];

router.get("/jobs", ...admin, [browseJobs]);
router.post("/jobs/:id/run", ...admin, [runJob]);

router.get("/stats", ...admin, [readStats]);
router.get("/installs", ...admin, [readInstallStats]);
router.get("/actions", ...admin, [browseActions]);

router.get("/users", ...admin, [browseUsers]);
router.post("/users", ...admin, [addUser]);
router.get("/users/:id", ...admin, [readUser]);
router.put("/users/:id", ...admin, [editUser]);
router.put("/users/:id/admin", ...admin, [setAdmin]);
router.delete("/users/:id/unlocks/:prizeId", ...admin, [removeUnlock]);
router.post("/users/:id/features", ...admin, [giveFeature]);
router.put("/users/:id/household", ...admin, [moveUser]);
router.post("/users/:id/logout", ...admin, [logOutUser]);
router.delete("/users/:id", ...admin, [deleteUser]);

router.get("/households", ...admin, [browseHouseholds]);
router.post("/households", ...admin, [addHousehold]);
router.get("/households/:id", ...admin, [readHousehold]);
router.put("/households/:id", ...admin, [renameHousehold]);
router.post("/households/:id/join-code", ...admin, [newJoinCode]);
router.post("/households/:id/members", ...admin, [addMember]);
router.delete("/households/:id/members/:userId", ...admin, [removeMember]);
router.delete("/households/:id", ...admin, [deleteHousehold]);

router.get("/emails/templates", ...admin, [browseEmailTemplates]);
router.get("/emails/templates/:id", ...admin, [readEmailTemplate]);
router.get("/emails/history", ...admin, [browseEmailHistory]);

router.get("/news", ...admin, [browseNews]);
router.post("/news", ...admin, [addNews]);
router.post("/news/test", ...admin, [testNews]);
router.get("/news/:id", ...admin, [readNews]);
router.put("/news/:id", ...admin, [editNews]);
router.delete("/news/:id", ...admin, [cancelNews]);

router.get("/foods", ...admin, [browseFoods]);
router.post("/foods", ...admin, [addFood]);
router.post("/foods/match-icons", ...admin, [matchIcons]);
router.get("/foods/:id", ...admin, [readFood]);
router.put("/foods/:id", ...admin, [editFood]);
router.post("/foods/:id/reset-score", ...admin, [resetFoodScore]);
router.delete("/foods/:id", ...admin, [deleteFood]);

router.get("/lists", ...admin, [browseLists]);
router.post("/lists", ...admin, [addList]);
router.get("/lists/:id", ...admin, [readList]);
router.put("/lists/:id", ...admin, [editList]);
router.post("/lists/:id/foods", ...admin, [addListFoods]);
router.delete("/lists/:id/foods/:foodId", ...admin, [removeListFood]);
router.delete("/lists/:id", ...admin, [deleteList]);

export default router;
