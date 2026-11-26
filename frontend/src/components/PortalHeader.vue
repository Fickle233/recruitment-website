<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { fetchNavCategories } from '@/api/portalApi'
import { isPortalLoggedIn, isAdminLoggedIn } from '@/api/http'
import CustomerServiceModal from './CustomerServiceModal.vue'
import UserMenuDropdown from './UserMenuDropdown.vue'

const route = useRoute()
const navItems = ref([])
const mobileOpen = ref(false)
const showCs = ref(false)
const authTick = ref(0)

const loggedIn = computed(() => {
  authTick.value
  return isPortalLoggedIn()
})

const adminLoggedIn = computed(() => {
  authTick.value
  return isAdminLoggedIn()
})

const activeSlug = computed(() => {
  const p = route.path
  if (p === '/' || p.startsWith('/section')) return 'home'
  if (p.startsWith('/recruitment') || p.startsWith('/jobs')) return 'recruitment'
  if (p.startsWith('/tourism-food')) return 'tourism_food'
  if (p.startsWith('/entertainment')) return 'entertainment'
  if (p.startsWith('/convenience')) return 'convenience'
  if (p.startsWith('/news')) return 'news'
  return ''
})

function refreshAuth() {
  authTick.value += 1
}

function openCustomerService() {
  refreshAuth()
  showCs.value = true
}

watch(() => route.fullPath, refreshAuth)

onMounted(async () => {
  try {
    navItems.value = await fetchNavCategories()
  } catch {
    navItems.value = [
      { slug: 'home', label: '首页', path: '/' },
      { slug: 'recruitment', label: '招聘', path: '/recruitment' },
      { slug: 'tourism_food', label: '文旅美食', path: '/tourism-food' },
      { slug: 'entertainment', label: '休闲娱乐', path: '/entertainment' },
      { slug: 'convenience', label: '便民服务', path: '/convenience' },
      { slug: 'news', label: '综合资讯', path: '/news' },
    ]
  }
  window.addEventListener('portal-auth-change', refreshAuth)
  window.addEventListener('admin-auth-change', refreshAuth)
  window.addEventListener('storage', refreshAuth)
})

onUnmounted(() => {
  window.removeEventListener('portal-auth-change', refreshAuth)
  window.removeEventListener('admin-auth-change', refreshAuth)
  window.removeEventListener('storage', refreshAuth)
})
</script>

<template>
  <header class="portal-header">
    <div class="header-inner">
      <RouterLink to="/" class="brand">
        <span class="brand-icon">承</span>
        <span class="brand-text">
          <strong>承德本地门户</strong>
          <small>Chengde Portal</small>
        </span>
      </RouterLink>

      <button type="button" class="mobile-toggle" aria-label="菜单" @click="mobileOpen = !mobileOpen">
        <span />
        <span />
        <span />
      </button>

      <nav class="main-nav" :class="{ open: mobileOpen }">
        <RouterLink
          v-for="item in navItems"
          :key="item.slug"
          :to="item.slug === 'home' ? '/' : item.path"
          class="nav-item"
          :class="{ active: activeSlug === item.slug }"
          @click="mobileOpen = false"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="header-actions">
        <RouterLink v-if="adminLoggedIn" to="/admin" class="action-btn action-admin">管理后台</RouterLink>
        <UserMenuDropdown v-if="loggedIn" />
        <RouterLink v-else-if="!adminLoggedIn" to="/login" class="action-btn action-ghost">登录</RouterLink>
        <RouterLink v-if="!loggedIn" to="/register" class="action-btn action-ghost">注册</RouterLink>
        <RouterLink to="/publish" class="action-btn action-primary">信息发布</RouterLink>
        <button type="button" class="action-btn action-accent" @click="openCustomerService">联系客服</button>
      </div>
    </div>
    <CustomerServiceModal v-if="showCs" @close="showCs = false" />
  </header>
</template>

<style scoped>
.portal-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(30, 73, 118, 0.1);
  box-shadow: 0 4px 24px rgba(15, 39, 68, 0.06);
}
.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.65rem 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  text-decoration: none;
  color: inherit;
  flex-shrink: 0;
}
.brand-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--color-brand), #2e5d86);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1rem;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.brand-text strong {
  font-size: 1.05rem;
  color: var(--color-navy-900);
}
.brand-text small {
  font-size: 0.68rem;
  color: var(--color-text-tertiary);
  letter-spacing: 0.04em;
}
.main-nav {
  display: flex;
  align-items: center;
  gap: 0.15rem;
  flex: 1;
  justify-content: center;
}
.nav-item {
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.2s;
}
.nav-item:hover,
.nav-item.active {
  color: var(--color-brand);
  background: var(--color-brand-soft);
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
}
.action-btn {
  padding: 0.42rem 0.75rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  transition: all 0.2s;
}
.action-ghost {
  background: transparent;
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}
.action-ghost:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}
.action-primary {
  background: var(--color-brand);
  color: #fff;
}
.action-primary:hover {
  background: var(--color-brand-hover);
  color: #fff;
}
.action-accent {
  background: var(--color-accent-orange-soft);
  color: var(--color-accent-orange);
  border: 1px solid var(--color-accent-orange-border);
}
.action-admin {
  background: linear-gradient(135deg, #fff7ed, #ffedd5);
  color: #c2410c;
  border: 1px solid #fdba74;
}
.action-admin:hover {
  background: #ffedd5;
  color: #9a3412;
}
.mobile-toggle {
  display: none;
  flex-direction: column;
  gap: 4px;
  background: none;
  border: none;
  padding: 0.4rem;
  cursor: pointer;
}
.mobile-toggle span {
  display: block;
  width: 22px;
  height: 2px;
  background: var(--color-navy-800);
  border-radius: 1px;
}

@media (max-width: 960px) {
  .mobile-toggle {
    display: flex;
    margin-left: auto;
  }
  .main-nav {
    display: none;
    width: 100%;
    flex-direction: column;
    order: 4;
    padding: 0.5rem 0;
  }
  .main-nav.open {
    display: flex;
  }
  .header-actions {
    order: 3;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .action-btn {
    padding: 0.35rem 0.55rem;
    font-size: 0.78rem;
  }
}
</style>
