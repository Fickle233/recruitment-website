const express = require("express");
const { pool } = require("../config/db");
const { authRequired, requireAdmin } = require("../middleware/auth");
const { validateJobPayload, normalizeSalary } = require("../utils/validation");
const { getPublishLabel, PUBLISH_CATEGORIES, buildFullSitemap, getNavPath, getSubIcon, normalizePublishCategory } = require("../config/categories");
const { fetchApprovedCustomSubs, createAdminApprovedCustomSub, getCustomSubBySlug } = require("../utils/customSubCategoryService");
const { attachCategoryLabels, attachCategoryLabelsList } = require("../utils/categoryLabels");
const {
  getHomepageConfig,
  saveHomepageConfig,
  searchApprovedJobs,
  searchApprovedListings,
  getHiddenSubSlugs,
} = require("../utils/homepageService");

const router = express.Router();

router.use(authRequired, requireAdmin);

const REVIEW_KIND_LABELS = {
  job: "岗位",
  listing: "门户信息",
  customer_message: "客服留言",
  custom_tag: "自定义标签",
  custom_sub: "自定义二级标签",
};

/**
 * GET /api/admin/reviews?status=pending|reviewed
 * 统一审核中心：聚合岗位、门户信息、客服留言、自定义标签
 */
router.get("/reviews", async (req, res) => {
  const reviewed = req.query.status === "reviewed";
  const limit = Math.min(Number(req.query.limit) || 80, 200);
  try {
    const items = [];

    if (!reviewed) {
      const [jobs] = await pool.query(
        `SELECT j.job_id, j.job_name, j.create_time, j.publish_category, j.sub_category,
                c.company_name, c.contact_phone, u.nickname AS poster_name,
                (
                  SELECT COUNT(*) FROM jobs j2
                  WHERE j2.company_id = j.company_id AND j2.audit_status = 1 AND j2.company_id IS NOT NULL
                ) AS published_approved_count,
                (
                  SELECT COUNT(*) FROM jobs j3 WHERE j3.company_id = j.company_id AND j3.company_id IS NOT NULL
                ) AS company_total_jobs
         FROM jobs j
         LEFT JOIN companies c ON c.company_id = j.company_id
         LEFT JOIN users u ON u.user_id = j.poster_user_id
         WHERE j.audit_status = 0
         ORDER BY j.create_time ASC`
      );
      for (const j of jobs) {
        const labeled = await attachCategoryLabels(j);
        items.push({
          kind: "job",
          id: j.job_id,
          title: j.job_name,
          subtitle: j.company_name || j.poster_name || "个人求职",
          extra: j.contact_phone || "",
          category: labeled.publish_category_label,
          publish_category_label: labeled.publish_category_label,
          sub_category_label: labeled.sub_category_label,
          listing_type: j.listing_type,
          create_time: j.create_time,
          meta: {
            published_approved_count: j.published_approved_count,
            company_total_jobs: j.company_total_jobs,
          },
        });
      }

      const [listings] = await pool.query(
        `SELECT l.listing_id, l.title, l.create_time, l.publish_category, l.sub_category,
                u.username, u.nickname
         FROM listings l
         INNER JOIN users u ON u.user_id = l.user_id
         WHERE l.audit_status = 0
         ORDER BY l.create_time ASC`
      );
      for (const l of listings) {
        const labeled = await attachCategoryLabels(l);
        items.push({
          kind: "listing",
          id: l.listing_id,
          title: l.title,
          subtitle: l.nickname || l.username,
          category: labeled.publish_category_label,
          publish_category_label: labeled.publish_category_label,
          sub_category_label: labeled.sub_category_label,
          create_time: l.create_time,
        });
      }

      const [messages] = await pool.query(
        `SELECT m.message_id, m.content, m.create_time, u.username, u.nickname, u.contact_phone,
                c.company_name, u.role
         FROM customer_service_messages m
         INNER JOIN users u ON u.user_id = m.user_id
         LEFT JOIN companies c ON c.user_id = u.user_id
         WHERE m.status = 0
         ORDER BY m.create_time ASC`
      );
      for (const m of messages) {
        items.push({
          kind: "customer_message",
          id: m.message_id,
          title: m.content,
          subtitle: m.nickname || m.username,
          extra: m.company_name || m.contact_phone || "",
          create_time: m.create_time,
        });
      }

      const [tags] = await pool.query(
        `SELECT t.tag_id, t.name, t.tag_type, t.publish_category, t.create_time, u.username, u.nickname
         FROM tags t
         LEFT JOIN users u ON u.user_id = t.created_by
         WHERE t.tag_type IN (2, 3) AND t.audit_status = 0
         ORDER BY t.create_time ASC`
      );
      for (const t of tags) {
        items.push({
          kind: t.tag_type === 3 ? "custom_sub" : "custom_tag",
          id: t.tag_id,
          title: t.name,
          subtitle: t.nickname || t.username || "—",
          category: t.publish_category ? getPublishLabel(t.publish_category) : "",
          create_time: t.create_time,
        });
      }
    } else {
      const [jobs] = await pool.query(
        `SELECT j.job_id, j.job_name, j.audit_status, j.create_time, j.publish_category, j.sub_category,
                j.listing_type, c.company_name, u.nickname AS poster_name,
                ja.feedback, ja.audit_time
         FROM jobs j
         LEFT JOIN companies c ON c.company_id = j.company_id
         LEFT JOIN users u ON u.user_id = j.poster_user_id
         LEFT JOIN job_audits ja ON ja.job_id = j.job_id
         WHERE j.audit_status IN (1, 2)
         ORDER BY COALESCE(ja.audit_time, j.create_time) DESC
         LIMIT ?`,
        [limit]
      );
      for (const j of jobs) {
        const labeled = await attachCategoryLabels(j);
        items.push({
          kind: "job",
          id: j.job_id,
          title: j.job_name,
          subtitle: j.company_name || j.poster_name || "个人求职",
          category: labeled.publish_category_label,
          publish_category_label: labeled.publish_category_label,
          sub_category_label: labeled.sub_category_label,
          listing_type: j.listing_type,
          audit_status: j.audit_status,
          feedback: j.feedback,
          create_time: j.create_time,
          review_time: j.audit_time,
        });
      }

      const [listings] = await pool.query(
        `SELECT l.listing_id, l.title, l.audit_status, l.create_time, l.publish_category, l.sub_category,
                u.username, u.nickname, la.feedback, la.audit_time
         FROM listings l
         INNER JOIN users u ON u.user_id = l.user_id
         LEFT JOIN listing_audits la ON la.listing_id = l.listing_id
         WHERE l.audit_status IN (1, 2)
         ORDER BY COALESCE(la.audit_time, l.create_time) DESC
         LIMIT ?`,
        [limit]
      );
      for (const l of listings) {
        const labeled = await attachCategoryLabels(l);
        items.push({
          kind: "listing",
          id: l.listing_id,
          title: l.title,
          subtitle: l.nickname || l.username,
          category: labeled.publish_category_label,
          publish_category_label: labeled.publish_category_label,
          sub_category_label: labeled.sub_category_label,
          audit_status: l.audit_status,
          feedback: l.feedback,
          create_time: l.create_time,
          review_time: l.audit_time,
        });
      }

      const [messages] = await pool.query(
        `SELECT m.message_id, m.content, m.status, m.create_time, u.username, u.nickname
         FROM customer_service_messages m
         INNER JOIN users u ON u.user_id = m.user_id
         WHERE m.status = 1
         ORDER BY m.create_time DESC
         LIMIT ?`,
        [limit]
      );
      for (const m of messages) {
        items.push({
          kind: "customer_message",
          id: m.message_id,
          title: m.content,
          subtitle: m.nickname || m.username,
          audit_status: 1,
          create_time: m.create_time,
          review_time: m.create_time,
        });
      }

      const [tags] = await pool.query(
        `SELECT t.tag_id, t.name, t.tag_type, t.audit_status, t.publish_category, t.create_time
         FROM tags t
         WHERE t.tag_type IN (2, 3) AND t.audit_status IN (1, 2)
         ORDER BY t.create_time DESC
         LIMIT ?`,
        [limit]
      );
      for (const t of tags) {
        items.push({
          kind: t.tag_type === 3 ? "custom_sub" : "custom_tag",
          id: t.tag_id,
          title: t.name,
          category: t.publish_category ? getPublishLabel(t.publish_category) : "",
          audit_status: t.audit_status,
          create_time: t.create_time,
          review_time: t.create_time,
        });
      }
    }

    items.sort((a, b) => {
      const ta = new Date(reviewed ? a.review_time || a.create_time : a.create_time).getTime();
      const tb = new Date(reviewed ? b.review_time || b.create_time : b.create_time).getTime();
      return reviewed ? tb - ta : ta - tb;
    });

    return res.json({ list: items.slice(0, limit), kind_labels: REVIEW_KIND_LABELS });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * GET /api/admin/jobs/pending
 * 待审核岗位
 */
router.get("/jobs/pending", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        j.*,
        c.company_name,
        c.contact_phone,
        u.nickname AS poster_name,
        (
          SELECT COUNT(*)
          FROM jobs j2
          WHERE j2.company_id = j.company_id AND j2.audit_status = 1 AND j2.company_id IS NOT NULL
        ) AS published_approved_count,
        (
          SELECT COUNT(*)
          FROM jobs j3
          WHERE j3.company_id = j.company_id AND j3.company_id IS NOT NULL
        ) AS company_total_jobs
      FROM jobs j
      LEFT JOIN companies c ON c.company_id = j.company_id
      LEFT JOIN users u ON u.user_id = j.poster_user_id
      WHERE j.audit_status = 0
      ORDER BY j.create_time ASC
      `
    );
    return res.json({ list: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * GET /api/admin/jobs
 * 全部岗位（可选 audit_status 查询参数）
 */
router.get("/jobs", async (req, res) => {
  const { audit_status } = req.query;
  try {
    let sql = `
      SELECT j.*, c.company_name, c.contact_phone
      FROM jobs j
      LEFT JOIN companies c ON c.company_id = j.company_id
    `;
    const params = [];
    const clauses = [];
    if (audit_status !== undefined && audit_status !== "") {
      clauses.push("j.audit_status = ?");
      params.push(Number(audit_status));
    }
    if (req.query.listing_type !== undefined && req.query.listing_type !== "") {
      clauses.push("j.listing_type = ?");
      params.push(Number(req.query.listing_type));
    }
    if (clauses.length) sql += " WHERE " + clauses.join(" AND ");
    sql += " ORDER BY j.create_time DESC";
    const [rows] = await pool.query(sql, params);
    const list = await attachCategoryLabelsList(rows);
    return res.json({ list });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * POST /api/admin/jobs/:jobId/audit
 * body: { audit_result: 1|2, feedback?: } 拒绝时建议填写 feedback
 */
router.post("/jobs/:jobId/audit", async (req, res) => {
  const jobId = Number(req.params.jobId);
  const { audit_result, feedback } = req.body || {};
  if (!jobId || (audit_result !== 1 && audit_result !== 2)) {
    return res.status(400).json({ message: "audit_result 必须为 1(通过) 或 2(拒绝)" });
  }
  if (audit_result === 2 && (feedback === undefined || String(feedback).trim() === "")) {
    return res.status(400).json({ message: "拒绝时请填写 feedback" });
  }
  const adminId = req.user.user_id;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [jobs] = await conn.query("SELECT job_id, audit_status FROM jobs WHERE job_id = ? FOR UPDATE", [
      jobId,
    ]);
    if (!jobs.length) {
      await conn.rollback();
      return res.status(404).json({ message: "岗位不存在" });
    }
    const newAuditStatus = audit_result === 1 ? 1 : 2;
    await conn.query("UPDATE jobs SET audit_status = ? WHERE job_id = ?", [newAuditStatus, jobId]);
    await conn.query(
      `INSERT INTO job_audits (job_id, admin_id, audit_result, feedback)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         admin_id = VALUES(admin_id),
         audit_result = VALUES(audit_result),
         feedback = VALUES(feedback),
         audit_time = CURRENT_TIMESTAMP`,
      [jobId, adminId, audit_result, audit_result === 2 ? feedback : null]
    );
    await conn.commit();
    const [[job]] = await pool.query("SELECT * FROM jobs WHERE job_id = ?", [jobId]);
    return res.json({ message: "审核完成", job });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    return res.status(500).json({ message: "审核失败", detail: e.message });
  } finally {
    conn.release();
  }
});

/**
 * POST /api/admin/jobs
 * 管理员代发岗位（直接通过审核 audit_status=1）
 * body: company_id, job_name, salary?, hire_count, job_address?, job_status?, job_detail?
 */
router.post("/jobs", async (req, res) => {
  const {
    company_id,
    job_name,
    salary,
    hire_count,
    job_address,
    job_status,
    job_detail,
  } = req.body || {};
  if (!company_id || !job_name || hire_count == null) {
    return res.status(400).json({ message: "缺少 company_id, job_name 或 hire_count" });
  }
  const verr = validateJobPayload({
    job_name,
    salary,
    hire_count,
    job_address,
    job_detail,
  });
  if (verr) {
    return res.status(400).json({ message: verr });
  }
  try {
    const [c] = await pool.query("SELECT company_id FROM companies WHERE company_id = ?", [company_id]);
    if (!c.length) {
      return res.status(400).json({ message: "企业不存在" });
    }
    const status = job_status === 2 ? 2 : 1;
    const [r] = await pool.query(
      `INSERT INTO jobs (
        company_id, job_name, salary, hire_count, job_address, job_status, job_detail, audit_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        company_id,
        String(job_name).trim(),
        normalizeSalary(salary),
        parseInt(String(hire_count).trim(), 10),
        job_address != null && String(job_address).trim() !== "" ? String(job_address).trim() : null,
        status,
        job_detail != null && String(job_detail).trim() !== "" ? String(job_detail).trim() : null,
      ]
    );
    const jobId = r.insertId;
    await pool.query(
      `INSERT INTO job_audits (job_id, admin_id, audit_result, feedback)
       VALUES (?, ?, 1, NULL)
       ON DUPLICATE KEY UPDATE
         admin_id = VALUES(admin_id),
         audit_result = 1,
         feedback = NULL,
         audit_time = CURRENT_TIMESTAMP`,
      [jobId, req.user.user_id]
    );
    const [[job]] = await pool.query("SELECT * FROM jobs WHERE job_id = ?", [jobId]);
    return res.status(201).json({ message: "已创建并通过审核", job });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "创建失败", detail: e.message });
  }
});

