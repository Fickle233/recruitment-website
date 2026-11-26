<script setup>
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { companyLogout } from '@/api/auth'
import BackButton from '@/components/BackButton.vue'

const router = useRouter()

function logout() {
  companyLogout()
  router.push({ name: 'company-login' })
}
</script>

<template>
  <div class="dash">
    <aside class="side">
      <div class="side-head">
        <div class="side-kicker">企业工作台</div>
        <div class="side-title">企业中心</div>
      </div>
      <nav class="side-nav" aria-label="企业菜单">
        <RouterLink to="/company/profile" class="side-link">企业资料</RouterLink>
        <RouterLink to="/company/posts" class="side-link">我的发布</RouterLink>
        <RouterLink to="/" class="side-link side-link--muted">返回招聘首页</RouterLink>
      </nav>
      <button type="button" class="btn btn-ghost out" @click="logout">退出登录</button>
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
  background-image: radial-gradient(ellipse 80% 50% at 0% 0%, rgba(30, 73, 118, 0.05), transparent);
}

.side {
  width: 232px;
  flex-shrink: 0;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  padding: 1.35rem 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  box-shadow: 4px 0 24px rgba(10, 22, 40, 0.04);
}

.side-head {
  padding: 0 0.5rem 1rem;
  margin-bottom: 0.25rem;
  border-bottom: 1px solid var(--color-border);
}

.side-kicker {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-accent-orange);
  margin-bottom: 0.25rem;
}

.side-title {
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--color-navy-900);
  letter-spacing: -0.02em;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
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
  background: var(--color-brand-soft);
  text-decoration: none;
}

.side-link.router-link-active {
  color: var(--color-navy-900);
  background: linear-gradient(90deg, var(--color-brand-soft), transparent);
  border-left-color: var(--color-accent-green);
}

.side-link--muted {
  margin-top: 0.75rem;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
}
.side-link--muted.router-link-active {
  border-left-color: transparent;
  background: transparent;
  color: var(--color-brand);
}

.out {
  margin-top: 1rem;
  width: 100%;
}

.content {
  flex: 1;
  padding: 1.75rem 1.75rem 2.5rem;
  max-width: 920px;
  min-width: 0;
}

.content :deep(.back-btn) {
  margin-bottom: 0.9rem;
}
</style>
