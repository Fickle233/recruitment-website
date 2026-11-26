import { isPortalLoggedIn } from '@/api/http'
import { hasCompanyAuth, hasPersonalAuth } from '@/api/auth'

/** 未登录时跳转个人/企业登录选择页（带 portal 引导） */
export function portalLoginRoute(redirectPath) {
  return { name: 'user-login', query: { redirect: redirectPath, portal: '1' } }
}

export function companyLoginRoute(redirectPath) {
  return { name: 'company-login', query: { redirect: redirectPath, portal: '1' } }
}

export function personalLoginRoute(redirectPath) {
  return { name: 'user-login', query: { redirect: redirectPath, portal: '1' } }
}

/** 仅在未登录时跳转，已登录则返回 false */
export function redirectIfNotPortalLoggedIn(router, redirectPath) {
  if (isPortalLoggedIn()) return false
  router.push(portalLoginRoute(redirectPath))
  return true
}

export function redirectIfNotCompanyLoggedIn(router, redirectPath) {
  if (hasCompanyAuth()) return false
  router.push(companyLoginRoute(redirectPath))
  return true
}

export function redirectIfNotPersonalLoggedIn(router, redirectPath) {
  if (hasPersonalAuth()) return false
  router.push(personalLoginRoute(redirectPath))
  return true
}
