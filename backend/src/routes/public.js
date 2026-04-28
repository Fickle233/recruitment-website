const express = require("express");
const { pool } = require("../config/db");
const { purgeExpiredJobs } = require("../utils/jobLifecycle");

const router = express.Router();

/**
 * GET /api/public/jobs/home
 * 已通过审核的岗位列表，支持分页与关键词搜索
 * query: page(默认1), pageSize(默认10,最大50), q(可选，搜索岗位名/详情/薪资/地点/企业名)
 */
router.get("/jobs/home", async (req, res) => {
  try {
    await purgeExpiredJobs(pool);
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const rawSize = parseInt(String(req.query.pageSize || "10"), 10);
    const pageSize = Math.min(50, Math.max(1, Number.isFinite(rawSize) && rawSize > 0 ? rawSize : 10));
    const q = String(req.query.q || "").trim();

    const offset = (page - 1) * pageSize;
    const params = [];
    let where = "WHERE j.audit_status = 1 AND j.job_status = 1";
    if (q) {
      where += ` AND (
        j.job_name LIKE ? OR IFNULL(j.job_detail,'') LIKE ? OR IFNULL(j.salary,'') LIKE ?
        OR IFNULL(j.job_address,'') LIKE ? OR c.company_name LIKE ?
      )`;
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM jobs j
       INNER JOIN companies c ON c.company_id = j.company_id
       ${where}`,
      params
    );
    const total = Number(countRows[0].total) || 0;

    const sql = `
      SELECT
        j.job_id,
        j.job_name,
        j.salary,
        j.hire_count,
        j.job_address,
        j.job_status,
        j.create_time,
        c.company_id,
        c.company_name,
        c.contact_phone,
        COALESCE(j.job_address, c.address) AS display_address
      FROM jobs j
      INNER JOIN companies c ON c.company_id = j.company_id
      ${where}
      ORDER BY j.create_time DESC
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.query(sql, [...params, pageSize, offset]);
    return res.json({
      list: rows,
      total,
      page,
      pageSize,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * GET /api/public/jobs/:jobId
 * 岗位详情（仅已通过审核），含图片
 */
router.get("/jobs/:jobId", async (req, res) => {
  const jobId = Number(req.params.jobId);
  if (!jobId) {
    return res.status(400).json({ message: "无效的岗位 ID" });
  }
  try {
    const [jobs] = await pool.query(
      `
      SELECT
        j.*,
        c.company_id,
        c.company_name,
        c.contact_phone,
        c.address AS company_address,
        c.intro AS company_intro
      FROM jobs j
      INNER JOIN companies c ON c.company_id = j.company_id
      WHERE j.job_id = ? AND j.audit_status = 1
      LIMIT 1
      `,
      [jobId]
    );
    if (!jobs.length) {
      return res.status(404).json({ message: "岗位不存在或未通过审核" });
    }
    const job = jobs[0];
    const [images] = await pool.query(
      "SELECT image_id, image_url, sort FROM job_images WHERE job_id = ? ORDER BY sort ASC, image_id ASC",
      [jobId]
    );
    job.images = images;
    return res.json({ job });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

/**
 * GET /api/public/companies/:companyId
 * 企业主页：企业信息 + 已通过审核的岗位列表（含每条简要信息）
 */
router.get("/companies/:companyId", async (req, res) => {
  const companyId = Number(req.params.companyId);
  if (!companyId) {
    return res.status(400).json({ message: "无效的企业 ID" });
  }
  try {
    const [comps] = await pool.query(
      `
      SELECT
        c.company_id,
        c.company_name,
        c.contact_phone,
        c.address,
        c.intro,
        c.is_auth,
        c.create_time
      FROM companies c
      WHERE c.company_id = ?
      LIMIT 1
      `,
      [companyId]
    );
    if (!comps.length) {
      return res.status(404).json({ message: "企业不存在" });
    }
    const company = comps[0];
    const [jobRows] = await pool.query(
      `
      SELECT
        job_id,
        job_name,
        salary,
        hire_count,
        job_address,
        job_status,
        job_detail,
        create_time
      FROM jobs
      WHERE company_id = ? AND audit_status = 1
      ORDER BY create_time DESC
      `,
      [companyId]
    );
    const jobs = [];
    for (const j of jobRows) {
      const [imgs] = await pool.query(
        "SELECT image_id, image_url, sort FROM job_images WHERE job_id = ? ORDER BY sort ASC, image_id ASC",
        [j.job_id]
      );
      jobs.push({ ...j, images: imgs });
    }
    company.jobs = jobs;
    return res.json({ company });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

module.exports = router;
