const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const ROLE_COMPANY = 1;
const ROLE_ADMIN = 2;
const ROLE_PERSONAL = 3;

/**
 * 解析 Authorization: Bearer <token>
 * - 校验失败统一返回 401，前端拦截器据此清理登录态
 * - req.user 挂载 JWT payload（user_id / username / role）
 */
function authRequired(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "未登录或令牌缺失", code: "UNAUTHORIZED" });
  }
  const token = header.slice(7).trim();
  try {
    req.user = jwt.verify(token, env.jwt.secret);
    return next();
  } catch (e) {
    const expired = e.name === "TokenExpiredError";
    return res.status(401).json({
      message: expired ? "登录已过期，请重新登录" : "令牌无效或已过期",
      code: expired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
    });
  }
}

function ensureRole(role, label) {
  return function guard(req, res, next) {
    if (!req.user || Number(req.user.role) !== role) {
      return res.status(403).json({ message: `需要${label}账号`, code: "FORBIDDEN" });
    }
    return next();
  };
}

const requireCompany = ensureRole(ROLE_COMPANY, "企业");
const requireAdmin = ensureRole(ROLE_ADMIN, "管理员");
const requirePersonal = ensureRole(ROLE_PERSONAL, "个人");

/** 个人或企业均可发布门户信息 */
function requirePortalUser(req, res, next) {
  const role = Number(req.user?.role);
  if (!req.user || (role !== ROLE_PERSONAL && role !== ROLE_COMPANY)) {
    return res.status(403).json({ message: "需要登录个人或企业账号", code: "FORBIDDEN" });
  }
  return next();
}

module.exports = {
  authRequired,
  requireCompany,
  requireAdmin,
  requirePersonal,
  requirePortalUser,
  ROLE_COMPANY,
  ROLE_ADMIN,
  ROLE_PERSONAL,
};
