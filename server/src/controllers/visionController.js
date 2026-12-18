import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateVisionAnalysis } from '../config/geminiClient.js';
import supabase from '../config/supabaseClient.js';
import prisma from '../config/prismaClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const BUCKET_NAME = 'crop-scans';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let bucketEnsured = false;

/**
 * Uploads the image buffer to Supabase Storage public bucket `crop-scans`,
 * auto-creating the bucket once if needed, and falls back to local `server/uploads/` storage.
 *
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @param {string|null} userId
 * @param {import('express').Request} req
 * @returns {Promise<string>}
 */
async function persistScanImage(buffer, mimeType, userId, req) {
  const ext = MIME_TO_EXT[mimeType] || 'jpg';
  const fileName = `${userId || 'guest'}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

  // 1. Try Supabase Storage public bucket
  try {
    if (!bucketEnsured) {
      const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
      if (listErr) throw listErr;
      const exists = Array.isArray(buckets) && buckets.some((b) => b.name === BUCKET_NAME);
      if (!exists) {
        const { error: createErr } = await supabase.storage.createBucket(BUCKET_NAME, {
          public: true,
        });
        if (createErr && !createErr.message?.toLowerCase().includes('already')) {
          throw createErr;
        }
      }
      bucketEnsured = true;
    }

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (!uploadErr) {
      const { data: publicData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
      if (publicData?.publicUrl) {
        return publicData.publicUrl;
      }
    } else {
      console.warn('[CropScan Storage] Supabase upload failed, falling back to local disk:', uploadErr.message);
    }
  } catch (storageErr) {
    console.warn('[CropScan Storage] Falling back to local uploads folder:', storageErr.message);
  }

  // 2. Local filesystem fallback: server/uploads/<fileName> served statically at /uploads/<fileName>
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, fileName), buffer);
  const host = req.get('host');
  return host ? `${req.protocol}://${host}/uploads/${fileName}` : `/uploads/${fileName}`;
}

/**
 * Strips optional markdown code fences and extracts JSON from the vision model text.
 *
 * @param {string} rawText
 * @returns {Object|null}
 */
function parseDiagnosisJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;

  let cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Normalizes a preventive measures array or bullet string into a clean string array.
 *
 * @param {unknown} rawList
 * @param {string[]} fallbackList
 * @returns {string[]}
 */
