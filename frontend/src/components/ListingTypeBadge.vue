<script setup>
defineProps({
  type: { type: Number, default: 1 },
})
</script>

<template>
  <span v-if="type === 2" class="badge badge-seek">求职</span>
  <span v-else class="badge badge-hire">招聘</span>
</template>

<style scoped>
.badge {
  display: inline-block;
  padding: 0.12rem 0.5rem;
  border-radius: 4px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.badge-hire {
  background: var(--color-accent-green-soft);
  color: var(--color-accent-green);
  border: 1px solid rgba(13, 122, 111, 0.25);
}
.badge-seek {
  background: #eef2ff;
  color: #4338ca;
  border: 1px solid #c7d2fe;
}
</style>
