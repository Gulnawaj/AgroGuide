import { GoogleGenAI } from '@google/genai';
import config from './env.js';

/**
 * Official Google GenAI SDK client initialized with GEMINI_API_KEY (supports AI Studio AQ. keys).
 */
export const ai = new GoogleGenAI({
  apiKey: config.GEMINI_API_KEY,
});

/**
 * Active multimodal vision model configurations ordered by lowest latency and reliability.
 * Gemini 3.5 Flash Lite responds in ~1.9-3s; 3.1 Flash Lite and 3.5 Flash use MINIMAL thinking
 * to prevent 30s+ hidden reasoning delays while keeping structured JSON output crisp.
 */
export const VISION_MODEL_CONFIGS = [
  {
    model: 'gemini-3.5-flash-lite',
    config: {
      responseMimeType: 'application/json',
      maxOutputTokens: 1200,
    },
  },
  {
    model: 'gemini-3.1-flash-lite',
    config: {
      responseMimeType: 'application/json',
      maxOutputTokens: 1200,
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
    },
  },
  {
    model: 'gemini-3.5-flash',
    config: {
      responseMimeType: 'application/json',
      maxOutputTokens: 1200,
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
    },
  },
];

/**
 * Calls the fastest active multimodal model using @google/genai to analyze an image buffer.
 *
 * @param {string} prompt
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<{ text: string, model: string, aiLatencyMs: number }>}
 */
export async function generateVisionAnalysis(prompt, buffer, mimeType) {
  const contents = [
    {
      role: 'user',
      parts: [
        { text: prompt },
        {
          inlineData: {
            data: buffer.toString('base64'),
            mimeType,
          },
        },
      ],
    },
  ];

  let lastError = null;

  for (const entry of VISION_MODEL_CONFIGS) {
    const t0 = Date.now();
    try {
      const response = await ai.models.generateContent({
        model: entry.model,
        contents,
        config: entry.config,
      });

      const text = response?.text || '';
      if (text) {
        return {
          text,
          model: entry.model,
          aiLatencyMs: Date.now() - t0,
        };
      }
      throw new Error(`Empty response received from model ${entry.model}`);
    } catch (err) {
      const status = err?.status || err?.statusCode || err?.response?.status || 'UNKNOWN';
      console.error(
        `[Vision AI Error] model=${entry.model} status=${status} latency=${Date.now() - t0}ms message=${err?.message || err}`
      );
      lastError = err;
    }
  }

  throw lastError || new Error('All configured vision models failed');
}

/**
 * Text generation model configurations for fast factual Ask AI responses.
 * Uses active models with minimal/disabled thinking and a hard timeout.
 */
export const TEXT_MODEL_CONFIGS = [
  {
    model: 'gemini-3.5-flash-lite',
    config: {
      maxOutputTokens: 900,
      temperature: 0.2,
    },
  },
  {
    model: 'gemini-3.1-flash-lite',
    config: {
      maxOutputTokens: 900,
      temperature: 0.2,
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
    },
  },
];

/**
 * Generates a factual text response using @google/genai with a strict timeout.
 *
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {number} [timeoutMs=15000]
 * @returns {Promise<{ text: string, model: string, latencyMs: number }>}
 */
export async function generateTextAdvisory(systemPrompt, userPrompt, timeoutMs = 15000) {
  let lastError = null;

  for (const entry of TEXT_MODEL_CONFIGS) {
    const t0 = Date.now();
    let timerId;
    try {
      const apiPromise = ai.models.generateContent({
        model: entry.model,
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        config: {
          ...entry.config,
          systemInstruction: systemPrompt,
        },
      });

      const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          const err = new Error(`Cloud AI request timed out after ${timeoutMs}ms`);
          err.status = 504;
          reject(err);
        }, timeoutMs);
      });

      const response = await Promise.race([apiPromise, timeoutPromise]);
      clearTimeout(timerId);

      const text = response?.text?.trim() || '';
      if (text) {
        return {
          text,
          model: entry.model,
          latencyMs: Date.now() - t0,
        };
      }
      throw new Error(`Empty response received from model ${entry.model}`);
    } catch (err) {
      clearTimeout(timerId);
      const status = err?.status || err?.statusCode || err?.response?.status || 'UNKNOWN';
      console.error(
        `[Text AI Error] model=${entry.model} status=${status} latency=${Date.now() - t0}ms message=${err?.message || err}`
      );
      lastError = err;
    }
  }

  throw lastError || new Error('All cloud text AI models failed');
}

export default ai;
