const crypto = require("crypto");
const { pool } = require("../config/db");
const { getSetting } = require("./siteSettings");

function normalizeText(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function fingerprint(fields) {
  const raw = fields.map((f) => normalizeText(f)).join("|");
  return crypto.createHash("sha256").update(raw).digest("hex");
}

async function getRateLimitConfig() {
  const count = parseInt(String(await getSetting("publish_rate_limit_count", "3")), 10);
  const minutes = parseInt(String(await getSetting("publish_rate_limit_minutes", "10")), 10);
  const windowHours = parseInt(String(await getSetting("publish_duplicate_window_hours", "168")), 10);
  return {
    maxCount: Number.isFinite(count) && count > 0 ? count : 3,
    windowMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : 10,
    duplicateHours: Number.isFinite(windowHours) && windowHours > 0 ? windowHours : 168,
  };
}

/**
 * @param {{ scope: 'company'|'user', scopeId: number, table: 'jobs'|'listings', fields: string[], excludeId?: number }} opts
 */
async function assertNotDuplicate(opts) {
  const { scope, scopeId, table, fields, excludeId } = opts;
  const { duplicateHours } = await getRateLimitConfig();
  const fp = fingerprint(fields);

  if (table === "jobs") {
    const whereScope =
      scope === "company"
        ? "company_id = ? AND listing_type = 1"
        : "poster_user_id = ? AND listing_type = 2";
    const params = [scopeId, fp, duplicateHours];
    let sql = `
      SELECT job_id FROM jobs
      WHERE ${whereScope}
        AND publish_fingerprint = ?
        AND create_time >= DATE_SUB(NOW(), INTERVAL ? HOUR)
    `;
    if (excludeId) {
      sql += " AND job_id <> ?";
      params.push(excludeId);
    }
    sql += " LIMIT 1";
    const [rows] = await pool.query(sql, params);
    if (rows.length) {
      throw new Error("您已发布过相同岗位，请勿重复提交");
    }
    return fp;
  }

  if (table === "listings") {
    const params = [scopeId, fp, duplicateHours];
    let sql = `
      SELECT listing_id FROM listings
      WHERE user_id = ?
        AND publish_fingerprint = ?
        AND create_time >= DATE_SUB(NOW(), INTERVAL ? HOUR)
    `;
    if (excludeId) {
      sql += " AND listing_id <> ?";
      params.push(excludeId);
    }
    sql += " LIMIT 1";
    const [rows] = await pool.query(sql, params);
    if (rows.length) {
      throw new Error("您已发布过相同信息，请勿重复提交");
    }
    return fp;
  }

  return fp;
}

/**
 * @param {{ scope: 'company'|'user', scopeId: number }} opts
 */
async function assertRateLimit(opts) {
  const { scope, scopeId } = opts;
  const { maxCount, windowMinutes } = await getRateLimitConfig();

  let jobCount = 0;
  let listingCount = 0;

  if (scope === "company") {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS c FROM jobs
       WHERE company_id = ? AND create_time >= DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [scopeId, windowMinutes]
    );
    jobCount = Number(rows[0].c) || 0;
  } else {
    const [jobRows] = await pool.query(
      `SELECT COUNT(*) AS c FROM jobs
       WHERE poster_user_id = ? AND create_time >= DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [scopeId, windowMinutes]
    );
    const [listingRows] = await pool.query(
      `SELECT COUNT(*) AS c FROM listings
       WHERE user_id = ? AND create_time >= DATE_SUB(NOW(), INTERVAL ? MINUTE)`,
      [scopeId, windowMinutes]
    );
    jobCount = Number(jobRows[0].c) || 0;
    listingCount = Number(listingRows[0].c) || 0;
  }

  const total = jobCount + listingCount;
  if (total >= maxCount) {
    throw new Error(`发布过于频繁，请 ${windowMinutes} 分钟后再试（${windowMinutes} 分钟内最多 ${maxCount} 条）`);
  }
}

module.exports = { assertNotDuplicate, assertRateLimit, fingerprint };
