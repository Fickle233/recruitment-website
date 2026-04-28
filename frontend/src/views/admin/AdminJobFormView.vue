<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminCreateJob, fetchCompanies } from '@/api/adminApi'

const router = useRouter()
const companies = ref([])
const form = ref({
  company_id: '',
  job_name: '',
  salary: '',
  hire_count: 1,
  job_address: '',
  job_status: 1,
  job_detail: '',
})
const err = ref('')
const loading = ref(false)

onMounted(async () => {
  try {
    companies.value = await fetchCompanies()
    if (companies.value.length && !form.value.company_id) {
      form.value.company_id = companies.value[0].company_id
    }
  } catch (e) {
    err.value = e.message
  }
})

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

async function submit() {
  err.value = ''
  if (form.value.hire_count === '' || form.value.hire_count == null) {
    err.value = '请填写招聘名额'
    return
  }
  loading.value = true
  try {
    const payload = {
      ...form.value,
      company_id: Number(form.value.company_id),
      hire_count: Number(form.value.hire_count),
    }
    await adminCreateJob(payload)
    router.push({ name: 'admin-jobs' })
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <h1>管理员代发岗位</h1>
    <p class="page-lead">
      代发岗位将直接通过审核并对外展示。字段规则与企业端一致：薪资如 10k / 10k-15k；名额为数字；地点≤30 字；详情≤100 字。
    </p>
    <form class="card" @submit.prevent="submit">
      <div class="field">
        <label>所属企业</label>
        <select v-model.number="form.company_id" required>
          <option v-for="c in companies" :key="c.company_id" :value="c.company_id">
            {{ c.company_name }} (ID {{ c.company_id }})
          </option>
        </select>
      </div>
      <div class="field">
        <label>岗位名称（最多 50 字）</label>
        <input v-model="form.job_name" maxlength="50" required />
      </div>
      <div class="field">
        <label>薪资（如 10k 或 10k-15k）</label>
        <input v-model="form.salary" maxlength="20" required />
      </div>
      <div class="field">
        <label>招聘名额</label>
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
      </div>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary" :disabled="loading || !companies.length">
        {{ loading ? '提交中…' : '创建' }}
      </button>
    </form>
  </div>
</template>