function normalizeList(rawList, fallbackList) {
  let items = [];
  if (Array.isArray(rawList)) {
    items = rawList.map((item) => String(item).trim()).filter(Boolean);
  } else if (typeof rawList === 'string' && rawList.trim()) {
    items = rawList
      .split(/\r?\n|•|- /)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return items.length > 0 ? items : fallbackList;
}

/**
 * Normalizes the parsed bilingual (English + Hindi) diagnosis object into a guaranteed shape.
 *
 * @param {Object|null} parsed
 * @param {string} rawText
 * @returns {Object}
 */
function normalizeDiagnosis(parsed, rawText) {
  const rawStatus = String(parsed?.status || '').trim();
  let status = 'Healthy';
  if (rawStatus.toLowerCase().includes('not a crop') || rawStatus.toLowerCase().includes('not_a_crop')) {
    status = 'Not a Crop';
  } else if (
    rawStatus.toLowerCase().includes('disease') ||
    rawStatus.toLowerCase().includes('infected') ||
    rawStatus.toLowerCase().includes('unhealthy')
  ) {
    status = 'Diseased';
  } else if (rawStatus.toLowerCase().includes('healthy')) {
    status = 'Healthy';
  } else if (
    parsed?.diseaseName &&
    !String(parsed.diseaseName).toLowerCase().includes('none') &&
    !String(parsed.diseaseName).toLowerCase().includes('healthy')
  ) {
    status = 'Diseased';
  }

  const cropName =
    typeof parsed?.cropName === 'string' && parsed.cropName.trim()
      ? parsed.cropName.trim()
      : status === 'Not a Crop'
      ? 'Not a Crop'
      : 'Unidentified Crop';

  const rawConfidence = parsed?.confidence;
  let confidence = '85%';
  if (typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)) {
    confidence = `${Math.min(100, Math.max(0, Math.round(rawConfidence)))}%`;
  } else if (typeof rawConfidence === 'string' && rawConfidence.trim()) {
    confidence = rawConfidence.trim().endsWith('%')
      ? rawConfidence.trim()
      : `${rawConfidence.trim()}%`;
  }

  const diseaseName =
    typeof parsed?.diseaseName === 'string' && parsed.diseaseName.trim()
      ? parsed.diseaseName.trim()
      : status === 'Healthy'
      ? 'None (Healthy Crop)'
      : status === 'Not a Crop'
      ? 'N/A'
      : 'Potential Foliar Stress';

  const symptoms =
    typeof parsed?.symptoms === 'string' && parsed.symptoms.trim()
      ? parsed.symptoms.trim()
      : status === 'Healthy'
      ? 'Leaves show uniform natural pigmentation with no visible lesions, spots, or wilting.'
      : rawText?.trim() || 'Visual stress indicators detected on foliage.';

  const organicCure =
    typeof parsed?.organicCure === 'string' && parsed.organicCure.trim()
      ? parsed.organicCure.trim()
      : status === 'Healthy'
      ? 'Continue periodic neem oil foliar spray (3 ml/L) as preventive organic care and apply vermicompost.'
      : status === 'Not a Crop'
      ? 'N/A'
      : 'Remove severely affected leaves, spray cold-pressed neem oil (3-5 ml/L water), and apply Trichoderma-enriched compost.';

  const chemicalCure =
    typeof parsed?.chemicalCure === 'string' && parsed.chemicalCure.trim()
      ? parsed.chemicalCure.trim()
      : status === 'Healthy' || status === 'Not a Crop'
      ? 'Not required'
      : 'Consult your nearest Krishi Vigyan Kendra (KVK) for exact fungicide/bactericide dosage and wear protective gear.';

  const defaultPreventiveEn =
    status === 'Not a Crop'
      ? ['Upload a clear close-up photo of a crop leaf, stem, or plant canopy in natural daylight.']
      : [
          'Inspect foliage weekly for early spotting, rust, or pest activity.',
          'Maintain proper spacing for airflow and avoid waterlogging.',
          'Use certified disease-free seeds and practice crop rotation.',
        ];

  const preventiveMeasures = normalizeList(parsed?.preventiveMeasures, defaultPreventiveEn);

  // Normalize Hindi translation object
  const hi = parsed?.hindi && typeof parsed.hindi === 'object' ? parsed.hindi : {};

  const hindiStatusDefault =
    status === 'Healthy' ? 'स्वस्थ' : status === 'Not a Crop' ? 'फसल नहीं है' : 'रोगग्रस्त';

  const hindi = {
    cropName:
      typeof hi.cropName === 'string' && hi.cropName.trim()
        ? hi.cropName.trim()
        : status === 'Not a Crop'
        ? 'फसल नहीं है'
        : cropName,
    status: typeof hi.status === 'string' && hi.status.trim() ? hi.status.trim() : hindiStatusDefault,
    diseaseName:
      typeof hi.diseaseName === 'string' && hi.diseaseName.trim()
        ? hi.diseaseName.trim()
        : status === 'Healthy'
        ? 'कोई नहीं (स्वस्थ फसल)'
        : status === 'Not a Crop'
        ? 'लागू नहीं'
        : diseaseName,
    symptoms:
      typeof hi.symptoms === 'string' && hi.symptoms.trim()
        ? hi.symptoms.trim()
        : status === 'Healthy'
        ? 'पत्तियों का रंग सामान्य है और किसी रोग, धब्बे या मुरझाने के लक्षण नहीं दिख रहे हैं।'
        : status === 'Not a Crop'
        ? 'इस फोटो में किसी पौधे या फसल की पत्ती स्पष्ट नहीं दिख रही है।'
        : 'पत्तियों पर रोग या तनाव के लक्षण दिखाई दे रहे हैं।',
    organicCure:
      typeof hi.organicCure === 'string' && hi.organicCure.trim()
        ? hi.organicCure.trim()
        : status === 'Healthy'
        ? 'फसल की सुरक्षा के लिए हर 15 दिन में नीम तेल (3 मिली/लीटर पानी) का छिड़काव करें और केंचुआ खाद डालें।'
        : status === 'Not a Crop'
        ? 'लागू नहीं'
        : 'संक्रमित पत्तियों को हटा दें और 3-5 मिली नीम तेल प्रति लीटर पानी में मिलाकर छिड़काव करें।',
    chemicalCure:
      typeof hi.chemicalCure === 'string' && hi.chemicalCure.trim()
        ? hi.chemicalCure.trim()
        : status === 'Healthy' || status === 'Not a Crop'
        ? 'आवश्यक नहीं'
        : 'सही फफूंदनाशी या कीटनाशक की मात्रा जानने के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) से सलाह लें।',
    preventiveMeasures: normalizeList(
      hi.preventiveMeasures,
      status === 'Not a Crop'
        ? ['सही जांच के लिए दिन की रोशनी में फसल की पत्ती या पौधे की स्पष्ट फोटो अपलोड करें।']
        : [
            'हर सप्ताह पत्तियों के निचले हिस्से की जांच करें।',
            'खेत में जलभराव न होने दें और पौधों के बीच उचित दूरी रखें।',
            'प्रमाणित और रोग-मुक्त बीजों का ही उपयोग करें।',
          ]
    ),
  };

  return {
    cropName,
    status,
    confidence,
    diseaseName,
    symptoms,
    organicCure,
    chemicalCure,
    preventiveMeasures,
    hindi,
  };
}

