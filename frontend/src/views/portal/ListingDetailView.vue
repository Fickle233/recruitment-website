<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchListingDetail } from '@/api/portalApi'
import TagList from '@/components/TagList.vue'
import { formatPhoneDisplay } from '@/utils/formatters'

const route = useRoute()
const listing = ref(null)
const loading = ref(true)
const err = ref('')

async function load() {
  loading.value = true
  err.value = ''
  try {
    listing.value = await fetchListingDetail(route.params.listingId)
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(() => route.params.listingId, load)
</script>

<template>
  <div class="page">
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <article v-else-if="listing" class="card detail">
      <h1>{{ listing.title }}</h1>
      <p v-if="listing.price" class="price">{{ listing.price }}</p>
      <TagList :tags="listing.display_tags" />
      <div class="contact">
        <span v-if="listing.contact_name">{{ listing.contact_name }} · </span>
        <a :href="'tel:' + listing.contact_phone">{{ formatPhoneDisplay(listing.contact_phone) }}</a>
      </div>
      <p v-if="listing.address" class="addr">📍 {{ listing.address }}</p>
      <section v-if="listing.content" class="body">
        <h3>详情</h3>
        <div class="pre">{{ listing.content }}</div>
      </section>
    </article>
  </div>
</template>

<style scoped>
.detail {
  padding: 1.5rem;
}
.price {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-accent-orange);
  margin: 0.5rem 0;
}
.contact {
  margin-top: 0.75rem;
  font-size: 0.95rem;
}
.addr {
  color: var(--color-text-secondary);
  font-size: 0.9rem;
}
.body {
  margin-top: 1.25rem;
  border-top: 1px solid var(--color-border);
  padding-top: 1rem;
}
.pre {
  white-space: pre-wrap;
  line-height: 1.65;
  color: var(--color-text-secondary);
}
</style>
