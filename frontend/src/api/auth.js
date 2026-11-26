import {
  publicHttp,
  setAdminToken,
  setPortalSession,
  clearPortalSession,
  getCompanyToken,
  getUserToken,
  resolvePortalSession,
  isAdminLoggedIn,
} from './http'

function normalizeCredentials(username, password) {
  return {
    username: String(username ?? '').trim(),
    password: password ?? '',
  }
}

export function registerCompany(data) {
  return publicHttp.post('/api/auth/register', data)
}

export function login(username, password) {
  const cred = normalizeCredentials(username, password)
  return publicHttp.post('/api/auth/login', cred)
}

export function companyLogin(username, password) {
  return login(username, password).then((res) => {
    const role = Number(res.data.user?.role)
    if (role !== 1) {
      if (role === 3) throw new Error('这是个人账号，请使用「个人登录」入口')
      if (role === 2) throw new Error('这是管理员账号，请使用「管理员登录」入口')
      throw new Error('请使用企业账号登录')
    }
    setPortalSession('company', res.data.token)
    if (res.data.company) {
      localStorage.setItem(
        'company_user',
        JSON.stringify({
          username: res.data.user.username,
          company_name: res.data.company.company_name,
        })
      )
    } else if (res.data.user?.username) {
      localStorage.setItem(
        'company_user',
        JSON.stringify({ username: res.data.user.username, company_name: res.data.user.username })
      )
    }
    window.dispatchEvent(new Event('portal-auth-change'))
    return res.data
  })
}

export function adminLogin(username, password) {
  return login(username, password).then((res) => {
    const role = Number(res.data.user?.role)
    if (role !== 2) {
      if (role === 1) throw new Error('这是企业账号，请使用「企业登录」入口')
      if (role === 3) throw new Error('这是个人账号，请使用「个人登录」入口')
      throw new Error('请使用管理员账号登录')
    }
    clearPortalSession()
    setAdminToken(res.data.token)
    window.dispatchEvent(new Event('admin-auth-change'))
    return res.data
  })
}

export function hasAdminAuth() {
  return isAdminLoggedIn()
}

export function companyLogout() {
  clearPortalSession()
  window.dispatchEvent(new Event('portal-auth-change'))
}

export function adminLogout() {
  setAdminToken(null)
  window.dispatchEvent(new Event('admin-auth-change'))
}

export function registerPersonal(data) {
  return publicHttp.post('/api/auth/register-personal', data).then((res) => {
    setPortalSession('personal', res.data.token)
    window.dispatchEvent(new Event('portal-auth-change'))
    return res.data
  })
}

export function personalLogin(username, password) {
  return login(username, password).then((res) => {
    const role = Number(res.data.user?.role)
    if (role === 1) throw new Error('这是企业账号，请使用「企业登录」入口')
    if (role === 2) throw new Error('这是管理员账号，请使用「管理员登录」入口')
    if (role !== 3) throw new Error('请使用个人账号登录')
    setPortalSession('personal', res.data.token)
    window.dispatchEvent(new Event('portal-auth-change'))
    return res.data
  })
}

export function personalLogout() {
  clearPortalSession()
  window.dispatchEvent(new Event('portal-auth-change'))
}

/** 路由守卫：企业 token 是否存在 */
export function hasCompanyAuth() {
  return resolvePortalSession() === 'company' && Boolean(getCompanyToken())
}

/** 路由守卫：个人 token 是否存在 */
export function hasPersonalAuth() {
  return resolvePortalSession() === 'personal' && Boolean(getUserToken())
}