/**
 * Analyze an uploaded crop image using the AI vision engine, persist the image and scan record,
 * and return bilingual (English + Hindi) diagnostic & remedy details.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function scanCrop(req, res, next) {
  const requestStartMs = Date.now();
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Image file is required under form field "image"' });
    }

    const buffer = req.file.buffer;
    const mimeType = req.file.mimetype;
    const userId = req.user?.id || null;

    const prompt = `You are an expert Indian agricultural pathologist. Inspect this image quickly and concisely.
Return ONLY valid JSON (no markdown, no code fences) with both English top-level fields and a "hindi" object in simple, practical Devanagari Hindi for Indian farmers:
{
  "cropName": "Exact crop name (e.g. Wheat, Tomato, Sugarcane) or 'Not a Crop'",
  "status": "Healthy" | "Diseased" | "Not a Crop",
  "confidence": "percentage like 92%",
  "diseaseName": "Disease name if diseased, or 'None (Healthy Crop)' if healthy",
  "symptoms": "1-2 short sentences of visual symptoms",
  "organicCure": "Concise actionable organic remedy or organic care tips if healthy",
  "chemicalCure": "Concise chemical treatment with safe advice, or 'Not required' if healthy",
  "preventiveMeasures": ["Short tip 1", "Short tip 2", "Short tip 3"],
  "hindi": {
    "cropName": "फसल का नाम (या 'फसल नहीं है')",
    "status": "स्वस्थ" | "रोगग्रस्त" | "फसल नहीं है",
    "diseaseName": "रोग का नाम या 'कोई नहीं (स्वस्थ फसल)'",
    "symptoms": "1-2 सरल वाक्यों में पत्तियों/पौधे पर दिखने वाले लक्षण",
    "organicCure": "सरल और व्यावहारिक जैविक उपचार या देखभाल के उपाय",
    "chemicalCure": "सुरक्षित रासायनिक उपचार या स्वस्थ होने पर 'आवश्यक नहीं'",
    "preventiveMeasures": ["बचाव उपाय 1", "बचाव उपाय 2", "बचाव उपाय 3"]
  }
}`;

    // Run AI vision diagnosis and image upload in parallel
    const [visionResult, imageUrl] = await Promise.all([
      generateVisionAnalysis(prompt, buffer, mimeType),
      persistScanImage(buffer, mimeType, userId, req),
    ]);

    const responseText = visionResult?.text || '';
    const parsed = parseDiagnosisJson(responseText);
    const diagnosis = normalizeDiagnosis(parsed, responseText);

    // Save English record to PostgreSQL crop_scans table (100% schema compatible)
    const savedScan = await prisma.cropScan.create({
      data: {
        userId,
        imageUrl,
        cropName: diagnosis.cropName,
        status: diagnosis.status,
        diseaseName: diagnosis.diseaseName,
        organicCure: diagnosis.organicCure,
        chemicalCure: diagnosis.chemicalCure,
      },
    });

    const processingTimeMs = Date.now() - requestStartMs;
    console.log(
      `[CropScan] Completed in ${processingTimeMs}ms (model=${visionResult.model}, aiLatency=${visionResult.aiLatencyMs}ms, crop=${diagnosis.cropName}, status=${diagnosis.status})`
    );

    return res.status(200).json({
      ...diagnosis,
      id: savedScan.id,
      userId: savedScan.userId,
      imageUrl: savedScan.imageUrl,
      createdAt: savedScan.createdAt,
      processingTimeMs,
      scan: savedScan,
    });
  } catch (err) {
    const processingTimeMs = Date.now() - requestStartMs;
    const statusCode = Number(err?.status || err?.statusCode || err?.response?.status) || 500;
    console.error('[VisionController Error]', {
      statusCode,
      processingTimeMs,
      message: err?.message || String(err),
    });
    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      error: 'AI crop analysis failed. Please try again with a clear photo of the crop leaf.',
    });
  }
}

export default {
  scanCrop,
};
