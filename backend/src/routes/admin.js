const express = require("express");
const { pool } = require("../config/db");
const { authRequired, requireAdmin } = require("../middleware/auth");
const { validateJobPayload, normalizeSalary } = require("../utils/validation");

const router = express.Router();

router.use(authRequired, requireAdmin);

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
        (
          SELECT COUNT(*)
          FROM jobs j2
          WHERE j2.company_id = j.company_id AND j2.audit_status = 1
        ) AS published_approved_count,
        (
          SELECT COUNT(*)
          FROM jobs j3
          WHERE j3.company_id = j.company_id
        ) AS company_total_jobs
      FROM jobs j
      INNER JOIN companies c ON c.company_id = j.company_id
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
      INNER JOIN companies c ON c.company_id = j.company_id
    `;
    const params = [];
    if (audit_status !== undefined && audit_status !== "") {
      sql += " WHERE j.audit_status = ?";
      params.push(Number(audit_status));
    }
    sql += " ORDER BY j.create_time DESC";
    const [rows] = await pool.query(sql, params);
    return res.json({ list: rows });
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

module.exports = router;
