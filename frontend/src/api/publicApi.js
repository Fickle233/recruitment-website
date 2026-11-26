import { publicHttp } from './http'

/**
 * @param {{ page?: number, pageSize?: number, q?: string, listing_type?: number|string, sub?: string, edu?: string }} params
 */
export function fetchHomeJobs(params = {}) {
  const { page = 1, pageSize = 10, q = '', listing_type, sub, edu } = params
  return publicHttp
    .get('/api/public/jobs/home', {
      params: {
        page,
        pageSize,
        ...(q ? { q } : {}),
        ...(listing_type != null && listing_type !== '' ? { listing_type } : {}),
        ...(sub ? { sub } : {}),
        ...(edu ? { edu } : {}),
      },
    })
    .then((r) => ({
      list: r.data.list || [],
      total: Number(r.data.total) || 0,
      page: Number(r.data.page) || 1,
      pageSize: Number(r.data.pageSize) || 10,
    }))
}

export function fetchJobDetail(jobId) {
  return publicHttp.get(`/api/public/jobs/${jobId}`).then((r) => r.data.job)
}

export function fetchCompanyPublic(companyId) {
  return publicHttp.get(`/api/public/companies/${companyId}`).then((r) => r.data.company)
}
