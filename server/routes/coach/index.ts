import { Router } from "express";
import profileRouter from "./profile-route";
import sessionsRouter from "./sessions-route";
import notesRouter from "./notes-route";
import coachCalendarRouter from "./coach-calendar";
const router = Router();

// Mount coach-specific routes
router.use("/", profileRouter);
router.use("/", sessionsRouter);
router.use("/", notesRouter);
router.use("/calendar", coachCalendarRouter);

export default router;
