const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/db");
const { signToken } = require("../utils/jwt");
const { ROLE_COMPANY, ROLE_ADMIN } = require("../middleware/auth");
const { digitsOnly, validateCompanyContact } = require("../utils/validation");

const router = express.Router();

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
 * POST /api/auth/login
 * 企业或管理员登录
 */
router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: "请输入用户名和密码" });
  }
  try {
    const [rows] = await pool.query(
      "SELECT user_id, username, password, role FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    if (!rows.length) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ message: "用户名或密码错误" });
    }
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
    return res.json(body);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "登录失败", detail: e.message });
  }
});

module.exports = router;
