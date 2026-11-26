<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchUserProfile } from '@/api/portalApi'

const profile = ref(null)
const stats = ref({})
const err = ref('')

onMounted(async () => {
  try {
    const data = await fetchUserProfile()
    profile.value = data.user
    stats.value = data.stats
  } catch (e) {
    err.value = e.message
  }
})
</script>

<template>
  <div class="page user-page">
    <h1>个人中心</h1>
    <p v-if="err" class="err">{{ err }}</p>
    <div v-else-if="profile" class="card hero">
      <h2>{{ profile.nickname || profile.username }}</h2>
      <p class="meta">@{{ profile.username }}</p>
      <div class="stats">
        <RouterLink to="/user/posts" class="stat">
          <strong>{{ stats.listings + stats.job_seekers }}</strong>
          <span>我的发布</span>
        </RouterLink>
        <RouterLink to="/user/favorites" class="stat">
          <strong>{{ stats.favorites }}</strong>
          <span>我的收藏</span>
        </RouterLink>
      </div>
    </div>
    <nav class="menu card">
      <RouterLink to="/user/posts">我的发布</RouterLink>
      <RouterLink to="/user/favorites">我的收藏</RouterLink>
      <RouterLink to="/user/settings">账号设置</RouterLink>
      <RouterLink to="/publish">信息发布</RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.user-page { max-width: 640px; }
.hero { padding: 1.5rem; margin-bottom: 1rem; }
.meta { color: var(--color-text-secondary); }
.stats {
  display: flex;
  gap: 1.5rem;
  margin-top: 1.25rem;
}
.stat {
  text-decoration: none;
  color: inherit;
  text-align: center;
}
.stat strong {
  display: block;
  font-size: 1.5rem;
  color: var(--color-brand);
}
.stat span {
  font-size: 0.82rem;
  color: var(--color-text-secondary);
}
.menu {
  display: flex;
  flex-direction: column;
  padding: 0.5rem;
}
.menu a {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  color: var(--color-text);
}
.menu a:hover {
  background: var(--color-brand-soft);
  color: var(--color-brand);
}
</style>
