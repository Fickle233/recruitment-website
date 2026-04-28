const jwt = require("jsonwebtoken");

const ROLE_COMPANY = 1;
const ROLE_ADMIN = 2;

function authRequired(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "未登录或令牌缺失" });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: "令牌无效或已过期" });
  }
}

function requireCompany(req, res, next) {
  if (!req.user || req.user.role !== ROLE_COMPANY) {
    return res.status(403).json({ message: "需要企业账号" });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== ROLE_ADMIN) {
    return res.status(403).json({ message: "需要管理员账号" });
  }
  next();
}

module.exports = {
  authRequired,
  requireCompany,
  requireAdmin,
  ROLE_COMPANY,
  ROLE_ADMIN,
};
