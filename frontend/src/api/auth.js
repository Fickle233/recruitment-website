import { publicHttp, setCompanyToken, setAdminToken } from './http'

export function registerCompany(data) {
  return publicHttp.post('/api/auth/register', data)
}

export function login(data) {
  return publicHttp.post('/api/auth/login', data)
}

export function companyLogin(username, password) {
  return login({ username, password }).then((res) => {
    if (Number(res.data.user?.role) !== 1) throw new Error('请使用企业账号登录')
    setCompanyToken(res.data.token)
    return res.data
  })
}

export function adminLogin(username, password) {
  return login({ username, password }).then((res) => {
    if (Number(res.data.user?.role) !== 2) throw new Error('请使用管理员账号登录')
    setAdminToken(res.data.token)
    return res.data
  })
}

export function companyLogout() {
  setCompanyToken(null)
}

export function adminLogout() {
  setAdminToken(null)
}
