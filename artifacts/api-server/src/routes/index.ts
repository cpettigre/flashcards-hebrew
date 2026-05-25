import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import decksRouter from "./decks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(decksRouter);

export default router;
