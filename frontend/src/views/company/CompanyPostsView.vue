<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchMyJobs, deleteJob } from '@/api/companyApi'
import { fetchMyListings } from '@/api/portalApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'

const jobs = ref([])
const listings = ref([])
const err = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  err.value = ''
  try {
    const [jobList, listingList] = await Promise.all([fetchMyJobs(), fetchMyListings()])
    jobs.value = jobList
    listings.value = listingList
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function removeJob(id) {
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
        <h1>我的发布</h1>
        <p class="page-lead head-lead">
          统一管理企业发布的招聘岗位与门户信息，审核通过后将展示在对应栏目。
        </p>
      </div>
      <div class="head-actions">
        <RouterLink class="btn btn-primary" :to="{ name: 'company-job-new' }">发布新岗位</RouterLink>
        <RouterLink class="btn btn-ghost" to="/publish">发布门户信息</RouterLink>
      </div>
    </div>

    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>

    <template v-else>
      <section class="block">
        <h2 class="block-title">招聘岗位</h2>
        <p v-if="!jobs.length" class="card empty">暂无岗位，请先确保已通过企业认证后再发布。</p>
        <div v-else class="table-wrap">
          <table class="simple">
            <thead>
              <tr>
                <th>岗位</th>
                <th>大类</th>
                <th>细分</th>
                <th>类型</th>
                <th>剩余展示时间</th>
                <th>招聘状态</th>
                <th>审核</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="j in jobs" :key="j.job_id">
                <td>{{ j.job_name }}</td>
                <td>{{ j.publish_category_label || '—' }}</td>
                <td>{{ j.sub_category_label || '—' }}</td>
                <td><ListingTypeBadge :type="j.listing_type || 1" /></td>
                <td>{{ j.remaining_display_text || '0天' }}</td>
                <td><JobStatusBadge :status="j.job_status" /></td>
                <td><AuditStatusBadge :status="j.audit_status" /></td>
                <td class="ops">
                  <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }">公开页</RouterLink>
                  <RouterLink :to="{ name: 'company-job-edit', params: { jobId: j.job_id } }">编辑</RouterLink>
                  <RouterLink :to="{ name: 'company-job-manage', params: { jobId: j.job_id } }">图片</RouterLink>
                  <button type="button" class="link-danger" @click="removeJob(j.job_id)">删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="block">
        <h2 class="block-title">门户信息</h2>
        <p v-if="!listings.length" class="card empty">暂无门户信息发布</p>
        <div v-else class="table-wrap">
          <table class="simple">
            <thead>
              <tr>
                <th>标题</th>
                <th>大类</th>
                <th>细分</th>
                <th>审核</th>
                <th>发布时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in listings" :key="item.listing_id">
                <td>
                  <RouterLink :to="{ name: 'listing-detail', params: { listingId: item.listing_id } }">
                    {{ item.title }}
                  </RouterLink>
                </td>
                <td>{{ item.publish_category_label || '—' }}</td>
                <td>{{ item.sub_category_label || '—' }}</td>
                <td><AuditStatusBadge :status="item.audit_status" /></td>
                <td>{{ String(item.create_time).slice(0, 10) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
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
  max-width: 48ch;
}
.head-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.block {
  margin-bottom: 2rem;
}
.block-title {
  font-size: 1.05rem;
  margin: 0 0 0.75rem;
  color: var(--color-navy-900);
}
.empty {
  text-align: center;
  padding: 1.5rem;
  color: var(--color-text-tertiary);
}
.ops {
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
  align-items: center;
}
.table-wrap {
  overflow-x: auto;
}
</style>
