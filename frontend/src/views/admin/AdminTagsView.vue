<script setup>
import { onMounted, ref } from 'vue'
import { fetchPendingTags, fetchAllTags, auditTag, promoteTag } from '@/api/adminApi'

const pending = ref([])
const allTags = ref([])
const err = ref('')

onMounted(async () => {
  try {
    pending.value = await fetchPendingTags()
    allTags.value = await fetchAllTags()
  } catch (e) {
    err.value = e.message
  }
})

async function approve(id) {
  await auditTag(id, 1)
  pending.value = await fetchPendingTags()
  allTags.value = await fetchAllTags()
}

async function reject(id) {
  await auditTag(id, 2)
  pending.value = await fetchPendingTags()
}

async function promote(id) {
  await promoteTag(id, {})
  allTags.value = await fetchAllTags()
}
</script>

<template>
  <div>
    <h1>标签管理</h1>
    <p class="page-lead">自定义标签默认待审核；高频标签可一键转为系统预设标签。</p>
    <p v-if="err" class="err">{{ err }}</p>
    <h2>待审核自定义标签</h2>
    <table v-if="pending.length" class="simple">
      <thead><tr><th>名称</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="t in pending" :key="t.tag_id">
          <td>{{ t.name }}</td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" @click="approve(t.tag_id)">通过</button>
            <button type="button" class="btn btn-accent btn-sm" @click="reject(t.tag_id)">拒绝</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted">暂无待审核标签</p>
    <h2 style="margin-top:1.5rem">全部标签</h2>
    <table class="simple">
      <thead><tr><th>名称</th><th>类型</th><th>状态</th><th>使用次数</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="t in allTags" :key="t.tag_id">
          <td>{{ t.name }}</td>
          <td>{{ t.tag_type === 1 ? '系统' : '自定义' }}</td>
          <td>{{ t.audit_status === 1 ? '已通过' : t.audit_status === 0 ? '待审' : '拒绝' }}</td>
          <td>{{ t.use_count }}</td>
          <td>
            <button v-if="t.tag_type === 2 && t.audit_status === 1" type="button" class="btn btn-ghost btn-sm" @click="promote(t.tag_id)">
              转为系统标签
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.muted { color: var(--color-text-tertiary); }
.btn-sm + .btn-sm { margin-left: 0.35rem; }
</style>
