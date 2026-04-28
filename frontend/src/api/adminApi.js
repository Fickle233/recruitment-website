import { adminHttp } from './http'

export function fetchPendingJobs() {
  return adminHttp.get('/api/admin/jobs/pending').then((r) => r.data.list)
}

export function fetchAllJobs(auditStatus) {
  const params = auditStatus !== undefined && auditStatus !== '' ? { audit_status: auditStatus } : {}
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
