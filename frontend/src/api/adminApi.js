import { adminHttp } from './http'

export function fetchReviews(status = 'pending') {
  return adminHttp.get('/api/admin/reviews', { params: { status } }).then((r) => r.data)
}

export function fetchPendingJobs() {
  return adminHttp.get('/api/admin/jobs/pending').then((r) => r.data.list)
}

export function fetchAllJobs(auditStatus, listingType) {
  const params = {}
  if (auditStatus !== undefined && auditStatus !== '') params.audit_status = auditStatus
  if (listingType !== undefined && listingType !== '') params.listing_type = listingType
  return adminHttp.get('/api/admin/jobs', { params }).then((r) => r.data.list)
}

export function auditJob(jobId, audit_result, feedback) {
  return adminHttp
    .post(`/api/admin/jobs/${jobId}/audit`, { audit_result, feedback })
    .then((r) => r.data)
}

export function adminCreateJob(data) {
  return adminHttp.post('/api/admin/jobs', data).then((r) => r.data)
}

export function adminDeleteJob(jobId) {
  return adminHttp.delete(`/api/admin/jobs/${jobId}`).then((r) => r.data)
}

export function fetchCompanies() {
  return adminHttp.get('/api/admin/companies').then((r) => r.data.list)
}

export function certifyCompany(companyId, is_auth) {
  return adminHttp.put(`/api/admin/companies/${companyId}/certify`, { is_auth }).then((r) => r.data)
}

export function fetchPendingListings() {
  return adminHttp.get('/api/admin/listings/pending').then((r) => r.data.list)
}

export function fetchAllListings(auditStatus) {
  const params = auditStatus !== undefined && auditStatus !== '' ? { audit_status: auditStatus } : {}
  return adminHttp.get('/api/admin/listings', { params }).then((r) => r.data.list)
}

export function auditListing(listingId, audit_result, feedback) {
  return adminHttp.post(`/api/admin/listings/${listingId}/audit`, { audit_result, feedback })
}

export function adminDeleteListing(listingId) {
  return adminHttp.delete(`/api/admin/listings/${listingId}`)
}

export function fetchPendingTags() {
  return adminHttp.get('/api/admin/tags/pending').then((r) => r.data.list)
}

export function fetchAllTags(tagType) {
  const params = tagType ? { tag_type: tagType } : {}
  return adminHttp.get('/api/admin/tags', { params }).then((r) => r.data.list)
}

export function auditTag(tagId, audit_result) {
  return adminHttp.post(`/api/admin/tags/${tagId}/audit`, { audit_result })
}

export function promoteTag(tagId, data) {
  return adminHttp.post(`/api/admin/tags/${tagId}/promote`, data)
}

export function fetchSettings() {
  return adminHttp.get('/api/admin/settings').then((r) => r.data.settings)
}

export function updateSettings(settings) {
  return adminHttp.put('/api/admin/settings', { settings })
}

export function fetchCustomerMessages(status) {
  const params = status !== undefined && status !== '' ? { status } : {}
  return adminHttp.get('/api/admin/customer-messages', { params }).then((r) => r.data.list)
}

export function updateCustomerMessageStatus(messageId, status) {
  return adminHttp.put(`/api/admin/customer-messages/${messageId}/status`, { status })
}

export function deleteCustomerMessage(messageId) {
  return adminHttp.delete(`/api/admin/customer-messages/${messageId}`)
}

export function fetchAdminHomepage() {
  return adminHttp.get('/api/admin/homepage').then((r) => r.data)
}

export function saveAdminHomepage(data) {
  return adminHttp.put('/api/admin/homepage', data).then((r) => r.data)
}

export function fetchHomepageTagOptions() {
  return adminHttp.get('/api/admin/homepage/tag-options').then((r) => r.data)
}

export function searchHomepageJobs(q = '') {
  return adminHttp.get('/api/admin/homepage/search-jobs', { params: { q } }).then((r) => r.data.list)
}

export function searchHomepageListings(q = '') {
  return adminHttp.get('/api/admin/homepage/search-listings', { params: { q } }).then((r) => r.data.list)
}

export function createHomepageCustomSubTag(data) {
  return adminHttp.post('/api/admin/homepage/custom-sub-tags', data).then((r) => r.data)
}
