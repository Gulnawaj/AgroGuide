import prisma from '../config/prismaClient.js';
import { generateTextAdvisory } from '../config/geminiClient.js';
import { generate as ollamaGenerate } from '../services/ollamaService.js';
import { getMarketPrices } from '../services/marketDataService.js';

const PRICE_KEYWORDS = [
  'price',
  'rate',
  'mandi',
  'today',
  'current',
  'market price',
  'भाव',
  'कीमत',
  'मंडी',
  'दाम',
  'बाजार',
  'bhav',
  'daam',
  'keemat',
];

const STOPWORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'what', 'which', 'who', 'whom', 'where', 'when', 'why', 'how',
  'can', 'could', 'would', 'should', 'will', 'do', 'does', 'did', 'for', 'from', 'with', 'about',
  'into', 'onto', 'upon', 'that', 'this', 'these', 'those', 'there', 'their', 'they', 'them', 'your',
  'you', 'our', 'and', 'but', 'not', 'have', 'has', 'had', 'tell', 'give', 'show', 'explain', 'please',
  'best', 'good', 'many', 'much', 'more', 'most', 'some', 'any', 'india', 'indian', 'farmer', 'farmers',
  'crop', 'crops', 'farming', 'agriculture', 'agricultural', 'cultivation', 'management', 'practice',
  'practices', 'system', 'systems', 'method', 'methods', 'ideal', 'range', 'effect', 'affect', 'cause',
  'reason', 'use', 'using', 'used', 'need', 'needed', 'help', 'grow', 'growing', 'plant', 'plants',
  'kya', 'hai', 'hain', 'kaise', 'kab', 'kahan',
  'kaun', 'mein', 'me', 'ke', 'ki', 'ko', 'ka', 'se', 'par', 'aur', 'batao', 'bataye', 'bataiye',
  'क्या', 'है', 'हैं', 'कैसे', 'कब', 'कहाँ', 'कौन', 'में', 'के', 'की', 'को', 'का', 'से', 'पर', 'और', 'बताएं', 'बताइए',
]);

const STATE_MATCHERS = [
  { canonical: 'Andhra Pradesh', aliases: ['andhra pradesh', 'andhra', 'a.p.'] },
  { canonical: 'Arunachal Pradesh', aliases: ['arunachal pradesh', 'arunachal'] },
  { canonical: 'Assam', aliases: ['assam'] },
  { canonical: 'Bihar', aliases: ['bihar', 'बिहार'] },
  { canonical: 'Chhattisgarh', aliases: ['chhattisgarh', 'छत्तीसगढ़'] },
  { canonical: 'Goa', aliases: ['goa'] },
  { canonical: 'Gujarat', aliases: ['gujarat', 'गुजरात'] },
  { canonical: 'Haryana', aliases: ['haryana', 'हरियाणा'] },
  { canonical: 'Himachal Pradesh', aliases: ['himachal pradesh', 'himachal'] },
  { canonical: 'Jharkhand', aliases: ['jharkhand', 'झारखंड'] },
  { canonical: 'Karnataka', aliases: ['karnataka', 'कर्नाटक'] },
  { canonical: 'Kerala', aliases: ['kerala', 'केरल'] },
  { canonical: 'Madhya Pradesh', aliases: ['madhya pradesh', 'मध्य प्रदेश'] },
  { canonical: 'Maharashtra', aliases: ['maharashtra', 'महाराष्ट्र'] },
  { canonical: 'Manipur', aliases: ['manipur'] },
  { canonical: 'Meghalaya', aliases: ['meghalaya'] },
  { canonical: 'Mizoram', aliases: ['mizoram'] },
  { canonical: 'Nagaland', aliases: ['nagaland'] },
  { canonical: 'Odisha', aliases: ['odisha', 'orissa', 'ओडिशा'] },
  { canonical: 'Punjab', aliases: ['punjab', 'पंजाब'] },
  { canonical: 'Rajasthan', aliases: ['rajasthan', 'राजस्थान'] },
  { canonical: 'Sikkim', aliases: ['sikkim'] },
  { canonical: 'Tamil Nadu', aliases: ['tamil nadu', 'tamilnadu', 'तमिलनाडु'] },
  { canonical: 'Telangana', aliases: ['telangana', 'तेलंगाना'] },
  { canonical: 'Tripura', aliases: ['tripura'] },
  { canonical: 'Uttar Pradesh', aliases: ['uttar pradesh', 'उत्तर प्रदेश'] },
  { canonical: 'Uttarakhand', aliases: ['uttarakhand', 'uttaranchal', 'उत्तराखंड'] },
  { canonical: 'West Bengal', aliases: ['west bengal', 'bengal', 'पश्चिम बंगाल'] },
  { canonical: 'Delhi', aliases: ['delhi', 'new delhi', 'दिल्ली'] },
  { canonical: 'Jammu and Kashmir', aliases: ['jammu and kashmir', 'jammu & kashmir', 'kashmir'] },
  { canonical: 'Ladakh', aliases: ['ladakh'] },
  { canonical: 'Chandigarh', aliases: ['chandigarh'] },
  { canonical: 'Puducherry', aliases: ['puducherry', 'pondicherry'] },
  { canonical: 'Andaman and Nicobar Islands', aliases: ['andaman and nicobar', 'andaman'] },
  { canonical: 'Dadra and Nagar Haveli and Daman and Diu', aliases: ['dadra and nagar haveli', 'daman and diu'] },
  { canonical: 'Lakshadweep', aliases: ['lakshadweep'] },
  { canonical: 'All India', aliases: ['all india', 'all-india', 'national', 'bharat', 'भारत'] },
];

