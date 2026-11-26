/**
 * 自定义标签校验
 */

const SENSITIVE = /广告|微信|qq|电话|联系|代购|刷单|赌博|色情|办证|发票/i;
const SPECIAL = /[^\u4e00-\u9fa5a-zA-Z0-9]/;
const PHONE_IN_TAG = /\d{7,}/;

function validateCustomTagName(name) {
  const t = String(name ?? "").trim();
  if (!t) return "标签不能为空";
  const len = [...t].length;
  if (len < 2 || len > 8) return "标签长度为 2～8 个字";
  if (SPECIAL.test(t)) return "标签不能包含特殊符号";
  if (PHONE_IN_TAG.test(t)) return "标签不能包含联系方式";
  if (SENSITIVE.test(t)) return "标签包含不允许的内容";
  return null;
}

function normalizeCustomTags(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : String(raw).split(/[,，、]/);
  const out = [];
  for (const item of arr) {
    const t = String(item).trim();
    if (!t) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= 2) break;
  }
  return out;
}

module.exports = { validateCustomTagName, normalizeCustomTags, SENSITIVE };
