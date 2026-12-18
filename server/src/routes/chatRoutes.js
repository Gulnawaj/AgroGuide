import { Router } from 'express';
import { askAI } from '../controllers/chatController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/', authMiddleware, askAI);

export default router;
