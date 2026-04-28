<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createJob, fetchMyJob, updateJob } from '@/api/companyApi'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => route.name === 'company-job-edit')
const jobId = computed(() => route.params.jobId)

const form = ref({
  job_name: '',
  salary: '',
  hire_count: 1,
  job_address: '',
  job_status: 1,
  job_detail: '',
})
const err = ref('')
const loading = ref(isEdit.value)
const busy = ref(false)

function onHireInput(e) {
  const d = String(e.target.value ?? '')
    .replace(/\D/g, '')
    .slice(0, 5)
  if (d === '') {
    form.value.hire_count = ''
    return
  }
  form.value.hire_count = parseInt(d, 10)
}

onMounted(async () => {
  if (!isEdit.value) {
    loading.value = false
    return
  }
  try {
    const j = await fetchMyJob(jobId.value)
    form.value = {
      job_name: j.job_name,
      salary: j.salary || '',
      hire_count: j.hire_count,
      job_address: j.job_address || '',
      job_status: j.job_status,
      job_detail: j.job_detail || '',
    }
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
})

async function submit() {
  err.value = ''
  busy.value = true
  try {
    const payload = {
      ...form.value,
      hire_count:
        form.value.hire_count === '' || form.value.hire_count == null
          ? ''
          : Number(form.value.hire_count),
    }
    if (isEdit.value) {
      await updateJob(jobId.value, payload)
    } else {
      await createJob(payload)
    }
    router.push({ name: 'company-jobs' })
  } catch (e) {
    err.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <h1>{{ isEdit ? '编辑岗位' : '发布岗位' }}</h1>
    <p class="page-lead">
      {{ isEdit ? '保存后将重新进入审核队列。' : '提交后由管理员审核，通过后将展示在招聘首页。' }}
      请按规范填写：薪资为「数字+k」或区间如 10k-15k；名额为数字；工作地点不超过 30 字；详情不超过 100 字。
    </p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <form v-else class="card" @submit.prevent="submit">
      <div class="field">
        <label>岗位名称（最多 50 字）</label>
        <input v-model="form.job_name" maxlength="50" required />
      </div>
      <div class="field">
        <label>薪资（如 10k 或 10k-15k，不区分大小写）</label>
        <input v-model="form.salary" maxlength="20" placeholder="10k" required />
      </div>
      <div class="field">
        <label>招聘名额（正整数数字）</label>
        <input
          :value="form.hire_count"
          inputmode="numeric"
          maxlength="5"
          required
          @input="onHireInput"
        />
      </div>
      <div class="field">
        <label>工作地点（最多 30 字）</label>
        <input v-model="form.job_address" maxlength="30" />
      </div>
      <div class="field">
        <label>招聘状态</label>
        <select v-model.number="form.job_status">
          <option :value="1">招聘中</option>
          <option :value="2">招聘结束</option>
        </select>
      </div>
      <div class="field">
        <label>岗位详情（最多 100 字）</label>
        <textarea v-model="form.job_detail" maxlength="100" rows="4" />
        <p class="char-hint">{{ (form.job_detail || '').length }} / 100</p>
      </div>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy">
        {{ busy ? '提交中…' : isEdit ? '保存并重新送审' : '提交审核' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.char-hint {
  margin: 0.25rem 0 0;
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
}
</style>
