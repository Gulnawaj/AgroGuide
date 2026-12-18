import prisma from '../config/prismaClient.js';

/**
 * Get sorted unique list of all distinct states available across SoilType, LandUse, and StateCrop tables.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getStates(req, res, next) {
  try {
    const [soilStates, landStates, cropStates] = await Promise.all([
      prisma.soilType.findMany({
        select: { state: true },
        distinct: ['state'],
      }),
      prisma.landUse.findMany({
        select: { state: true },
        distinct: ['state'],
      }),
      prisma.stateCrop.findMany({
        select: { state: true },
        distinct: ['state'],
      }),
    ]);

    const statesSet = new Set();
    soilStates.forEach((item) => {
      if (item?.state) statesSet.add(item.state.trim());
    });
    landStates.forEach((item) => {
      if (item?.state) statesSet.add(item.state.trim());
    });
    cropStates.forEach((item) => {
      if (item?.state) statesSet.add(item.state.trim());
    });

    const states = Array.from(statesSet).sort((a, b) => a.localeCompare(b));

    return res.status(200).json({ states });
  } catch (err) {
    next(err);
  }
}

/**
 * Get aggregated agricultural, soil, production, and profitability data for a specific state.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getStateData(req, res, next) {
  try {
    const rawState = req.params.state;
    if (!rawState) {
      return res.status(400).json({ error: 'State parameter is required' });
    }

    const state = decodeURIComponent(rawState).trim();

    // Query all state datasets in parallel with case-insensitive matching
    const [landUse, stateCrops, soilTypes, profitabilityRecords] = await Promise.all([
      prisma.landUse.findFirst({
        where: {
          state: {
            equals: state,
            mode: 'insensitive',
          },
        },
      }),
      prisma.stateCrop.findMany({
        where: {
          state: {
            equals: state,
            mode: 'insensitive',
          },
        },
      }),
      prisma.soilType.findMany({
        where: {
          state: {
            equals: state,
            mode: 'insensitive',
          },
        },
      }),
      prisma.cropProfitability.findMany({
        where: {
          state: {
            equals: state,
            mode: 'insensitive',
          },
        },
        orderBy: {
          year: 'asc',
        },
      }),
    ]);

    // If all datasets returned empty/null for this state, return 404
    const hasData =
      Boolean(landUse) ||
      (Array.isArray(stateCrops) && stateCrops.length > 0) ||
      (Array.isArray(soilTypes) && soilTypes.length > 0) ||
      (Array.isArray(profitabilityRecords) && profitabilityRecords.length > 0);

    if (!hasData) {
      return res.status(404).json({ error: `No data found for state: ${state}` });
    }

    // 1. Shape fertility data for Recharts Pie/Bar chart
    const fertility = [
      { name: 'Fertile', value: landUse ? Number(landUse.fertileArea) : 0 },
      { name: 'Non-Fertile', value: landUse ? Number(landUse.nonFertileArea) : 0 },
    ];

    // 2. Shape production data for Recharts Bar chart
    const production = (stateCrops || []).map((item) => ({
      crop: item.crop,
      production: Number(item.production),
    }));

    // 3. Shape soil data with equal weight for Recharts Donut chart
    const soil = (soilTypes || []).map((item) => ({
      soil: item.soil,
      name: item.soil,
      description: item.description || '',
      value: 1,
    }));

    // 4. Shape profitability data into [{ year: 2021, CropA: profit, CropB: profit }, ...] for multi-line chart
    const yearMap = new Map();
    for (const record of profitabilityRecords || []) {
      if (!yearMap.has(record.year)) {
        yearMap.set(record.year, { year: record.year });
      }
      const yearEntry = yearMap.get(record.year);
      yearEntry[record.crop] = Number(record.profitPerHectare);
    }
    const profitability = Array.from(yearMap.values()).sort((a, b) => a.year - b.year);

    const canonicalState =
      landUse?.state ||
      stateCrops?.[0]?.state ||
      soilTypes?.[0]?.state ||
      profitabilityRecords?.[0]?.state ||
      state;

    return res.status(200).json({
      state: canonicalState,
      fertility,
      production,
      soil,
      profitability,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get official government crop statistics from crop_stats table for a state with optional metric filter.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getStateCropStats(req, res, next) {
  try {
    const rawState = req.params.state;
    if (!rawState) {
      return res.status(400).json({ error: 'State parameter is required' });
    }

    const state = decodeURIComponent(rawState).trim();
    const rawMetric = req.query.metric ? String(req.query.metric).trim() : '';

    const where = {
      state: {
        equals: state,
        mode: 'insensitive',
      },
    };

    if (rawMetric && rawMetric.toLowerCase() !== 'all') {
      if (rawMetric.toLowerCase() === 'productivity' || rawMetric.toLowerCase() === 'yield') {
        where.metric = {
          in: ['Yield', 'Productivity'],
          mode: 'insensitive',
        };
      } else {
        where.metric = {
          equals: rawMetric,
          mode: 'insensitive',
        };
      }
    }

    const records = await prisma.cropStat.findMany({
      where,
      distinct: ['crop', 'year', 'season', 'metric'],
      orderBy: [{ crop: 'asc' }, { year: 'desc' }, { metric: 'asc' }],
      select: {
        id: true,
        crop: true,
        state: true,
        year: true,
        season: true,
        metric: true,
        value: true,
        unit: true,
        source: true,
      },
    });

    return res.status(200).json({
      state,
      metric: rawMetric || 'All',
      records,
    });
  } catch (err) {
    next(err);
  }
}

export default {
  getStates,
  getStateData,
  getStateCropStats,
};
