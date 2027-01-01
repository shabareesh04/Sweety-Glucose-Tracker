import { Router } from 'express';
import { getReport } from '../controllers/reportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// Every report endpoint requires a logged-in user
router.use(requireAuth);

router.get('/', getReport);

export default router;
