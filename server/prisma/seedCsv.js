import { PrismaClient } from '@prisma/client';
import { createReadStream } from 'fs';
import { readdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import csv from 'csv-parser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();
const CSV_DIR = path.join(__dirname, '../data/csv');

const KNOWN_STANDARD_KEYS = new Set([
  'cropname',
  'crop',
  'statename',
  'state',
  'cropyear',
  'year',
  'seasonname',
  'season',
  'majorcrops',
  'major_crops',
  'source',
]);

const WIDE_METRIC_COL_REGEX = /^(Area|Production|Yield)-(\d{4}-\d{2})$/i;
const METRIC_UNIT_HEADER_REGEX = /^(.+?)\s*\(([^)]+)\)$/;

/**
 * Parses a numeric value from a CSV cell, returning null when blank or invalid.
 *
 * @param {string|undefined|null} raw
 * @returns {number|null}
 */
function parseFloatOrNull(raw) {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (trimmed === '') return null;
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Reads a single CSV file with csv-parser and returns normalized headers and raw rows.
 *
 * @param {string} filePath
 * @returns {Promise<{ headers: string[], rows: Object[] }>}
 */
function readCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let headers = [];

    createReadStream(filePath)
      .pipe(
        csv({
          mapHeaders: ({ header }) =>
            header
              .replace(/^\uFEFF/, '')
              .trim()
              .replace(/^"(.*)"$/, '$1')
              .trim(),
        })
      )
      .on('headers', (parsedHeaders) => {
        headers = parsedHeaders;
      })
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', () => {
        resolve({ headers, rows });
      })
      .on('error', (err) => {
        reject(err);
      });
  });
}

/**
 * Finds the first matching key in a row from a list of candidate header names (case-insensitive).
 *
 * @param {Object} row
 * @param {string[]} candidates
 * @returns {string|null}
 */
function getFieldValue(row, candidates) {
  const rowKeys = Object.keys(row);
  for (const candidate of candidates) {
    const match = rowKeys.find((k) => k.toLowerCase() === candidate.toLowerCase());
    if (match !== undefined && row[match] !== undefined) {
      const val = String(row[match]).trim();
      return val === '' ? null : val;
    }
  }
  return null;
}

/**
 * Converts a wide-format CSV (e.g., All-India Crop-wise Area, Production & Yield)
 * into normalized CropStat records by unpivoting `<Metric>-<Year>` columns.
 *
 * @param {string} fileName
 * @param {string[]} headers
 * @param {Object[]} rows
 * @returns {Object[]}
 */
function transformWideCsvRows(fileName, headers, rows) {
  const records = [];
  const metricColumns = headers
    .map((h) => {
      const match = h.match(WIDE_METRIC_COL_REGEX);
      if (!match) return null;
      return {
        header: h,
        metric: match[1],
        year: match[2],
      };
    })
    .filter(Boolean);

  const mappedHeaders = new Set(['crop', 'season', ...metricColumns.map((c) => c.header.toLowerCase())]);

  for (const row of rows) {
    const crop = getFieldValue(row, ['Crop', 'cropname']);
    const season = getFieldValue(row, ['Season', 'seasonname']) || 'Total';
    if (!crop) continue;

    const extraColumns = {};
    for (const [k, v] of Object.entries(row)) {
      if (!mappedHeaders.has(k.toLowerCase()) && v !== undefined && String(v).trim() !== '') {
        extraColumns[k] = String(v).trim();
      }
    }

    for (const col of metricColumns) {
      const value = parseFloatOrNull(row[col.header]);
      records.push({
        crop,
        state: 'All India',
        year: col.year,
        season,
        metric: col.metric,
        value,
        unit: null,
        majorCrops: null,
        source: null,
        metadata: {
          fileName,
          originalColumn: col.header,
          ...extraColumns,
        },
      });
    }
  }

  return records;
}

/**
 * Converts standard state/crop/year/season CSV rows into CropStat records,
 * extracting metric and unit from headers such as "Production (Lakh Tonnes)".
 *
 * @param {string} fileName
 * @param {string[]} headers
 * @param {Object[]} rows
 * @returns {Object[]}
 */
