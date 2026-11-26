<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { fetchListings, fetchSubCategories } from '@/api/portalApi'
import TagList from '@/components/TagList.vue'

const props = defineProps({
  nav: { type: String, required: true },
  title: { type: String, required: true },
  publish: { type: String, default: '' },
})

const route = useRoute()
const router = useRouter()
const list = ref([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const err = ref('')
const subFilter = ref('')
const subs = ref([])

async function loadSubs() {
  try {
    subs.value = await fetchSubCategories({ nav: props.nav })
  } catch {
    subs.value = []
  }
}

async function load() {
  if (props.nav === 'recruitment') return
  loading.value = true
  err.value = ''
  try {
    const p = Math.max(1, parseInt(String(route.query.page || '1'), 10) || 1)
    const res = await fetchListings({
      page: p,
      pageSize: 10,
      nav: props.nav,
      ...(props.publish ? { publish: props.publish } : {}),
      ...(subFilter.value ? { sub: subFilter.value } : {}),
      ...(route.query.q ? { q: route.query.q } : {}),
    })
    list.value = res.list
    total.value = res.total
    page.value = res.page
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

watch(
  () => props.nav,
  async () => {
    subFilter.value = route.query.sub ? String(route.query.sub) : ''
    await loadSubs()
  },
  { immediate: true }
)

watch(
  () => route.query.sub,
  (v) => {
    subFilter.value = v ? String(v) : ''
  },
  { immediate: true }
)

watch(() => route.fullPath, load, { immediate: true })

watch(subFilter, (val, oldVal) => {
  if (val === (route.query.sub ? String(route.query.sub) : '')) return
  router.push({ query: { ...route.query, page: '1', sub: val || undefined } })
})

function setSub(slug) {
  subFilter.value = subFilter.value === slug ? '' : slug
}
</script>

<template>
  <div class="section-page page">
    <h1>{{ title }}</h1>
    <p class="page-lead">承德本地{{ title }}信息，按发布时间展示已通过审核的内容。</p>

    <div v-if="subs.length" class="filter-bar">
      <button
        v-for="s in subs"
        :key="`${nav}-${s.slug}`"
        type="button"
        class="filter-chip"
        :class="{ active: subFilter === s.slug }"
        @click="setSub(s.slug)"
      >
        {{ s.label }}
      </button>
    </div>

    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <div v-else-if="!list.length" class="card empty">暂无相关信息</div>
    <ul v-else class="listing-grid">
      <li v-for="item in list" :key="item.listing_id" class="card listing-card">
        <RouterLink :to="{ name: 'listing-detail', params: { listingId: item.listing_id } }" class="title">
          {{ item.title }}
        </RouterLink>
        <p v-if="item.summary" class="summary">{{ item.summary }}</p>
        <div class="meta">
          <span v-if="item.price">{{ item.price }}</span>
          <span>{{ item.address || '承德' }}</span>
        </div>
        <TagList :tags="item.display_tags" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 1rem;
}
.filter-chip {
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: #fff;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.filter-chip.active {
  background: var(--color-brand-soft);
  border-color: var(--color-brand);
  color: var(--color-brand);
}
.listing-grid {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.listing-card {
  padding: 1rem 1.15rem;
}
.title {
  font-weight: 600;
  font-size: 1.02rem;
}
.summary {
  margin: 0.4rem 0 0;
  font-size: 0.88rem;
  color: var(--color-text-secondary);
  line-height: 1.5;
}
.meta {
  margin-top: 0.4rem;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
  display: flex;
  gap: 1rem;
}
.empty {
  text-align: center;
  padding: 2rem;
  color: var(--color-text-tertiary);
}
</style>
