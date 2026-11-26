<script setup>
import { onMounted, ref, watch } from 'vue'
import { fetchAllListings, auditListing, adminDeleteListing, fetchPendingListings } from '@/api/adminApi'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'

const tab = ref('pending')
const list = ref([])
const err = ref('')

async function load() {
  err.value = ''
  try {
    list.value = tab.value === 'pending' ? await fetchPendingListings() : await fetchAllListings()
  } catch (e) {
    err.value = e.message
  }
}

onMounted(load)
watch(tab, load)

async function approve(id) {
  await auditListing(id, 1)
  await load()
}

async function reject(id) {
  const feedback = window.prompt('拒绝原因（必填）')
  if (!feedback?.trim()) return
  await auditListing(id, 2, feedback.trim())
  await load()
}

async function remove(id) {
  if (!confirm('确定删除？')) return
  await adminDeleteListing(id)
  await load()
}
</script>

<template>
  <div>
    <h1>门户信息审核</h1>
    <div class="tabs">
      <button type="button" :class="{ active: tab === 'pending' }" @click="tab = 'pending'">待审核</button>
      <button type="button" :class="{ active: tab === 'all' }" @click="tab = 'all'">全部</button>
    </div>
    <p v-if="err" class="err">{{ err }}</p>
    <table v-else class="simple">
      <thead>
        <tr><th>ID</th><th>标题</th><th>大类</th><th>用户</th><th>审核</th><th>操作</th></tr>
      </thead>
      <tbody>
        <tr v-for="l in list" :key="l.listing_id">
          <td>{{ l.listing_id }}</td>
          <td>{{ l.title }}</td>
          <td>{{ l.publish_category }}</td>
          <td>{{ l.username }}</td>
          <td><AuditStatusBadge :status="l.audit_status" /></td>
          <td>
            <template v-if="l.audit_status === 0">
              <button type="button" class="btn btn-primary btn-sm" @click="approve(l.listing_id)">通过</button>
              <button type="button" class="btn btn-accent btn-sm" @click="reject(l.listing_id)">拒绝</button>
            </template>
            <button type="button" class="link-danger" @click="remove(l.listing_id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.tabs { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
.tabs button { padding: 0.4rem 0.85rem; border-radius: 8px; border: 1px solid var(--color-border); background: #fff; cursor: pointer; }
.tabs button.active { background: var(--color-brand-soft); border-color: var(--color-brand); color: var(--color-brand); font-weight: 600; }
.btn-sm + .btn-sm { margin-left: 0.35rem; }
</style>
