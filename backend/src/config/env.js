/**
 * 集中式环境配置
 * ------------------------------------------------------------------
 * 目标：
 * 1. 所有 process.env 读取集中在同一处，避免散落各文件、拼写错误难以排查
 * 2. 启动时做一次校验（fail fast），而不是等到第一次请求才炸
 * 3. 对不安全的生产配置给出明确告警
 */
require("dotenv").config();

const NODE_ENV = process.env.NODE_ENV || "development";
const isProd = NODE_ENV === "production";

function int(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** 逗号分隔字符串 -> 数组 */
function list(value, fallback = []) {
  if (!value) return fallback;
  return String(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const JWT_SECRET = process.env.JWT_SECRET || "";
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "123456";

const env = {
  nodeEnv: NODE_ENV,
  isProd,
  port: int(process.env.PORT, 3000),

  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: int(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "recruitment_web",
    connectionLimit: int(process.env.DB_POOL_SIZE, 10),
  },

  jwt: {
    secret: JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },

  upload: {
    dir: process.env.UPLOAD_DIR || "uploads",
    maxFileSizeMb: int(process.env.UPLOAD_MAX_MB, 5),
  },

  publicBaseUrl: process.env.PUBLIC_BASE_URL || `http://localhost:${int(process.env.PORT, 3000)}`,

  /** 允许跨域的前端来源，生产环境务必显式配置 */
  corsOrigins: list(process.env.CORS_ORIGINS, [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]),

  /** 登录接口限流：窗口期内允许的失败次数 */
  loginRateLimit: {
    windowMs: int(process.env.LOGIN_RATE_WINDOW_MS, 10 * 60 * 1000),
    max: int(process.env.LOGIN_RATE_MAX, 10),
  },

  /** 请求体大小上限，防止超大 JSON 打爆内存 */
  bodyLimit: process.env.BODY_LIMIT || "1mb",

  /** 启动时是否自动创建默认管理员 */
  autoCreateAdmin: String(process.env.AUTO_CREATE_ADMIN || "true") === "true",
  defaultAdmin: {
    username: process.env.ADMIN_USERNAME || "admin",
    password: DEFAULT_ADMIN_PASSWORD,
  },
};

/**
 * 启动前校验：缺少关键项直接退出，避免"带病上线"
 * @returns {string[]} 告警信息（不阻断启动）
 */
function validateEnv() {
  const warnings = [];
  const fatal = [];

  if (!env.jwt.secret) fatal.push("缺少 JWT_SECRET，请在 .env 中配置（建议 32 位以上随机字符串）");
  else if (env.jwt.secret.length < 16) warnings.push("JWT_SECRET 长度不足 16 位，建议更换为更长的随机字符串");

  if (env.isProd) {
    if (env.jwt.secret.includes("dev_secret") || env.jwt.secret.includes("change_this")) {
      warnings.push("生产环境仍在使用示例 JWT_SECRET，请立即更换");
    }
    if (env.defaultAdmin.password === "123456") {
      warnings.push("生产环境仍在使用默认管理员密码 123456，请通过 ADMIN_PASSWORD 修改");
    }
    if (!env.corsOrigins.length) warnings.push("生产环境未配置 CORS_ORIGINS，将只允许同源访问");
  }

  if (fatal.length) {
    for (const msg of fatal) console.error(`[env] ${msg}`);
    process.exit(1);
  }
  for (const msg of warnings) console.warn(`[env] 警告: ${msg}`);
  return warnings;
}

module.exports = { env, validateEnv };
