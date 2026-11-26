const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");

const { env } = require("./config/env");
const { pool } = require("./config/db");
const { requestLogger } = require("./middleware/requestLogger");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const publicRoutes = require("./routes/public");
const companyRoutes = require("./routes/company");
const adminRoutes = require("./routes/admin");
const categoryRoutes = require("./routes/categories");
const listingRoutes = require("./routes/listings");
const portalUserRoutes = require("./routes/portalUser");
const { asyncHandler } = require("./utils/http");

const app = express();

/**
 * 反向代理场景（Nginx / cpolar）下取真实客户端 IP，
 * 否则限流会把所有请求当成同一个 IP。
 */
app.set("trust proxy", 1);
app.disable("x-powered-by");

/* ------------------------------ 基础中间件 ------------------------------ */
app.use(requestLogger);

/** 安全响应头：等价于 helmet 的常用子集，不额外引入依赖 */
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  if (env.isProd) {
    res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
  }
  next();
});

/**
 * CORS：
 * - 开发环境放开（配合 cpolar 等内网穿透、随机端口调试）
 * - 生产环境严格按 CORS_ORIGINS 白名单，避免任意站点携带用户 token 调用接口
 */
const allowAll = !env.isProd && env.corsOrigins.length === 0;
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // 同源 / 服务端调用 / curl
      if (allowAll || !env.isProd) return callback(null, true);
      if (env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS 拒绝来源: ${origin}`));
    },
    credentials: true,
    maxAge: 86400,
  })
);

// 请求体大小限制：默认 1mb，防止超大 JSON 占用内存
app.use(express.json({ limit: env.bodyLimit }));
app.use(express.urlencoded({ extended: false, limit: env.bodyLimit }));

/* ------------------------------ 静态资源 ------------------------------ */
const uploadDir = path.resolve(process.cwd(), env.upload.dir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log(`[app] 已创建上传目录: ${uploadDir}`);
}
app.use(
  "/uploads",
  express.static(uploadDir, {
    maxAge: "7d",
    fallthrough: true,
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

/* ------------------------------ 健康检查 ------------------------------ */
app.get("/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

/** 就绪探针：包含数据库连通性，供容器 / 网关使用 */
app.get(
  "/health/ready",
  asyncHandler(async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({ ok: true, db: "up" });
    } catch (e) {
      res.status(503).json({ ok: false, db: "down", message: e.message });
    }
  })
);

/* ------------------------------ 业务路由 ------------------------------ */
app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/portal/listings", listingRoutes);
app.use("/api/portal/user", portalUserRoutes);

/* ------------------------------ 兜底 ------------------------------ */
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
