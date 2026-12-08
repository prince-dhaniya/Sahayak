/**
 * ─────────────────────────────────────────────────────────────
 *  Sahayak — Async Handler Wrapper (src/utils/asyncHandler.js)
 * ─────────────────────────────────────────────────────────────
 *  Wraps async controller functions so any thrown errors are
 *  automatically caught and passed to the next() error handler.
 * ─────────────────────────────────────────────────────────────
 */

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
