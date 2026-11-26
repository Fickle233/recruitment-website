const { pool } = require("../config/db");

async function getSetting(key, fallback = null) {
  const [rows] = await pool.query("SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1", [
    key,
  ]);
  if (!rows.length) return fallback;
  return rows[0].setting_value;
}

async function isCustomTagsEnabled() {
  const v = await getSetting("custom_tags_enabled", "1");
  return v === "1" || v === 1 || v === true;
}

async function getCustomerService() {
  const [rows] = await pool.query(
    "SELECT setting_key, setting_value FROM site_settings WHERE setting_key LIKE 'customer_service_%' OR setting_key = 'site_name'"
  );
  const map = {};
  for (const r of rows) map[r.setting_key] = r.setting_value;
  return {
    site_name: map.site_name || "承德本地门户",
    phone: map.customer_service_phone || "400-000-0000",
    wechat: map.customer_service_wechat || "chengde_portal",
    note: map.customer_service_note || "",
  };
}

module.exports = { getSetting, isCustomTagsEnabled, getCustomerService };
