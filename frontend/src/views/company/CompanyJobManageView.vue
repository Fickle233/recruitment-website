<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { deleteJobImage, fetchMyJob, uploadJobImages } from '@/api/companyApi'
import { resolveMediaUrl } from '@/utils/media'

const route = useRoute()
const jobId = computed(() => route.params.jobId)

const job = ref(null)
const err = ref('')
const loading = ref(true)
const uploading = ref(false)
const fileInput = ref(null)

async function load() {
  loading.value = true
  err.value = ''
  try {
    job.value = await fetchMyJob(jobId.value)
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function onFiles(e) {
  const files = Array.from(e.target.files || [])
  e.target.value = ''
  if (!files.length) return
  uploading.value = true
  err.value = ''
  try {
    await uploadJobImages(jobId.value, files)
    await load()
  } catch (e) {
    err.value = e.message
  } finally {
    uploading.value = false
  }
}

async function removeImg(imageId) {
  if (!confirm('删除该图片？')) return
  try {
    await deleteJobImage(jobId.value, imageId)
    await load()
  } catch (e) {
    err.value = e.message
  }
}
</script>

<template>
  <div>
    <h1>岗位配图</h1>
    <p class="page-lead manage-lead">
      当前岗位：<strong>{{ job?.job_name }}</strong> · 每个岗位最多上传 3 张配图（jpeg / png / gif / webp）。
    </p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <div v-else class="card">
      <p>当前 {{ job?.images?.length || 0 }} / 3 张</p>
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        multiple
        hidden
        @change="onFiles"
      />
      <button
        type="button"
        class="btn btn-primary"
        :disabled="uploading || (job?.images?.length || 0) >= 3"
        @click="fileInput?.click()"
      >
        {{ uploading ? '上传中…' : '选择图片上传' }}
      </button>
      <ul class="imgs">
        <li v-for="im in job?.images || []" :key="im.image_id">
          <img :src="resolveMediaUrl(im.image_url)" alt="" />
          <button type="button" class="btn btn-danger btn-sm" @click="removeImg(im.image_id)">删除</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.manage-lead {
  margin-bottom: 1rem;
}
.manage-lead strong {
  color: var(--color-navy-900);
}
.imgs {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
.imgs li {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.imgs img {
  width: 160px;
  height: 120px;
  object-fit: cover;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-xs);
}
</style>
