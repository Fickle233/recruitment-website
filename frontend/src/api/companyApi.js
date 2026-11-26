import { companyHttp } from './http'

export function fetchProfile() {
  return companyHttp.get('/api/company/profile').then((r) => r.data.company)
}

export function updateProfile(data) {
  return companyHttp.put('/api/company/profile', data).then((r) => r.data)
}

export function requestCertification() {
  return companyHttp.post('/api/company/certification-request').then((r) => r.data)
}

export function fetchMyJobs() {
  return companyHttp.get('/api/company/jobs').then((r) => r.data.list)
}

export function fetchMyJob(jobId) {
  return companyHttp.get(`/api/company/jobs/${jobId}`).then((r) => r.data.job)
}

export function createJob(data) {
  return companyHttp.post('/api/company/jobs', data).then((r) => r.data)
}

export function fetchPinConfig() {
  return companyHttp.get('/api/company/pin-config').then((r) => r.data)
}

export function createPinOrder(jobId) {
  return companyHttp.post(`/api/company/jobs/${jobId}/pin-order`).then((r) => r.data)
}

export function confirmPinOrder(orderId) {
  return companyHttp.post(`/api/company/pin-orders/${orderId}/confirm`).then((r) => r.data)
}

export function updateJob(jobId, data) {
  return companyHttp.put(`/api/company/jobs/${jobId}`, data).then((r) => r.data)
}

export function deleteJob(jobId) {
  return companyHttp.delete(`/api/company/jobs/${jobId}`).then((r) => r.data)
}

export function uploadJobImages(jobId, files) {
  const fd = new FormData()
  for (const f of files) {
    fd.append('files', f)
  }
  return companyHttp.post(`/api/company/jobs/${jobId}/images`, fd).then((r) => r.data)
}

export function deleteJobImage(jobId, imageId) {
  return companyHttp.delete(`/api/company/jobs/${jobId}/images/${imageId}`).then((r) => r.data)
}
