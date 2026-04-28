/**
 * 招聘业务字段校验（与前端规则一致）
 */

const MAX_COMPANY_NAME = 20;
const MAX_JOB_ADDRESS = 30;
const MAX_JOB_DETAIL = 100;
const MAX_JOB_NAME = 50;

/** 仅保留数字 */
function digitsOnly(s) {
  return String(s ?? "").replace(/\D/g, "");
}

/** 11 位国内手机号 */
function assertPhone11(digits) {
  if (!digits || digits.length !== 11) {
    return "联系电话须为 11 位数字，例如 13333333333";
  }
  if (!/^1[3-9]\d{9}$/.test(digits)) {
    return "请输入正确的 11 位手机号码";
  }
  return null;
}

function assertCompanyName(name) {
  if (name == null || String(name).trim() === "") return "请填写企业名称";
  const t = String(name).trim();
  if ([...t].length > MAX_COMPANY_NAME) {
    return `企业名称最多 ${MAX_COMPANY_NAME} 个字`;
  }
  return null;
}

/** 薪资：数字+k，可选区间 10k-15k，不区分大小写，忽略空格 */
function assertSalary(s) {
  if (s == null || String(s).trim() === "") return "请填写薪资";
  const t = String(s).trim().replace(/\s+/g, "").toLowerCase();
  if (!/^\d+k(-\d+k)?$/.test(t)) {
    return "薪资格式须为：数字+k，如 10k 或 10k-15k";
  }
  return null;
}

function normalizeSalary(s) {
  return String(s).trim().replace(/\s+/g, "").toLowerCase();
}

function assertHireCount(n) {
  if (n === null || n === undefined || n === "") return "请填写招聘名额";
  const str = String(n).trim();
  if (!/^[1-9]\d{0,4}$/.test(str)) {
    return "招聘名额须为 1～99999 的正整数（仅数字，不能以 0 开头）";
  }
  const v = parseInt(str, 10);
  if (v > 99999) return "招聘名额过大";
  return null;
}

function assertJobAddress(addr) {
  if (addr == null || String(addr).trim() === "") return null;
  const t = String(addr).trim();
  if ([...t].length > MAX_JOB_ADDRESS) {
    return `工作地点最多 ${MAX_JOB_ADDRESS} 个字`;
  }
  return null;
}

function assertJobDetail(detail) {
  if (detail == null || String(detail).trim() === "") return null;
  const t = String(detail).trim();
  if ([...t].length > MAX_JOB_DETAIL) {
    return `岗位详情最多 ${MAX_JOB_DETAIL} 个字`;
  }
  return null;
}

function assertJobName(name) {
  if (name == null || String(name).trim() === "") return "请填写岗位名称";
  const t = String(name).trim();
  if ([...t].length > MAX_JOB_NAME) {
    return `岗位名称最多 ${MAX_JOB_NAME} 个字`;
  }
  return null;
}

/**
 * 校验企业注册 / 资料中的电话与名称
 */
function validateCompanyContact(company_name, contact_phone) {
  let err = assertCompanyName(company_name);
  if (err) return err;
  const d = digitsOnly(contact_phone);
  err = assertPhone11(d);
  if (err) return err;
  return null;
}

/**
 * 校验岗位创建/更新（管理员代发同规则）
 */
function validateJobPayload(body, { isUpdate = false } = {}) {
  const {
    job_name,
    salary,
    hire_count,
    job_address,
    job_detail,
  } = body || {};

  let err = assertJobName(job_name);
  if (err) return err;

  err = assertSalary(salary);
  if (err) return err;

  err = assertHireCount(hire_count);
  if (err) return err;

  err = assertJobAddress(job_address);
  if (err) return err;

  err = assertJobDetail(job_detail);
  if (err) return err;

  return null;
}

module.exports = {
  digitsOnly,
  assertPhone11,
  assertCompanyName,
  assertSalary,
  normalizeSalary,
  assertHireCount,
  assertJobAddress,
  assertJobDetail,
  assertJobName,
  validateCompanyContact,
  validateJobPayload,
  MAX_COMPANY_NAME,
  MAX_JOB_ADDRESS,
  MAX_JOB_DETAIL,
};
