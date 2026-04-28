<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

function goBack() {
  router.back()
}
</script>

<template>
  <button type="button" class="back-btn" @click="goBack" title="返回上一页" aria-label="返回上一页">
    <span class="icon" aria-hidden="true">←</span>
    <span>返回上一页</span>
  </button>
</template>

<style scoped>
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.38rem 0.68rem;
  background: rgba(255, 255, 255, 0.82);
  color: var(--color-text-secondary);
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s var(--ease-out);
}
.back-btn:hover {
  background: var(--color-brand-soft);
  color: var(--color-brand);
  border-color: var(--color-brand-muted);
  transform: translateY(-1px);
}
.icon {
  font-size: 0.95rem;
  line-height: 1;
}
</style>
