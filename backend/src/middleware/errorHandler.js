/**
 * 统一错误处理
 * ------------------------------------------------------------------
 * 改造前：每个路由 catch 后 res.status(500).json({ message, detail: e.message })
 *        -> SQL 报错、表名、字段名会直接暴露给前端，属于信息泄露
 * 改造后：
 *   - 4xx 业务错误原样返回 message
 *   - 5xx 只返回通用文案，详细堆栈仅写服务端日志，并带上 traceId 方便对账
 */
const { env } = require("../config/env");
const { HttpError } = require("../utils/http");

function notFoundHandler(_req, res) {
  res.status(404).json({ message: "接口不存在", code: "NOT_FOUND" });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const status = err instanceof HttpError ? err.status : Number(err.status) || 500;

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} traceId=${req.traceId || "-"}`, err);
  }

  // 已知业务异常的细节可以返回
  if (status < 500) {
    return res.status(status).json({
      message: err.message || "请求失败",
      code: err.code || undefined,
    });
  }

  // Multer 文件相关错误
  if (err.name === "MulterError") {
    const map = {
      LIMIT_FILE_SIZE: `图片大小不能超过 ${env.upload.maxFileSizeMb}MB`,
      LIMIT_FILE_COUNT: "图片数量超出限制",
      LIMIT_UNEXPECTED_FILE: "不支持的文件字段",
    };
    return res.status(400).json({ message: map[err.code] || "文件上传失败", code: err.code });
  }

  // 数据库唯一键冲突兜底
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "数据已存在，请勿重复提交", code: "DUPLICATE" });
  }

  return res.status(500).json({
    message: "服务器开小差了，请稍后重试",
    code: "INTERNAL_ERROR",
    traceId: req.traceId,
    // 仅在非生产环境返回细节，便于本地调试
    detail: env.isProd ? undefined : err.message,
  });
}

module.exports = { notFoundHandler, errorHandler };
