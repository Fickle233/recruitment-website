<script setup>
defineProps({
  status: { type: Number, default: 0 },
})
</script>

<template>
  <span v-if="status === 0" class="badge badge-audit-0">待审核</span>
  <span v-else-if="status === 1" class="badge badge-audit-1">已通过</span>
  <span v-else class="badge badge-audit-2">已拒绝</span>
</template>
