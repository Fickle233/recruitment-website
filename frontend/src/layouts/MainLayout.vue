<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink, RouterView } from 'vue-router'

const route = useRoute()
const router = useRouter()
const keyword = ref('')
const hasKeyword = computed(() => keyword.value.trim().length > 0)

watch(
  () => route.query.q,
  (q) => {
    keyword.value = q ? String(q) : ''
  },
  { immediate: true }
)

function onSearch() {
  const q = keyword.value.trim()
  router.push({
    path: '/',
    query: {
      ...(q ? { q } : {}),
      page: '1',
    },
  })
}

function clearSearch() {
  keyword.value = ''
  router.push({ path: '/', query: { page: '1' } })
}
</script>

<template>
  <div class="shell">
    <header class="top">
      <RouterLink to="/" class="brand">
        <span class="brand-mark" aria-hidden="true" />
        <span class="brand-text">
          <span class="brand-name">招聘网</span>
          <span class="brand-tag">Talent</span>
        </span>
      </RouterLink>
      <form class="search" role="search" @submit.prevent="onSearch">
        <input
          v-model="keyword"
          type="search"
          name="q"
          class="search-input"
          placeholder="点击搜索岗位"
          autocomplete="off"
          aria-label="搜索岗位"
        />
        <button v-if="hasKeyword" type="button" class="btn btn-ghost clear-btn" @click="clearSearch">清空</button>
        <button type="submit" class="btn btn-primary search-btn">搜索</button>
      </form>
      <nav class="nav" aria-label="主导航">
        <RouterLink to="/" class="nav-link">首页</RouterLink>
        <RouterLink to="/company/login" class="nav-link">企业登录</RouterLink>
        <RouterLink to="/company/register" class="nav-link nav-link--accent">企业注册</RouterLink>
        <RouterLink to="/company" class="nav-link">企业中心</RouterLink>
        <RouterLink to="/admin" class="nav-link nav-link--subtle">管理后台</RouterLink>
      </nav>
    </header>
    <main class="main">
      <RouterView />
    </main>
    <footer class="foot">
      <span class="foot-line">专业招聘服务平台</span>
      <span class="foot-dot">·</span>
      <span class="foot-line">Vue 3 前端</span>
    </footer>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.top {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.85rem 1.75rem;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(237, 246, 255, 0.9) 100%);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(30, 73, 118, 0.12);
  box-shadow: 0 6px 24px rgba(15, 39, 68, 0.1);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  text-decoration: none;
  color: inherit;
  flex-shrink: 0;
}
.brand:hover {
  color: inherit;
  text-decoration: none;
}

.brand-mark {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-accent-orange) 0%, #ea580c 100%);
  box-shadow: 0 0 0 3px var(--color-accent-orange-soft);
}

.brand-text {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
}

.brand-name {
  font-weight: 700;
  font-size: 1.2rem;
  letter-spacing: -0.03em;
  color: var(--color-navy-900);
}

.brand-tag {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--color-brand);
  background: var(--color-brand-soft);
  padding: 0.12rem 0.45rem;
  border-radius: 4px;
  letter-spacing: 0.06em;
}

.search {
  display: flex;
  align-items: stretch;
  gap: 0.42rem;
  flex: 1;
  min-width: 220px;
  max-width: 480px;
}

.search-input {
  flex: 1;
  min-width: 0;
  padding: 0.56rem 0.78rem;
  border: 1px solid rgba(30, 73, 118, 0.18);
  border-radius: 10px;
  font: inherit;
  font-size: 0.9rem;
  background: rgba(255, 255, 255, 0.9);
  color: var(--color-text);
  transition:
    border-color 0.2s var(--ease-out),
    box-shadow 0.2s var(--ease-out),
    background 0.2s var(--ease-out);
}
.search-input::placeholder {
  color: var(--color-text-tertiary);
}
.search-input:hover {
  border-color: var(--color-border-strong);
}
.search-input:focus {
  outline: none;
  border-color: #6a9ad1;
  box-shadow: 0 0 0 3px rgba(54, 111, 179, 0.18);
  background: #fff;
}

.clear-btn {
  padding-inline: 0.72rem;
}

.search-btn {
  flex-shrink: 0;
  white-space: nowrap;
}

.nav {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.nav-link {
  padding: 0.45rem 0.85rem;
  border-radius: 9px;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-decoration: none;
  transition:
    background 0.2s var(--ease-out),
    color 0.2s var(--ease-out),
    transform 0.18s var(--ease-out);
}
.nav-link:hover {
  color: var(--color-brand);
  background: rgba(185, 214, 245, 0.55);
  transform: translateY(-1px);
  text-decoration: none;
}

.nav-link.router-link-active {
  color: var(--color-brand);
  background: rgba(185, 214, 245, 0.72);
}

.nav-link--accent {
  color: var(--color-accent-orange);
}
.nav-link--accent:hover {
  color: #c2410c;
  background: var(--color-accent-orange-soft);
}

.nav-link--subtle {
  color: var(--color-text-tertiary);
  font-size: 0.83rem;
}
.nav-link--subtle:hover {
  color: var(--color-text-secondary);
}

.main {
  flex: 1;
}

.foot {
  text-align: center;
  padding: 1.12rem 1rem 1.36rem;
  font-size: 0.82rem;
  color: rgba(15, 39, 68, 0.65);
  background: linear-gradient(180deg, rgba(223, 239, 255, 0.38), rgba(191, 219, 254, 0.5));
  border-top: 1px solid rgba(30, 73, 118, 0.14);
}

.foot-dot {
  margin: 0 0.48rem;
  opacity: 0.45;
}

@media (max-width: 960px) {
  .search {
    order: 3;
    max-width: none;
    width: 100%;
  }
}
</style>
