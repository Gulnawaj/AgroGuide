import { Router } from 'express';
import {
  askAI,
  getChatHistory,
  clearChatHistory,
} from '../controllers/chatController.js';
import authMiddleware, { optionalAuthMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/', authMiddleware, askAI);
router.get('/history', optionalAuthMiddleware, getChatHistory);
router.delete('/history', optionalAuthMiddleware, clearChatHistory);

export default router;
