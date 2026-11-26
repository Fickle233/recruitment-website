const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { signToken } = require("../utils/jwt");
const {
  authRequired,
  requirePersonal,
  requirePortalUser,
  ROLE_PERSONAL,
  ROLE_COMPANY,
} = require("../middleware/auth");
const { digitsOnly } = require("../utils/validation");
const { validateJobPayload, normalizeSalary } = require("../utils/validation");
const {
  getDefaultSubForPublish,
  getSubBySlug,
} = require("../config/categories");
const {
  attachTagsToJob,
  fetchTagsForJob,
  parseCustomTagsFromBody,
} = require("../utils/tagService");
const { isCustomTagsEnabled } = require("../utils/siteSettings");
const { checkSensitiveWords, formatSensitiveError } = require("../utils/sensitiveWord");
const { assertNotDuplicate, assertRateLimit } = require("../utils/publishGuard");

const router = express.Router();

/** POST 个人求职发布（listing_type=2） */
router.post("/job-seeker", authRequired, requirePersonal, async (req, res) => {
  const { job_name, salary, hire_count, job_address, job_detail, sub_category, custom_tags } = req.body || {};
  const v = validateJobPayload({ job_name, salary, hire_count: hire_count || 1, job_address, job_detail });
  if (v) return res.status(400).json({ message: v });
  const subCat = sub_category || "personal_job";
  const customTagList = parseCustomTagsFromBody({ custom_tags });
  if (customTagList.length && !(await isCustomTagsEnabled())) {
    return res.status(400).json({ message: "自定义标签功能已关闭" });
  }

  const sensitive = await checkSensitiveWords([job_name, job_detail]);
  if (!sensitive.ok) {
    return res.status(400).json({ message: formatSensitiveError(sensitive.words), sensitive_words: sensitive.words });
  }

  try {
    await assertRateLimit({ scope: "user", scopeId: req.user.user_id });
  } catch (e) {
    return res.status(429).json({ message: e.message });
  }

  let publishFp;
  try {
    publishFp = await assertNotDuplicate({
      scope: "user",
      scopeId: req.user.user_id,
      table: "jobs",
      fields: [job_name, salary, job_address, job_detail],
    });
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      `INSERT INTO jobs (
        listing_type, publish_category, sub_category, poster_user_id,
        company_id, job_name, salary, hire_count, job_address, job_status, job_detail, audit_status,
        publish_fingerprint
      ) VALUES (2, 'recruitment', ?, ?, NULL, ?, ?, ?, ?, 1, ?, 0, ?)`,
      [
        subCat,
        req.user.user_id,
        String(job_name).trim(),
        normalizeSalary(salary),
        parseInt(String(hire_count || 1).trim(), 10),
        job_address ? String(job_address).trim() : null,
        job_detail ? String(job_detail).trim() : null,
        publishFp,
      ]
    );
    const jobId = r.insertId;
    await attachTagsToJob(jobId, customTagList, conn);
    await conn.commit();
    const [[job]] = await pool.query("SELECT * FROM jobs WHERE job_id = ?", [jobId]);
    job.tags = await fetchTagsForJob(jobId);
    return res.status(201).json({ message: "求职信息已提交审核", job });
  } catch (e) {
    await conn.rollback();
    return res.status(400).json({ message: e.message || "发布失败" });
  } finally {
    conn.release();
  }
});

