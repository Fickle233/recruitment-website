const express = require("express");
const fs = require("fs");
const path = require("path");
const { pool } = require("../config/db");
const { authRequired, requireCompany } = require("../middleware/auth");
const { upload } = require("../utils/multerJobImages");
const {
  validateCompanyContact,
  validateJobPayload,
  normalizeSalary,
  digitsOnly,
} = require("../utils/validation");
const { purgeExpiredJobs } = require("../utils/jobLifecycle");

const router = express.Router();

router.use(authRequired, requireCompany);

async function getCompanyRow(userId) {
  const [rows] = await pool.query(
    "SELECT * FROM companies WHERE user_id = ? LIMIT 1",
    [userId]
  );
  return rows[0] || null;
}

/**
 * GET /api/company/profile
 */
router.get("/profile", async (req, res) => {
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    return res.json({ company: row });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * PUT /api/company/profile
 */
router.put("/profile", async (req, res) => {
  const { company_name, contact_phone, address, intro } = req.body || {};
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const nextName = company_name !== undefined ? company_name : row.company_name;
    const nextPhoneRaw = contact_phone !== undefined ? contact_phone : row.contact_phone;
    const v = validateCompanyContact(nextName, nextPhoneRaw);
    if (v) {
      return res.status(400).json({ message: v });
    }
    const phoneStored = digitsOnly(nextPhoneRaw);
    await pool.query(
      `UPDATE companies SET
        company_name = COALESCE(?, company_name),
        contact_phone = COALESCE(?, contact_phone),
        address = COALESCE(?, address),
        intro = COALESCE(?, intro)
      WHERE company_id = ?`,
      [
        company_name !== undefined ? company_name.trim() : row.company_name,
        phoneStored,
        address !== undefined ? address : row.address,
        intro !== undefined ? intro : row.intro,
        row.company_id,
      ]
    );
    const updated = await getCompanyRow(req.user.user_id);
    return res.json({ message: "已更新", company: updated });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "更新失败", detail: e.message });
  }
});

/**
 * POST /api/company/certification-request
 * 申请企业认证（仅标记已提交；管理员在后台将 is_auth 置为 1）
 */
router.post("/certification-request", async (req, res) => {
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    if (row.is_auth === 1) {
      return res.json({ message: "企业已通过认证" });
    }
    return res.json({
      message: "认证申请已提交，请等待管理员审核",
      company_id: row.company_id,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "提交失败", detail: e.message });
  }
});

/**
 * GET /api/company/jobs
 */
