import { generate } from '../services/ollamaService.js';
import { getMarketPrices } from '../services/marketDataService.js';

const PRICE_KEYWORDS = [
  'price',
  'rate',
  'mandi',
  'today',
  'current',
  'cost',
  'market price',
  'भाव',
  'कीमत',
  'मंडी',
  'दाम',
  'बाजार',
];

const KNOWN_COMMODITIES = [
  { keyword: 'wheat', name: 'Wheat' },
  { keyword: 'गेहूं', name: 'Wheat' },
  { keyword: 'rice', name: 'Rice' },
  { keyword: 'चावल', name: 'Rice' },
  { keyword: 'paddy', name: 'Paddy' },
  { keyword: 'धान', name: 'Paddy' },
  { keyword: 'tomato', name: 'Tomato' },
  { keyword: 'टमाटर', name: 'Tomato' },
  { keyword: 'onion', name: 'Onion' },
  { keyword: 'प्याज', name: 'Onion' },
  { keyword: 'potato', name: 'Potato' },
  { keyword: 'आलू', name: 'Potato' },
  { keyword: 'cotton', name: 'Cotton' },
  { keyword: 'कपास', name: 'Cotton' },
  { keyword: 'soybean', name: 'Soyabean' },
  { keyword: 'सोयाबीन', name: 'Soyabean' },
  { keyword: 'mustard', name: 'Mustard' },
  { keyword: 'सरसों', name: 'Mustard' },
  { keyword: 'maize', name: 'Maize' },
  { keyword: 'मक्का', name: 'Maize' },
  { keyword: 'chana', name: 'Gram' },
  { keyword: 'gram', name: 'Gram' },
  { keyword: 'चना', name: 'Gram' },
  { keyword: 'sugarcane', name: 'Sugarcane' },
  { keyword: 'गन्ना', name: 'Sugarcane' },
  { keyword: 'groundnut', name: 'Groundnut' },
  { keyword: 'मूंगफली', name: 'Groundnut' },
  { keyword: 'moong', name: 'Moong' },
  { keyword: 'मूंग', name: 'Moong' },
  { keyword: 'urad', name: 'Urad' },
  { keyword: 'उड़द', name: 'Urad' },
  { keyword: 'arhar', name: 'Arhar' },
  { keyword: 'tur', name: 'Arhar' },
  { keyword: 'अरहर', name: 'Arhar' },
  { keyword: 'garlic', name: 'Garlic' },
  { keyword: 'लहसुन', name: 'Garlic' },
  { keyword: 'ginger', name: 'Ginger' },
  { keyword: 'अदरक', name: 'Ginger' },
  { keyword: 'chilli', name: 'Chillies' },
  { keyword: 'chillies', name: 'Chillies' },
  { keyword: 'मिर्च', name: 'Chillies' },
  { keyword: 'bajra', name: 'Bajra' },
  { keyword: 'बाजरा', name: 'Bajra' },
  { keyword: 'jowar', name: 'Jowar' },
  { keyword: 'ज्वार', name: 'Jowar' },
];

/**
 * Extracts a candidate agricultural commodity from the user query.
 *
 * @param {string} text
 * @returns {string|null}
 */
function extractCommodity(text) {
  const lower = text.toLowerCase();
  for (const entry of KNOWN_COMMODITIES) {
    if (lower.includes(entry.keyword.toLowerCase())) {
      return entry.name;
    }
  }
  return null;
}

/**
 * Process conversational agricultural queries with language support and optional live mandi data injection.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function askAI(req, res, next) {
  try {
    const { query, language = 'English' } = req.body || {};

    // Validate query exists and is a non-empty string
    if (!query || typeof query !== 'string' || query.trim() === '') {
      return res.status(400).json({ error: 'Query is required' });
    }

    const cleanQuery = query.trim();

    // Validate length <= 500 characters
    if (cleanQuery.length > 500) {
      return res.status(400).json({ error: 'Query must not exceed 500 characters' });
    }

    // Determine if it is a price-related query
    const lowerQuery = cleanQuery.toLowerCase();
    const isPriceQuery = PRICE_KEYWORDS.some((keyword) =>
      lowerQuery.includes(keyword.toLowerCase())
    );

    // Build base system prompt
    const hindiScriptNote =
      language.toLowerCase() === 'hindi' ? ' (use Devanagari script)' : '';
    let systemPrompt = `You are AgroGuide, an expert agricultural advisor for Indian farmers. You provide practical, accurate farming advice. Respond ONLY in ${language}${hindiScriptNote}. Keep answers concise and practical. If live market data is provided below, use it to answer and do not invent prices.`;

    if (isPriceQuery) {
      // Extract commodity name from query if possible
      const commodityName = extractCommodity(cleanQuery);

      // Call getMarketPrices with optional commodity filter
      const marketData = await getMarketPrices(
        commodityName ? { commodity: commodityName } : {}
      );

      const records =
        marketData?.prices && marketData.prices.length > 0
          ? marketData.prices
          : marketData?.mockPrices || [];

      // Format price data as context string
      let priceContext = '';
      if (Array.isArray(records) && records.length > 0) {
        const rows = records.slice(0, 12).map((item) => {
          return `- Commodity: ${item.commodity}, Market: ${item.market}, State: ${item.state}, Modal Price: Rs. ${item.modalPrice}/quintal (Min: Rs. ${item.minPrice}, Max: Rs. ${item.maxPrice}, Date: ${item.date})`;
        });
        priceContext = `\n\nLive Market Data:\n${rows.join('\n')}`;
      }

      // Append price context to system prompt
      if (priceContext) {
        systemPrompt += priceContext;
      }

      const answer = await generate(systemPrompt, cleanQuery);
      return res.status(200).json({ answer, source: 'live' });
    } else {
      const answer = await generate(systemPrompt, cleanQuery);
      return res.status(200).json({ answer, source: 'model' });
    }
  } catch (err) {
    next(err);
  }
}

export default {
  askAI,
};
