const { pool } = require("../config/db");
const { validateCustomTagName, normalizeCustomTags } = require("./tagValidation");
const { isCustomTagsEnabled } = require("./siteSettings");

const TAG_TYPE_SYSTEM = 1;
const TAG_TYPE_CUSTOM = 2;

async function attachTagsToJob(jobId, customTagNames, conn) {
  const db = conn || pool;
  await db.query("DELETE FROM job_tags WHERE job_id = ?", [jobId]);
  if (!customTagNames?.length) return [];
  const enabled = await isCustomTagsEnabled();
  if (!enabled) return [];
  const attached = [];
  for (const name of customTagNames) {
    const err = validateCustomTagName(name);
    if (err) throw new Error(err);
    const [exist] = await db.query("SELECT tag_id, audit_status FROM tags WHERE name = ? AND tag_type = ? LIMIT 1", [
      name,
      TAG_TYPE_CUSTOM,
    ]);
    let tagId;
    if (exist.length) {
      tagId = exist[0].tag_id;
    } else {
      const [ins] = await db.query(
        "INSERT INTO tags (name, tag_type, audit_status) VALUES (?, ?, 0)",
        [name, TAG_TYPE_CUSTOM]
      );
      tagId = ins.insertId;
    }
    await db.query("INSERT IGNORE INTO job_tags (job_id, tag_id) VALUES (?, ?)", [jobId, tagId]);
    attached.push({ tag_id: tagId, name, audit_status: exist[0]?.audit_status ?? 0 });
  }
  return attached;
}

async function attachTagsToListing(listingId, customTagNames, conn) {
  const db = conn || pool;
  await db.query("DELETE FROM listing_tags WHERE listing_id = ?", [listingId]);
  if (!customTagNames?.length) return [];
  const enabled = await isCustomTagsEnabled();
  if (!enabled) return [];
  const attached = [];
  for (const name of customTagNames) {
    const err = validateCustomTagName(name);
    if (err) throw new Error(err);
    const [exist] = await db.query("SELECT tag_id, audit_status FROM tags WHERE name = ? AND tag_type = ? LIMIT 1", [
      name,
      TAG_TYPE_CUSTOM,
    ]);
    let tagId;
    if (exist.length) {
      tagId = exist[0].tag_id;
    } else {
      const [ins] = await db.query(
        "INSERT INTO tags (name, tag_type, audit_status) VALUES (?, ?, 0)",
        [name, TAG_TYPE_CUSTOM]
      );
      tagId = ins.insertId;
    }
    await db.query("INSERT IGNORE INTO listing_tags (listing_id, tag_id) VALUES (?, ?)", [listingId, tagId]);
    attached.push({ tag_id: tagId, name, audit_status: exist[0]?.audit_status ?? 0 });
  }
  return attached;
}

function decorateTag(t) {
  return {
    ...t,
    display: t.tag_type === TAG_TYPE_SYSTEM || t.audit_status === 1,
    is_custom: t.tag_type === TAG_TYPE_CUSTOM,
  };
}

async function fetchTagsForJob(jobId) {
  const [rows] = await pool.query(
    `SELECT t.tag_id, t.name, t.tag_type, t.audit_status
     FROM job_tags jt
     INNER JOIN tags t ON t.tag_id = jt.tag_id
     WHERE jt.job_id = ?
     ORDER BY t.tag_type ASC, t.tag_id ASC`,
    [jobId]
  );
  return rows.map(decorateTag);
}

/**
 * 批量取多个岗位的标签，返回 { [jobId]: tag[] }
 * 列表页原先对每行调用 fetchTagsForJob，20 行 = 21 次查询（N+1），
 * 改为一次 IN 查询后在内存分组。
 */
async function fetchTagsForJobs(jobIds = []) {
  const ids = [...new Set(jobIds.map(Number).filter(Boolean))];
  const map = new Map(ids.map((id) => [id, []]));
  if (!ids.length) return map;

  const [rows] = await pool.query(
    `SELECT jt.job_id, t.tag_id, t.name, t.tag_type, t.audit_status
     FROM job_tags jt
     INNER JOIN tags t ON t.tag_id = jt.tag_id
     WHERE jt.job_id IN (?)
     ORDER BY t.tag_type ASC, t.tag_id ASC`,
    [ids]
  );
  for (const row of rows) {
    const bucket = map.get(Number(row.job_id));
    if (bucket) bucket.push(decorateTag(row));
  }
  return map;
}

async function fetchTagsForListing(listingId) {
  const [rows] = await pool.query(
    `SELECT t.tag_id, t.name, t.tag_type, t.audit_status
     FROM listing_tags lt
     INNER JOIN tags t ON t.tag_id = lt.tag_id
     WHERE lt.listing_id = ?
     ORDER BY t.tag_type ASC, t.tag_id ASC`,
    [listingId]
  );
  return rows.map(decorateTag);
}

function parseCustomTagsFromBody(body) {
  return normalizeCustomTags(body?.custom_tags || body?.customTags);
}

module.exports = {
  TAG_TYPE_SYSTEM,
  TAG_TYPE_CUSTOM,
  attachTagsToJob,
  attachTagsToListing,
  fetchTagsForJob,
  fetchTagsForJobs,
  fetchTagsForListing,
  parseCustomTagsFromBody,
};
