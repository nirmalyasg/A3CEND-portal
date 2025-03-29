import { Router } from 'express';
import profileRouter from './profile-route';
import sessionsRouter from './sessions-route';

const router = Router();

// Mount coach-specific routes
router.use('/', profileRouter);
router.use('/', sessionsRouter);

export default router;