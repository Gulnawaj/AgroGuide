import supabase from '../config/supabaseClient.js';
import prisma from '../config/prismaClient.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Formats a database user record into a safe API response profile.
 *
 * @param {Object} dbUser
 * @returns {Object}
 */
function formatUserProfile(dbUser) {
  return {
    id: dbUser.id,
    fullName: dbUser.fullName,
    name: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    createdAt: dbUser.createdAt,
  };
}

/**
 * Register a new user account via Supabase Auth and persist profile in PostgreSQL users table.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function register(req, res, next) {
  try {
    const { email, password, fullName, name } = req.body || {};
    const resolvedFullName = String(fullName || name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawPassword = typeof password === 'string' ? password : '';

    if (!resolvedFullName || !normalizedEmail || !rawPassword) {
      return res.status(400).json({
        error: 'All fields (fullName, email, password) are required',
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    if (rawPassword.length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters long',
      });
    }

    // Check for duplicate email in PostgreSQL users table
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email already exists',
      });
    }

    // Register credentials in Supabase Auth (Supabase manages password hashing & JWT signing)
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: rawPassword,
      options: {
        data: {
          name: resolvedFullName,
          full_name: resolvedFullName,
        },
      },
    });

    if (error) {
      const status = error.message?.toLowerCase().includes('already') ? 409 : 400;
      return res.status(status).json({ error: error.message });
    }

    if (!data?.user?.id) {
      return res.status(500).json({ error: 'Failed to create authentication account' });
    }

    // Persist user profile in PostgreSQL users table matching Supabase Auth UUID
    const dbUser = await prisma.user.create({
      data: {
        id: data.user.id,
        fullName: resolvedFullName,
        email: normalizedEmail,
        role: 'farmer',
      },
    });

    return res.status(201).json({
      message: data.session?.access_token
        ? 'Registration successful.'
        : 'Registration successful. Please check your email for verification.',
      token: data.session?.access_token || null,
      user: formatUserProfile(dbUser),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Authenticate existing user with email and password via Supabase Auth and fetch user record from users table.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawPassword = typeof password === 'string' ? password : '';

    if (!normalizedEmail || !rawPassword) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: rawPassword,
    });

    if (error || !data?.session?.access_token || !data?.user) {
      return res.status(401).json({ error: error?.message || 'Invalid email or password' });
    }

    // Fetch user record from PostgreSQL users table (or sync if created prior to users table)
    const fallbackName =
      data.user.user_metadata?.full_name ||
      data.user.user_metadata?.name ||
      normalizedEmail.split('@')[0];

    const dbUser = await prisma.user.upsert({
      where: { id: data.user.id },
      update: {},
      create: {
        id: data.user.id,
        fullName: String(fallbackName).trim(),
        email: data.user.email?.toLowerCase() || normalizedEmail,
        role: 'farmer',
      },
    });

    return res.status(200).json({
      token: data.session.access_token,
      user: formatUserProfile(dbUser),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Log out user and revoke session.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function logout(req, res, next) {
  try {
    if (req.user?.id) {
      try {
        await supabase.auth.admin.signOut(req.user.id);
      } catch (adminError) {
        await supabase.auth.signOut();
      }
    } else {
      await supabase.auth.signOut();
    }

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export default {
  register,
  login,
  logout,
};
