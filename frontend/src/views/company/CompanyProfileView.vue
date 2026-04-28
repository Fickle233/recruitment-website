<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchProfile, updateProfile, requestCertification } from '@/api/companyApi'
import { sanitizePhoneInput } from '@/utils/formatters'

const company = ref(null)
const err = ref('')
const msg = ref('')
const loading = ref(true)
const saving = ref(false)

const form = ref({
  company_name: '',
  contact_phone: '',
  address: '',
  intro: '',
})

onMounted(async () => {
  try {
    company.value = await fetchProfile()
    form.value = {
      company_name: company.value.company_name,
      contact_phone: company.value.contact_phone,
      address: company.value.address || '',
      intro: company.value.intro || '',
    }
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
})

function onPhoneInput(e) {
  form.value.contact_phone = sanitizePhoneInput(e.target.value)
}

async function save() {
  msg.value = ''
  err.value = ''
  saving.value = true
  try {
    const data = await updateProfile({
      ...form.value,
      contact_phone: sanitizePhoneInput(form.value.contact_phone),
    })
    company.value = data.company
    msg.value = '已保存'
  } catch (e) {
    err.value = e.message
  } finally {
    saving.value = false
  }
}

async function requestAuth() {
  msg.value = ''
  err.value = ''
  try {
    const data = await requestCertification()
    msg.value = data.message
  } catch (e) {
    err.value = e.message
  }
}
</script>

<template>
  <div>
    <h1>企业资料</h1>
    <p class="page-lead">维护企业信息与认证状态，便于求职者了解贵司。</p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <div v-else class="card profile-card">
      <div class="status-block">
        <span class="label">认证状态</span>
        <strong v-if="company?.is_auth === 1" class="text-success">已认证</strong>
        <strong v-else class="text-warm">未认证</strong>
        <p class="hint">未认证企业无法发布岗位，请联系管理员在后台通过认证。</p>
      </div>
      <p class="meta-id">企业主页 ID：<code>{{ company?.company_id }}</code></p>
      <p>
        <RouterLink :to="{ name: 'company-public', params: { companyId: company?.company_id } }"
          >预览企业主页</RouterLink
        >
      </p>
      <form @submit.prevent="save">
        <div class="field">
          <label>企业名称（最多 20 字）</label>
          <input v-model="form.company_name" maxlength="20" required />
        </div>
        <div class="field">
          <label>联系电话（11 位数字）</label>
          <input
            :value="form.contact_phone"
            inputmode="numeric"
            maxlength="11"
            required
            autocomplete="tel"
            @input="onPhoneInput"
          />
        </div>
        <div class="field">
          <label>办公地址</label>
          <input v-model="form.address" />
        </div>
        <div class="field">
          <label>企业简介</label>
          <textarea v-model="form.intro" />
        </div>
        <p v-if="msg" class="ok">{{ msg }}</p>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="saving">保存资料</button>
          <button
            v-if="company?.is_auth !== 1"
            type="button"
            class="btn btn-accent"
            @click="requestAuth"
          >
            提交认证申请
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.profile-card {
  border-top: 3px solid var(--color-brand);
}
.status-block {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}
.status-block .label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-tertiary);
  letter-spacing: 0.04em;
  margin-bottom: 0.35rem;
}
.hint {
  margin: 0.5rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  max-width: 48ch;
  line-height: 1.5;
}
.meta-id {
  font-size: 0.9rem;
  color: var(--color-text-secondary);
}
.meta-id code {
  font-size: 0.88rem;
  padding: 0.12rem 0.4rem;
  border-radius: 4px;
  background: var(--color-surface-2);
  border: 1px solid var(--color-border);
  color: var(--color-navy-800);
}
.ok {
  color: var(--color-accent-green);
  font-weight: 500;
}
</style>
