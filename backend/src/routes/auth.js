const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { signToken } = require("../utils/jwt");
const { ROLE_COMPANY, ROLE_ADMIN, ROLE_PERSONAL } = require("../middleware/auth");
const { digitsOnly, validateCompanyContact } = require("../utils/validation");
const { checkLocked, recordFailure, resetFailures } = require("../middleware/rateLimit");

const router = express.Router();

const PASSWORD_MIN = 6;

/** 密码强度校验：至少 6 位，避免注册 1 位密码 */
function validatePassword(password) {
  const pwd = String(password ?? "");
  if (pwd.length < PASSWORD_MIN) return `密码至少 ${PASSWORD_MIN} 位`;
  if (pwd.length > 64) return "密码过长，最多 64 位";
  return null;
}

/**
 * POST /api/auth/register
 * 企业注册：创建 users(role=1) + companies
 */
router.post("/register", async (req, res) => {
  const { username, password, company_name, contact_phone, address, intro } = req.body || {};
  if (!username || !password || !company_name || !contact_phone) {
    return res.status(400).json({ message: "缺少必填项：username, password, company_name, contact_phone" });
  }
  const v = validateCompanyContact(company_name, contact_phone);
  if (v) {
    return res.status(400).json({ message: v });
  }
  const pwdErr = validatePassword(password);
  if (pwdErr) {
    return res.status(400).json({ message: pwdErr });
  }
  const phoneDigits = digitsOnly(contact_phone);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [exist] = await conn.query("SELECT user_id FROM users WHERE username = ?", [username]);
    if (exist.length) {
      await conn.rollback();
      return res.status(409).json({ message: "用户名已存在" });
    }
    const hash = await bcrypt.hash(password, 10);
    const [ur] = await conn.query(
      "INSERT INTO users (username, password, role) VALUES (?, ?, ?)",
      [username, hash, ROLE_COMPANY]
    );
    const userId = ur.insertId;
    await conn.query(
      "INSERT INTO companies (user_id, company_name, contact_phone, address, intro, is_auth) VALUES (?, ?, ?, ?, ?, 0)",
      [userId, company_name.trim(), phoneDigits, address || null, intro || null]
    );
    await conn.commit();
    const token = signToken({ user_id: userId, username, role: ROLE_COMPANY });
    return res.status(201).json({
      message: "注册成功",
      token,
      user: { user_id: userId, username, role: ROLE_COMPANY },
    });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    return res.status(500).json({ message: "注册失败", detail: e.message });
  } finally {
    conn.release();
  }
});

/**
 * POST /api/auth/register-personal
 * 个人注册
 */
router.post("/register-personal", async (req, res) => {
  const { username, password, nickname, contact_phone } = req.body || {};
  if (!username || !password || !contact_phone) {
    return res.status(400).json({ message: "缺少 username, password 或 contact_phone" });
  }
  const phone = digitsOnly(contact_phone);
  if (phone.length !== 11) {
    return res.status(400).json({ message: "联系电话须为 11 位数字" });
  }
  const pwdErr = validatePassword(password);
  if (pwdErr) {
    return res.status(400).json({ message: pwdErr });
  }
  try {
    const [exist] = await pool.query("SELECT user_id FROM users WHERE username = ?", [username]);
    if (exist.length) return res.status(409).json({ message: "用户名已存在" });
    const hash = await bcrypt.hash(password, 10);
    const [ur] = await pool.query(
      "INSERT INTO users (username, password, role, nickname, contact_phone) VALUES (?, ?, ?, ?, ?)",
      [username, hash, ROLE_PERSONAL, nickname ? String(nickname).trim().slice(0, 50) : username, phone]
    );
    const userId = ur.insertId;
    const token = signToken({ user_id: userId, username, role: ROLE_PERSONAL });
    return res.status(201).json({
      message: "注册成功",
      token,
      user: { user_id: userId, username, nickname: nickname || username, role: ROLE_PERSONAL },
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "注册失败，请稍后重试" });
  }
});

/**
 * POST /api/auth/login
 * 企业或管理员登录
 */
router.post("/login", async (req, res) => {
  const username = String(req.body?.username ?? "").trim();
  const password = req.body?.password ?? "";
  if (!username || !password) {
    return res.status(400).json({ message: "请输入用户名和密码" });
  }

  // 暴力破解防护：同一 IP + 账号失败次数超限后临时锁定
  const lockedFor = checkLocked(req, username);
  if (lockedFor > 0) {
    return res.status(429).json({
      message: `登录失败次数过多，请 ${Math.ceil(lockedFor / 60)} 分钟后再试`,
      code: "TOO_MANY_ATTEMPTS",
    });
  }

  try {
    const [rows] = await pool.query(
      "SELECT user_id, username, password, role FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    if (!rows.length) {
      recordFailure(req, username);
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      recordFailure(req, username);
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    resetFailures(req, username);
    const token = signToken({
      user_id: user.user_id,
      username: user.username,
      role: user.role,
    });
    const body = {
      message: "登录成功",
      token,
      user: {
        user_id: user.user_id,
        username: user.username,
        role: user.role,
      },
    };
    if (user.role === ROLE_COMPANY) {
      const [comps] = await pool.query(
        "SELECT company_id, company_name, is_auth FROM companies WHERE user_id = ? LIMIT 1",
        [user.user_id]
      );
      if (comps.length) {
        body.company = comps[0];
      }
    }
    if (user.role === ROLE_PERSONAL) {
      const [u] = await pool.query(
        "SELECT nickname, contact_phone FROM users WHERE user_id = ? LIMIT 1",
        [user.user_id]
      );
      if (u.length) {
        body.profile = u[0];
      }
    }
    return res.json(body);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "登录失败，请稍后重试" });
  }
});

module.exports = router;
