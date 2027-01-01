import { Router } from 'express';
import {
  createReading,
  getReadings,
  updateReading,
  deleteReading,
} from '../controllers/readingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// Every glucose reading endpoint requires a logged-in user
router.use(requireAuth);

router.post('/', createReading);
router.get('/', getReadings);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;
