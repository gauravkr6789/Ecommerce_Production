const windows = new Map();

export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 10, name = "api" } = {}) => (req, res, next) => {
  const now = Date.now();
  const key = `${name}:${req.ip || req.socket?.remoteAddress || "unknown"}`;
  let entry = windows.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    windows.set(key, entry);
  }
  entry.count += 1;
  if (windows.size > 10000) {
    for (const [storedKey, storedValue] of windows) if (storedValue.resetAt <= now) windows.delete(storedKey);
  }
  res.setHeader("RateLimit-Limit", String(max));
  res.setHeader("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
  res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));
  if (entry.count > max) {
    res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
    return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
  }
  return next();
};
