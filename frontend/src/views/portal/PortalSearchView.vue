<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { fetchPortalSearch } from '@/api/portalApi'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'

const route = useRoute()
const router = useRouter()

const keyword = ref(String(route.query.q || ''))
const loading = ref(false)
const err = ref('')
const jobs = ref([])
const listings = ref([])
const jobTotal = ref(0)
const listingTotal = ref(0)
const page = ref(1)

const searchQ = computed(() => String(route.query.q || '').trim())
const hasQuery = computed(() => Boolean(searchQ.value))
const totalPages = computed(() => {
  const maxTotal = Math.max(jobTotal.value, listingTotal.value)
  return Math.max(1, Math.ceil(maxTotal / 10))
})

async function runSearch() {
  if (!searchQ.value) {
    jobs.value = []
    listings.value = []
    jobTotal.value = 0
    listingTotal.value = 0
    return
  }
  loading.value = true
  err.value = ''
  try {
    const p = Math.max(1, parseInt(String(route.query.page || '1'), 10) || 1)
    const data = await fetchPortalSearch({ q: searchQ.value, page: p, pageSize: 10 })
    jobs.value = data.jobs?.list || []
    listings.value = data.listings?.list || []
    jobTotal.value = data.jobs?.total || 0
    listingTotal.value = data.listings?.total || 0
    page.value = data.jobs?.page || p
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

function submitSearch() {
  const q = keyword.value.trim()
  if (!q) return
  router.push({ name: 'portal-search', query: { q, page: '1' } })
}

watch(
  () => route.fullPath,
  () => {
    keyword.value = String(route.query.q || '')
    runSearch()
  },
  { immediate: true }
)

onMounted(() => {
  keyword.value = String(route.query.q || '')
})
</script>

<template>
  <div class="search-page page-wide">
    <h1>搜索</h1>
    <p class="page-lead">搜索全站已发布的招聘岗位与门户信息</p>

    <form class="search-bar card" @submit.prevent="submitSearch">
      <input
        v-model="keyword"
        type="search"
        placeholder="输入关键词，如：保洁、导游、租房…"
        maxlength="50"
        autocomplete="off"
      />
      <button type="submit" class="btn btn-primary">搜索</button>
    </form>

    <p v-if="!hasQuery" class="hint card">请输入关键词开始搜索</p>
    <p v-else-if="loading" class="loading-hint">搜索中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <template v-else>
      <p class="result-summary">
        关键词「<strong>{{ searchQ }}</strong>」共找到
        {{ jobTotal + listingTotal }} 条结果
        <span v-if="jobTotal">（岗位 {{ jobTotal }}）</span>
        <span v-if="listingTotal">（信息 {{ listingTotal }}）</span>
      </p>

      <section v-if="jobs.length" class="block">
        <h2 class="block-title">招聘岗位</h2>
        <ul class="result-list">
          <li v-for="j in jobs" :key="`job-${j.job_id}`" class="card result-item">
            <RouterLink :to="{ name: 'job-detail', params: { jobId: j.job_id } }" class="result-title">
              <ListingTypeBadge :type="j.listing_type || 1" />
              {{ j.job_name }}
            </RouterLink>
            <p class="result-meta">
              {{ j.salary || '面议' }} · {{ j.company_name || j.poster_name || '个人求职' }}
            </p>
            <p class="result-tags">
              <span v-if="j.publish_category_label">大类：{{ j.publish_category_label }}</span>
              <span v-if="j.sub_category_label">细分：{{ j.sub_category_label }}</span>
            </p>
          </li>
        </ul>
      </section>

      <section v-if="listings.length" class="block">
        <h2 class="block-title">门户信息</h2>
        <ul class="result-list">
          <li v-for="l in listings" :key="`listing-${l.listing_id}`" class="card result-item">
            <RouterLink
              :to="{ name: 'listing-detail', params: { listingId: l.listing_id } }"
              class="result-title"
            >
              {{ l.title }}
            </RouterLink>
            <p v-if="l.summary" class="result-summary-text">{{ l.summary }}</p>
            <p class="result-meta">{{ l.price || '面议' }}</p>
            <p class="result-tags">
              <span v-if="l.publish_category_label || l.nav_section_label">
                大类：{{ l.publish_category_label || l.nav_section_label }}
              </span>
              <span v-if="l.sub_category_label">细分：{{ l.sub_category_label }}</span>
            </p>
          </li>
        </ul>
      </section>

      <p v-if="!jobs.length && !listings.length" class="card empty">未找到匹配内容，请换个关键词试试</p>
    </template>
  </div>
</template>

<style scoped>
.page-wide {
  max-width: 900px;
  margin: 0 auto;
  padding: 1.25rem 1rem 2.5rem;
}
.search-bar {
  display: flex;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  margin-bottom: 1.25rem;
}
.search-bar input {
  flex: 1;
  min-width: 0;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
}
.hint {
  text-align: center;
  padding: 2rem;
  color: var(--color-text-tertiary);
}
.result-summary {
  margin: 0 0 1.25rem;
  font-size: 0.92rem;
  color: var(--color-text-secondary);
}
.block {
  margin-bottom: 1.75rem;
}
.block-title {
  font-size: 1.05rem;
  margin: 0 0 0.75rem;
}
.result-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.result-item {
  padding: 0.85rem 1rem;
}
.result-title {
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}
.result-summary-text {
  margin: 0.35rem 0 0;
  font-size: 0.88rem;
  color: var(--color-text-secondary);
}
.result-meta {
  margin: 0.35rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
}
.result-tags {
  margin: 0.35rem 0 0;
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.empty {
  text-align: center;
  padding: 2rem;
  color: var(--color-text-tertiary);
}
</style>
