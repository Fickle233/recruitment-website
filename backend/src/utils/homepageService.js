const { pool } = require("../config/db");
const { jobPinOrderSql } = require("./pinService");

async function getHiddenSubSlugs() {
  const [rows] = await pool.query("SELECT sub_slug FROM homepage_hidden_subs");
  return rows.map((r) => r.sub_slug);
}

async function getFeaturedJobIds() {
  const [rows] = await pool.query(
    "SELECT job_id FROM homepage_featured_jobs ORDER BY sort_order ASC, slot_id ASC"
  );
  return rows.map((r) => r.job_id);
}

async function getFeaturedListingIds() {
  const [rows] = await pool.query(
    "SELECT listing_id FROM homepage_featured_listings ORDER BY sort_order ASC, slot_id ASC"
  );
  return rows.map((r) => r.listing_id);
}

function filterSitemapTree(tree, hiddenSet) {
  if (!hiddenSet?.size) return tree;
  return tree
    .map((cat) => {
      const groups = cat.groups
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => !hiddenSet.has(item.slug)),
        }))
        .filter((g) => g.items.length > 0);
      const total_subs = groups.reduce((n, g) => n + g.items.length, 0);
      return { ...cat, groups, total_subs };
    })
    .filter((cat) => cat.total_subs > 0);
}

async function fetchJobsByIds(ids) {
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  const [rows] = await pool.query(
    `SELECT j.job_id, j.job_name, j.salary, j.listing_type, j.create_time, j.is_pinned, c.company_name
     FROM jobs j
     LEFT JOIN companies c ON c.company_id = j.company_id
     WHERE j.job_id IN (${placeholders}) AND j.audit_status = 1 AND j.job_status = 1
     ORDER BY FIELD(j.job_id, ${placeholders})`,
    [...ids, ...ids]
  );
  return rows;
}

async function fetchListingsByIds(ids) {
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  const [rows] = await pool.query(
    `SELECT listing_id, title, price, nav_section, create_time FROM listings
     WHERE listing_id IN (${placeholders}) AND audit_status = 1 AND listing_status = 1
     ORDER BY FIELD(listing_id, ${placeholders})`,
    [...ids, ...ids]
  );
  return rows;
}

async function resolveLatestJobs(limit = 6) {
  const featuredIds = await getFeaturedJobIds();
  if (featuredIds.length) {
    const rows = await fetchJobsByIds(featuredIds);
    if (rows.length) return { list: rows.slice(0, limit), is_curated: true };
  }
  const [rows] = await pool.query(
    `SELECT j.job_id, j.job_name, j.salary, j.listing_type, j.create_time, j.is_pinned, c.company_name
     FROM jobs j LEFT JOIN companies c ON c.company_id = j.company_id
     WHERE j.audit_status = 1 AND j.job_status = 1
     ORDER BY ${jobPinOrderSql()}
     LIMIT ?`,
    [limit]
  );
  return { list: rows, is_curated: false };
}

async function resolveLatestListings(limit = 8) {
  const featuredIds = await getFeaturedListingIds();
  if (featuredIds.length) {
    const rows = await fetchListingsByIds(featuredIds);
    if (rows.length) return { list: rows.slice(0, limit), is_curated: true };
  }
  const [rows] = await pool.query(
    `SELECT listing_id, title, price, nav_section, create_time FROM listings
     WHERE audit_status = 1 AND listing_status = 1
     ORDER BY create_time DESC LIMIT ?`,
    [limit]
  );
  return { list: rows, is_curated: false };
}

async function getHomepageConfig() {
  const [hidden_sub_slugs, featured_job_ids, featured_listing_ids] = await Promise.all([
    getHiddenSubSlugs(),
    getFeaturedJobIds(),
    getFeaturedListingIds(),
  ]);
  const [{ list: latest_jobs }, { list: latest_listings }] = await Promise.all([
    resolveLatestJobs(6),
    resolveLatestListings(8),
  ]);
  return {
    hidden_sub_slugs,
    featured_job_ids,
    featured_listing_ids,
    latest_jobs,
    latest_listings,
  };
}

async function saveHomepageConfig({ hidden_sub_slugs, featured_job_ids, featured_listing_ids }) {
  const hidden = Array.isArray(hidden_sub_slugs)
    ? [...new Set(hidden_sub_slugs.map((s) => String(s).trim()).filter(Boolean))]
    : [];
  const jobIds = Array.isArray(featured_job_ids)
    ? featured_job_ids.map((id) => Number(id)).filter((id) => id > 0)
    : [];
  const listingIds = Array.isArray(featured_listing_ids)
    ? featured_listing_ids.map((id) => Number(id)).filter((id) => id > 0)
    : [];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM homepage_hidden_subs");
    for (const slug of hidden) {
      await conn.query("INSERT INTO homepage_hidden_subs (sub_slug) VALUES (?)", [slug]);
    }
    await conn.query("DELETE FROM homepage_featured_jobs");
    for (let i = 0; i < jobIds.length; i++) {
      await conn.query(
        "INSERT INTO homepage_featured_jobs (job_id, sort_order) VALUES (?, ?)",
        [jobIds[i], i]
      );
    }
    await conn.query("DELETE FROM homepage_featured_listings");
    for (let i = 0; i < listingIds.length; i++) {
      await conn.query(
        "INSERT INTO homepage_featured_listings (listing_id, sort_order) VALUES (?, ?)",
        [listingIds[i], i]
      );
    }
    await conn.commit();
    return getHomepageConfig();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function searchApprovedJobs(q, limit = 15) {
  if (!String(q || "").trim()) {
    const [rows] = await pool.query(
      `SELECT j.job_id, j.job_name, j.salary, j.listing_type, c.company_name
       FROM jobs j
       LEFT JOIN companies c ON c.company_id = j.company_id
       WHERE j.audit_status = 1 AND j.job_status = 1
       ORDER BY j.create_time DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }
  const like = `%${q}%`;
  const [rows] = await pool.query(
    `SELECT j.job_id, j.job_name, j.salary, j.listing_type, c.company_name
     FROM jobs j
     LEFT JOIN companies c ON c.company_id = j.company_id
     WHERE j.audit_status = 1 AND j.job_status = 1
       AND (j.job_name LIKE ? OR IFNULL(c.company_name,'') LIKE ?)
     ORDER BY j.create_time DESC
     LIMIT ?`,
    [like, like, limit]
  );
  return rows;
}

async function searchApprovedListings(q, limit = 15) {
  if (!String(q || "").trim()) {
    const [rows] = await pool.query(
      `SELECT listing_id, title, price
       FROM listings
       WHERE audit_status = 1 AND listing_status = 1
       ORDER BY create_time DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }
  const like = `%${q}%`;
  const [rows] = await pool.query(
    `SELECT listing_id, title, price
     FROM listings
     WHERE audit_status = 1 AND listing_status = 1 AND title LIKE ?
     ORDER BY create_time DESC
     LIMIT ?`,
    [like, limit]
  );
  return rows;
}

module.exports = {
  getHiddenSubSlugs,
  filterSitemapTree,
  resolveLatestJobs,
  resolveLatestListings,
  getHomepageConfig,
  saveHomepageConfig,
  searchApprovedJobs,
  searchApprovedListings,
  fetchJobsByIds,
  fetchListingsByIds,
};
