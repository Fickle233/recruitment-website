const express = require("express");
const { pool } = require("../config/db");
const { authRequired, requirePortalUser, ROLE_PERSONAL, ROLE_COMPANY } = require("../middleware/auth");
const { digitsOnly, validateCompanyContact } = require("../utils/validation");
const {
  normalizePublishCategory,
  getDefaultSubForPublish,
  resolveNavSection,
  getPublishFilterSlugs,
} = require("../config/categories");
const {
  attachTagsToListing,
  fetchTagsForListing,
  parseCustomTagsFromBody,
} = require("../utils/tagService");
const { isCustomTagsEnabled } = require("../utils/siteSettings");
const {
  createCustomSubCategory,
  validateSubCategoryForPublish,
  incrementCustomSubUseCount,
} = require("../utils/customSubCategoryService");
const { attachCategoryLabelsList } = require("../utils/categoryLabels");
const { checkSensitiveWords, formatSensitiveError } = require("../utils/sensitiveWord");
const { assertNotDuplicate, assertRateLimit } = require("../utils/publishGuard");

const router = express.Router();

/**
 * GET /api/portal/listings — 公开列表
 */
router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(String(req.query.pageSize || "10"), 10) || 10));
    const q = String(req.query.q || "").trim();
    const nav = String(req.query.nav || "").trim();
    const publish = String(req.query.publish || "").trim();
    const sub = String(req.query.sub || "").trim();
    const offset = (page - 1) * pageSize;
    const params = [];
    let where = "WHERE l.audit_status = 1 AND l.listing_status = 1";
    if (nav) {
      where += " AND l.nav_section = ?";
      params.push(nav);
    }
    if (publish) {
      const pubs = getPublishFilterSlugs(publish);
      where += ` AND l.publish_category IN (${pubs.map(() => "?").join(",")})`;
      params.push(...pubs);
    }
    if (sub) {
      where += " AND l.sub_category = ?";
      params.push(sub);
    }
    if (q) {
      where += " AND (l.title LIKE ? OR IFNULL(l.content,'') LIKE ? OR IFNULL(l.summary,'') LIKE ?)";
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM listings l ${where}`, params);
    const total = Number(countRows[0].total) || 0;
    const [rows] = await pool.query(
      `SELECT l.*, u.username, u.nickname
       FROM listings l
       INNER JOIN users u ON u.user_id = l.user_id
       ${where}
       ORDER BY l.create_time DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    for (const row of rows) {
      row.tags = await fetchTagsForListing(row.listing_id);
      row.display_tags = row.tags.filter((t) => t.display);
    }
    return res.json({ list: rows, total, page, pageSize });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

router.get("/mine/list", authRequired, requirePortalUser, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM listings WHERE user_id = ? ORDER BY create_time DESC",
      [req.user.user_id]
    );
    for (const row of rows) {
      row.tags = await fetchTagsForListing(row.listing_id);
    }
    const withLabels = await attachCategoryLabelsList(rows);
    return res.json({ list: withLabels });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

router.get("/:listingId", async (req, res) => {
  const listingId = Number(req.params.listingId);
  if (!listingId) return res.status(400).json({ message: "无效 ID" });
  try {
    const [rows] = await pool.query(
      `SELECT l.*, u.username, u.nickname
       FROM listings l
       INNER JOIN users u ON u.user_id = l.user_id
       WHERE l.listing_id = ? AND l.audit_status = 1
       LIMIT 1`,
      [listingId]
    );
    if (!rows.length) return res.status(404).json({ message: "信息不存在或未通过审核" });
    const listing = rows[0];
    listing.tags = await fetchTagsForListing(listingId);
    listing.display_tags = listing.tags.filter((t) => t.display);
    const [imgs] = await pool.query(
      "SELECT image_id, image_url, sort FROM listing_images WHERE listing_id = ? ORDER BY sort",
      [listingId]
    );
    listing.images = imgs;
    return res.json({ listing });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "查询失败", detail: e.message });
  }
});

router.use(authRequired, requirePortalUser);

/** POST 发布 */
router.post("/", async (req, res) => {
  const {
    publish_category,
    sub_category,
    custom_sub_label,
    title,
    summary,
    content,
    contact_name,
    contact_phone,
    address,
    price,
  } = req.body || {};
  if (!publish_category || !title || !contact_phone) {
    return res.status(400).json({ message: "缺少 publish_category、title 或 contact_phone" });
  }
  const pubCat = normalizePublishCategory(publish_category);
  const phone = digitsOnly(contact_phone);
  if (phone.length !== 11) return res.status(400).json({ message: "联系电话须为 11 位" });
  const customTags = parseCustomTagsFromBody(req.body);
  if (customTags.length && !(await isCustomTagsEnabled())) {
    return res.status(400).json({ message: "自定义标签功能已关闭" });
  }

  const sensitive = await checkSensitiveWords([title, summary, content]);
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
      table: "listings",
      fields: [title, summary, content],
    });
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let subCat = sub_category || getDefaultSubForPublish(pubCat);
    if (custom_sub_label && String(custom_sub_label).trim()) {
      subCat = await createCustomSubCategory(custom_sub_label, pubCat, req.user.user_id, conn);
    }
    const subErr = await validateSubCategoryForPublish(pubCat, subCat);
    if (subErr) {
      await conn.rollback();
      return res.status(400).json({ message: subErr });
    }
    if (!custom_sub_label && !sub_category) {
      await conn.rollback();
      return res.status(400).json({ message: "请选择二级标签或添加自定义二级标签" });
    }
    const navSection = resolveNavSection(pubCat, subCat);
    const [r] = await conn.query(
      `INSERT INTO listings (
        user_id, publish_category, sub_category, nav_section, title, summary, content,
        contact_name, contact_phone, address, price, audit_status, listing_status, publish_fingerprint
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`,
      [
        req.user.user_id,
        pubCat,
        subCat,
        navSection,
        String(title).trim().slice(0, 100),
        summary ? String(summary).trim().slice(0, 255) : null,
        content ? String(content).trim() : null,
        contact_name ? String(contact_name).trim().slice(0, 50) : null,
        phone,
        address ? String(address).trim().slice(0, 255) : null,
        price ? String(price).trim().slice(0, 50) : null,
        publishFp,
      ]
    );
    const listingId = r.insertId;
    await attachTagsToListing(listingId, customTags, conn);
    await incrementCustomSubUseCount(subCat, conn);
    await conn.commit();
    const [[listing]] = await pool.query("SELECT * FROM listings WHERE listing_id = ?", [listingId]);
    listing.tags = await fetchTagsForListing(listingId);
    return res.status(201).json({ message: "已提交审核", listing });
  } catch (e) {
    await conn.rollback();
    return res.status(400).json({ message: e.message || "发布失败" });
  } finally {
    conn.release();
  }
});

/** DELETE 我的 */
router.delete("/mine/:listingId", async (req, res) => {
  const listingId = Number(req.params.listingId);
  try {
    const [r] = await pool.query("DELETE FROM listings WHERE listing_id = ? AND user_id = ?", [
      listingId,
      req.user.user_id,
    ]);
    if (!r.affectedRows) return res.status(404).json({ message: "不存在" });
    return res.json({ message: "已删除" });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
});

module.exports = router;
