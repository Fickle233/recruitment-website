<script setup>
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { registerCompany } from '@/api/auth'
import { setPortalSession } from '@/api/http'
import { sanitizePhoneInput } from '@/utils/formatters'

const router = useRouter()
const form = ref({
  username: '',
  password: '',
  company_name: '',
  contact_phone: '',
  address: '',
  intro: '',
})
const err = ref('')
const loading = ref(false)

function onPhoneInput(e) {
  form.value.contact_phone = sanitizePhoneInput(e.target.value)
}

async function submit() {
  err.value = ''
  loading.value = true
  try {
    const payload = {
      ...form.value,
      contact_phone: sanitizePhoneInput(form.value.contact_phone),
    }
    const { data } = await registerCompany(payload)
    setPortalSession('company', data.token)
    if (data.company) {
      localStorage.setItem(
        'company_user',
        JSON.stringify({
          username: data.user?.username,
          company_name: data.company.company_name,
        })
      )
    }
    window.dispatchEvent(new Event('portal-auth-change'))
    router.push({ name: 'company-profile' })
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="sign-shell">
    <div class="card sign-card sign-card--wide">
      <h1>企业注册</h1>
      <p class="page-lead sign-lead">创建企业账号后即可维护企业信息与岗位（发布前需完成认证）。</p>
      <form @submit.prevent="submit">
        <div class="field">
          <label>登录用户名</label>
          <input v-model="form.username" required autocomplete="username" />
        </div>
        <div class="field">
          <label>登录密码</label>
          <input v-model="form.password" type="password" required autocomplete="new-password" />
        </div>
        <div class="field">
          <label>企业名称（最多 20 字）</label>
          <input v-model="form.company_name" maxlength="20" required />
        </div>
        <div class="field">
          <label>联系电话（11 位数字，可显示为 133 3333 3333）</label>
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
          <label>办公地址（选填）</label>
          <input v-model="form.address" />
        </div>
        <div class="field">
          <label>企业简介（选填）</label>
          <textarea v-model="form.intro" />
        </div>
        <p v-if="err" class="err">{{ err }}</p>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="loading">
            {{ loading ? '提交中…' : '注册并登录' }}
          </button>
        </div>
      </form>
      <p class="hint">
        <RouterLink to="/company/login">已有账号？去登录</RouterLink>
        <span class="sep">·</span>
        <RouterLink to="/">返回招聘首页</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.sign-lead {
  margin-top: 0;
  margin-bottom: 1.15rem;
  font-size: 0.9rem;
}
.hint {
  margin-top: 1.1rem;
  font-size: 0.9rem;
  color: var(--color-text-secondary);
}
.sep {
  margin: 0 0.5rem;
  opacity: 0.5;
}
</style>
