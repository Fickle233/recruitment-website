/**
 * 轻量请求日志 + traceId
 * 不引入 morgan/pino，避免额外依赖；足够定位"哪个接口慢、谁在刷接口"
 */
const crypto = require("crypto");

const SLOW_MS = Number(process.env.SLOW_REQUEST_MS || 800);

function requestLogger(req, res, next) {
  req.traceId = crypto.randomBytes(4).toString("hex");
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms trace=${req.traceId}`;
    if (res.statusCode >= 500) console.error(`[req] ${line}`);
    else if (ms >= SLOW_MS) console.warn(`[slow] ${line}`);
    else if (process.env.LOG_REQUESTS === "all") console.log(`[req] ${line}`);
  });

  next();
}

module.exports = { requestLogger };
