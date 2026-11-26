/**
 * 登录失败限流（内存版）
 * ------------------------------------------------------------------
 * 现状：登录接口没有任何限制，可被暴力破解/撞库
 * 方案：按 IP + 账号维度统计失败次数，超过阈值后锁定一段时间
 * 说明：内存实现适合单机部署；多实例部署请替换为 Redis 版本
 */
const { env } = require("../config/env");

const buckets = new Map();
const { windowMs, max } = env.loginRateLimit;

function keyOf(req, username) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  return `${ip}::${String(username || "").toLowerCase()}`;
}

function isLocked(key) {
  const bucket = buckets.get(key);
  if (!bucket) return false;
  if (Date.now() > bucket.resetAt) {
    buckets.delete(key);
    return false;
  }
  return bucket.count >= max;
}

function recordFailure(key) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
}

function resetFailures(key) {
  buckets.delete(key);
}

/** 定期清理过期桶，避免长期运行内存膨胀 */
const timer = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}, windowMs);
if (timer.unref) timer.unref();

/**
 * 登录前检查
 * @returns {number} 剩余锁定秒数，0 表示未锁定
 */
function checkLocked(req, username) {
  const key = keyOf(req, username);
  if (!isLocked(key)) return 0;
  const bucket = buckets.get(key);
  return Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000));
}

module.exports = {
  checkLocked,
  recordFailure: (req, username) => recordFailure(keyOf(req, username)),
  resetFailures: (req, username) => resetFailures(keyOf(req, username)),
};
