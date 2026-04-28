<script setup>
defineProps({
  status: { type: Number, default: 1 },
})
</script>

<template>
  <span v-if="status === 1" class="badge badge-open">招聘中</span>
  <span v-else class="badge badge-closed">招聘结束</span>
</template>