const CROP_MATCHERS = [
  { dbTerms: ['Wheat'], aliases: ['wheat', 'gehun', 'gehu', 'गेहूं', 'गेहूँ'] },
  { dbTerms: ['Rice', 'Paddy'], aliases: ['rice', 'paddy', 'dhan', 'chawal', 'dhaan', 'धान', 'चावल'] },
  { dbTerms: ['Sugarcane'], aliases: ['sugarcane', 'ganna', 'गन्ना', 'ईख'] },
  { dbTerms: ['Cotton'], aliases: ['cotton', 'kapas', 'कपास', 'रुई'] },
  { dbTerms: ['Maize'], aliases: ['maize', 'corn', 'makka', 'bhutta', 'मक्का'] },
  { dbTerms: ['Rapeseed & Mustard', 'Mustard'], aliases: ['mustard', 'rapeseed', 'sarson', 'सरसों', 'राई'] },
  { dbTerms: ['Gram'], aliases: ['gram', 'chickpea', 'chana', 'चना'] },
  { dbTerms: ['Soybean', 'Soyabean'], aliases: ['soybean', 'soyabean', 'soya', 'सोयाबीन'] },
  { dbTerms: ['Groundnut'], aliases: ['groundnut', 'peanut', 'mungfali', 'moongfali', 'मूंगफली'] },
  { dbTerms: ['Bajra'], aliases: ['bajra', 'pearl millet', 'बाजरा'] },
  { dbTerms: ['Jowar'], aliases: ['jowar', 'sorghum', 'ज्वार'] },
  { dbTerms: ['Barley'], aliases: ['barley', 'jau', 'जौ'] },
  { dbTerms: ['Ragi'], aliases: ['ragi', 'finger millet', 'रागी'] },
  { dbTerms: ['Moong'], aliases: ['moong', 'mung', 'green gram', 'मूंग'] },
  { dbTerms: ['Urad'], aliases: ['urad', 'black gram', 'उड़द'] },
  { dbTerms: ['Tur', 'Arhar'], aliases: ['tur', 'arhar', 'pigeon pea', 'अरहर', 'तूर'] },
  { dbTerms: ['Lentil'], aliases: ['lentil', 'lentils', 'masoor', 'मसूर'] },
  { dbTerms: ['Sunflower'], aliases: ['sunflower', 'surajmukhi', 'सूरजमुखी'] },
  { dbTerms: ['Jute'], aliases: ['jute', 'patasan', 'जूट'] },
  { dbTerms: ['Total Pulses', 'Other Pulses'], aliases: ['pulses', 'dalhan', 'dal', 'दलहन', 'दाल'] },
  { dbTerms: ['Cereals'], aliases: ['cereals', 'cereal', 'anaj', 'अनाज'] },
  { dbTerms: ['Small Millets'], aliases: ['small millets', 'millets', 'millet', 'shree anna', 'श्री अन्न'] },
  { dbTerms: ['Tomato'], aliases: ['tomato', 'tamatar', 'टमाटर'] },
  { dbTerms: ['Potato'], aliases: ['potato', 'aaloo', 'aloo', 'आलू'] },
  { dbTerms: ['Onion'], aliases: ['onion', 'pyaz', 'pyaj', 'प्याज'] },
];

