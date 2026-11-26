<script setup>
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { adminDeleteJob, fetchAllJobs } from '@/api/adminApi'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'
import JobStatusBadge from '@/components/JobStatusBadge.vue'

const filter = ref('')
const listingTypeFilter = ref('')
const list = ref([])
const err = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  err.value = ''
  try {
    const v = filter.value
    list.value = await fetchAllJobs(
      v === '' ? undefined : Number(v),
      listingTypeFilter.value === '' ? undefined : Number(listingTypeFilter.value)
    )
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(filter, load)
watch(listingTypeFilter, load)

async function remove(id) {
  if (!confirm('确定删除该岗位？')) return
  try {
    await adminDeleteJob(id)
    await load()
  } catch (e) {
    alert(e.message)
  }
}
</script>

<template>
  <div>
    <h1>全部岗位</h1>
    <p class="page-lead">按审核状态筛选，支持删除违规或过期岗位。</p>
    <div class="toolbar-inline">
      <label for="job-filter">审核状态</label>
      <select id="job-filter" v-model="filter">
        <option value="">全部</option>
        <option value="0">待审核</option>
        <option value="1">已通过</option>
        <option value="2">已拒绝</option>
      </select>
      <label for="lt-filter">招聘/求职</label>
      <select id="lt-filter" v-model="listingTypeFilter">
        <option value="">全部</option>
        <option value="1">招聘</option>
        <option value="2">求职</option>
      </select>
    </div>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <table v-else class="simple">
      <thead>
        <tr>
          <th>ID</th>
          <th>岗位</th>
          <th>企业</th>
          <th>招聘</th>
          <th>审核</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="j in list" :key="j.job_id">
          <td>{{ j.job_id }}</td>
          <td>{{ j.job_name }}</td>
          <td>{{ j.company_name }}</td>
          <td><JobStatusBadge :status="j.job_status" /></td>
          <td><AuditStatusBadge :status="j.audit_status" /></td>
          <td>
            <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }">查看</RouterLink>
            ·
            <button type="button" class="link-danger" @click="remove(j.job_id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.page-lead {
  margin-bottom: 1rem;
}
</style>
