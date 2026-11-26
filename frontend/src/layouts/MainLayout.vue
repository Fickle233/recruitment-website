<script setup>
import { RouterView } from 'vue-router'
import PortalHeader from '@/components/PortalHeader.vue'
</script>

<template>
  <div class="shell">
    <PortalHeader />
    <main class="main">
      <RouterView />
    </main>
    <footer class="foot">
      <span>承德本地综合门户</span>
      <span class="foot-dot">·</span>
      <span>招聘 · 文旅 · 便民 · 同城</span>
    </footer>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.main {
  flex: 1;
}
.foot {
  text-align: center;
  padding: 1rem;
  font-size: 0.82rem;
  color: rgba(15, 39, 68, 0.6);
  background: rgba(255, 255, 255, 0.5);
  border-top: 1px solid var(--color-border);
}
.foot-dot {
  margin: 0 0.4rem;
  opacity: 0.4;
}
</style>
