import { Router } from 'express';
import { getWeather, getMandiPrices } from '../controllers/widgetController.js';

const router = Router();

router.get('/weather', getWeather);
router.get('/mandi', getMandiPrices);

export default router;
