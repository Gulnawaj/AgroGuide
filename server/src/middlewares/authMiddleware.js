import supabase from '../config/supabaseClient.js';

/**
 * Express middleware to authenticate incoming requests via Supabase Auth.
 * 
 * Flow:
 * 1. Extracts Bearer token from the Authorization header.
 * 2. If token is missing, responds with 401 { error: "Authentication required" }.
 * 3. Verifies token with supabase.auth.getUser(token).
 * 4. If invalid or expired, responds with 401 { error: "Invalid or expired token" }.
 * 5. Attaches authenticated user object to req.user and proceeds to next().
 */
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;

    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1]?.trim();

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { data: { user } = {}, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[AuthMiddleware Error]:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export { authMiddleware };
export default authMiddleware;
