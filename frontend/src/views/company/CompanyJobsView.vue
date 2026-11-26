<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchMyJobs, deleteJob } from '@/api/companyApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'

const list = ref([])
const err = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  err.value = ''
  try {
    list.value = await fetchMyJobs()
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function remove(id) {
  if (!confirm('确定删除该岗位？')) return
  try {
    await deleteJob(id)
    await load()
  } catch (e) {
    alert(e.message)
  }
}
</script>

<template>
  <div>
    <div class="head">
      <div>
        <h1>我的岗位</h1>
        <p class="page-lead head-lead">发布、编辑与上传配图；通过后即展示在招聘首页。</p>
      </div>
      <RouterLink class="btn btn-primary" :to="{ name: 'company-job-new' }">发布新岗位</RouterLink>
    </div>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <p v-else-if="!list.length" class="card">暂无岗位，请先确保已通过企业认证后再发布。</p>
    <table v-else class="simple">
      <thead>
        <tr>
          <th>岗位</th>
          <th>类型</th>
          <th>剩余展示时间</th>
          <th>招聘状态</th>
          <th>审核</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="j in list" :key="j.job_id">
          <td>{{ j.job_name }}</td>
          <td><ListingTypeBadge :type="j.listing_type || 1" /></td>
          <td>{{ j.remaining_display_text || '0天' }}</td>
          <td><JobStatusBadge :status="j.job_status" /></td>
          <td><AuditStatusBadge :status="j.audit_status" /></td>
          <td class="ops">
            <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }">公开页</RouterLink>
            <RouterLink :to="{ name: 'company-job-edit', params: { jobId: j.job_id } }">编辑</RouterLink>
            <RouterLink :to="{ name: 'company-job-manage', params: { jobId: j.job_id } }">图片</RouterLink>
            <button type="button" class="link-danger" @click="remove(j.job_id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
}
.head-lead {
  margin: 0.35rem 0 0;
  max-width: 42ch;
}
.ops {
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
  align-items: center;
}
</style>
