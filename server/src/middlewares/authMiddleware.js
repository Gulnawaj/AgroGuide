import supabase from '../config/supabaseClient.js';

/**
 * Extracts and verifies a Bearer JWT via Supabase Auth if present.
 * Returns null if no token is provided or verification fails.
 */
async function resolveUserFromHeader(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) return null;

  const { data: { user } = {}, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return user;
}

/**
 * Express middleware to authenticate incoming requests via Supabase Auth (required).
 */
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const user = await resolveUserFromHeader(req);
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[AuthMiddleware Error]:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

/**
 * Optional auth middleware: attaches req.user when a valid Bearer JWT is present,
 * and allows guest access (req.user = null) when unauthenticated.
 */
const optionalAuthMiddleware = async (req, res, next) => {
  try {
    req.user = await resolveUserFromHeader(req);
  } catch {
    req.user = null;
  }
  next();
};

export { authMiddleware, optionalAuthMiddleware };
export default authMiddleware;
