<script setup>
import { onMounted, ref } from 'vue'
import { fetchPendingJobs, auditJob } from '@/api/adminApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'

const list = ref([])
const err = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  err.value = ''
  try {
    list.value = await fetchPendingJobs()
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function approve(jobId) {
  try {
    await auditJob(jobId, 1)
    await load()
  } catch (e) {
    alert(e.message)
  }
}

async function reject(jobId) {
  const feedback = window.prompt('请输入拒绝原因（必填）：')
  if (feedback === null) return
  if (!String(feedback).trim()) {
    alert('拒绝时必须填写原因')
    return
  }
  try {
    await auditJob(jobId, 2, String(feedback).trim())
    await load()
  } catch (e) {
    alert(e.message)
  }
}
</script>

<template>
  <div>
    <h1>待审核岗位</h1>
    <p class="page-lead">
      企业提交的岗位需在此通过或拒绝；拒绝时请填写清晰反馈。下表展示该企业<strong>已通过审核</strong>的在招岗位数及<strong>岗位总数</strong>，便于识别刷屏行为。
    </p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <p v-else-if="!list.length" class="card">暂无待审核记录。</p>
    <div v-else class="table-wrap">
      <table class="simple">
        <thead>
          <tr>
            <th>ID</th>
            <th>岗位</th>
            <th>企业</th>
            <th>已通过</th>
            <th>岗位总数</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="j in list" :key="j.job_id">
            <td>{{ j.job_id }}</td>
            <td>{{ j.job_name }}</td>
            <td>
              {{ j.company_name || j.poster_name || '个人求职' }}<br /><small>{{ j.contact_phone || j.poster_name }}</small>
            </td>
            <td class="num">{{ j.published_approved_count ?? '—' }}</td>
            <td class="num">{{ j.company_total_jobs ?? '—' }}</td>
            <td><JobStatusBadge :status="j.job_status" /></td>
            <td>
              <button type="button" class="btn btn-primary btn-sm" @click="approve(j.job_id)">通过</button>
              <button type="button" class="btn btn-accent btn-sm" @click="reject(j.job_id)">拒绝</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.btn-sm + .btn-sm {
  margin-left: 0.35rem;
}
table.simple small {
  color: var(--color-text-tertiary);
  font-size: 0.8rem;
}
.num {
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.table-wrap {
  overflow-x: auto;
}
</style>
