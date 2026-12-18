import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server root directory or cwd
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const REQUIRED_ENV_VARS = [
  'PORT',
  'CLIENT_URL',
  'DATABASE_URL',
  'DIRECT_URL',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'SUPABASE_ANON_KEY',
  'GEMINI_API_KEY',
  'OPENWEATHER_API_KEY',
  'OLLAMA_HOST',
  'OLLAMA_MODEL',
];

const OPTIONAL_ENV_VARS = [
  'DATAGOV_API_KEY',
  'DATAGOV_RESOURCE_ID',
  'CEDA_API_KEY',
];

// Validate required environment variables and fail fast if missing
const missingRequired = REQUIRED_ENV_VARS.filter(
  (envVar) => !process.env[envVar] || process.env[envVar].trim() === ''
);

if (missingRequired.length > 0) {
  const errorMessage =
    `[Config Error] Missing required environment variable(s):\n` +
    missingRequired.map((v) => `  - ${v}`).join('\n') +
    `\nPlease define them in your .env file or deployment environment.`;
  throw new Error(errorMessage);
}

// Warn about missing optional environment variables
const missingOptional = OPTIONAL_ENV_VARS.filter(
  (envVar) => !process.env[envVar] || process.env[envVar].trim() === ''
);

if (missingOptional.length > 0) {
  console.warn(
    `[Config Warning] Missing optional environment variable(s):\n` +
    missingOptional.map((v) => `  - ${v}`).join('\n')
  );
}

/**
 * Immutable configuration object
 */
export const config = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT,
  CLIENT_URL: process.env.CLIENT_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY,
  OLLAMA_HOST: process.env.OLLAMA_HOST,
  OLLAMA_MODEL: process.env.OLLAMA_MODEL,
  DATAGOV_API_KEY: process.env.DATAGOV_API_KEY || null,
  DATAGOV_RESOURCE_ID: process.env.DATAGOV_RESOURCE_ID || null,
  CEDA_API_KEY: process.env.CEDA_API_KEY || null,
});

export default config;