router.get("/jobs", async (req, res) => {
  try {
    await purgeExpiredJobs(pool);
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [list] = await pool.query(
      `
      SELECT
        j.*,
        GREATEST(0, 30 - TIMESTAMPDIFF(DAY, j.create_time, NOW())) AS remaining_display_days
      FROM jobs j
      WHERE j.company_id = ?
      ORDER BY j.create_time DESC
      `,
      [row.company_id]
    );
    const normalized = list.map((j) => ({
      ...j,
      remaining_display_text: `${j.remaining_display_days}天`,
    }));
    return res.json({ list: normalized });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * GET /api/company/jobs/:jobId
 * 本企业岗位详情（含最近一次审核记录，便于查看拒绝原因）
 */
router.get("/jobs/:jobId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    await purgeExpiredJobs(pool);
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [jobs] = await pool.query(
      `
      SELECT
        j.*,
        GREATEST(0, 30 - TIMESTAMPDIFF(DAY, j.create_time, NOW())) AS remaining_display_days
      FROM jobs j
      WHERE j.job_id = ? AND j.company_id = ?
      LIMIT 1
      `,
      [jobId, row.company_id]
    );
    if (!jobs.length) {
      return res.status(404).json({ message: "岗位不存在" });
    }
    const job = {
      ...jobs[0],
      remaining_display_text: `${jobs[0].remaining_display_days}天`,
    };
    const [audits] = await pool.query(
      "SELECT audit_id, audit_result, feedback, audit_time, admin_id FROM job_audits WHERE job_id = ? LIMIT 1",
      [jobId]
    );
    const [images] = await pool.query(
      "SELECT image_id, image_url, sort FROM job_images WHERE job_id = ? ORDER BY sort ASC, image_id ASC",
      [jobId]
    );
    job.last_audit = audits[0] || null;
    job.images = images;
    return res.json({ job });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * POST /api/company/jobs
 * 仅已认证企业可发布；新建为待审核 audit_status=0
 */
router.post("/jobs", async (req, res) => {
  const { job_name, salary, hire_count, job_address, job_status, job_detail } = req.body || {};
  const v = validateJobPayload({
    job_name,
    salary,
    hire_count,
    job_address,
    job_detail,
  });
  if (v) {
    return res.status(400).json({ message: v });
  }
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    if (row.is_auth !== 1) {
      return res.status(403).json({ message: "需完成企业认证后才能发布岗位" });
    }
    const status = job_status === 2 ? 2 : 1;
    const [r] = await pool.query(
      `INSERT INTO jobs (
        company_id, job_name, salary, hire_count, job_address, job_status, job_detail, audit_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        row.company_id,
        String(job_name).trim(),
        normalizeSalary(salary),
        parseInt(String(hire_count).trim(), 10),
        job_address != null && String(job_address).trim() !== "" ? String(job_address).trim() : null,
        status,
        job_detail != null && String(job_detail).trim() !== "" ? String(job_detail).trim() : null,
      ]
    );
    const jobId = r.insertId;
    const [[job]] = await pool.query("SELECT * FROM jobs WHERE job_id = ?", [jobId]);
    return res.status(201).json({ message: "已提交审核", job });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "创建失败", detail: e.message });
  }
});

/**
 * PUT /api/company/jobs/:jobId
 * 修改后重新进入待审核
 */
router.put("/jobs/:jobId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  const { job_name, salary, hire_count, job_address, job_status, job_detail } = req.body || {};
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [jobs] = await pool.query(
      "SELECT * FROM jobs WHERE job_id = ? AND company_id = ? LIMIT 1",
      [jobId, row.company_id]
    );
    if (!jobs.length) {
      return res.status(404).json({ message: "岗位不存在" });
    }
    const j = jobs[0];
    const merged = {
      job_name: job_name !== undefined ? job_name : j.job_name,
      salary: salary !== undefined ? salary : j.salary,
      hire_count: hire_count != null ? hire_count : j.hire_count,
      job_address: job_address !== undefined ? job_address : j.job_address,
      job_detail: job_detail !== undefined ? job_detail : j.job_detail,
    };
    const verr = validateJobPayload(merged);
    if (verr) {
      return res.status(400).json({ message: verr });
    }
    const status = job_status === 2 ? 2 : job_status === 1 ? 1 : j.job_status;
    await pool.query(
      `UPDATE jobs SET
        job_name = ?,
        salary = ?,
        hire_count = ?,
        job_address = ?,
        job_status = ?,
        job_detail = ?,
        audit_status = 0
      WHERE job_id = ?`,
      [
        String(merged.job_name).trim(),
        normalizeSalary(merged.salary),
        parseInt(String(merged.hire_count).trim(), 10),
        merged.job_address != null && String(merged.job_address).trim() !== ""
          ? String(merged.job_address).trim()
          : null,
        status,
        merged.job_detail != null && String(merged.job_detail).trim() !== ""
          ? String(merged.job_detail).trim()
          : null,
        jobId,
      ]
    );
    const [[updated]] = await pool.query("SELECT * FROM jobs WHERE job_id = ?", [jobId]);
    return res.json({ message: "已更新并重新提交审核", job: updated });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "更新失败", detail: e.message });
  }
});

/**
 * DELETE /api/company/jobs/:jobId
 */
router.delete("/jobs/:jobId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [r] = await pool.query("DELETE FROM jobs WHERE job_id = ? AND company_id = ?", [
      jobId,
      row.company_id,
    ]);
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
 * POST /api/company/jobs/:jobId/images
 * multipart field: files (最多 3 张，累计不超过 3)
 */
router.post("/jobs/:jobId/images", upload.array("files", 3), async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [jobs] = await pool.query(
      "SELECT job_id FROM jobs WHERE job_id = ? AND company_id = ? LIMIT 1",
      [jobId, row.company_id]
    );
    if (!jobs.length) {
      return res.status(404).json({ message: "岗位不存在" });
    }
    const [cntRows] = await pool.query(
      "SELECT COUNT(*) AS c FROM job_images WHERE job_id = ?",
      [jobId]
    );
    const existing = cntRows[0].c;
    const incoming = (req.files || []).length;
    if (existing + incoming > 3) {
      return res.status(400).json({ message: "每个岗位最多 3 张图片" });
    }
    let sortBase = existing;
    const inserted = [];
    for (const file of req.files || []) {
      sortBase += 1;
      const urlPath = `/uploads/${file.filename}`;
      const [ins] = await pool.query(
        "INSERT INTO job_images (job_id, image_url, sort) VALUES (?, ?, ?)",
        [jobId, urlPath, sortBase]
      );
      inserted.push({ image_id: ins.insertId, image_url: urlPath, sort: sortBase });
    }
    return res.status(201).json({ message: "上传成功", images: inserted });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "上传失败", detail: e.message });
  }
});

/**
 * DELETE /api/company/jobs/:jobId/images/:imageId
 */
router.delete("/jobs/:jobId/images/:imageId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  const imageId = Number(req.params.imageId);
  if (!jobId || !imageId) {
    return res.status(400).json({ message: "无效的参数" });
  }
  try {
    const row = await getCompanyRow(req.user.user_id);
    if (!row) {
      return res.status(404).json({ message: "未找到企业资料" });
    }
    const [imgs] = await pool.query(
      `SELECT ji.image_id, ji.image_url FROM job_images ji
       INNER JOIN jobs j ON j.job_id = ji.job_id
       WHERE ji.image_id = ? AND ji.job_id = ? AND j.company_id = ?`,
      [imageId, jobId, row.company_id]
    );
    if (!imgs.length) {
      return res.status(404).json({ message: "图片不存在" });
    }
    const imageUrl = imgs[0].image_url;
    await pool.query("DELETE FROM job_images WHERE image_id = ?", [imageId]);
    const uploadDir = process.env.UPLOAD_DIR || "uploads";
    if (imageUrl && imageUrl.startsWith("/uploads/")) {
      const fp = path.join(process.cwd(), uploadDir, path.basename(imageUrl));
      fs.unlink(fp, () => {});
    }
    return res.json({ message: "已删除" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "删除失败", detail: e.message });
  }
});

module.exports = router;
