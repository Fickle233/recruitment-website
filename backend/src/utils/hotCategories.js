const {
  formatHotSubEntry,
  DEFAULT_HOT_SUBS,
  getSubIcon,
} = require("../config/categories");
const { getSubLabel, getCustomSubBySlug } = require("./customSubCategoryService");

/**
 * 统计已审核通过的信息/岗位中，出现频率最高的二级分类（最多 limit 条）
 */
async function getHotSubCategories(pool, limit = 8) {
  const [rows] = await pool.query(
    `SELECT sub_category, COUNT(*) AS cnt FROM (
       SELECT sub_category FROM listings
       WHERE audit_status = 1 AND listing_status = 1 AND sub_category IS NOT NULL AND sub_category != ''
       UNION ALL
       SELECT sub_category FROM jobs
       WHERE audit_status = 1 AND job_status = 1 AND sub_category IS NOT NULL AND sub_category != ''
     ) t
     GROUP BY sub_category
     ORDER BY cnt DESC
     LIMIT ?`,
    [limit]
  );

  const result = [];
  const seen = new Set();
  for (const row of rows) {
    let item = formatHotSubEntry(row.sub_category, row.cnt);
    if (!item && String(row.sub_category).startsWith("csub_")) {
      const label = await getSubLabel(row.sub_category);
      const custom = await getCustomSubBySlug(row.sub_category);
      if (custom && custom.audit_status === 1) {
        const { getNavPath } = require("../config/categories");
        item = {
          slug: row.sub_category,
          label,
          icon: getSubIcon(row.sub_category),
          count: Number(row.cnt) || 0,
          nav: custom.publish_category,
          path: `${getNavPath(custom.publish_category)}?sub=${row.sub_category}`,
        };
      }
    }
    if (item && !seen.has(item.slug)) {
      seen.add(item.slug);
      result.push(item);
    }
  }

  if (result.length < limit) {
    for (const slug of DEFAULT_HOT_SUBS) {
      if (result.length >= limit) break;
      if (seen.has(slug)) continue;
      const item = formatHotSubEntry(slug, 0);
      if (item) {
        seen.add(slug);
        result.push(item);
      }
    }
  }

  return result.slice(0, limit);
}

module.exports = { getHotSubCategories };
