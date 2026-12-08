/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — 404 Route Not Found Middleware (src/middleware/notFound.middleware.js)
 * ─────────────────────────────────────────────────────────────
 */

export const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
};

export default notFound;
