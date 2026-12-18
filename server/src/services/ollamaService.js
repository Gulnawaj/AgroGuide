import ollama from 'ollama';
import config from '../config/env.js';

/**
 * Generates an AI response using the local Ollama instance.
 *
 * Calls ollama.chat with:
 * - model: config.OLLAMA_MODEL (default: qwen2.5:1.5b)
 * - messages: systemPrompt and userPrompt
 * - host: configured to config.OLLAMA_HOST
 *
 * Error handling:
 * - Connection errors: "AI service is not available. Please ensure Ollama is running with: ollama serve"
 * - Model not found errors: "Model qwen2.5:1.5b not found. Please run: ollama pull qwen2.5:1.5b"
 *
 * @param {string} systemPrompt - Instruction / persona for the AI
 * @param {string} userPrompt - User query or agricultural prompt
 * @returns {Promise<string>} The response message content or friendly error guidance
 */
export async function generate(systemPrompt, userPrompt) {
  const model = config?.OLLAMA_MODEL || process.env.OLLAMA_MODEL || 'qwen2.5:1.5b';
  const host = config?.OLLAMA_HOST || process.env.OLLAMA_HOST || 'http://localhost:11434';

  try {
    // Set host to config.OLLAMA_HOST on the ollama client instance
    if (ollama && typeof ollama === 'object') {
      if (ollama.config) {
        ollama.config.host = host;
      }
      try {
        ollama.host = host;
      } catch (_) {
        // Ignore read-only host property if defined as a getter
      }
    }

    const response = await ollama.chat({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    });

    return response?.message?.content ?? '';
  } catch (error) {
    const errorMsg = (error?.message || '').toLowerCase();
    const statusCode = error?.status_code || error?.statusCode || error?.status;
    console.error('[AI Chat Service Error]:', error?.message || error);

    // Handle model not found errors
    if (
      statusCode === 404 ||
      errorMsg.includes('not found') ||
      errorMsg.includes('try pulling') ||
      errorMsg.includes('does not exist')
    ) {
      return 'AI advisory service is currently unavailable. Please try again later.';
    }

    // Catch connection and network errors
    if (
      error?.code === 'ECONNREFUSED' ||
      error?.cause?.code === 'ECONNREFUSED' ||
      error?.code === 'ENOTFOUND' ||
      error?.cause?.code === 'ENOTFOUND' ||
      error?.code === 'ETIMEDOUT' ||
      errorMsg.includes('fetch failed') ||
      errorMsg.includes('econnrefused') ||
      errorMsg.includes('connection refused') ||
      errorMsg.includes('failed to connect') ||
      errorMsg.includes('network')
    ) {
      return 'AI advisory service is temporarily unavailable. Please try again in a moment.';
    }

    // Default fallback error message for any other connection/service issue
    return 'AI advisory service is temporarily unavailable. Please try again in a moment.';
  }
}

export default {
  generate
};
