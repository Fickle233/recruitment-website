<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { companyLogin } from '@/api/auth'
import LoginTypeSwitch from '@/components/LoginTypeSwitch.vue'

const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')
const err = ref('')
const loading = ref(false)

const isPortalGate = computed(() => route.query.portal === '1')

async function submit() {
  err.value = ''
  loading.value = true
  try {
    await companyLogin(username.value, password.value)
    const redirect = route.query.redirect || '/company/profile'
    router.push(typeof redirect === 'string' ? redirect : '/company/profile')
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="sign-shell">
    <div class="card sign-card">
      <h1>企业登录</h1>
      <p class="page-lead sign-lead">使用企业账号进入工作台，管理资料、岗位与信息发布。</p>

      <p v-if="isPortalGate" class="portal-banner">
        您正在登录以发布信息，请使用企业注册时的用户名和密码。
      </p>

      <form @submit.prevent="submit">
        <div class="field">
          <label>用户名</label>
          <input v-model="username" required autocomplete="username" />
        </div>
        <div class="field">
          <label>密码</label>
          <input v-model="password" type="password" required autocomplete="current-password" />
        </div>
        <p v-if="err" class="err">{{ err }}</p>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '登录中…' : '登录' }}
        </button>
      </form>

      <p class="hint">
        <RouterLink to="/company/register">没有账号？去注册</RouterLink>
        <span class="sep">·</span>
        <RouterLink to="/">返回首页</RouterLink>
      </p>

      <LoginTypeSwitch active="company" />
    </div>
  </div>
</template>

<style scoped>
.sign-lead {
  margin-top: 0;
  margin-bottom: 1.25rem;
  font-size: 0.9rem;
}
.hint {
  margin-top: 1.15rem;
  font-size: 0.9rem;
  color: var(--color-text-secondary);
  text-align: center;
}
.sep {
  margin: 0 0.5rem;
  opacity: 0.5;
}
.portal-banner {
  margin-bottom: 1rem;
  padding: 0.65rem 0.75rem;
  background: var(--color-brand-soft);
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
  color: var(--color-text-secondary);
  line-height: 1.5;
}
</style>
