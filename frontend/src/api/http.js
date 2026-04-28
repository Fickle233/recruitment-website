import axios from 'axios'

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ||
  (import.meta.env.DEV ? '' : 'http://localhost:3000')

function createClient(getToken) {
  const client = axios.create({ baseURL })
  client.interceptors.request.use((config) => {
    const token = getToken?.()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })
  client.interceptors.response.use(
    (r) => r,
    (err) => {
      const msg = err.response?.data?.message || err.message || '请求失败'
      return Promise.reject(new Error(msg))
    }
  )
  return client
}

export const publicHttp = createClient(() => null)

export const companyHttp = createClient(() => localStorage.getItem('company_token'))

export const adminHttp = createClient(() => localStorage.getItem('admin_token'))

export function setCompanyToken(token) {
  if (token) localStorage.setItem('company_token', token)
  else localStorage.removeItem('company_token')
}

export function setAdminToken(token) {
  if (token) localStorage.setItem('admin_token', token)
  else localStorage.removeItem('admin_token')
}