/**
 * DELETE /api/admin/jobs/:jobId
 */
router.delete("/jobs/:jobId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    const [r] = await pool.query("DELETE FROM jobs WHERE job_id = ?", [jobId]);
    if (!r.affectedRows) {
      return res.status(404).json({ message: "岗位不存在" });
    }
    return res.json({ message: "已删除" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "删除失败", detail: e.message });
  }
});

/**
 * GET /api/admin/companies
 */
router.get("/companies", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, u.username
       FROM companies c
       INNER JOIN users u ON u.user_id = c.user_id
       ORDER BY c.create_time DESC`
    );
    return res.json({ list: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * PUT /api/admin/companies/:companyId/certify
 * body: { is_auth: 0|1 }
 */
router.put("/companies/:companyId/certify", async (req, res) => {
  const companyId = Number(req.params.companyId);
  const { is_auth } = req.body || {};
  if (!companyId || (is_auth !== 0 && is_auth !== 1)) {
    return res.status(400).json({ message: "is_auth 必须为 0 或 1" });
  }
  try {
    const [r] = await pool.query("UPDATE companies SET is_auth = ? WHERE company_id = ?", [
      is_auth,
      companyId,
    ]);
    if (!r.affectedRows) {
      return res.status(404).json({ message: "企业不存在" });
    }
    const [[c]] = await pool.query("SELECT * FROM companies WHERE company_id = ?", [companyId]);
    return res.json({ message: "已更新认证状态", company: c });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "更新失败", detail: e.message });
  }
});

/** —— 门户信息审核 —— */
router.get("/listings/pending", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.*, u.username, u.nickname FROM listings l
       INNER JOIN users u ON u.user_id = l.user_id
       WHERE l.audit_status = 0 ORDER BY l.create_time ASC`
    );
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/listings", async (req, res) => {
  const { audit_status } = req.query;
  try {
    let sql = `SELECT l.*, u.username FROM listings l INNER JOIN users u ON u.user_id = l.user_id`;
    const params = [];
    if (audit_status !== undefined && audit_status !== "") {
      sql += " WHERE l.audit_status = ?";
      params.push(Number(audit_status));
    }
    sql += " ORDER BY l.create_time DESC";
    const [rows] = await pool.query(sql, params);
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.post("/listings/:listingId/audit", async (req, res) => {
  const listingId = Number(req.params.listingId);
  const { audit_result, feedback } = req.body || {};
  if (!listingId || (audit_result !== 1 && audit_result !== 2)) {
    return res.status(400).json({ message: "audit_result 必须为 1 或 2" });
  }
  if (audit_result === 2 && !String(feedback || "").trim()) {
    return res.status(400).json({ message: "拒绝时请填写 feedback" });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE listings SET audit_status = ? WHERE listing_id = ?", [
      audit_result === 1 ? 1 : 2,
      listingId,
    ]);
    await conn.query(
      `INSERT INTO listing_audits (listing_id, admin_id, audit_result, feedback)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE admin_id=VALUES(admin_id), audit_result=VALUES(audit_result),
         feedback=VALUES(feedback), audit_time=CURRENT_TIMESTAMP`,
      [listingId, req.user.user_id, audit_result, audit_result === 2 ? feedback : null]
    );
    await conn.commit();
    return res.json({ message: "审核完成" });
  } catch (e) {
    await conn.rollback();
    return res.status(500).json({ message: e.message });
  } finally {
    conn.release();
  }
});

