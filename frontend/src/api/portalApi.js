import { publicHttp, portalHttp } from './http'

// 门户（个人/企业）接口复用 http.js 中统一的 portalHttp 实例，
// 401 处理、超时与错误文案都在那里集中维护，避免多处拦截器重复注册
export { portalHttp }

export function fetchNavCategories() {
  return publicHttp.get('/api/categories/nav').then((r) => r.data.nav)
}

export function fetchPublishCategories() {
  return publicHttp.get('/api/categories/publish-categories').then((r) => r.data.list)
}

export function fetchSubCategories(params = {}) {
  return publicHttp.get('/api/categories/sub-categories', { params }).then((r) => r.data.list)
}

export function fetchQuickEntries() {
  return publicHttp.get('/api/categories/quick-entries').then((r) => r.data.list)
}

export function fetchCustomerService() {
  return publicHttp.get('/api/categories/customer-service').then((r) => r.data)
}

export function fetchPortalHome() {
  return publicHttp.get('/api/public/portal/home').then((r) => r.data)
}

export function fetchCategorySitemap() {
  return publicHttp.get('/api/categories/sitemap').then((r) => r.data)
}

export function fetchPortalSearch(params = {}) {
  const { q = '', page = 1, pageSize = 10 } = params
  return publicHttp
    .get('/api/public/portal/search', {
      params: { q, page, pageSize },
    })
    .then((r) => r.data)
}

export function fetchRecruitmentFilters() {
  return publicHttp.get('/api/public/recruitment/filters').then((r) => r.data)
}

export function fetchListings(params = {}) {
  return publicHttp.get('/api/portal/listings', { params }).then((r) => ({
    list: r.data.list || [],
    total: Number(r.data.total) || 0,
    page: Number(r.data.page) || 1,
    pageSize: Number(r.data.pageSize) || 10,
  }))
}

export function fetchListingDetail(id) {
  return publicHttp.get(`/api/portal/listings/${id}`).then((r) => r.data.listing)
}

export function publishListing(data) {
  return portalHttp.post('/api/portal/listings', data).then((r) => r.data)
}

export function publishJobSeeker(data) {
  return portalHttp.post('/api/portal/user/job-seeker', data).then((r) => r.data)
}

export function fetchMyPosts() {
  return portalHttp.get('/api/portal/user/my-posts').then((r) => r.data.list)
}

export function fetchMyListings() {
  return portalHttp.get('/api/portal/listings/mine/list').then((r) => r.data.list)
}

export function fetchFavorites() {
  return portalHttp.get('/api/portal/user/favorites').then((r) => r.data.list)
}

export function addFavorite(target_type, target_id) {
  return portalHttp.post('/api/portal/user/favorites', { target_type, target_id })
}

export function removeFavorite(favoriteId) {
  return portalHttp.delete(`/api/portal/user/favorites/${favoriteId}`)
}

export function fetchUserProfile() {
  return portalHttp.get('/api/portal/user/profile').then((r) => r.data)
}

export function updateUserProfile(data) {
  return portalHttp.put('/api/portal/user/profile', data).then((r) => r.data)
}

export function sendCustomerMessage(content) {
  return portalHttp.post('/api/portal/user/customer-messages', { content }).then((r) => r.data)
}

export function fetchMyCustomerMessages() {
  return portalHttp.get('/api/portal/user/customer-messages').then((r) => r.data.list || [])
}
