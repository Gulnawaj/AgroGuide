import axios from 'axios';
import config from '../config/env.js';
import { getMarketPrices } from '../services/marketDataService.js';

/**
 * Get 3-day weather forecast for a specified district in India using OpenWeatherMap API.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getWeather(req, res, next) {
  try {
    const district = (req.query.district && req.query.district.trim()) || 'Delhi';

    // Step 1: Geocode using OpenWeatherMap direct geocoding API
    const geoUrl = `http://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
      district
    )},IN&limit=1&appid=${config.OPENWEATHER_API_KEY}`;

    let geoResponse;
    try {
      geoResponse = await axios.get(geoUrl, { timeout: 8000 });
    } catch (geoError) {
      const status = geoError.response?.status;
      const message = geoError.response?.data?.message || geoError.message;
      return res.status(status && status >= 400 && status < 500 ? status : 500).json({
        error: `Failed to geocode district: ${message}`,
      });
    }

    if (!geoResponse.data || !Array.isArray(geoResponse.data) || geoResponse.data.length === 0) {
      return res.status(404).json({ error: `Location not found for district: ${district}` });
    }

    const { lat, lon, name } = geoResponse.data[0];

    // Step 2: Get 5-day weather forecast with 3-hour step intervals
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${config.OPENWEATHER_API_KEY}&units=metric`;

    let forecastResponse;
    try {
      forecastResponse = await axios.get(forecastUrl, { timeout: 8000 });
    } catch (fcError) {
      const status = fcError.response?.status;
      const message = fcError.response?.data?.message || fcError.message;
      return res.status(status && status >= 400 && status < 500 ? status : 500).json({
        error: `Failed to retrieve weather forecast: ${message}`,
      });
    }

    // Step 3: Extract 3-day forecast by grouping entries into calendar days (taking one entry per day)
    const daysMap = new Map();
    const list = forecastResponse.data?.list || [];

    for (const entry of list) {
      const dateStr = entry.dt_txt
        ? entry.dt_txt.split(' ')[0]
        : new Date(entry.dt * 1000).toISOString().split('T')[0];

      if (!daysMap.has(dateStr)) {
        let rainMetric = 0;
        if (entry.rain && typeof entry.rain['3h'] === 'number') {
          rainMetric = entry.rain['3h'];
        } else if (typeof entry.pop === 'number') {
          rainMetric = Math.round(entry.pop * 100);
        }

        daysMap.set(dateStr, {
          date: dateStr,
          temperature: Math.round(entry.main?.temp ?? 0),
          humidity: entry.main?.humidity ?? 0,
          rain: rainMetric,
          description: entry.weather?.[0]?.description || '',
          icon: entry.weather?.[0]?.icon || '',
        });
      }

      if (daysMap.size >= 3) {
        break;
      }
    }

    const forecast = Array.from(daysMap.values());

    return res.status(200).json({
      district: name || district,
      forecast,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get live commodity mandi market rates directly from market data service.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getMandiPrices(req, res, next) {
  try {
    const commodity = req.query.commodity ? String(req.query.commodity).trim() : undefined;
    const state = req.query.state ? String(req.query.state).trim() : undefined;

    const pricesData = await getMarketPrices({ commodity, state });
    return res.status(200).json(pricesData);
  } catch (err) {
    next(err);
  }
}

export default {
  getWeather,
  getMandiPrices,
};
