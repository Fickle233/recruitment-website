const mysql = require("mysql2/promise");
const { env } = require("./env");

/**
 * MySQL 连接池
 * - 参数统一来自 config/env.js，避免各文件各自读 process.env
 * - dateStrings: true -> 时间字段直接返回字符串，前端无需处理时区偏移
 * - 慢查询日志：超过 SLOW_SQL_MS（默认 300ms）打印 SQL 与耗时，便于定位 N+1
 */
const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  dateStrings: true,
  charset: "utf8mb4",
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

const SLOW_SQL_MS = Number(process.env.SLOW_SQL_MS || 300);

/** 包装 pool.query，统一做慢查询埋点（保持与原 mysql2 返回结构一致） */
const rawQuery = pool.query.bind(pool);
pool.query = async function query(sql, params) {
  const start = Date.now();
  try {
    return await rawQuery(sql, params);
  } finally {
    const cost = Date.now() - start;
    if (cost >= SLOW_SQL_MS) {
      const brief = String(sql).replace(/\s+/g, " ").slice(0, 160);
      console.warn(`[slow-sql] ${cost}ms ${brief}`);
    }
  }
};

module.exports = { pool };
