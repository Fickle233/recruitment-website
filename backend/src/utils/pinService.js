const { pool } = require("../config/db");
const { getSetting } = require("./siteSettings");

async function getPinConfig() {
  const price = parseFloat(String(await getSetting("pin_price_yuan", "29.9")));
  const days = parseInt(String(await getSetting("pin_duration_days", "7")), 10);
  const qrUrl = (await getSetting("pin_payment_qr_url", "")) || "";
  return {
    price_yuan: Number.isFinite(price) && price > 0 ? price : 29.9,
    duration_days: Number.isFinite(days) && days > 0 ? days : 7,
    qr_url: qrUrl,
  };
}

async function createPinOrder(jobId, companyId) {
  const cfg = await getPinConfig();
  const [r] = await pool.query(
    `INSERT INTO pin_orders (job_id, company_id, amount_yuan, status) VALUES (?, ?, ?, 0)`,
    [jobId, companyId, cfg.price_yuan]
  );
  return {
    order_id: r.insertId,
    job_id: jobId,
    amount_yuan: cfg.price_yuan,
    duration_days: cfg.duration_days,
    qr_url: cfg.qr_url,
    status: "pending",
  };
}

async function confirmPinOrder(orderId, companyId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [orders] = await conn.query(
      "SELECT * FROM pin_orders WHERE order_id = ? AND company_id = ? LIMIT 1 FOR UPDATE",
      [orderId, companyId]
    );
    if (!orders.length) {
      await conn.rollback();
      return { ok: false, message: "订单不存在" };
    }
    const order = orders[0];
    if (order.status === 1) {
      await conn.commit();
      return { ok: true, message: "该订单已支付", already_paid: true };
    }

    const cfg = await getPinConfig();
    await conn.query(
      "UPDATE pin_orders SET status = 1, paid_time = NOW() WHERE order_id = ?",
      [orderId]
    );
    await conn.query(
      `UPDATE jobs SET is_pinned = 1, pinned_until = DATE_ADD(NOW(), INTERVAL ? DAY)
       WHERE job_id = ? AND company_id = ?`,
      [cfg.duration_days, order.job_id, companyId]
    );
    await conn.commit();
    return { ok: true, message: "置顶已生效", job_id: order.job_id };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

function jobPinOrderSql() {
  return `(j.is_pinned = 1 AND (j.pinned_until IS NULL OR j.pinned_until > NOW())) DESC, j.create_time DESC`;
}

module.exports = { getPinConfig, createPinOrder, confirmPinOrder, jobPinOrderSql };