function transformStandardCsvRows(fileName, headers, rows) {
  const records = [];

  // Identify the numeric metric column (preferring "<Metric> (<Unit>)" header)
  let metricCol = headers.find((h) => METRIC_UNIT_HEADER_REGEX.test(h));
  if (!metricCol) {
    metricCol = headers.find((h) => !KNOWN_STANDARD_KEYS.has(h.toLowerCase()));
  }

  let metric = 'Value';
  let unit = null;
  if (metricCol) {
    const match = metricCol.match(METRIC_UNIT_HEADER_REGEX);
    if (match) {
      metric = match[1].trim();
      unit = match[2].trim();
    } else {
      metric = metricCol.trim();
    }
  }

  for (const row of rows) {
    const crop = getFieldValue(row, ['cropname', 'crop']);
    const state = getFieldValue(row, ['statename', 'state']);
    const year = getFieldValue(row, ['cropyear', 'year']);
    const season = getFieldValue(row, ['seasonname', 'season']) || 'Total';

    if (!crop || !state || !year) continue;

    const value = metricCol ? parseFloatOrNull(row[metricCol]) : null;
    const majorCrops = getFieldValue(row, ['majorcrops', 'major_crops']);
    const source = getFieldValue(row, ['Source', 'source']);

    const extraColumns = {};
    for (const [k, v] of Object.entries(row)) {
      const lower = k.toLowerCase();
      if (!KNOWN_STANDARD_KEYS.has(lower) && k !== metricCol && v !== undefined && String(v).trim() !== '') {
        extraColumns[k] = String(v).trim();
      }
    }

    records.push({
      crop,
      state,
      year,
      season,
      metric,
      value,
      unit,
      majorCrops,
      source,
      metadata: {
        fileName,
        ...extraColumns,
      },
    });
  }

  return records;
}

async function main() {
  console.log(`Scanning CSV directory: ${CSV_DIR}`);
  const entries = await readdir(CSV_DIR);
  const csvFiles = entries.filter((name) => name.toLowerCase().endsWith('.csv')).sort();

  if (csvFiles.length === 0) {
    console.log('No CSV files found. Exiting.');
    return;
  }

  console.log(`Found ${csvFiles.length} CSV file(s). Parsing...`);
  const allRecords = [];
  let processedFiles = 0;
  const skippedOrFailedFiles = [];

  for (const fileName of csvFiles) {
    const filePath = path.join(CSV_DIR, fileName);
    try {
      const { headers, rows } = await readCsvFile(filePath);

      if (!rows || rows.length === 0) {
        skippedOrFailedFiles.push({ fileName, reason: 'File contains 0 data rows' });
        console.log(`  • ${fileName}: skipped (0 data rows)`);
        continue;
      }

      const isWideFormat = headers.some((h) => WIDE_METRIC_COL_REGEX.test(h));
      const records = isWideFormat
        ? transformWideCsvRows(fileName, headers, rows)
        : transformStandardCsvRows(fileName, headers, rows);

      if (records.length === 0) {
        skippedOrFailedFiles.push({
          fileName,
          reason: 'No valid CropStat records extracted from columns',
        });
        console.log(`  • ${fileName}: skipped (0 valid records extracted)`);
        continue;
      }

      allRecords.push(...records);
      processedFiles += 1;
      console.log(`  • ${fileName}: ${rows.length} CSV row(s) -> ${records.length} CropStat record(s)`);
    } catch (fileErr) {
      skippedOrFailedFiles.push({
        fileName,
        reason: fileErr.message || 'Failed to parse CSV',
      });
      console.error(`  ✗ ${fileName}: failed (${fileErr.message || fileErr})`);
    }
  }

  console.log(`Preparing to insert ${allRecords.length} total CropStat record(s)...`);

  const BATCH_SIZE = 500;
  let insertedCount = 0;
  await prisma.$transaction(
    async (tx) => {
      const deleted = await tx.cropStat.deleteMany();
      console.log(`Cleared ${deleted.count} existing CropStat record(s).`);

      for (let i = 0; i < allRecords.length; i += BATCH_SIZE) {
        const batch = allRecords.slice(i, i + BATCH_SIZE);
        const result = await tx.cropStat.createMany({ data: batch });
        insertedCount += result.count;
      }
    },
    { maxWait: 10000, timeout: 60000 }
  );

  console.log('\n=== CSV Seed Summary ===');
  console.log(`Total CSV files found:     ${csvFiles.length}`);
  console.log(`Total CSV files processed: ${processedFiles}`);
  console.log(`Total rows inserted:       ${insertedCount}`);
  console.log(`Files failed or skipped:   ${skippedOrFailedFiles.length}`);
  if (skippedOrFailedFiles.length > 0) {
    for (const item of skippedOrFailedFiles) {
      console.log(`  - ${item.fileName}: ${item.reason}`);
    }
  } else {
    console.log('  None (all CSV files processed cleanly).');
  }
}

main()
  .catch((err) => {
    console.error('CSV seeding failed:', err.message || err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
