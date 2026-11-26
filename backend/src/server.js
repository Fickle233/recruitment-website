const bcrypt = require("bcryptjs");
const { env, validateEnv } = require("./config/env");
const app = require("./app");
const { pool } = require("./config/db");
const { ROLE_ADMIN } = require("./middleware/auth");
const { runPortalMigration } = require("./utils/migrate");

validateEnv();

/**
 * 首次启动时创建默认管理员账号
 * 生产环境建议关闭自动创建（AUTO_CREATE_ADMIN=false），改为人工初始化
 */
async function ensureAdminUser() {
  if (!env.autoCreateAdmin) return;

  const { username, password } = env.defaultAdmin;
  const [rows] = await pool.query(
    "SELECT user_id FROM users WHERE username = ? AND role = ? LIMIT 1",
    [username, ROLE_ADMIN]
  );
  if (rows.length) return;

  const hash = await bcrypt.hash(password, 10);
  await pool.query("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", [
    username,
    hash,
    ROLE_ADMIN,
  ]);
  console.log(`[init] 已创建默认管理员账号: ${username}`);
  if (password === "123456") {
    console.warn("[init] 默认密码仍是 123456，请登录后立即修改，或通过 ADMIN_PASSWORD 环境变量指定");
  }
}

/** 启动自检：数据库连通性 + 表结构迁移 */
async function bootstrapDatabase() {
  try {
    await pool.query("SELECT 1");
  } catch (e) {
    throw new Error(
      `数据库连接失败（${env.db.host}:${env.db.port}/${env.db.database}）：${e.message}\n` +
        "请确认 MySQL 已启动、已执行 sql/schema.sql 初始化脚本、.env 中 DB_* 配置正确"
    );
  }
  await runPortalMigration();
  await ensureAdminUser();
}

let server;

async function main() {
  try {
    await bootstrapDatabase();
  } catch (e) {
    console.error("[boot]", e.message);
    await pool.end().catch(() => {});
    process.exit(1);
  }

  server = app.listen(env.port, () => {
    console.log(`[boot] 招聘网站后端已启动: http://localhost:${env.port} (${env.nodeEnv})`);
  });
  server.on("error", (e) => {
    if (e.code === "EADDRINUSE") {
      console.error(`[boot] 端口 ${env.port} 已被占用，请修改 .env 中的 PORT 或关闭占用进程`);
    } else {
      console.error("[boot]", e);
    }
    process.exit(1);
  });
}

/** 优雅退出：停止接收新请求 -> 关闭连接池 -> 退出进程 */
async function shutdown(signal) {
  console.log(`\n[shutdown] 收到 ${signal}，正在关闭服务...`);
  const force = setTimeout(() => {
    console.error("[shutdown] 超时强制退出");
    process.exit(1);
  }, 10000);
  force.unref();

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end().catch(() => {});
  clearTimeout(force);
  console.log("[shutdown] 已安全退出");
  process.exit(0);
}

["SIGINT", "SIGTERM"].forEach((sig) => process.on(sig, () => shutdown(sig)));

process.on("unhandledRejection", (reason) => {
  console.error("[fatal] 未处理的 Promise 拒绝:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[fatal] 未捕获异常:", err);
  shutdown("uncaughtException");
});

main();