const HINGLISH_TOPIC_MAP = {
  mitti: 'soil',
  zameen: 'land',
  bhumi: 'land',
  upaj: 'yield',
  utpadakta: 'productivity',
  utpadan: 'production',
  paidawar: 'production',
  kshetrafal: 'area',
  rakba: 'area',
  khad: 'fertilizer',
  urvarak: 'fertilizer',
  sinchai: 'irrigation',
  pani: 'water',
  beej: 'seed',
  keet: 'pest',
  keeda: 'pest',
  rog: 'disease',
  bimari: 'disease',
  munafa: 'profit',
  labh: 'profit',
  horticulture: 'horticulture',
  bagwani: 'horticulture',
  sabzi: 'vegetable',
  phal: 'fruit',
  मिट्टी: 'soil',
  भूमि: 'land',
  उपज: 'yield',
  उत्पादकता: 'productivity',
  उत्पादन: 'production',
  क्षेत्रफल: 'area',
  खाद: 'fertilizer',
  उर्वरक: 'fertilizer',
  सिंचाई: 'irrigation',
  बीज: 'seed',
  कीट: 'pest',
  रोग: 'disease',
  लाभ: 'profit',
};

const METRIC_ALIASES = [
  { metric: 'Production', terms: ['production', 'utpadan', 'paidawar', 'उत्पादन', 'tonnes', 'lakh tonnes'] },
  { metric: 'Area', terms: ['area', 'kshetrafal', 'rakba', 'क्षेत्रफल', 'hectare', 'lakh ha'] },
  { metric: 'Yield', terms: ['yield', 'productivity', 'upaj', 'utpadakta', 'उपज', 'उत्पादकता', 'kg/ha'] },
];

/**
 * Extracts states, crops, metrics, and normalized search keywords from an English/Hindi/Hinglish query.
 *
 * @param {string} query
 */
function parseQueryIntent(query) {
  const lower = query.toLowerCase();

  const detectedStates = [];
  for (const entry of STATE_MATCHERS) {
    if (entry.aliases.some((alias) => lower.includes(alias))) {
      detectedStates.push(entry.canonical);
    }
  }

  const detectedCrops = [];
  for (const entry of CROP_MATCHERS) {
    if (entry.aliases.some((alias) => lower.includes(alias))) {
      detectedCrops.push(...entry.dbTerms);
    }
  }

  const detectedMetrics = [];
  for (const entry of METRIC_ALIASES) {
    if (entry.terms.some((t) => lower.includes(t))) {
      detectedMetrics.push(entry.metric);
    }
  }

  // Extract raw word tokens (Latin + Devanagari)
  const rawTokens = lower.match(/[\u0900-\u097Fa-z0-9-]+/g) || [];
  const searchTerms = new Set();

  for (const tok of rawTokens) {
    if (STOPWORDS.has(tok)) continue;
    const isDevanagari = /[\u0900-\u097F]/.test(tok);
    if ((isDevanagari && tok.length >= 2) || (!isDevanagari && tok.length >= 3)) {
      searchTerms.add(tok);
    }
    if (HINGLISH_TOPIC_MAP[tok]) {
      searchTerms.add(HINGLISH_TOPIC_MAP[tok]);
    }
  }

  for (const crop of detectedCrops) {
    searchTerms.add(crop.toLowerCase());
  }
  for (const st of detectedStates) {
    searchTerms.add(st.toLowerCase());
  }

  const wantsSoilOrLand = /\b(soil|fertile|non-fertile|land|mitti|zameen)\b|मिट्टी|भूमि/i.test(query);
  const wantsProfit = /\b(profit|profitability|income|earning|munafa|labh)\b|लाभ|मुनाफा/i.test(query);
  const wantsStats =
    detectedStates.length > 0 ||
    detectedCrops.length > 0 ||
    detectedMetrics.length > 0 ||
    wantsSoilOrLand ||
    wantsProfit;

  const isPriceQuery = PRICE_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));

  return {
    detectedStates: [...new Set(detectedStates)],
    detectedCrops: [...new Set(detectedCrops)],
    detectedMetrics: [...new Set(detectedMetrics)],
    searchTerms: Array.from(searchTerms).slice(0, 10),
    wantsSoilOrLand,
    wantsProfit,
    wantsStats,
    isPriceQuery,
  };
}

