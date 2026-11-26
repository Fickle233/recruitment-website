import { createRouter, createWebHistory } from 'vue-router'
import { hasCompanyAuth, hasPersonalAuth, hasAdminAuth } from '@/api/auth'
import { isPortalLoggedIn, isAdminLoggedIn } from '@/api/http'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      children: [
        { path: '', name: 'portal-home', component: () => import('@/views/portal/PortalHomeView.vue') },
        { path: 'search', name: 'portal-search', component: () => import('@/views/portal/PortalSearchView.vue') },
        { path: 'recruitment', name: 'recruitment', component: () => import('@/views/HomeView.vue') },
        { path: 'jobs/:jobId', name: 'job-detail', component: () => import('@/views/JobDetailView.vue') },
        { path: 'companies/:companyId', name: 'company-public', component: () => import('@/views/CompanyPublicView.vue') },
        {
          path: 'tourism-food',
          name: 'tourism-food',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'tourism_food', title: '文旅美食', publish: 'tourism_food' },
        },
        {
          path: 'entertainment',
          name: 'entertainment',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'entertainment', title: '休闲娱乐' },
        },
        {
          path: 'convenience',
          name: 'convenience',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'convenience', title: '便民服务', publish: 'convenience' },
        },
        {
          path: 'news',
          name: 'news',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'news', title: '综合资讯' },
        },
        {
          path: 'section/decoration',
          name: 'section-decoration',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'decoration', title: '装修装饰', publish: 'decoration' },
        },
        {
          path: 'section/auto',
          name: 'section-auto',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'auto', title: '车辆服务', publish: 'auto' },
        },
        {
          path: 'section/digital',
          name: 'section-digital',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'digital', title: '数码产品', publish: 'digital_pet_office' },
        },
        {
          path: 'section/pet',
          name: 'section-pet',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'pet', title: '宠物服务', publish: 'digital_pet_office' },
        },
        {
          path: 'section/office',
          name: 'section-office',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'office', title: '智慧办公', publish: 'digital_pet_office' },
        },
        {
          path: 'section/agriculture',
          name: 'section-agriculture',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'agriculture', title: '农业养殖', publish: 'agri_secondhand_wedding' },
        },
        {
          path: 'section/secondhand',
          name: 'section-secondhand',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'secondhand', title: '同城二手', publish: 'agri_secondhand_wedding' },
        },
        {
          path: 'section/wedding',
          name: 'section-wedding',
          component: () => import('@/views/portal/SectionView.vue'),
          props: { nav: 'wedding', title: '婚庆服务', publish: 'agri_secondhand_wedding' },
        },
        { path: 'listings/:listingId', name: 'listing-detail', component: () => import('@/views/portal/ListingDetailView.vue') },
        { path: 'publish', name: 'publish', component: () => import('@/views/portal/PublishView.vue') },
        {
          path: 'publish/form',
          name: 'publish-listing-form',
          component: () => import('@/views/portal/PublishListingFormView.vue'),
        },
        {
          path: 'publish/job-seeker',
          name: 'publish-job-seeker',
          component: () => import('@/views/portal/PublishJobSeekerView.vue'),
        },
        { path: 'login', name: 'user-login', component: () => import('@/views/user/UserLoginView.vue') },
        { path: 'register', name: 'user-register', component: () => import('@/views/user/UserRegisterView.vue') },
        {
          path: 'user/center',
          name: 'user-center',
          component: () => import('@/views/user/UserCenterView.vue'),
          meta: { userAuth: true },
        },
        {
          path: 'user/posts',
          name: 'user-posts',
          component: () => import('@/views/user/MyPostsView.vue'),
          meta: { userAuth: true },
        },
        {
          path: 'user/favorites',
          name: 'user-favorites',
          component: () => import('@/views/user/MyFavoritesView.vue'),
          meta: { userAuth: true },
        },
        {
          path: 'user/settings',
          name: 'user-settings',
          component: () => import('@/views/user/UserSettingsView.vue'),
          meta: { userAuth: true },
        },
        // 兜底 404：必须放在 MainLayout 子路由最后，保证其他路由优先匹配
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/views/NotFoundView.vue'),
        },
      ],
    },
    { path: '/company/login', name: 'company-login', component: () => import('@/views/company/CompanyLoginView.vue') },
    { path: '/company/register', name: 'company-register', component: () => import('@/views/company/CompanyRegisterView.vue') },
    {
      path: '/company',
      component: () => import('@/layouts/CompanyLayout.vue'),
      meta: { companyAuth: true },
      children: [
        { path: '', redirect: { name: 'company-profile' } },
        { path: 'profile', name: 'company-profile', component: () => import('@/views/company/CompanyProfileView.vue') },
        { path: 'jobs', name: 'company-jobs', redirect: { name: 'company-posts' } },
        { path: 'jobs/new', name: 'company-job-new', component: () => import('@/views/company/CompanyJobFormView.vue') },
        { path: 'jobs/:jobId/edit', name: 'company-job-edit', component: () => import('@/views/company/CompanyJobFormView.vue') },
        { path: 'jobs/:jobId/manage', name: 'company-job-manage', component: () => import('@/views/company/CompanyJobManageView.vue') },
        { path: 'posts', name: 'company-posts', component: () => import('@/views/company/CompanyPostsView.vue') },
      ],
    },
    { path: '/admin/login', name: 'admin-login', component: () => import('@/views/admin/AdminLoginView.vue') },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { adminAuth: true },
      children: [
        { path: '', redirect: { name: 'admin-reviews' } },
        { path: 'reviews', name: 'admin-reviews', component: () => import('@/views/admin/AdminReviewsView.vue') },
        { path: 'pending', redirect: { name: 'admin-reviews', query: { tab: 'pending' } } },
        { path: 'jobs', name: 'admin-jobs', redirect: { name: 'admin-reviews', query: { tab: 'jobs' } } },
        { path: 'jobs/new', name: 'admin-job-new', component: () => import('@/views/admin/AdminJobFormView.vue') },
        { path: 'companies', name: 'admin-companies', component: () => import('@/views/admin/AdminCompaniesView.vue') },
        { path: 'listings', redirect: { name: 'admin-reviews' } },
        { path: 'customer-messages', redirect: { name: 'admin-reviews' } },
        { path: 'tags', redirect: { name: 'admin-reviews' } },
        { path: 'settings', name: 'admin-settings', component: () => import('@/views/admin/AdminSettingsView.vue') },
      ],
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    // 浏览器前进/后退恢复原位置，普通跳转回到顶部
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

