import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { SESSION_COOKIE_NAME } from '../middleware/authMiddleware.js';

export async function register(req, res) {
    const { name, email, password } = req.body ?? {};

    // Validate name
    if (typeof name !== 'string' || !name.trim() ||
        name.trim().length > 100) {
        return res.status(400).json({
            message: 'Enter a valid name'
        });
    }

    // Validate email
    const address = typeof email === 'string'
        ? email.trim().toLowerCase() : '';

    if (address.length > 255 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
        return res.status(400).json({
            message: 'Enter a valid email'
        });
    }

    // Validate password
    if (typeof password !== 'string' ||
        password.length < 12 || !password.trim() ||
        Buffer.byteLength(password) > 72) {
        return res.status(400).json({
            message: 'Use at least 12 characters and at most 72 bytes'
        });
    }

    try {
        // Hash the password
        const hash = await bcrypt.hash(password, 12);

        // Store the user in PostgreSQL
        const result = await pool.query(
            `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, name, email`,
            [name.trim(), address, hash]
        );

        if (!result.rows.length) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        return res.status(201).json({
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Registration failed', error.code);

        return res.status(500).json({
            message: 'Could not create account'
        });
    }
}

export async function login(req, res) {
    const { email, password } = req.body ?? {};

    const address = typeof email === 'string'
        ? email.trim().toLowerCase() : '';

    // Check for missing or empty credentials
    if (!address || typeof password !== 'string' || !password) {
        return res.status(400).json({
            message: 'Email and password are required'
        });
    }

    // Basic length check to avoid wasting work on invalid inputs
    if (address.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
        return res.status(400).json({
            message: 'Enter a valid email'
        });
    }

    try {
        // Look up the user by email using a parameterized query
        const result = await pool.query(
            `SELECT id, name, email, password
             FROM users
             WHERE email = $1`,
            [address]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Compare entered password with the stored bcrypt hash
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Regenerate session ID after login to prevent session fixation
        return req.session.regenerate((regenerateError) => {
            if (regenerateError) {
                console.error('Session regeneration failed', regenerateError.message);
                return res.status(500).json({
                    message: 'Could not log in'
                });
            }

            // Store only the authenticated user's ID in the session
            req.session.userId = user.id;

            // Ensure the session is saved in PostgreSQL before replying
            return req.session.save((saveError) => {
                if (saveError) {
                    console.error('Session save failed', saveError.message);
                    return res.status(500).json({
                        message: 'Could not log in'
                    });
                }

                // Never return the password hash
                return res.status(200).json({
                    message: 'Login successful',
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email
                    }
                });
            });
        });

    } catch (error) {
        console.error('Login failed', error.code);

        return res.status(500).json({
            message: 'Could not log in'
        });
    }
}

export function logout(req, res) {
    const cookieOptions = {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    };

    if (!req.session) {
        res.clearCookie(SESSION_COOKIE_NAME, cookieOptions);
        return res.status(200).json({
            message: 'Logged out successfully'
        });
    }

    return req.session.destroy((error) => {
        if (error) {
            console.error('Logout failed', error.message);
            return res.status(500).json({
                message: 'Could not log out'
            });
        }

        res.clearCookie(SESSION_COOKIE_NAME, cookieOptions);
        return res.status(200).json({
            message: 'Logged out successfully'
        });
    });
}

export async function getCurrentUser(req, res) {
    try {
        // Fetch current user using the ID stored in the session (never select password)
        const result = await pool.query(
            `SELECT id, name, email, created_at
             FROM users
             WHERE id = $1`,
            [req.session.userId]
        );

        if (!result.rows.length) {
            // Clean up stale session if the user no longer exists
            return req.session.destroy(() => {
                res.clearCookie(SESSION_COOKIE_NAME, {
                    httpOnly: true,
                    sameSite: 'lax',
                    secure: process.env.NODE_ENV === 'production'
                });
                return res.status(401).json({
                    message: 'Authentication required. Please log in.'
                });
            });
        }

        return res.status(200).json({
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Fetching current user failed', error.code);

        return res.status(500).json({
            message: 'Could not fetch current user'
        });
    }
}