/**
 * Tier 1 Retrieval: queries structured agricultural tables and PDF knowledge_docs in PostgreSQL.
 *
 * @param {string} query
 * @param {ReturnType<typeof parseQueryIntent>} intent
 */
async function retrieveDatabaseContext(query, intent) {
  const {
    detectedStates,
    detectedCrops,
    detectedMetrics,
    searchTerms,
    wantsSoilOrLand,
    wantsProfit,
    wantsStats,
    isPriceQuery,
  } = intent;

  // 1. Build structured table promises
  const structuredPromises = [];

  if (wantsStats) {
    const cropStatWhere = {};
    if (detectedStates.length > 0) {
      cropStatWhere.state = { in: detectedStates, mode: 'insensitive' };
    }
    if (detectedCrops.length > 0) {
      cropStatWhere.crop = { in: detectedCrops, mode: 'insensitive' };
    }
    if (detectedMetrics.length > 0) {
      cropStatWhere.metric = { in: detectedMetrics, mode: 'insensitive' };
    }

    // Only query cropStat when at least state or crop was specified (or metric + keyword)
    if (detectedStates.length > 0 || detectedCrops.length > 0) {
      structuredPromises.push(
        prisma.cropStat.findMany({
          where: cropStatWhere,
          distinct: ['crop', 'state', 'year', 'season', 'metric'],
          orderBy: [{ year: 'desc' }, { crop: 'asc' }],
          take: 15,
        })
      );
    } else {
      structuredPromises.push(Promise.resolve([]));
    }

    if (detectedStates.length > 0 && (wantsSoilOrLand || detectedCrops.length === 0)) {
      structuredPromises.push(
        prisma.landUse.findMany({
          where: { state: { in: detectedStates, mode: 'insensitive' } },
          take: 5,
        }),
        prisma.soilType.findMany({
          where: { state: { in: detectedStates, mode: 'insensitive' } },
          take: 10,
        })
      );
    } else {
      structuredPromises.push(Promise.resolve([]), Promise.resolve([]));
    }

    if (detectedStates.length > 0 || detectedCrops.length > 0) {
      const stateCropWhere = {};
      if (detectedStates.length > 0) {
        stateCropWhere.state = { in: detectedStates, mode: 'insensitive' };
      }
      if (detectedCrops.length > 0) {
        stateCropWhere.crop = { in: detectedCrops, mode: 'insensitive' };
      }
      structuredPromises.push(
        prisma.stateCrop.findMany({
          where: stateCropWhere,
          orderBy: { production: 'desc' },
          take: 10,
        })
      );
    } else {
      structuredPromises.push(Promise.resolve([]));
    }

    if ((detectedStates.length > 0 || detectedCrops.length > 0) && (wantsProfit || detectedStates.length > 0)) {
      const profitWhere = {};
      if (detectedStates.length > 0) {
        profitWhere.state = { in: detectedStates, mode: 'insensitive' };
      }
      if (detectedCrops.length > 0) {
        profitWhere.crop = { in: detectedCrops, mode: 'insensitive' };
      }
      structuredPromises.push(
        prisma.cropProfitability.findMany({
          where: profitWhere,
          orderBy: { year: 'desc' },
          take: 10,
        })
      );
    } else {
      structuredPromises.push(Promise.resolve([]));
    }
  } else {
    structuredPromises.push(
      Promise.resolve([]),
      Promise.resolve([]),
      Promise.resolve([]),
      Promise.resolve([]),
      Promise.resolve([])
    );
  }

  // 2. Build knowledge_docs PDF chunk search promise
  const docSearchPromise =
    searchTerms.length > 0
      ? prisma.knowledgeDoc.findMany({
          where: {
            OR: searchTerms.flatMap((term) => [
              { content: { contains: term, mode: 'insensitive' } },
              { title: { contains: term, mode: 'insensitive' } },
            ]),
          },
          select: {
            id: true,
            title: true,
            sourceFile: true,
            pageNumber: true,
            language: true,
            content: true,
          },
          take: 80,
        })
      : Promise.resolve([]);

  // 3. Optional live mandi price lookup
  const pricePromise = isPriceQuery
    ? getMarketPrices(
        detectedCrops.length > 0 || detectedStates.length > 0
          ? {
              ...(detectedCrops[0] ? { commodity: detectedCrops[0] } : {}),
              ...(detectedStates[0] && detectedStates[0] !== 'All India'
                ? { state: detectedStates[0] }
                : {}),
            }
          : {}
      )
    : Promise.resolve(null);

  const [cropStats, landUses, soilTypes, stateCrops, cropProfits, candidateDocs, marketData] =
    await Promise.all([...structuredPromises, docSearchPromise, pricePromise]);

  // Rank candidate knowledge_docs chunks by keyword density & entity matches
  const lowerQuery = query.toLowerCase();
  const minMatchedTerms = searchTerms.length <= 2 ? searchTerms.length : Math.max(2, Math.ceil(searchTerms.length * 0.6));

  const scoredDocs = (candidateDocs || [])
    .map((doc) => {
      const textLower = `${doc.title} ${doc.content}`.toLowerCase();
      let score = 0;
      let matchedTermCount = 0;

      for (const term of searchTerms) {
        if (textLower.includes(term)) {
          matchedTermCount += 1;
          score += 3;
          if (doc.title.toLowerCase().includes(term)) score += 2;
        }
      }
      for (const crop of detectedCrops) {
        if (textLower.includes(crop.toLowerCase())) score += 4;
      }
      for (const st of detectedStates) {
        if (textLower.includes(st.toLowerCase())) score += 4;
      }
      if (lowerQuery.length > 10 && textLower.includes(lowerQuery.slice(0, 20))) {
        score += 5;
      }

      return { ...doc, score, matchedTermCount };
    })
    .filter((doc) => doc.matchedTermCount >= minMatchedTerms && doc.score >= 6)
    .sort((a, b) => b.matchedTermCount - a.matchedTermCount || b.score - a.score)
    .slice(0, 5);

  const contextSections = [];

  if (cropStats.length > 0) {
    const lines = cropStats.map(
      (r) =>
        `- ${r.crop} | ${r.state} | ${r.year} (${r.season}) | ${r.metric}: ${r.value ?? 'N/A'}${r.unit ? ` ${r.unit}` : ''} | Source: ${r.source || 'DA&FW'}`
    );
    contextSections.push(`Official Crop Statistics (crop_stats):\n${lines.join('\n')}`);
  }

  if (landUses.length > 0) {
    const lines = landUses.map((r) => {
      const total = (r.fertileArea || 0) + (r.nonFertileArea || 0);
      const pct = total > 0 ? ((r.fertileArea / total) * 100).toFixed(1) : '0';
      return `- ${r.state}: Fertile Area = ${r.fertileArea.toLocaleString('en-IN')} ha (${pct}%), Non-Fertile Area = ${r.nonFertileArea.toLocaleString('en-IN')} ha`;
    });
    contextSections.push(`State Land Use (land_use):\n${lines.join('\n')}`);
  }

  if (soilTypes.length > 0) {
    const lines = soilTypes.map(
      (r) => `- ${r.state} — ${r.soil}: ${r.description || 'Regional agricultural soil'}`
    );
    contextSections.push(`State Soil Profiles (soil_types):\n${lines.join('\n')}`);
  }

  if (stateCrops.length > 0) {
    const lines = stateCrops.map(
      (r) => `- ${r.state} — ${r.crop}: ${r.production.toLocaleString('en-IN')} tonnes`
    );
    contextSections.push(`Major State Crops (state_crops):\n${lines.join('\n')}`);
  }

  if (cropProfits.length > 0) {
    const lines = cropProfits.map(
      (r) => `- ${r.state} — ${r.crop} (${r.year}): Rs. ${r.profitPerHectare.toLocaleString('en-IN')}/hectare`
    );
    contextSections.push(`Crop Profitability (crop_profitability):\n${lines.join('\n')}`);
  }

  if (scoredDocs.length > 0) {
    const lines = scoredDocs.map(
      (d) =>
        `[Doc: ${d.sourceFile}${d.pageNumber ? `, p.${d.pageNumber}` : ''}]\n${d.content}`
    );
    contextSections.push(`Agricultural Knowledge Documents (knowledge_docs):\n${lines.join('\n---\n')}`);
  }

  const liveRecords =
    marketData?.prices && marketData.prices.length > 0
      ? marketData.prices
      : marketData?.mockPrices || [];

  if (isPriceQuery && liveRecords.length > 0) {
    const lines = liveRecords.slice(0, 10).map(
      (item) =>
        `- ${item.commodity} (${item.market}, ${item.state}): Modal Rs. ${item.modalPrice}/quintal (Min Rs. ${item.minPrice}, Max Rs. ${item.maxPrice}, Date: ${item.date})${marketData.isMock ? ' [Sample Data]' : ''}`
    );
    contextSections.push(`Live Market Prices:\n${lines.join('\n')}`);
  }

  return {
    hasContext: contextSections.length > 0,
    contextText: contextSections.join('\n\n'),
    statsCount:
      cropStats.length + landUses.length + soilTypes.length + stateCrops.length + cropProfits.length,
    docsCount: scoredDocs.length,
  };
}