router.delete("/listings/:listingId", async (req, res) => {
  try {
    await pool.query("DELETE FROM listings WHERE listing_id = ?", [req.params.listingId]);
    return res.json({ message: "已删除" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** —— 自定义标签管理 —— */
router.get("/tags/pending", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM tags WHERE tag_type IN (2, 3) AND audit_status = 0 ORDER BY create_time ASC"
    );
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/tags", async (req, res) => {
  const { tag_type } = req.query;
  try {
    let sql = "SELECT * FROM tags WHERE 1=1";
    const params = [];
    if (tag_type) {
      sql += " AND tag_type = ?";
      params.push(Number(tag_type));
    }
    sql += " ORDER BY use_count DESC, create_time DESC";
    const [rows] = await pool.query(sql, params);
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.post("/tags/:tagId/audit", async (req, res) => {
  const { audit_result } = req.body || {};
  if (audit_result !== 1 && audit_result !== 2) {
    return res.status(400).json({ message: "audit_result 无效" });
  }
  try {
    await pool.query("UPDATE tags SET audit_status = ? WHERE tag_id = ?", [audit_result, req.params.tagId]);
    return res.json({ message: "已更新" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.post("/tags/:tagId/promote", async (req, res) => {
  const { publish_category, sub_category } = req.body || {};
  try {
    await pool.query(
      "UPDATE tags SET tag_type = 1, audit_status = 1, publish_category = ?, sub_category = ? WHERE tag_id = ?",
      [publish_category || null, sub_category || null, req.params.tagId]
    );
    return res.json({ message: "已转为系统标签" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** —— 站点设置 —— */
router.get("/settings", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT setting_key, setting_value FROM site_settings");
    const settings = {};
    for (const r of rows) settings[r.setting_key] = r.setting_value;
    return res.json({ settings });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.put("/settings", async (req, res) => {
  const { settings } = req.body || {};
  if (!settings || typeof settings !== "object") {
    return res.status(400).json({ message: "settings 对象无效" });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const [key, value] of Object.entries(settings)) {
      await conn.query(
        "INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
        [key, String(value)]
      );
    }
    await conn.commit();
    return res.json({ message: "已保存" });
  } catch (e) {
    await conn.rollback();
    return res.status(500).json({ message: e.message });
  } finally {
    conn.release();
  }
});

/** —— 客服留言 —— */
router.get("/customer-messages", async (req, res) => {
  const { status } = req.query;
  try {
    let sql = `
      SELECT m.*, u.username, u.nickname, u.contact_phone,
             c.company_name
      FROM customer_service_messages m
      INNER JOIN users u ON u.user_id = m.user_id
      LEFT JOIN companies c ON c.user_id = u.user_id
    `;
    const params = [];
    if (status !== undefined && status !== "") {
      sql += " WHERE m.status = ?";
      params.push(Number(status));
    }
    sql += " ORDER BY m.create_time DESC";
    const [rows] = await pool.query(sql, params);
    return res.json({ list: rows });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.put("/customer-messages/:messageId/status", async (req, res) => {
  const messageId = Number(req.params.messageId);
  const { status } = req.body || {};
  if (!messageId || (status !== 0 && status !== 1)) {
    return res.status(400).json({ message: "status 必须为 0 或 1" });
  }
  try {
    const [r] = await pool.query("UPDATE customer_service_messages SET status = ? WHERE message_id = ?", [
      status,
      messageId,
    ]);
    if (!r.affectedRows) return res.status(404).json({ message: "留言不存在" });
    return res.json({ message: "已更新" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.delete("/customer-messages/:messageId", async (req, res) => {
  try {
    await pool.query("DELETE FROM customer_service_messages WHERE message_id = ?", [req.params.messageId]);
    return res.json({ message: "已删除" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** —— 首页可视化编辑 —— */
router.get("/homepage", async (_req, res) => {
  try {
    const config = await getHomepageConfig();
    return res.json(config);
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.put("/homepage", async (req, res) => {
  const { hidden_sub_slugs, featured_job_ids, featured_listing_ids } = req.body || {};
  try {
    const config = await saveHomepageConfig({
      hidden_sub_slugs,
      featured_job_ids,
      featured_listing_ids,
    });
    return res.json({ message: "首页配置已保存", ...config });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/homepage/tag-options", async (_req, res) => {
  try {
    const hidden = new Set(await getHiddenSubSlugs());
    const customSubsByPublish = {};
    for (const p of PUBLISH_CATEGORIES) {
      customSubsByPublish[p.slug] = await fetchApprovedCustomSubs(p.slug);
    }
    const fullTree = buildFullSitemap(customSubsByPublish);
    const visible = [];
    const hiddenList = [];
    for (const cat of fullTree) {
      for (const group of cat.groups) {
        for (const item of group.items) {
          const entry = {
            slug: item.slug,
            label: item.label,
            icon: item.icon,
            path: item.path,
            category: cat.label,
            category_slug: cat.slug,
            group: group.name,
            is_custom: item.is_custom,
          };
          if (hidden.has(item.slug)) hiddenList.push(entry);
          else visible.push(entry);
        }
      }
    }
    return res.json({ visible, hidden: hiddenList, full_tree: fullTree });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/homepage/search-jobs", async (req, res) => {
  const q = String(req.query.q || "").trim();
  try {
    const list = q ? await searchApprovedJobs(q) : await searchApprovedJobs("", 20);
    return res.json({ list });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/homepage/search-listings", async (req, res) => {
  const q = String(req.query.q || "").trim();
  try {
    const list = q ? await searchApprovedListings(q) : await searchApprovedListings("", 20);
    return res.json({ list });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

/** POST 管理员新建自定义二级标签（自动审核通过并展示在首页） */
router.post("/homepage/custom-sub-tags", async (req, res) => {
  const { label, publish_category } = req.body || {};
  if (!publish_category) {
    return res.status(400).json({ message: "请选择一级分类" });
  }
  try {
    const slug = await createAdminApprovedCustomSub(label, publish_category, req.user.user_id);
    await pool.query("DELETE FROM homepage_hidden_subs WHERE sub_slug = ?", [slug]);

    const pub = normalizePublishCategory(publish_category);
    const row = await getCustomSubBySlug(slug);
    const tag = {
      slug,
      label: row?.name || String(label).trim(),
      icon: getSubIcon(slug),
      path: `${getNavPath(pub)}?sub=${slug}`,
      category: getPublishLabel(pub),
      category_slug: pub,
      group: "自定义",
      is_custom: true,
    };

    const customSubsByPublish = {};
    for (const p of PUBLISH_CATEGORIES) {
      customSubsByPublish[p.slug] = await fetchApprovedCustomSubs(p.slug);
    }
    const full_tree = buildFullSitemap(customSubsByPublish);

    return res.status(201).json({ message: "二级标签已创建", tag, full_tree });
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

module.exports = router;
