<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  fetchReviews,
  fetchAllJobs,
  auditJob,
  auditListing,
  auditTag,
  updateCustomerMessageStatus,
  deleteCustomerMessage,
  adminDeleteJob,
  adminDeleteListing,
} from '@/api/adminApi'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'

const route = useRoute()
const tab = ref(
  route.query.tab === 'reviewed' ? 'reviewed' : route.query.tab === 'jobs' ? 'jobs' : 'pending'
)

const list = ref([])
const allJobs = ref([])
const err = ref('')
const loading = ref(true)

const jobAuditFilter = ref('')
const jobListingTypeFilter = ref('')

const showJobStatsCol = computed(
  () => tab.value === 'pending' && list.value.some((i) => i.kind === 'job')
)

const kindLabels = {
  job: '岗位',
  listing: '门户信息',
  customer_message: '客服留言',
  custom_tag: '自定义标签',
  custom_sub: '自定义二级标签',
}

async function loadReviews() {
  loading.value = true
  err.value = ''
  try {
    const data = await fetchReviews(tab.value)
    list.value = data.list || []
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

async function loadAllJobs() {
  loading.value = true
  err.value = ''
  try {
    const v = jobAuditFilter.value
    allJobs.value = await fetchAllJobs(
      v === '' ? undefined : Number(v),
      jobListingTypeFilter.value === '' ? undefined : Number(jobListingTypeFilter.value)
    )
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

function load() {
  if (tab.value === 'jobs') loadAllJobs()
  else loadReviews()
}

onMounted(load)
watch(tab, load)
watch(jobAuditFilter, () => {
  if (tab.value === 'jobs') loadAllJobs()
})
watch(jobListingTypeFilter, () => {
  if (tab.value === 'jobs') loadAllJobs()
})

function kindLabel(kind) {
  return kindLabels[kind] || kind
}

function auditStatusLabel(item) {
  if (item.kind === 'customer_message') return '已处理'
  if (item.audit_status === 1) return '已通过'
  if (item.audit_status === 2) return '已拒绝'
  return '—'
}

function formatTime(t) {
  if (!t) return '—'
  return new Date(t).toLocaleString('zh-CN', { hour12: false })
}

function categoryLabel(item) {
  return item.publish_category_label || item.category || '—'
}

function subLabel(item) {
  return item.sub_category_label || '—'
}

function viewLink(item) {
  if (item.kind === 'job') {
    return { name: 'job-detail', params: { jobId: item.id } }
  }
  if (item.kind === 'listing') {
    return { name: 'listing-detail', params: { listingId: item.id } }
  }
  return null
}

async function approve(item) {
  try {
    if (item.kind === 'job') await auditJob(item.id, 1)
    else if (item.kind === 'listing') await auditListing(item.id, 1)
    else if (item.kind === 'customer_message') await updateCustomerMessageStatus(item.id, 1)
    else if (item.kind === 'custom_tag' || item.kind === 'custom_sub') await auditTag(item.id, 1)
    await load()
  } catch (e) {
    alert(e.message)
  }
}

async function reject(item) {
  if (item.kind === 'customer_message') {
    if (!confirm('确定删除该留言？')) return
    try {
      await deleteCustomerMessage(item.id)
      await load()
    } catch (e) {
      alert(e.message)
    }
    return
  }
  if (item.kind === 'custom_tag' || item.kind === 'custom_sub') {
    try {
      await auditTag(item.id, 2)
      await load()
    } catch (e) {
      alert(e.message)
    }
    return
  }
  const feedback = window.prompt('请输入拒绝原因（必填）：')
  if (feedback === null) return
  if (!String(feedback).trim()) {
    alert('拒绝时必须填写原因')
    return
  }
  try {
    if (item.kind === 'job') await auditJob(item.id, 2, String(feedback).trim())
    else if (item.kind === 'listing') await auditListing(item.id, 2, String(feedback).trim())
    await load()
  } catch (e) {
    alert(e.message)
  }
}

async function removeReviewItem(item) {
  if (!confirm('确定删除该记录？')) return
  try {
    if (item.kind === 'job') await adminDeleteJob(item.id)
    else if (item.kind === 'listing') await adminDeleteListing(item.id)
    else if (item.kind === 'customer_message') await deleteCustomerMessage(item.id)
    await load()
  } catch (e) {
    alert(e.message)
  }
}

async function removeJob(jobId) {
  if (!confirm('确定删除该岗位？')) return
  try {
    await adminDeleteJob(jobId)
    await loadAllJobs()
  } catch (e) {
    alert(e.message)
  }
}
</script>

<template>
  <div>
    <h1>审核中心</h1>
    <p class="page-lead">
      统一管理待审核项、已审核记录与全部岗位；支持按状态筛选、查看公开页与删除违规内容。
    </p>

    <div class="tabs">
      <button type="button" class="tab" :class="{ on: tab === 'pending' }" @click="tab = 'pending'">
        待审核
      </button>
      <button type="button" class="tab" :class="{ on: tab === 'reviewed' }" @click="tab = 'reviewed'">
        已审核
      </button>
      <button type="button" class="tab" :class="{ on: tab === 'jobs' }" @click="tab = 'jobs'">
        全部岗位
      </button>
    </div>

    <!-- 全部岗位 -->
    <template v-if="tab === 'jobs'">
      <div class="toolbar-inline">
        <label for="job-filter">审核状态</label>
        <select id="job-filter" v-model="jobAuditFilter">
          <option value="">全部</option>
          <option value="0">待审核</option>
          <option value="1">已通过</option>
          <option value="2">已拒绝</option>
        </select>
        <label for="lt-filter">招聘/求职</label>
        <select id="lt-filter" v-model="jobListingTypeFilter">
          <option value="">全部</option>
          <option value="1">招聘</option>
          <option value="2">求职</option>
        </select>
      </div>
      <p v-if="loading" class="loading-hint">加载中…</p>
      <p v-else-if="err" class="err">{{ err }}</p>
      <p v-else-if="!allJobs.length" class="card empty">暂无岗位</p>
      <div v-else class="table-wrap">
        <table class="simple">
          <thead>
            <tr>
              <th>ID</th>
              <th>岗位</th>
              <th>企业</th>
              <th>大类</th>
              <th>细分</th>
              <th>类型</th>
              <th>招聘状态</th>
              <th>审核</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="j in allJobs" :key="j.job_id">
              <td>{{ j.job_id }}</td>
              <td>{{ j.job_name }}</td>
              <td>{{ j.company_name || '个人求职' }}</td>
              <td>{{ j.publish_category_label || '—' }}</td>
              <td>{{ j.sub_category_label || '—' }}</td>
              <td><ListingTypeBadge :type="j.listing_type || 1" /></td>
              <td><JobStatusBadge :status="j.job_status" /></td>
              <td><AuditStatusBadge :status="j.audit_status" /></td>
              <td class="ops">
                <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }">查看</RouterLink>
                <button type="button" class="link-danger" @click="removeJob(j.job_id)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- 待审核 / 已审核 -->
    <template v-else>
      <p v-if="loading" class="loading-hint">加载中…</p>
      <p v-else-if="err" class="err">{{ err }}</p>
      <p v-else-if="!list.length" class="card empty">{{ tab === 'pending' ? '暂无待审核项' : '暂无已审核记录' }}</p>

      <div v-else class="table-wrap">
        <table class="simple">
          <thead>
            <tr>
              <th>类型</th>
              <th>内容</th>
              <th>发布者</th>
              <th v-if="showJobStatsCol">企业统计</th>
              <th>大类</th>
              <th>细分</th>
              <th>{{ tab === 'pending' ? '提交时间' : '处理结果' }}</th>
              <th v-if="tab === 'reviewed'">处理时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="`${item.kind}-${item.id}`">
              <td><span class="kind-badge">{{ kindLabel(item.kind) }}</span></td>
              <td class="title-cell">{{ item.title }}</td>
              <td>
                {{ item.subtitle }}
                <br v-if="item.extra" /><small v-if="item.extra">{{ item.extra }}</small>
              </td>
              <td v-if="showJobStatsCol" class="num">
                <template v-if="item.kind === 'job'">
                  已通过 {{ item.meta?.published_approved_count ?? '—' }} / 共 {{ item.meta?.company_total_jobs ?? '—' }}
                </template>
                <template v-else>—</template>
              </td>
              <td>{{ item.kind === 'job' || item.kind === 'listing' ? categoryLabel(item) : item.category || '—' }}</td>
              <td>{{ item.kind === 'job' || item.kind === 'listing' ? subLabel(item) : '—' }}</td>
              <td>
                <template v-if="tab === 'reviewed'">
                  {{ auditStatusLabel(item) }}
                  <br v-if="item.feedback" /><small v-if="item.feedback">原因：{{ item.feedback }}</small>
                </template>
                <template v-else>{{ formatTime(item.create_time) }}</template>
              </td>
              <td v-if="tab === 'reviewed'">{{ formatTime(item.review_time) }}</td>
              <td class="ops">
                <template v-if="tab === 'pending'">
                  <button type="button" class="btn btn-primary btn-sm" @click="approve(item)">
                    {{ item.kind === 'customer_message' ? '标记已处理' : '通过' }}
                  </button>
                  <button type="button" class="btn btn-accent btn-sm" @click="reject(item)">
                    {{ item.kind === 'customer_message' ? '删除' : '拒绝' }}
                  </button>
                </template>
                <RouterLink v-if="viewLink(item)" :to="viewLink(item)" target="_blank">查看</RouterLink>
                <button
                  v-if="item.kind === 'job' || item.kind === 'listing' || item.kind === 'customer_message'"
                  type="button"
                  class="link-danger"
                  @click="removeReviewItem(item)"
                >
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
}
.tab {
  padding: 0.45rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
  cursor: pointer;
  font-size: 0.9rem;
}
.tab.on {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
  color: var(--color-brand);
  font-weight: 600;
}
.kind-badge {
  display: inline-block;
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  font-size: 0.75rem;
  background: var(--color-surface-2);
  white-space: nowrap;
}
.title-cell {
  max-width: 240px;
  word-break: break-word;
}
.num {
  font-size: 0.85rem;
  white-space: nowrap;
}
.ops {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
}
.btn-sm + .btn-sm {
  margin-left: 0;
}
table.simple small {
  color: var(--color-text-tertiary);
  font-size: 0.78rem;
}
.table-wrap {
  overflow-x: auto;
}
.empty {
  padding: 1.5rem;
  text-align: center;
  color: var(--color-text-tertiary);
}
.toolbar-inline {
  margin-bottom: 1rem;
}
</style>