/** GET 个人中心概览 */
router.get("/profile", authRequired, requirePersonal, async (req, res) => {
  try {
    const [users] = await pool.query(
      "SELECT user_id, username, nickname, contact_phone, role, create_time FROM users WHERE user_id = ?",
      [req.user.user_id]
    );
    if (!users.length) return res.status(404).json({ message: "用户不存在" });
    const [listingCount] = await pool.query(
      "SELECT COUNT(*) AS c FROM listings WHERE user_id = ?",
      [req.user.user_id]
    );
    const [jobCount] = await pool.query(
      "SELECT COUNT(*) AS c FROM jobs WHERE poster_user_id = ?",
      [req.user.user_id]
    );
    const [favCount] = await pool.query(
      "SELECT COUNT(*) AS c FROM favorites WHERE user_id = ?",
      [req.user.user_id]
    );
    return res.json({
      user: users[0],
      stats: {
        listings: listingCount[0].c,
        job_seekers: jobCount[0].c,
        favorites: favCount[0].c,
      },
    });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** PUT 更新个人资料 */
router.put("/profile", authRequired, requirePersonal, async (req, res) => {
  const { nickname, contact_phone } = req.body || {};
  try {
    const phone = contact_phone != null ? digitsOnly(contact_phone) : null;
    if (phone && phone.length !== 11) return res.status(400).json({ message: "电话须为 11 位" });
    await pool.query(
      "UPDATE users SET nickname = COALESCE(?, nickname), contact_phone = COALESCE(?, contact_phone) WHERE user_id = ?",
      [nickname ? String(nickname).trim().slice(0, 50) : null, phone, req.user.user_id]
    );
    const [[user]] = await pool.query(
      "SELECT user_id, username, nickname, contact_phone, role FROM users WHERE user_id = ?",
      [req.user.user_id]
    );
    return res.json({ message: "已更新", user });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** 收藏 */
router.get("/favorites", authRequired, requirePersonal, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM favorites WHERE user_id = ? ORDER BY create_time DESC",
      [req.user.user_id]
    );
    const items = [];
    for (const f of rows) {
      if (f.target_type === "job") {
        const [j] = await pool.query(
          `SELECT j.job_id, j.job_name, j.salary, j.listing_type, j.create_time,
                  c.company_name
           FROM jobs j
           LEFT JOIN companies c ON c.company_id = j.company_id
           WHERE j.job_id = ? AND j.audit_status = 1 LIMIT 1`,
          [f.target_id]
        );
        if (j.length) items.push({ ...f, data: j[0] });
      } else if (f.target_type === "listing") {
        const [l] = await pool.query(
          "SELECT listing_id, title, price, create_time FROM listings WHERE listing_id = ? AND audit_status = 1 LIMIT 1",
          [f.target_id]
        );
        if (l.length) items.push({ ...f, data: l[0] });
      }
    }
    return res.json({ list: items });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.post("/favorites", authRequired, requirePersonal, async (req, res) => {
  const { target_type, target_id } = req.body || {};
  if (!target_type || !target_id) return res.status(400).json({ message: "缺少 target_type 或 target_id" });
  if (target_type !== "job" && target_type !== "listing") {
    return res.status(400).json({ message: "target_type 无效" });
  }
  try {
    await pool.query(
      "INSERT IGNORE INTO favorites (user_id, target_type, target_id) VALUES (?, ?, ?)",
      [req.user.user_id, target_type, Number(target_id)]
    );
    return res.json({ message: "已收藏" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.delete("/favorites/:favoriteId", authRequired, requirePersonal, async (req, res) => {
  try {
    await pool.query("DELETE FROM favorites WHERE favorite_id = ? AND user_id = ?", [
      req.params.favoriteId,
      req.user.user_id,
    ]);
    return res.json({ message: "已取消收藏" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** 我的全部发布（listing + 求职） */
router.get("/my-posts", authRequired, requirePersonal, async (req, res) => {
  try {
    const [listings] = await pool.query(
      "SELECT listing_id AS id, 'listing' AS post_type, title, audit_status, create_time FROM listings WHERE user_id = ? ORDER BY create_time DESC",
      [req.user.user_id]
    );
    const [jobs] = await pool.query(
      "SELECT job_id AS id, 'job_seeker' AS post_type, job_name AS title, audit_status, create_time FROM jobs WHERE poster_user_id = ? ORDER BY create_time DESC",
      [req.user.user_id]
    );
    const merged = [...listings, ...jobs].sort((a, b) => new Date(b.create_time) - new Date(a.create_time));
    return res.json({ list: merged });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** 向客服留言（个人/企业登录用户，最多100字） */
router.post("/customer-messages", authRequired, requirePortalUser, async (req, res) => {
  const { content } = req.body || {};
  const text = String(content ?? "").trim();
  if (!text) return res.status(400).json({ message: "请填写留言内容" });
  if ([...text].length > 100) return res.status(400).json({ message: "留言最多 100 字" });
  try {
    const [r] = await pool.query(
      "INSERT INTO customer_service_messages (user_id, user_role, content) VALUES (?, ?, ?)",
      [req.user.user_id, req.user.role, text]
    );
    return res.status(201).json({ message: "已发送，客服将尽快处理", message_id: r.insertId });
  } catch (e) {
    return res.status(500).json({ message: e.message || "发送失败" });
  }
});

/** 我的客服留言 */
router.get("/customer-messages", authRequired, requirePortalUser, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT message_id, content, status, create_time FROM customer_service_messages WHERE user_id = ? ORDER BY create_time DESC LIMIT 20",
      [req.user.user_id]
    );
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

module.exports = router;
