const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");

const MIGRATIONS = [
  "ALTER TABLE users ADD COLUMN nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称' AFTER username",
  "ALTER TABLE users ADD COLUMN contact_phone VARCHAR(20) DEFAULT NULL COMMENT '个人电话' AFTER nickname",
  "ALTER TABLE jobs ADD COLUMN listing_type TINYINT NOT NULL DEFAULT 1 COMMENT '1招聘2求职' AFTER job_id",
  "ALTER TABLE jobs ADD COLUMN publish_category VARCHAR(50) NOT NULL DEFAULT 'workplace' AFTER listing_type",
  "ALTER TABLE jobs ADD COLUMN sub_category VARCHAR(80) NOT NULL DEFAULT 'enterprise_hire' AFTER publish_category",
  "ALTER TABLE jobs ADD COLUMN poster_user_id INT DEFAULT NULL AFTER company_id",
  "ALTER TABLE jobs MODIFY company_id INT NULL",
  "ALTER TABLE jobs ADD COLUMN is_pinned TINYINT NOT NULL DEFAULT 0 COMMENT '是否置顶' AFTER audit_status",
  "ALTER TABLE jobs ADD COLUMN pinned_until DATETIME DEFAULT NULL COMMENT '置顶到期时间' AFTER is_pinned",
  "ALTER TABLE jobs ADD COLUMN publish_fingerprint CHAR(64) DEFAULT NULL COMMENT '防重复指纹' AFTER pinned_until",
  "ALTER TABLE listings ADD COLUMN publish_fingerprint CHAR(64) DEFAULT NULL COMMENT '防重复指纹' AFTER listing_status",
];

async function runPortalMigration() {
  for (const sql of MIGRATIONS) {
    try {
      await pool.query(sql);
    } catch (e) {
      if (e.code === "ER_DUP_FIELDNAME" || e.errno === 1060) continue;
      if (e.code === "ER_BAD_FIELD_ERROR") continue;
      console.warn("迁移跳过:", e.message);
    }
  }
  // 兼容两种目录结构：sql/migration_portal.sql（新版）或根目录（旧版）
  const candidates = [
    path.join(__dirname, "../../sql/migration_portal.sql"),
    path.join(__dirname, "../../migration_portal.sql"),
  ];
  const sqlFile = candidates.find((p) => fs.existsSync(p));
  if (sqlFile) {
    const content = fs.readFileSync(sqlFile, "utf8");
    const statements = content
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.startsWith("CREATE TABLE") || s.startsWith("INSERT IGNORE"));
    for (const stmt of statements) {
      try {
        await pool.query(stmt);
      } catch (e) {
        if (e.code === "ER_TABLE_EXISTS_ERROR") continue;
        /* ignore dup */
      }
    }
  }
  console.log("门户扩展迁移检查完成");

  const csTable = `CREATE TABLE IF NOT EXISTS customer_service_messages (
    message_id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    user_role TINYINT NOT NULL,
    content VARCHAR(100) NOT NULL,
    status TINYINT NOT NULL DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (message_id),
    KEY idx_user (user_id),
    KEY idx_status (status),
    CONSTRAINT cs_messages_ibfk_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`;
  try {
    await pool.query(csTable);
  } catch (e) {
    if (e.code !== "ER_TABLE_EXISTS_ERROR") console.warn("客服留言表迁移:", e.message);
  }

  const pinOrdersTable = `CREATE TABLE IF NOT EXISTS pin_orders (
    order_id INT NOT NULL AUTO_INCREMENT,
    job_id INT NOT NULL,
    company_id INT NOT NULL,
    amount_yuan DECIMAL(10,2) NOT NULL DEFAULT 29.90,
    status TINYINT NOT NULL DEFAULT 0 COMMENT '0待支付 1已支付',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    paid_time DATETIME DEFAULT NULL,
    PRIMARY KEY (order_id),
    KEY idx_job (job_id),
    KEY idx_company (company_id),
    CONSTRAINT pin_orders_ibfk_job FOREIGN KEY (job_id) REFERENCES jobs (job_id) ON DELETE CASCADE,
    CONSTRAINT pin_orders_ibfk_company FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岗位置顶付费订单'`;
  try {
    await pool.query(pinOrdersTable);
  } catch (e) {
    if (e.code !== "ER_TABLE_EXISTS_ERROR") console.warn("置顶订单表迁移:", e.message);
  }

  const defaultSettings = [
    ["sensitive_words", ""],
    ["publish_rate_limit_count", "3"],
    ["publish_rate_limit_minutes", "10"],
    ["publish_duplicate_window_hours", "168"],
    ["pin_price_yuan", "29.9"],
    ["pin_duration_days", "7"],
    ["pin_payment_qr_url", ""],
  ];
  for (const [key, value] of defaultSettings) {
    try {
      await pool.query(
        "INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)",
        [key, value]
      );
    } catch (e) {
      /* ignore */
    }
  }

  const homepageTables = [
    `CREATE TABLE IF NOT EXISTS homepage_hidden_subs (
      sub_slug VARCHAR(80) NOT NULL,
      PRIMARY KEY (sub_slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页隐藏二级标签'`,
    `CREATE TABLE IF NOT EXISTS homepage_featured_jobs (
      slot_id INT NOT NULL AUTO_INCREMENT,
      job_id INT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      PRIMARY KEY (slot_id),
      UNIQUE KEY uk_job (job_id),
      CONSTRAINT homepage_feat_jobs_ibfk FOREIGN KEY (job_id) REFERENCES jobs (job_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页精选招聘'`,
    `CREATE TABLE IF NOT EXISTS homepage_featured_listings (
      slot_id INT NOT NULL AUTO_INCREMENT,
      listing_id INT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      PRIMARY KEY (slot_id),
      UNIQUE KEY uk_listing (listing_id),
      CONSTRAINT homepage_feat_list_ibfk FOREIGN KEY (listing_id) REFERENCES listings (listing_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='首页精选信息'`,
  ];
  for (const sql of homepageTables) {
    try {
      await pool.query(sql);
    } catch (e) {
      if (e.code !== "ER_TABLE_EXISTS_ERROR") console.warn("首页配置表迁移:", e.message);
    }
  }
}

module.exports = { runPortalMigration };
