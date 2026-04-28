import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      children: [
        { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
        { path: 'jobs/:jobId', name: 'job-detail', component: () => import('@/views/JobDetailView.vue') },
        {
          path: 'companies/:companyId',
          name: 'company-public',
          component: () => import('@/views/CompanyPublicView.vue'),
        },
      ],
    },
    { path: '/company/login', name: 'company-login', component: () => import('@/views/company/CompanyLoginView.vue') },
    {
      path: '/company/register',
      name: 'company-register',
      component: () => import('@/views/company/CompanyRegisterView.vue'),
    },
    {
      path: '/company',
      component: () => import('@/layouts/CompanyLayout.vue'),
      meta: { companyAuth: true },
      children: [
        { path: '', redirect: { name: 'company-profile' } },
        {
          path: 'profile',
          name: 'company-profile',
          component: () => import('@/views/company/CompanyProfileView.vue'),
        },
        { path: 'jobs', name: 'company-jobs', component: () => import('@/views/company/CompanyJobsView.vue') },
        {
          path: 'jobs/new',
          name: 'company-job-new',
          component: () => import('@/views/company/CompanyJobFormView.vue'),
        },
        {
          path: 'jobs/:jobId/edit',
          name: 'company-job-edit',
          component: () => import('@/views/company/CompanyJobFormView.vue'),
        },
        {
          path: 'jobs/:jobId/manage',
          name: 'company-job-manage',
          component: () => import('@/views/company/CompanyJobManageView.vue'),
        },
      ],
    },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/admin/AdminLoginView.vue') },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { adminAuth: true },
      children: [
        { path: '', redirect: { name: 'admin-pending' } },
        {
          path: 'pending',
          name: 'admin-pending',
          component: () => import('@/views/admin/AdminPendingView.vue'),
        },
        { path: 'jobs', name: 'admin-jobs', component: () => import('@/views/admin/AdminJobsView.vue') },
        {
          path: 'jobs/new',
          name: 'admin-job-new',
          component: () => import('@/views/admin/AdminJobFormView.vue'),
        },
        {
          path: 'companies',
          name: 'admin-companies',
          component: () => import('@/views/admin/AdminCompaniesView.vue'),
        },
      ],
    },
  ],
})

router.beforeEach((to) => {
  if (to.meta.companyAuth && !localStorage.getItem('company_token')) {
    return { name: 'company-login', query: { redirect: to.fullPath } }
  }
  if (to.meta.adminAuth && !localStorage.getItem('admin_token')) {
    return { name: 'admin-login', query: { redirect: to.fullPath } }
  }
})

export default router
