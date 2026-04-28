/** 将 11 位数字格式化为 133 3333 3333 */
export function formatPhoneDisplay(digits) {
  const x = String(digits ?? '')
    .replace(/\D/g, '')
    .slice(0, 11)
  if (x.length <= 3) return x
  if (x.length <= 7) return `${x.slice(0, 3)} ${x.slice(3)}`
  return `${x.slice(0, 3)} ${x.slice(3, 7)} ${x.slice(7)}`
}

/** 输入框内仅保留数字，最多 11 位 */
export function sanitizePhoneInput(raw) {
  return String(raw ?? '')
    .replace(/\D/g, '')
    .slice(0, 11)
}

/**
 * 岗位发布时间展示为 YYYY-MM-DD（兼容 MySQL dateStrings / ISO）
 */
export function formatJobDate(value) {
  if (value == null || value === '') return '—'
  const s = String(value)
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/)
  if (m) return m[1]
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return '—'
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${day}`
}
