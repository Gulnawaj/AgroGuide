import { createClient } from '@supabase/supabase-js';
import config from './env.js';

/**
 * Supabase client initialized with the Service Role Key.
 * NOTE: This client is used ONLY for auth operations (e.g. token verification, user administration).
 * Database CRUD queries must be executed via the Prisma client.
 */
export const supabase = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export default supabase;
