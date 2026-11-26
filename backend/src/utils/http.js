/**
 * HTTP 通用工具
 * - HttpError：带状态码的业务异常，交给统一错误处理中间件输出
 * - asyncHandler：包装 async 路由，自动把 reject 转给 next()，
 *   Express 4 不会自动捕获 async 抛出的异常，不包装会导致进程级 unhandledRejection
 * - parsePagination：统一分页参数解析，避免每个路由各写一遍且上限不一致
 */

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }

  static badRequest(message = "请求参数有误") {
    return new HttpError(400, message, "BAD_REQUEST");
  }

  static unauthorized(message = "未登录或令牌缺失") {
    return new HttpError(401, message, "UNAUTHORIZED");
  }

  static forbidden(message = "无权访问") {
    return new HttpError(403, message, "FORBIDDEN");
  }

  static notFound(message = "资源不存在") {
    return new HttpError(404, message, "NOT_FOUND");
  }
}

function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * @param {object} query express req.query
 * @param {object} options { defaultSize, maxSize }
 */
function parsePagination(query = {}, { defaultSize = 10, maxSize = 50 } = {}) {
  const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
  const rawSize = parseInt(String(query.pageSize || defaultSize), 10);
  const pageSize = Math.min(
    maxSize,
    Math.max(1, Number.isFinite(rawSize) && rawSize > 0 ? rawSize : defaultSize)
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** 转义 LIKE 通配符，避免用户输入 % _ 造成全表扫描或结果异常 */
function escapeLike(keyword) {
  return String(keyword).replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** 手机号脱敏：13333333333 -> 133****3333 */
function maskPhone(phone) {
  const s = String(phone || "");
  if (s.length !== 11) return s;
  return `${s.slice(0, 3)}****${s.slice(7)}`;
}

module.exports = { HttpError, asyncHandler, parsePagination, escapeLike, maskPhone };
