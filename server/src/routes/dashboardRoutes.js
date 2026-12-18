import { Router } from 'express';
import { getStates, getStateData, getStateCropStats } from '../controllers/dashboardController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

// Protect all dashboard endpoints with authentication middleware
router.use(authMiddleware);

router.get('/states', getStates);
router.get('/:state/crop-stats', getStateCropStats);
router.get('/:state', getStateData);

export default router;
