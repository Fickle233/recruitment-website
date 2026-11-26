<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { fetchHomeJobs } from '@/api/publicApi'
import { fetchRecruitmentFilters } from '@/api/portalApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'
import TagList from '@/components/TagList.vue'
import { formatPhoneDisplay, formatJobDate } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(true)
const err = ref('')

const searchQ = computed(() => String(route.query.q || '').trim())
const listingTypeFilter = ref('')
const subFilter = ref('')
const eduFilter = ref('')
const filterGroups = ref({})
const listingTypes = ref([])

const totalPages = computed(() => {
  const t = Number(total.value) || 0
  const ps = Number(pageSize.value) || 10
  return Math.max(1, Math.ceil(t / ps))
})

const showPager = computed(() => {
  const t = Number(total.value) || 0
  const ps = Number(pageSize.value) || 10
  return t > ps
})

async function load() {
  if (route.path !== '/recruitment') return
  loading.value = true
  err.value = ''
  try {
    const q = searchQ.value
    const p = Math.max(1, parseInt(String(route.query.page || '1'), 10) || 1)
    const res = await fetchHomeJobs({
      page: p,
      pageSize: 10,
      q,
      ...(listingTypeFilter.value ? { listing_type: listingTypeFilter.value } : {}),
      ...(subFilter.value ? { sub: subFilter.value } : {}),
      ...(eduFilter.value ? { edu: eduFilter.value } : {}),
    })
    list.value = res.list
    total.value = res.total
    page.value = res.page
    pageSize.value = res.pageSize
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

watch(
  () => route.fullPath,
  () => {
    listingTypeFilter.value = route.query.listing_type || ''
    subFilter.value = route.query.sub || ''
    eduFilter.value = route.query.edu || ''
    load()
  },
  { immediate: true }
)

onMounted(async () => {
  try {
    const data = await fetchRecruitmentFilters()
    filterGroups.value = data.groups || {}
    listingTypes.value = data.listing_types || []
  } catch {
    /* ignore */
  }
})

function setListingType(v) {
  router.push({
    path: '/recruitment',
    query: { ...route.query, listing_type: listingTypeFilter.value === String(v) ? undefined : String(v), page: '1' },
  })
}

function setSub(slug) {
  router.push({
    path: '/recruitment',
    query: { ...route.query, sub: subFilter.value === slug ? undefined : slug, page: '1' },
  })
}

function setEdu() {
  router.push({
    path: '/recruitment',
    query: { ...route.query, edu: eduFilter.value ? undefined : 'training', page: '1' },
  })
}

function goPage(p) {
  const tp = totalPages.value
  if (p < 1 || p > tp) return
  const q = searchQ.value
  router.push({
    path: '/recruitment',
    query: {
      ...(q ? { q } : {}),
      page: String(p),
    },
  })
}
</script>

<template>
  <div class="page home-page">
    <h1>招聘求职</h1>
    <p class="page-lead">
      职场服务与教育培训，按<strong>发布时间倒序</strong>展示；每页 {{ pageSize }} 条，共 {{ total }} 条。
    </p>

    <div class="filter-bar">
      <button
        v-for="lt in listingTypes"
        :key="lt.value"
        type="button"
        class="filter-chip"
        :class="{ active: listingTypeFilter === String(lt.value) }"
        @click="setListingType(lt.value)"
      >
        {{ lt.label }}
      </button>
      <button type="button" class="filter-chip" :class="{ active: eduFilter === 'training' }" @click="setEdu">
        教育培训
      </button>
    </div>
    <div v-for="(items, group) in filterGroups" :key="group" class="filter-group">
      <span class="filter-label">{{ group }}</span>
      <button
        v-for="s in items"
        :key="s.slug"
        type="button"
        class="filter-chip filter-chip-sm"
        :class="{ active: subFilter === s.slug }"
        @click="setSub(s.slug)"
      >
        {{ s.label }}
      </button>
    </div>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <template v-else>
      <div v-if="!list.length" class="card empty-card">
        <template v-if="searchQ">未找到搜索岗位</template>
        <template v-else>暂无岗位，请稍后再来。</template>
      </div>
      <template v-else>
        <div class="result-bar">
          <span class="result-chip">结果 {{ total }} 条</span>
          <span class="result-chip result-chip-muted">按发布时间倒序</span>
        </div>
        <transition-group name="fade-up" tag="ul" class="grid">
          <li v-for="j in list" :key="j.job_id" class="card job-card job-card--lift">
            <div class="row">
              <div class="title-line">
                <ListingTypeBadge :type="j.listing_type || 1" />
                <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }" class="title">{{
                  j.job_name
                }}</RouterLink>
                <span class="date-pill">发布 {{ formatJobDate(j.create_time) }}</span>
              </div>
              <JobStatusBadge :status="j.job_status" />
            </div>
            <div class="meta">
              <span>工资：{{ j.salary || '面议' }}</span>
              <span>名额 {{ j.hire_count }}</span>
            </div>
            <div class="meta muted">
              工作地点：{{ j.display_address || j.job_address || '—' }}
            </div>
            <div class="meta">
              <RouterLink v-if="j.company_id" :to="{ name: 'company-public', params: { companyId: j.company_id } }">{{
                j.company_name
              }}</RouterLink>
              <span v-else>{{ j.poster_name || '求职者' }}</span>
              <span v-if="j.contact_phone || j.poster_phone">电话 {{ formatPhoneDisplay(j.contact_phone || j.poster_phone) }}</span>
            </div>
            <TagList v-if="j.tags?.length" :tags="j.tags" />
          </li>
        </transition-group>
        <nav v-if="showPager" class="pager" aria-label="分页">
          <button type="button" class="btn btn-ghost pager-btn" :disabled="page <= 1" @click="goPage(page - 1)">
            上一页
          </button>
          <span class="pager-info">第 {{ page }} / {{ totalPages }} 页</span>
          <button
            type="button"
            class="btn btn-ghost pager-btn"
            :disabled="page >= totalPages"
            @click="goPage(page + 1)"
          >
            下一页
          </button>
        </nav>
      </template>
    </template>
  </div>
