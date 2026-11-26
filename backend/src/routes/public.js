const express = require("express");
const { pool } = require("../config/db");
const { purgeExpiredJobs } = require("../utils/jobLifecycle");
const { fetchTagsForJob, fetchTagsForJobs } = require("../utils/tagService");
const { getSubsByNav, getPublishLabel } = require("../config/categories");
const { getCustomerService } = require("../utils/siteSettings");
const { getHotSubCategories } = require("../utils/hotCategories");
const { attachCategoryLabelsList } = require("../utils/categoryLabels");
const { jobPinOrderSql } = require("../utils/pinService");
const { asyncHandler, parsePagination, escapeLike, HttpError } = require("../utils/http");
const {
  resolveLatestJobs,
  resolveLatestListings,
} = require("../utils/homepageService");

const router = express.Router();

/** 首页岗位的公共 WHERE 片段，列表与计数复用，避免两处写法不一致 */
const PUBLIC_JOB_WHERE = "WHERE j.audit_status = 1 AND j.job_status = 1";

/**
 * GET /api/public/jobs/home
 * 已通过审核的岗位列表，支持分页、关键词搜索与分类筛选
 * query: page(默认1) pageSize(默认10,最大50) q listing_type sub edu
 */
router.get(
  "/jobs/home",
  asyncHandler(async (req, res) => {
    await purgeExpiredJobs(pool);

    const { page, pageSize, offset } = parsePagination(req.query, { defaultSize: 10, maxSize: 50 });
    const q = String(req.query.q || "").trim().slice(0, 50);
    const listingType = req.query.listing_type;
    const subCategory = String(req.query.sub || "").trim();
    const eduGroup = String(req.query.edu || "").trim();

    const params = [];
    let where = PUBLIC_JOB_WHERE;
    if (listingType === "1" || listingType === "2") {
      where += " AND j.listing_type = ?";
      params.push(Number(listingType));
    }
    if (subCategory) {
      where += " AND j.sub_category = ?";
      params.push(subCategory);
    }
    if (eduGroup === "training") {
      where += " AND j.sub_category IN ('skill_training','interest_class','exam_education','tutoring')";
    }
    if (q) {
      where += ` AND (
        j.job_name LIKE ? OR IFNULL(j.job_detail,'') LIKE ? OR IFNULL(j.salary,'') LIKE ?
        OR IFNULL(j.job_address,'') LIKE ? OR c.company_name LIKE ?
      )`;
      const like = `%${escapeLike(q)}%`;
      params.push(like, like, like, like, like);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM jobs j
       LEFT JOIN companies c ON c.company_id = j.company_id
       ${where}`,
      params
    );
    const total = Number(countRows[0].total) || 0;

    const [rows] = await pool.query(
      `SELECT
         j.job_id, j.listing_type, j.publish_category, j.sub_category,
         j.job_name, j.salary, j.hire_count, j.job_address, j.job_status,
         j.create_time, j.is_pinned, j.pinned_until,
         c.company_id, c.company_name, c.contact_phone,
         u.nickname AS poster_name,
         COALESCE(j.job_address, c.address) AS display_address
       FROM jobs j
       LEFT JOIN companies c ON c.company_id = j.company_id
       LEFT JOIN users u ON u.user_id = j.poster_user_id
       ${where}
       ORDER BY ${jobPinOrderSql()}
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    // 批量取标签：一次 IN 查询替代逐行查询（原实现为 N+1）
    const tagMap = await fetchTagsForJobs(rows.map((r) => r.job_id));
    for (const row of rows) {
      row.tags = (tagMap.get(Number(row.job_id)) || []).filter((t) => t.display);
      row.listing_type_label = row.listing_type === 2 ? "求职" : "招聘";
    }

    res.json({ list: rows, total, page, pageSize });
  })
);

/**
 * GET /api/public/jobs/:jobId
 * 岗位详情（仅已通过审核），含图片与标签
 */
router.get(
  "/jobs/:jobId",
  asyncHandler(async (req, res) => {
    const jobId = Number(req.params.jobId);
    if (!jobId) throw HttpError.badRequest("无效的岗位 ID");

    const [jobs] = await pool.query(
      `SELECT
         j.*,
         c.company_id, c.company_name, c.contact_phone,
         c.address AS company_address, c.intro AS company_intro,
         u.nickname AS poster_name, u.contact_phone AS poster_phone
       FROM jobs j
       LEFT JOIN companies c ON c.company_id = j.company_id
       LEFT JOIN users u ON u.user_id = j.poster_user_id
       WHERE j.job_id = ? AND j.audit_status = 1
       LIMIT 1`,
      [jobId]
    );
    if (!jobs.length) throw HttpError.notFound("岗位不存在或未通过审核");

    const job = jobs[0];
    const [[images], tags] = await Promise.all([
      pool.query(
        "SELECT image_id, image_url, sort FROM job_images WHERE job_id = ? ORDER BY sort ASC, image_id ASC",
        [jobId]
      ),
      fetchTagsForJob(jobId),
    ]);

    job.images = images;
    job.tags = tags.filter((t) => t.display);
    job.listing_type_label = job.listing_type === 2 ? "求职" : "招聘";
    if (job.listing_type === 2) {
      job.display_contact = job.poster_phone || job.contact_phone;
      job.display_name = job.poster_name || "求职者";
    }

    res.json({ job });
  })
);

/**
 * GET /api/public/companies/:companyId
 * 企业主页：企业信息 + 已通过审核的岗位列表（含配图）
 */
router.get(
  "/companies/:companyId",
  asyncHandler(async (req, res) => {
    const companyId = Number(req.params.companyId);
    if (!companyId) throw HttpError.badRequest("无效的企业 ID");

    const [comps] = await pool.query(
      `SELECT company_id, company_name, contact_phone, address, intro, is_auth, create_time
       FROM companies WHERE company_id = ? LIMIT 1`,
      [companyId]
    );
    if (!comps.length) throw HttpError.notFound("企业不存在");

    const company = comps[0];
    const [jobs] = await pool.query(
      `SELECT job_id, job_name, salary, hire_count, job_address, job_status, job_detail, create_time
       FROM jobs
       WHERE company_id = ? AND audit_status = 1
       ORDER BY create_time DESC`,
      [companyId]
    );

    // 配图批量查询：原实现对每个岗位单独查一次图片（N+1），岗位多时明显变慢
    if (jobs.length) {
      const [images] = await pool.query(
        `SELECT image_id, job_id, image_url, sort
         FROM job_images
         WHERE job_id IN (?)
         ORDER BY sort ASC, image_id ASC`,
        [jobs.map((j) => j.job_id)]
      );
      const byJob = new Map();
      for (const img of images) {
        if (!byJob.has(img.job_id)) byJob.set(img.job_id, []);
        byJob.get(img.job_id).push(img);
      }
      for (const job of jobs) {
        job.images = byJob.get(job.job_id) || [];
      }
    }

    company.jobs = jobs;
    res.json({ company });
  })
);

/** 招聘栏目细分类（前台筛选） */
router.get("/recruitment/filters", (_req, res) => {
  const subs = getSubsByNav("recruitment");
  const groups = {};
  for (const s of subs) {
    if (!groups[s.group]) groups[s.group] = [];
    groups[s.group].push({ slug: s.slug, label: s.label });
  }
  res.json({
    groups,
    listing_types: [
      { value: 1, label: "招聘" },
      { value: 2, label: "求职" },
    ],
  });
});

/** GET /api/public/portal/home 门户首页聚合数据 */
router.get(
  "/portal/home",
  asyncHandler(async (_req, res) => {
    await purgeExpiredJobs(pool);
    const [{ list: latestJobs, is_curated: jobs_curated }, { list: latestListings, is_curated: listings_curated }] =
      await Promise.all([resolveLatestJobs(6), resolveLatestListings(8)]);
    const [cs, hot_sub_categories] = await Promise.all([
      getCustomerService(),
      getHotSubCategories(pool, 8),
    ]);

    res.setHeader("Cache-Control", "public, max-age=30");
    res.json({
      latest_jobs: latestJobs,
      latest_listings: latestListings,
      jobs_curated,
      listings_curated,
      customer_service: cs,
      hot_sub_categories,
    });
  })
);

/**
 * GET /api/public/portal/search?q=&page=&pageSize=
 * 全站关键词搜索（岗位 + 门户信息），两类结果并行查询
 */
router.get(
  "/portal/search",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || "").trim().slice(0, 50);
    const { page, pageSize, offset } = parsePagination(req.query, { defaultSize: 10, maxSize: 20 });

    if (!q) {
      return res.json({
        q: "",
        jobs: { list: [], total: 0, page, pageSize },
        listings: { list: [], total: 0, page, pageSize },
      });
    }

    await purgeExpiredJobs(pool);
    const like = `%${escapeLike(q)}%`;
    const jobParams = [like, like, like, like, like];
    const jobWhere = `WHERE j.audit_status = 1 AND j.job_status = 1 AND (
      j.job_name LIKE ? OR IFNULL(j.job_detail,'') LIKE ? OR IFNULL(j.salary,'') LIKE ?
      OR IFNULL(j.job_address,'') LIKE ? OR IFNULL(c.company_name,'') LIKE ?
    )`;

    const listingWhere = `WHERE l.audit_status = 1 AND l.listing_status = 1 AND (
      l.title LIKE ? OR IFNULL(l.content,'') LIKE ? OR IFNULL(l.summary,'') LIKE ?
      OR IFNULL(l.address,'') LIKE ? OR IFNULL(l.price,'') LIKE ?
    )`;
    const listingParams = [like, like, like, like, like];

    const [
      [jobCountRows],
      [jobRows],
      [listingCountRows],
      [listingRows],
    ] = await Promise.all([
      pool.query(
        `SELECT COUNT(*) AS total FROM jobs j LEFT JOIN companies c ON c.company_id = j.company_id ${jobWhere}`,
        jobParams
      ),
      pool.query(
        `SELECT j.job_id, j.job_name, j.salary, j.listing_type, j.publish_category, j.sub_category,
                j.create_time, c.company_name, u.nickname AS poster_name
         FROM jobs j
         LEFT JOIN companies c ON c.company_id = j.company_id
         LEFT JOIN users u ON u.user_id = j.poster_user_id
         ${jobWhere}
         ORDER BY ${jobPinOrderSql()}
         LIMIT ? OFFSET ?`,
        [...jobParams, pageSize, offset]
      ),
      pool.query(`SELECT COUNT(*) AS total FROM listings l ${listingWhere}`, listingParams),
      pool.query(
        `SELECT l.listing_id, l.title, l.summary, l.price, l.publish_category, l.sub_category,
                l.nav_section, l.create_time
         FROM listings l
         ${listingWhere}
         ORDER BY l.create_time DESC
         LIMIT ? OFFSET ?`,
        [...listingParams, pageSize, offset]
      ),
    ]);

    const [jobs, listings] = await Promise.all([
      attachCategoryLabelsList(jobRows),
      attachCategoryLabelsList(listingRows),
    ]);
    for (const row of jobs) {
      row.listing_type_label = row.listing_type === 2 ? "求职" : "招聘";
    }
    for (const row of listings) {
      row.nav_section_label = getPublishLabel(row.nav_section || row.publish_category);
    }

    res.json({
      q,
      jobs: { list: jobs, total: Number(jobCountRows[0].total) || 0, page, pageSize },
      listings: { list: listings, total: Number(listingCountRows[0].total) || 0, page, pageSize },
    });
  })
);

module.exports = router;
