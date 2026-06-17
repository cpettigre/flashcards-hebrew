import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import decksRouter from "./decks";
import verbsRouter from "./verbs";
import practiceListsRouter from "./practiceLists";
import fillInBlankRouter from "./fillInBlank";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(decksRouter);
router.use(verbsRouter);
router.use(practiceListsRouter);
router.use(fillInBlankRouter);

export default router;
