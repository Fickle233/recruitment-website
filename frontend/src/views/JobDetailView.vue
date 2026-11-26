<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { fetchJobDetail } from '@/api/publicApi'
import JobStatusBadge from '@/components/JobStatusBadge.vue'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'
import TagList from '@/components/TagList.vue'
import { resolveMediaUrl } from '@/utils/media'
import { formatPhoneDisplay } from '@/utils/formatters'

const route = useRoute()
const job = ref(null)
const loading = ref(true)
const err = ref('')

const jobId = computed(() => route.params.jobId)

async function load() {
  loading.value = true
  err.value = ''
  job.value = null
  try {
    job.value = await fetchJobDetail(jobId.value)
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(jobId, load)
</script>

<template>
  <div class="page">
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <article v-else-if="job" class="card detail-card">
      <header class="head">
        <div class="head-main">
          <h1>
            <ListingTypeBadge :type="job.listing_type || 1" />
            {{ job.job_name }}
          </h1>
          <p class="page-lead meta-line">
            <span class="pill">工资：{{ job.salary || '面议' }}</span>
            <span>招聘 {{ job.hire_count }} 人</span>
            <span>工作地点：{{ job.job_address || job.company_address || '待定' }}</span>
          </p>
        </div>
        <JobStatusBadge :status="job.job_status" />
      </header>
      <div class="company-strip">
        <template v-if="job.listing_type === 2">
          <span class="co-link">{{ job.display_name || job.poster_name || '求职者' }}</span>
          <span class="sep">|</span>
          <a v-if="job.display_contact || job.poster_phone" class="tel" :href="'tel:' + String(job.display_contact || job.poster_phone).replace(/\D/g, '')">{{
            formatPhoneDisplay(job.display_contact || job.poster_phone)
          }}</a>
        </template>
        <template v-else>
          <RouterLink :to="{ name: 'company-public', params: { companyId: job.company_id } }" class="co-link">{{
            job.company_name
          }}</RouterLink>
          <span class="sep">|</span>
          <a class="tel" :href="'tel:' + String(job.contact_phone).replace(/\D/g, '')">{{
            formatPhoneDisplay(job.contact_phone)
          }}</a>
        </template>
      </div>
      <TagList v-if="job.tags?.length" :tags="job.tags" />
      <section v-if="job.job_detail" class="detail">
        <h3>岗位介绍</h3>
        <div class="pre">{{ job.job_detail }}</div>
      </section>
      <section v-if="job.images?.length" class="imgs">
        <h3>配图</h3>
        <div class="g">
          <img v-for="im in job.images" :key="im.image_id" :src="resolveMediaUrl(im.image_url)" alt="" />
        </div>
      </section>
    </article>
  </div>
</template>

<style scoped>
.detail-card {
  padding-top: 1.5rem;
}
.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 1rem;
}
.head-main h1 {
  margin-bottom: 0.35rem;
}
.meta-line {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  align-items: center;
}
.pill {
  display: inline-block;
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
  background: var(--color-accent-orange-soft);
  color: var(--color-accent-orange);
  font-weight: 600;
  font-size: 0.85rem;
  border: 1px solid var(--color-accent-orange-border);
}
.company-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem 0.65rem;
  font-size: 0.95rem;
  color: var(--color-text-secondary);
  margin-bottom: 0.25rem;
}
.co-link {
  font-weight: 600;
}
.sep {
  color: var(--color-border-strong);
  user-select: none;
}
.tel {
  font-weight: 500;
  color: var(--color-brand);
}
.detail,
.imgs {
  margin-top: 1.35rem;
}
.pre {
  white-space: pre-wrap;
  color: var(--color-text-secondary);
  line-height: 1.65;
}
.g {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
}
.g img {
  max-width: 260px;
  max-height: 190px;
  object-fit: cover;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s var(--ease-out);
}
.g img:hover {
  transform: scale(1.02);
}
</style>