/**
 * Persists a completed Q&A pair to PostgreSQL chat_messages and returns the formatted response.
 *
 * @param {import('express').Response} res
 * @param {{ userId: string|null, prompt: string, answer: string, source: string }} payload
 */
async function saveAndSendChatResponse(res, { userId, prompt, answer, source }) {
  const saved = await prisma.chatMessage.create({
    data: {
      userId: userId || null,
      prompt,
      answer,
      source,
    },
  });

  return res.status(200).json({
    id: saved.id,
    createdAt: saved.createdAt,
    answer: saved.answer,
    source: saved.source,
  });
}

/**
 * Process conversational agricultural queries with strict 3-tier factual retrieval:
 * Tier 1: PostgreSQL Knowledge Base (structured tables + PDF knowledge_docs)
 * Tier 2: Cloud AI Factual Fallback (15s timeout)
 * Tier 3: Local Offline AI Fallback (ollamaService.js)
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function askAI(req, res, next) {
  try {
    const { query, language = 'English' } = req.body || {};

    if (!query || typeof query !== 'string' || query.trim() === '') {
      return res.status(400).json({ error: 'Query is required' });
    }

    const cleanQuery = query.trim();
    if (cleanQuery.length > 500) {
      return res.status(400).json({ error: 'Query must not exceed 500 characters' });
    }

    const userId = req.user?.id || null;
    const isHindiRequested = language.toLowerCase() === 'hindi' || /[\u0900-\u097F]/.test(cleanQuery);
    const languageDirective = isHindiRequested
      ? 'Respond ONLY in clear, simple Hindi (Devanagari script) suitable for Indian farmers.'
      : 'Respond in clear, practical English (or Hinglish only if the user specifically asked in Hinglish).';

    // ── TIER 1: PostgreSQL Knowledge Base Retrieval (Always Runs First) ──
    const intent = parseQueryIntent(cleanQuery);
    const dbResult = await retrieveDatabaseContext(cleanQuery, intent);

    if (dbResult.hasContext) {
      console.log(
        `[AskAI] Tier 1: DB + Synthesis (structuredRows=${dbResult.statsCount}, docChunks=${dbResult.docsCount})`
      );

      const tier1Prompt = `You are AgroGuide, a factual agricultural advisor for Indian farmers.
${languageDirective}
STRICT RULES:
1. Answer using ONLY the verified AgroGuide database context provided below.
2. Never alter, round inaccurately, or invent numbers, statistics, yields, areas, or prices that are not present in the context.
3. If the provided database context does NOT contain sufficient facts to answer the user's specific question, respond ONLY with the exact string: __NO_DB_MATCH__
4. Keep the answer clear, well-structured, concise, and practical using clean short headings or bullet points where helpful. Never add repetitive boilerplate disclaimers at the end, and never mention internal model or vendor names.

Verified Database Context:
${dbResult.contextText}`;

      let tier1Answer = '';
      try {
        const result = await generateTextAdvisory(tier1Prompt, cleanQuery, 15000);
        tier1Answer = result.text.trim();
      } catch (cloudSynthErr) {
        console.warn(
          '[AskAI] Tier 1 cloud synthesis failed, falling back to local offline synthesizer:',
          cloudSynthErr?.message || cloudSynthErr
        );
        tier1Answer = (await ollamaGenerate(tier1Prompt, cleanQuery)).trim();
      }

      if (tier1Answer && !tier1Answer.includes('__NO_DB_MATCH__')) {
        return saveAndSendChatResponse(res, {
          userId,
          prompt: cleanQuery,
          answer: tier1Answer,
          source: 'AgroGuide Knowledge Base',
        });
      }

      console.log('[AskAI] Tier 1 context did not answer the specific question -> escalating to Tier 2');
    }

    // ── TIER 2: Cloud AI Factual Fallback (Only if DB has no suitable match) ──
    const factualPrompt = `You are AgroGuide, a factual agricultural advisor for Indian farmers.
${languageDirective}
STRICT RULES:
1. Stick strictly to established, verified Indian agricultural science and agronomy practices.
2. NEVER fabricate statistics, exact crop production figures, subsidies, or market prices.
3. Only note uncertainty if a specific local dosage or number truly varies by soil/region—do NOT repeat generic boilerplate KVK disclaimers at the end of every answer.
4. Keep answers clear, well-structured, concise, and practical using clean short headings or bullet points where helpful. Never mention model or provider names.`;

    console.log('[AskAI] Tier 2: Gemini Fallback');
    try {
      const result = await generateTextAdvisory(factualPrompt, cleanQuery, 15000);
      return saveAndSendChatResponse(res, {
        userId,
        prompt: cleanQuery,
        answer: result.text,
        source: 'AgroGuide AI Advisory',
      });
    } catch (tier2Err) {
      // ── TIER 3: Local Ollama Final Fallback (Only if Tier 2 errors/times out) ──
      console.error(
        `[AskAI] Tier 3: Ollama Fallback (reason: ${tier2Err?.message || tier2Err})`
      );
      const offlineAnswer = await ollamaGenerate(factualPrompt, cleanQuery);
      return saveAndSendChatResponse(res, {
        userId,
        prompt: cleanQuery,
        answer: offlineAnswer,
        source: 'AgroGuide Offline AI',
      });
    }
  } catch (err) {
    next(err);
  }
}

/**
 * Fetches persisted chat history for the authenticated user ordered chronologically.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getChatHistory(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(200).json({ history: [] });
    }

    const history = await prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        prompt: true,
        answer: true,
        source: true,
        createdAt: true,
      },
    });

    return res.status(200).json({ history });
  } catch (err) {
    next(err);
  }
}

/**
 * Clears all persisted chat messages belonging to the authenticated user.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function clearChatHistory(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(200).json({
        deletedCount: 0,
        message: 'No user history to clear',
      });
    }

    const result = await prisma.chatMessage.deleteMany({
      where: { userId },
    });

    return res.status(200).json({
      deletedCount: result.count,
      message: 'Chat history cleared successfully',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  askAI,
  getChatHistory,
  clearChatHistory,
};