</template>

<style scoped>
.home-page {
  padding-bottom: 2rem;
}
.filter-bar,
.filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.65rem;
}
.filter-label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  margin-right: 0.25rem;
}
.filter-chip {
  padding: 0.28rem 0.65rem;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.filter-chip-sm {
  font-size: 0.75rem;
  padding: 0.2rem 0.5rem;
}
.filter-chip.active {
  background: var(--color-brand-soft);
  border-color: var(--color-brand);
  color: var(--color-brand);
}
.empty-card {
  text-align: center;
  padding: 2rem 1.25rem;
  font-size: 1.02rem;
  color: var(--color-text-secondary);
}
.grid {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.result-bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.75rem;
}
.result-chip {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.16rem 0.56rem;
  border-radius: 999px;
  color: var(--color-brand);
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(30, 73, 118, 0.2);
}
.result-chip-muted {
  color: var(--color-text-secondary);
}
.job-card--lift {
  transition:
    transform 0.25s var(--ease-out),
    box-shadow 0.25s var(--ease-out);
}
.job-card--lift:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
.job-card .row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}
.title-line {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
}
.title {
  font-weight: 600;
  font-size: 1.06rem;
  color: var(--color-navy-900);
}
.date-pill {
  display: inline-block;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-brand);
  background: linear-gradient(135deg, var(--color-brand-soft), #fff);
  border: 1px solid var(--color-brand-muted);
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
}
.meta {
  margin-top: 0.4rem;
  font-size: 0.9rem;
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  color: var(--color-text-secondary);
}
.muted {
  color: var(--color-text-tertiary);
  font-size: 0.88rem;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 1rem 1.25rem;
  margin-top: 1.75rem;
  padding: 1.15rem 1rem;
  background: rgba(255, 255, 255, 0.65);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
.pager-btn {
  min-width: 5.5rem;
}
.pager-info {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--color-navy-800);
  font-variant-numeric: tabular-nums;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition: all 0.25s var(--ease-out);
}
.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
