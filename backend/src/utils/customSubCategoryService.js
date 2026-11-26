const { pool } = require("../config/db");
const { normalizePublishCategory } = require("../config/categories");

const TAG_TYPE_CUSTOM_SUB = 3;

function validateCustomSubCategoryLabel(name) {
  const t = String(name ?? "").trim();
  if (!t) return "请填写自定义二级标签";
  const len = [...t].length;
  if (len < 1 || len > 4) return "自定义二级标签为 1～4 个字";
  if (/[^\u4e00-\u9fa5a-zA-Z0-9]/.test(t)) return "不能包含特殊符号";
  if (/\d{7,}/.test(t)) return "不能包含联系方式";
  if (/广告|微信|qq|电话|联系|代购|刷单|赌博|色情|办证|发票/i.test(t)) return "包含不允许的内容";
  return null;
}

async function getCustomSubBySlug(slug) {
  if (!slug || !String(slug).startsWith("csub_")) return null;
  const [rows] = await pool.query(
    "SELECT tag_id, name, slug, publish_category, audit_status, created_by FROM tags WHERE slug = ? AND tag_type = ? LIMIT 1",
    [slug, TAG_TYPE_CUSTOM_SUB]
  );
  return rows[0] || null;
}

async function createCustomSubCategory(label, publishCategory, userId, conn) {
  const err = validateCustomSubCategoryLabel(label);
  if (err) throw new Error(err);
  const pub = normalizePublishCategory(publishCategory);
  const db = conn || pool;
  const [exist] = await db.query(
    "SELECT tag_id, slug, audit_status FROM tags WHERE name = ? AND tag_type = ? AND publish_category = ? LIMIT 1",
    [String(label).trim(), TAG_TYPE_CUSTOM_SUB, pub]
  );
  if (exist.length) {
    if (exist[0].audit_status === 2) throw new Error("该自定义二级标签已被拒绝，请更换名称");
    return exist[0].slug;
  }
  const [ins] = await db.query(
    "INSERT INTO tags (name, tag_type, publish_category, audit_status, created_by) VALUES (?, ?, ?, 0, ?)",
    [String(label).trim(), TAG_TYPE_CUSTOM_SUB, pub, userId]
  );
  const slug = `csub_${ins.insertId}`;
  await db.query("UPDATE tags SET slug = ? WHERE tag_id = ?", [slug, ins.insertId]);
  return slug;
}

async function validateSubCategoryForPublish(publishCategory, subCategory) {
  const pub = normalizePublishCategory(publishCategory);
  if (!subCategory) return "请选择二级标签";
  if (String(subCategory).startsWith("csub_")) {
    const row = await getCustomSubBySlug(subCategory);
    if (!row) return "无效的自定义二级标签";
    if (normalizePublishCategory(row.publish_category) !== pub) return "二级标签与一级分类不匹配";
    return null;
  }
  const { validateSubForPublish } = require("../config/categories");
  return validateSubForPublish(pub, subCategory);
}

async function fetchApprovedCustomSubs(publishCategory) {
  const pub = normalizePublishCategory(publishCategory);
  const [rows] = await pool.query(
    `SELECT slug, name AS label, publish_category AS publish, publish_category AS nav,
            '自定义' AS \`group\`, audit_status, tag_id
     FROM tags
     WHERE tag_type = ? AND publish_category = ? AND audit_status = 1
     ORDER BY use_count DESC, create_time DESC`,
    [TAG_TYPE_CUSTOM_SUB, pub]
  );
  return rows.map((r) => ({ ...r, is_custom: true }));
}

async function incrementCustomSubUseCount(slug, conn) {
  if (!slug || !String(slug).startsWith("csub_")) return;
  const db = conn || pool;
  await db.query("UPDATE tags SET use_count = use_count + 1 WHERE slug = ? AND tag_type = ?", [
    slug,
    TAG_TYPE_CUSTOM_SUB,
  ]);
}

async function getSubLabel(slug) {
  if (!slug) return "";
  if (String(slug).startsWith("csub_")) {
    const row = await getCustomSubBySlug(slug);
    return row?.name || slug;
  }
  const { getSubBySlug } = require("../config/categories");
  return getSubBySlug(slug)?.label || slug;
}

async function createAdminApprovedCustomSub(label, publishCategory, adminUserId) {
  const err = validateCustomSubCategoryLabel(label);
  if (err) throw new Error(err);
  const pub = normalizePublishCategory(publishCategory);
  const [exist] = await pool.query(
    "SELECT tag_id, slug, audit_status FROM tags WHERE name = ? AND tag_type = ? AND publish_category = ? LIMIT 1",
    [String(label).trim(), TAG_TYPE_CUSTOM_SUB, pub]
  );
  if (exist.length) {
    if (exist[0].audit_status === 2) throw new Error("该自定义二级标签已被拒绝，请更换名称");
    if (exist[0].audit_status === 0) {
      await pool.query("UPDATE tags SET audit_status = 1 WHERE tag_id = ?", [exist[0].tag_id]);
    }
    return exist[0].slug;
  }
  const [ins] = await pool.query(
    "INSERT INTO tags (name, tag_type, publish_category, audit_status, created_by) VALUES (?, ?, ?, 1, ?)",
    [String(label).trim(), TAG_TYPE_CUSTOM_SUB, pub, adminUserId]
  );
  const slug = `csub_${ins.insertId}`;
  await pool.query("UPDATE tags SET slug = ? WHERE tag_id = ?", [slug, ins.insertId]);
  return slug;
}

module.exports = {
  TAG_TYPE_CUSTOM_SUB,
  validateCustomSubCategoryLabel,
  getCustomSubBySlug,
  createCustomSubCategory,
  createAdminApprovedCustomSub,
  validateSubCategoryForPublish,
  fetchApprovedCustomSubs,
  incrementCustomSubUseCount,
  getSubLabel,
};
