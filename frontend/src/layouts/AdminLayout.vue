<script setup>
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { adminLogout } from '@/api/auth'
import BackButton from '@/components/BackButton.vue'

const router = useRouter()

function logout() {
  adminLogout()
  router.push({ name: 'admin-login' })
}
</script>

<template>
  <div class="dash">
    <aside class="side">
      <div class="side-head">
        <div class="side-kicker">Admin</div>
        <div class="side-title">管理后台</div>
      </div>
      <nav class="side-nav" aria-label="后台菜单">
        <RouterLink :to="{ name: 'admin-reviews' }" class="side-link">审核中心</RouterLink>
        <RouterLink :to="{ name: 'admin-job-new' }" class="side-link">代发岗位</RouterLink>
        <RouterLink :to="{ name: 'admin-companies' }" class="side-link">企业管理</RouterLink>
        <RouterLink :to="{ name: 'admin-settings' }" class="side-link">站点设置</RouterLink>
        <RouterLink to="/" class="side-link side-link--muted">返回招聘首页</RouterLink>
      </nav>
      <button type="button" class="btn out" @click="logout">退出登录</button>
    </aside>
    <section class="content">
      <BackButton />
      <RouterView />
    </section>
  </div>
</template>

<style scoped>
.dash {
  display: flex;
  min-height: 100vh;
  background: var(--color-surface-2);
}

.side {
  width: 240px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #f7fbff 0%, #e9f3ff 100%);
  color: var(--color-text);
  padding: 1.4rem 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  border-right: 1px solid var(--color-border);
  box-shadow: 6px 0 24px rgba(61, 126, 182, 0.12);
}

.side-head {
  padding: 0 0.5rem 1.1rem;
  margin-bottom: 0.35rem;
  border-bottom: 1px solid var(--color-border);
}

.side-kicker {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--color-accent-orange);
  opacity: 0.95;
  margin-bottom: 0.3rem;
}

.side-title {
  font-weight: 700;
  font-size: 1.08rem;
  color: var(--color-navy-900);
  letter-spacing: -0.02em;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  flex: 1;
}

.side-link {
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  text-decoration: none;
  border-left: 3px solid transparent;
  transition:
    background 0.2s var(--ease-out),
    color 0.2s var(--ease-out),
    border-color 0.2s var(--ease-out);
}
.side-link:hover {
  color: var(--color-brand);
  background: rgba(184, 216, 243, 0.35);
  text-decoration: none;
}

.side-link.router-link-active {
  color: var(--color-brand);
  background: rgba(184, 216, 243, 0.55);
  border-left-color: var(--color-accent-orange);
}

.side-link--muted {
  margin-top: 0.75rem;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
}
.side-link--muted:hover {
  color: var(--color-text-secondary);
}
.side-link--muted.router-link-active {
  border-left-color: transparent;
  background: rgba(184, 216, 243, 0.35);
}

.out {
  margin-top: 1rem;
  width: 100%;
  background: #fff;
  color: var(--color-brand);
  border: 1px solid var(--color-border);
}
.out:hover:not(:disabled) {
  background: var(--color-brand-soft);
  color: var(--color-brand-hover);
}

.content {
  flex: 1;
  padding: 1.75rem 1.75rem 2.5rem;
  max-width: 1040px;
  min-width: 0;
}

.content :deep(.back-btn) {
  margin-bottom: 0.9rem;
}
</style>
