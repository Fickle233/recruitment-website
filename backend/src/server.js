require("dotenv").config();
const bcrypt = require("bcryptjs");
const app = require("./app");
const { pool } = require("./config/db");
const { ROLE_ADMIN } = require("./middleware/auth");

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "123456";

async function ensureAdminUser() {
  if (!process.env.JWT_SECRET) {
    console.error("请在 .env 中设置 JWT_SECRET");
    process.exit(1);
  }
  const [rows] = await pool.query(
    "SELECT user_id FROM users WHERE username = ? AND role = ? LIMIT 1",
    [ADMIN_USERNAME, ROLE_ADMIN]
  );
  if (rows.length) {
    return;
  }
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await pool.query("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", [
    ADMIN_USERNAME,
    hash,
    ROLE_ADMIN,
  ]);
  console.log("已创建默认管理员账号: admin / 123456");
}

async function main() {
  try {
    await pool.query("SELECT 1");
    await ensureAdminUser();
    app.listen(PORT, () => {
      console.log(`招聘网站后端已启动: http://localhost:${PORT}`);
    });
  } catch (e) {
    console.error("数据库连接或初始化失败:", e.message);
    process.exit(1);
  }
}

main();
