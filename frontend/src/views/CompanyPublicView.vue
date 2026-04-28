<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { fetchCompanyPublic } from '@/api/publicApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import { resolveMediaUrl } from '@/utils/media'
import { formatPhoneDisplay } from '@/utils/formatters'

const route = useRoute()
const company = ref(null)
const loading = ref(true)
const err = ref('')

const companyId = computed(() => route.params.companyId)

async function load() {
  loading.value = true
  err.value = ''
  company.value = null
  try {
    company.value = await fetchCompanyPublic(companyId.value)
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(companyId, load)
</script>

<template>
  <div class="page">
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <template v-else-if="company">
      <div class="card hero">
        <h1>{{ company.company_name }}</h1>
        <p class="hero-meta">
          电话 {{ formatPhoneDisplay(company.contact_phone) }} · {{ company.address || '地址未填' }}
        </p>
        <p v-if="company.intro" class="intro">{{ company.intro }}</p>
        <p class="auth">
          <span v-if="company.is_auth === 1" class="ok">已认证企业</span>
          <span v-else class="no">未认证</span>
        </p>
      </div>
      <h2 class="section-title">在招岗位</h2>
      <p class="page-lead section-lead">以下为该企业已通过审核并对外展示的职位。</p>
      <ul v-if="!company.jobs?.length" class="card">暂无已通过审核的岗位。</ul>
      <ul v-else class="list">
        <li v-for="j in company.jobs" :key="j.job_id" class="card">
          <div class="row">
            <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }" class="t">{{
              j.job_name
            }}</RouterLink>
            <JobStatusBadge :status="j.job_status" />
          </div>
          <p class="m">工资：{{ j.salary || '面议' }} · {{ j.hire_count }} 人 · 工作地点：{{ j.job_address || '—' }}</p>
          <p v-if="j.job_detail" class="snippet">{{ j.job_detail.slice(0, 120) }}{{ j.job_detail.length > 120 ? '…' : '' }}</p>
          <div v-if="j.images?.length" class="thumbs">
            <img v-for="im in j.images" :key="im.image_id" :src="resolveMediaUrl(im.image_url)" alt="" />
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.hero {
  background: linear-gradient(135deg, var(--color-surface) 0%, var(--color-brand-soft) 100%);
  border-color: var(--color-brand-muted);
}
.hero h1 {
  margin-bottom: 0.35rem;
}
.hero-meta {
  color: var(--color-text-secondary);
  margin: 0.25rem 0 0;
}
.intro {
  white-space: pre-wrap;
  color: var(--color-text-secondary);
  margin-top: 0.75rem;
  line-height: 1.65;
}
.auth {
  margin-top: 1rem;
}
.ok {
  color: var(--color-accent-green);
  font-weight: 600;
}
.no {
  color: var(--color-text-tertiary);
  font-weight: 500;
}
.section-title {
  margin-top: 1.75rem;
}
.section-lead {
  margin-top: 0.35rem;
  margin-bottom: 1rem;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}
.t {
  font-weight: 600;
}
.m {
  margin: 0.35rem 0 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary);
}
.snippet {
  font-size: 0.88rem;
  color: var(--color-text-secondary);
  margin: 0.5rem 0 0;
  line-height: 1.55;
}
.thumbs {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
  flex-wrap: wrap;
}
.thumbs img {
  width: 72px;
  height: 54px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-xs);
}
</style>