const SITE_NAME = '承德本地门户'

const ROUTE_TITLES = {
  'portal-home': '首页',
  'portal-search': '搜索结果',
  recruitment: '招聘求职',
  'job-detail': '岗位详情',
  'company-public': '企业主页',
  'listing-detail': '信息详情',
  publish: '发布信息',
  'publish-listing-form': '发布信息',
  'publish-job-seeker': '发布求职',
  'user-login': '登录',
  'user-register': '注册',
  'user-center': '个人中心',
  'user-posts': '我的发布',
  'user-favorites': '我的收藏',
  'user-settings': '账号设置',
  'company-login': '企业登录',
  'company-register': '企业注册',
  'company-profile': '企业资料',
  'company-posts': '岗位管理',
  'company-job-new': '发布岗位',
  'company-job-edit': '编辑岗位',
  'company-job-manage': '岗位配图',
  'admin-login': '管理员登录',
  'admin-reviews': '审核中心',
  'admin-job-new': '代发岗位',
  'admin-companies': '企业管理',
  'admin-settings': '站点设置',
  'not-found': '页面不存在',
}

router.afterEach((to) => {
  const title = ROUTE_TITLES[to.name]
  document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME
})

router.beforeEach((to) => {
  if (to.name === 'user-login' && isPortalLoggedIn()) {
    const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/'
    return redirect.startsWith('/') ? redirect : '/'
  }
  if (to.name === 'company-login' && hasCompanyAuth()) {
    const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/company/profile'
    return redirect.startsWith('/') ? redirect : '/company/profile'
  }
  if (to.name === 'admin-login' && hasAdminAuth()) {
    const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/admin'
    return redirect.startsWith('/') ? redirect : '/admin'
  }
  if (to.meta.companyAuth && !hasCompanyAuth()) {
    return { name: 'company-login', query: { redirect: to.fullPath } }
  }
  if (to.meta.adminAuth && !isAdminLoggedIn()) {
    return { name: 'admin-login', query: { redirect: to.fullPath } }
  }
  if (to.meta.userAuth && !hasPersonalAuth()) {
    return { name: 'user-login', query: { redirect: to.fullPath } }
  }
})

export default router
