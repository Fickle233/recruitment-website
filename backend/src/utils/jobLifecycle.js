const DISPLAY_DAYS = 30;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 删除发布超过 DISPLAY_DAYS 的岗位
 * 依赖 jobs.create_time（MySQL DATETIME）
 */
async function purgeExpiredJobs(poolOrConn) {
  await poolOrConn.query(
    `DELETE FROM jobs
     WHERE TIMESTAMPDIFF(DAY, create_time, NOW()) >= ?`,
    [DISPLAY_DAYS]
  );
}

/**
 * 计算剩余展示天数（最少显示 0）
 */
function remainingDaysFromCreateTime(createTime) {
  const start = new Date(String(createTime).replace(" ", "T"));
  if (Number.isNaN(start.getTime())) return 0;
  const end = new Date(start.getTime() + DISPLAY_DAYS * ONE_DAY_MS);
  const diff = end.getTime() - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / ONE_DAY_MS);
}

function withRemainingDays(job) {
  const days = remainingDaysFromCreateTime(job.create_time);
  return {
    ...job,
    remaining_display_days: days,
    remaining_display_text: `${days}天`,
  };
}

module.exports = {
  DISPLAY_DAYS,
  purgeExpiredJobs,
  remainingDaysFromCreateTime,
  withRemainingDays,
};

