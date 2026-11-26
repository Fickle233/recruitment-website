<script setup>
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

function goHome() {
  router.push('/')
}
</script>

<template>
  <section class="notfound">
    <div class="notfound__card">
      <p class="notfound__code">404</p>
      <h1>页面不存在或已下架</h1>
      <p class="notfound__desc">
        你访问的地址 <code>{{ route.fullPath }}</code> 可能已失效，<br />
        也可能对应的岗位、信息已过期被自动清理。
      </p>
      <div class="notfound__actions">
        <button class="btn-primary" type="button" @click="goHome">返回首页</button>
        <button class="btn-ghost" type="button" @click="router.back()">返回上一页</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.notfound {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  min-height: 50vh;
}

.notfound__card {
  max-width: 520px;
  width: 100%;
  text-align: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  padding: 48px 32px;
}

.notfound__code {
  margin: 0;
  font-family: 'Plus Jakarta Sans', 'DM Sans', sans-serif;
  font-size: 64px;
  font-weight: 800;
  line-height: 1;
  color: var(--color-brand);
  letter-spacing: -2px;
}

.notfound__card h1 {
  margin: 16px 0 8px;
  font-size: 20px;
  color: var(--color-text);
}

.notfound__desc {
  margin: 0 0 24px;
  color: var(--color-text-secondary);
  font-size: 14px;
  line-height: 1.7;
}

.notfound__desc code {
  background: var(--color-surface-2);
  border-radius: var(--radius-sm);
  padding: 2px 6px;
  font-size: 12px;
  word-break: break-all;
}

.notfound__actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}
</style>
