<script setup>
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { registerPersonal } from '@/api/auth'
import { sanitizePhoneInput } from '@/utils/formatters'

const router = useRouter()
const regType = ref('personal')
const form = ref({ username: '', password: '', nickname: '', contact_phone: '' })
const err = ref('')
const loading = ref(false)

function onPhoneInput(e) {
  form.value.contact_phone = sanitizePhoneInput(e.target.value)
}

async function submit() {
  if (regType.value === 'merchant') {
    router.push('/company/register')
    return
  }
  err.value = ''
  loading.value = true
  try {
    await registerPersonal({
      ...form.value,
      contact_phone: sanitizePhoneInput(form.value.contact_phone),
    })
    window.dispatchEvent(new Event('portal-auth-change'))
    router.push('/user/center')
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
      <h1>账号注册</h1>
      <div class="type-tabs">
        <button type="button" :class="{ active: regType === 'personal' }" @click="regType = 'personal'">个人注册</button>
        <button type="button" :class="{ active: regType === 'merchant' }" @click="regType = 'merchant'">商家注册</button>
      </div>
      <template v-if="regType === 'personal'">
        <form @submit.prevent="submit">
          <div class="field">
            <label>用户名</label>
            <input v-model="form.username" required />
          </div>
          <div class="field">
            <label>密码</label>
            <input v-model="form.password" type="password" required />
          </div>
          <div class="field">
            <label>昵称</label>
            <input v-model="form.nickname" maxlength="50" />
          </div>
          <div class="field">
            <label>联系电话（11位）</label>
            <input :value="form.contact_phone" inputmode="numeric" maxlength="11" required @input="onPhoneInput" />
          </div>
          <p v-if="err" class="err">{{ err }}</p>
          <button type="submit" class="btn btn-primary" :disabled="loading">注册并登录</button>
        </form>
      </template>
      <template v-else>
        <p class="merchant-hint">商家注册将创建企业账号，可发布招聘与管理企业资料。</p>
        <RouterLink to="/company/register" class="btn btn-primary">前往企业注册</RouterLink>
      </template>
      <p class="hint">
        <RouterLink to="/login">已有账号？去登录</RouterLink>
        ·
        <RouterLink to="/">返回首页</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.type-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}
.type-tabs button {
  flex: 1;
  padding: 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  font-weight: 600;
  cursor: pointer;
}
.type-tabs button.active {
  background: var(--color-brand-soft);
  border-color: var(--color-brand);
  color: var(--color-brand);
}
.merchant-hint {
  color: var(--color-text-secondary);
  margin-bottom: 1rem;
}
.hint { margin-top: 1rem; font-size: 0.88rem; }
</style>
