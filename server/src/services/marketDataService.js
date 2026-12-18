import axios from 'axios';
import config from '../config/env.js';

/**
 * Normalizes an API mandi record into the standard format:
 * { commodity, market, state, minPrice, maxPrice, modalPrice, date }
 *
 * @param {Object} record - Raw record from data.gov.in or CEDA API
 * @returns {Object} Normalized record
 */
function normalizeRecord(record) {
  if (!record || typeof record !== 'object') {
    return null;
  }

  const rawMin = record.min_price ?? record.minPrice ?? record.Min_Price ?? record.min ?? 0;
  const rawMax = record.max_price ?? record.maxPrice ?? record.Max_Price ?? record.max ?? 0;
  const rawModal = record.modal_price ?? record.modalPrice ?? record.Modal_Price ?? record.modal ?? 0;

  const minPrice = Number(rawMin) || 0;
  const maxPrice = Number(rawMax) || 0;
  const modalPrice = Number(rawModal) || (minPrice && maxPrice ? Math.round((minPrice + maxPrice) / 2) : minPrice || maxPrice);

  const commodity = String(record.commodity ?? record.Commodity ?? '').trim();
  const market = String(record.market ?? record.Market ?? record.market_name ?? '').trim();
  const state = String(record.state ?? record.State ?? '').trim();
  const date = String(
    record.arrival_date ??
    record.arrivalDate ??
    record.date ??
    record.Date ??
    new Date().toISOString().split('T')[0]
  ).trim();

  return {
    commodity,
    market,
    state,
    minPrice,
    maxPrice,
    modalPrice,
    date
  };
}

/**
 * Realistic mock mandi data for major commodities in India (in INR per quintal).
 * Clearly labeled as mock data with realistic prices and mandi locations.
 */
const MOCK_PRICES = [
  {
    commodity: 'Rice',
    market: 'Karnal Mandi (Mock)',
    state: 'Haryana',
    minPrice: 2800,
    maxPrice: 3500,
    modalPrice: 3200,
    date: new Date().toISOString().split('T')[0]
  },
  {
    commodity: 'Wheat',
    market: 'Khanna Mandi (Mock)',
    state: 'Punjab',
    minPrice: 2275,
    maxPrice: 2600,
    modalPrice: 2450,
    date: new Date().toISOString().split('T')[0]
  },
  {
    commodity: 'Tomato',
    market: 'Kolar Mandi (Mock)',
    state: 'Karnataka',
    minPrice: 1200,
    maxPrice: 2200,
    modalPrice: 1800,
    date: new Date().toISOString().split('T')[0]
  },
  {
    commodity: 'Onion',
    market: 'Lasalgaon Mandi (Mock)',
    state: 'Maharashtra',
    minPrice: 1500,
    maxPrice: 2800,
    modalPrice: 2200,
    date: new Date().toISOString().split('T')[0]
  },
  {
    commodity: 'Potato',
    market: 'Agra Mandi (Mock)',
    state: 'Uttar Pradesh',
    minPrice: 1000,
    maxPrice: 1600,
    modalPrice: 1350,
    date: new Date().toISOString().split('T')[0]
  }
];

/**
 * Fetches market mandi prices for commodities.
 *
 * Sequence:
 * 1. Tries data.gov.in API with an 8-second timeout.
 * 2. If data.gov.in fails or returns empty, falls back to CEDA API with an 8-second timeout.
 * 3. Normalizes all results to { commodity, market, state, minPrice, maxPrice, modalPrice, date }.
 * 4. If both fail or return empty, returns mock data for Rice, Wheat, Tomato, Onion, Potato.
 *
 * @param {Object} [filters={}] - Optional query filters
 * @param {string} [filters.commodity] - Commodity name (e.g., 'Wheat', 'Rice')
 * @param {string} [filters.state] - State name (e.g., 'Punjab', 'Haryana')
 * @returns {Promise<{ prices: Array<Object>, isMock: boolean, mockPrices: Array<Object> }>}
 */
export async function getMarketPrices({ commodity, state } = {}) {
  // 1. First try data.gov.in API
  try {
    const resourceId = config?.DATAGOV_RESOURCE_ID || process.env.DATAGOV_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070';
    const dataGovUrl = `https://api.data.gov.in/resource/${resourceId}`;

    const params = {
      'api-key': config?.DATAGOV_API_KEY || process.env.DATAGOV_API_KEY || '',
      format: 'json',
      limit: 50
    };

    if (commodity && typeof commodity === 'string' && commodity.trim()) {
      params['filters[commodity]'] = commodity.trim();
    }

    if (state && typeof state === 'string' && state.trim()) {
      params['filters[state]'] = state.trim();
    }

    const response = await axios.get(dataGovUrl, {
      params,
      timeout: 8000
    });

    const rawRecords = response.data?.records || response.records;

    if (Array.isArray(rawRecords) && rawRecords.length > 0) {
      const normalizedPrices = rawRecords.map(normalizeRecord).filter(Boolean);
      if (normalizedPrices.length > 0) {
        return {
          prices: normalizedPrices,
          isMock: false,
          mockPrices: []
        };
      }
    }
  } catch (dataGovError) {
    // data.gov.in failed or timed out; proceed to fallback
  }

  // 2. If data.gov.in fails or returns empty, fall back to CEDA API
  try {
    const cedaUrl = 'https://api.ceda.com/mandi-prices';
    const cedaApiKey = config?.CEDA_API_KEY || process.env.CEDA_API_KEY || '';

    const headers = {};
    if (cedaApiKey) {
      headers['Authorization'] = `Bearer ${cedaApiKey}`;
      headers['x-api-key'] = cedaApiKey;
    }

    const cedaParams = {};
    if (commodity && typeof commodity === 'string' && commodity.trim()) {
      cedaParams.commodity = commodity.trim();
    }
    if (state && typeof state === 'string' && state.trim()) {
      cedaParams.state = state.trim();
    }

    const cedaResponse = await axios.get(cedaUrl, {
      headers,
      params: cedaParams,
      timeout: 8000
    });

    const rawCedaRecords = Array.isArray(cedaResponse.data)
      ? cedaResponse.data
      : (cedaResponse.data?.records || cedaResponse.data?.data || cedaResponse.data?.prices || cedaResponse.records || []);

    if (Array.isArray(rawCedaRecords) && rawCedaRecords.length > 0) {
      const normalizedPrices = rawCedaRecords.map(normalizeRecord).filter(Boolean);
      if (normalizedPrices.length > 0) {
        return {
          prices: normalizedPrices,
          isMock: false,
          mockPrices: []
        };
      }
    }
  } catch (cedaError) {
    // CEDA API failed or timed out; proceed to mock data fallback
  }

  // 4. If both fail, return mock data for Rice, Wheat, Tomato, Onion, Potato
  return {
    prices: [],
    isMock: true,
    mockPrices: MOCK_PRICES
  };
}

export default {
  getMarketPrices
};
