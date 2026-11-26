<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { publishJobSeeker } from '@/api/portalApi'
import { redirectIfNotPersonalLoggedIn } from '@/utils/portalAuth'

const router = useRouter()
const route = useRoute()
const form = ref({
  job_name: '',
  salary: '面议',
  hire_count: 1,
  job_address: '',
  job_detail: '',
  custom_tags: '',
})
const err = ref('')
const busy = ref(false)

async function submit() {
  if (redirectIfNotPersonalLoggedIn(router, route.fullPath)) return
  err.value = ''
  busy.value = true
  try {
    const tags = form.value.custom_tags
      ? form.value.custom_tags.split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
      : []
    await publishJobSeeker({ ...form.value, custom_tags: tags, sub_category: 'personal_job' })
    router.push({ name: 'user-posts' })
  } catch (e) {
    err.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <h1>发布求职信息</h1>
    <p class="page-lead">填写期望岗位与联系方式，审核通过后将展示【求职】标识。</p>
    <form class="card" @submit.prevent="submit">
      <div class="field">
        <label>期望岗位（必填）</label>
        <input v-model="form.job_name" maxlength="50" required />
      </div>
      <div class="field">
        <label>期望薪资（如 8k 或 8k-12k）</label>
        <input v-model="form.salary" required />
      </div>
      <div class="field">
        <label>期望工作地点</label>
        <input v-model="form.job_address" maxlength="30" />
      </div>
      <div class="field">
        <label>个人简介/技能（最多100字）</label>
        <textarea v-model="form.job_detail" maxlength="100" rows="4" />
      </div>
      <div class="field">
        <label>自定义标签（选填，最多2个）</label>
        <input v-model="form.custom_tags" placeholder="如：有经验,可出差" />
      </div>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy">提交审核</button>
    </form>
  </div>
</template>
