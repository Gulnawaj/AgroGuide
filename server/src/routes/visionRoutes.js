import { Router } from 'express';
import { scanCrop } from '../controllers/visionController.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import upload from '../middlewares/uploadMiddleware.js';

const router = Router();

router.post('/scan', authMiddleware, upload.single('image'), scanCrop);

export default router;
