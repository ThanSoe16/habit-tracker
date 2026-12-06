// Best-effort protection per running instance; hosting-level limits cover distributed traffic.
export function createContactRateLimit(now = Date.now) {
  const attempts = new Map<string, { count: number; expires: number }>();
  let total = { count: 0, expires: 0 };
  return function allowRequest(key: string): boolean {
    const time = now();
    if (total.expires <= time) {
      attempts.clear();
      total = { count: 0, expires: time + 10 * 60 * 1000 };
    }
    if (total.count >= 50) return false;
    const entry = attempts.get(key) ?? { count: 0, expires: total.expires };
    if (entry.count >= 5) return false;
    entry.count += 1;
    total.count += 1;
    attempts.set(key, entry);
    return true;
  };
}
