import axios from 'axios'

const PORTAL_SESSION_KEY = 'portal_session_type'

/**
 * 统一 API 基地址
 * - 开发环境留空，走 vite proxy（/api -> 127.0.0.1:3000），避免跨域
 * - 生产环境由 .env.production 的 VITE_API_BASE_URL 指定
 */
const baseURL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''

const TIMEOUT = Number(import.meta.env.VITE_API_TIMEOUT || 15000)

/** 统一错误对象：组件里 catch(e) 后直接用 e.message 提示即可 */
function normalizeError(err) {
  const status = err.response?.status
  const data = err.response?.data
  let message = data?.message

  if (!message) {
    if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
      message = '请求超时，请检查网络后重试'
    } else if (!err.response) {
      message = '网络异常，请确认后端服务已启动'
    } else {
      message = err.message || '请求失败'
    }
  }

  const error = new Error(message)
  error.status = status
  error.code = data?.code
  error.traceId = data?.traceId
  return error
}

function createClient(getToken, { stripAuth = false, onUnauthorized } = {}) {
  const client = axios.create({ baseURL, timeout: TIMEOUT })

  client.interceptors.request.use((config) => {
    if (stripAuth) {
      delete config.headers.Authorization
    } else {
      const token = getToken?.()
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      } else {
        delete config.headers.Authorization
      }
    }
    return config
  })

  client.interceptors.response.use(
    (r) => r,
    (err) => {
      // 401：登录态失效，交给各端回调清理（避免在拦截器里写死跳转逻辑）
      if (err.response?.status === 401 && onUnauthorized) {
        onUnauthorized(err)
      }
      return Promise.reject(normalizeError(err))
    }
  )
  return client
}

/** 公开接口：绝不携带 token */
export const publicHttp = createClient(() => null, { stripAuth: true })

export function setCompanyToken(token) {
  if (token) localStorage.setItem('company_token', token)
  else localStorage.removeItem('company_token')
}

export function setAdminToken(token) {
  if (token) localStorage.setItem('admin_token', token)
  else localStorage.removeItem('admin_token')
}

export function getAdminToken() {
  return localStorage.getItem('admin_token')
}

export function isAdminLoggedIn() {
  return Boolean(getAdminToken())
}

export function setUserToken(token) {
  if (token) localStorage.setItem('user_token', token)
  else localStorage.removeItem('user_token')
}

export function getUserToken() {
  return localStorage.getItem('user_token')
}

export function getCompanyToken() {
  return localStorage.getItem('company_token')
}

export function getPortalSessionType() {
  return localStorage.getItem(PORTAL_SESSION_KEY)
}

export function clearPortalSession() {
  setUserToken(null)
  setCompanyToken(null)
  localStorage.removeItem('company_user')
  localStorage.removeItem(PORTAL_SESSION_KEY)
}

/**
 * 根据 localStorage 同步 portal_session_type，不主动删除任一 token。
 * 门户允许"企业"与"个人"两种身份，同一浏览器只保留一个活跃会话。
 * @returns {'company'|'personal'|null}
 */
export function resolvePortalSession() {
  const session = getPortalSessionType()
  const user = getUserToken()
  const company = getCompanyToken()

  if (session === 'company') {
    if (company) return 'company'
    if (user) {
      localStorage.setItem(PORTAL_SESSION_KEY, 'personal')
      return 'personal'
    }
    localStorage.removeItem(PORTAL_SESSION_KEY)
    return null
  }

  if (session === 'personal') {
    if (user) return 'personal'
    if (company) {
      localStorage.setItem(PORTAL_SESSION_KEY, 'company')
      return 'company'
    }
    localStorage.removeItem(PORTAL_SESSION_KEY)
    return null
  }

  if (company && !user) {
    localStorage.setItem(PORTAL_SESSION_KEY, 'company')
    return 'company'
  }
  if (user && !company) {
    localStorage.setItem(PORTAL_SESSION_KEY, 'personal')
    return 'personal'
  }
  if (company && user) {
    localStorage.setItem(PORTAL_SESSION_KEY, 'personal')
    return 'personal'
  }

  return null
}

export function setPortalSession(type, token) {
  clearPortalSession()
  if (type === 'company') {
    setCompanyToken(token)
    localStorage.setItem(PORTAL_SESSION_KEY, 'company')
  } else if (type === 'personal') {
    setUserToken(token)
    localStorage.setItem(PORTAL_SESSION_KEY, 'personal')
  }
}

/** 当前门户会话 token（个人或企业，互斥） */
export function getPortalToken() {
  const kind = resolvePortalSession()
  if (kind === 'company') return getCompanyToken()
  if (kind === 'personal') return getUserToken()
  return null
}

export function isPersonalSession() {
  return resolvePortalSession() === 'personal'
}

export function isCompanySession() {
  return resolvePortalSession() === 'company'
}

export function isPortalLoggedIn() {
  return Boolean(getPortalToken())
}

/** 企业接口专用：仅在企业会话下携带 token */
export function getCompanyAuthToken() {
  if (resolvePortalSession() !== 'company') return null
  return getCompanyToken()
}

export const companyHttp = createClient(getCompanyAuthToken, {
  onUnauthorized(err) {
    // 只清理"本次请求所用"的 token，避免把刚重新登录的新 token 误删
    const sent = err.config?.headers?.Authorization
    const current = getCompanyToken()
    if (sent && current && sent === `Bearer ${current}`) {
      setCompanyToken(null)
      localStorage.removeItem('company_user')
      localStorage.removeItem(PORTAL_SESSION_KEY)
      window.dispatchEvent(new Event('company-auth-change'))
    }
  },
})

export const adminHttp = createClient(getAdminToken, {
  onUnauthorized(err) {
    const sent = err.config?.headers?.Authorization
    const current = getAdminToken()
    if (sent && current && sent === `Bearer ${current}`) {
      setAdminToken(null)
      window.dispatchEvent(new Event('admin-auth-change'))
    }
  },
})

/** 个人/门户用户接口：token 可能来自个人账号 */
export const portalHttp = createClient(getPortalToken, {
  onUnauthorized(err) {
    const sent = err.config?.headers?.Authorization
    const current = getPortalToken()
    if (sent && current && sent === `Bearer ${current}`) {
      clearPortalSession()
      window.dispatchEvent(new Event('portal-auth-change'))
    }
  },
})

export { createClient }
