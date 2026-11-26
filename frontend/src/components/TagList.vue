<script setup>
defineProps({
  tags: { type: Array, default: () => [] },
})
</script>

<template>
  <span v-if="tags?.length" class="tags">
    <span
      v-for="t in tags"
      :key="t.tag_id"
      class="tag"
      :class="{ 'tag--custom': t.is_custom }"
    >{{ t.name }}</span>
  </span>
</template>

<style scoped>
.tags {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.tag {
  font-size: 0.72rem;
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  background: var(--color-brand-soft);
  color: var(--color-brand);
  font-weight: 600;
}
.tag--custom {
  background: #f3f4f6;
  color: var(--color-text-tertiary);
  font-weight: 500;
}
</style>
