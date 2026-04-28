/**
 * 将接口返回的 /uploads/... 转为浏览器可访问的绝对地址
 */
export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  if (path.startsWith('/')) {
    return base ? `${base}${path}` : path
  }
  return path
}
