<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchFavorites, removeFavorite } from '@/api/portalApi'

const list = ref([])
const err = ref('')

onMounted(load)

async function load() {
  try {
    list.value = await fetchFavorites()
  } catch (e) {
    err.value = e.message
  }
}

async function remove(id) {
  await removeFavorite(id)
  await load()
}
</script>

<template>
  <div class="page user-page">
    <h1>我的收藏</h1>
    <p v-if="err" class="err">{{ err }}</p>
    <p v-else-if="!list.length" class="card empty">暂无收藏</p>
    <ul v-else class="fav-list">
      <li v-for="f in list" :key="f.favorite_id" class="card">
        <RouterLink
          v-if="f.target_type === 'job'"
          :to="{ name: 'job-detail', params: { jobId: f.data.job_id } }"
        >{{ f.data.job_name }}</RouterLink>
        <RouterLink
          v-else
          :to="{ name: 'listing-detail', params: { listingId: f.data.listing_id } }"
        >{{ f.data.title }}</RouterLink>
        <button type="button" class="link-danger" @click="remove(f.favorite_id)">取消</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.user-page { max-width: 640px; }
.fav-list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.fav-list li { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; }
.empty { text-align: center; padding: 2rem; }
</style>
