// Shared cookie name so session setup and logout stay in sync
export const SESSION_COOKIE_NAME = 'sweety.sid';

// Middleware to protect routes that require a logged-in user
export function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: 'Authentication required. Please log in.',
    });
  }

  return next();
}
