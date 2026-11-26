<script setup>
import { ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { adminLogin } from '@/api/auth'
import LoginTypeSwitch from '@/components/LoginTypeSwitch.vue'

const router = useRouter()
const route = useRoute()
const username = ref('admin')
const password = ref('123456')
const err = ref('')
const loading = ref(false)

async function submit() {
  err.value = ''
  loading.value = true
  try {
    await adminLogin(username.value, password.value)
    const redirect = route.query.redirect || '/admin'
    router.push(typeof redirect === 'string' ? redirect : '/admin')
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="sign-shell sign-shell--dark">
    <div class="card sign-card sign-card--admin">
      <h1>管理员登录</h1>
      <p class="page-lead sign-lead">仅限平台管理员访问审核与企业管理功能。</p>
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
          {{ loading ? '登录中…' : '进入后台' }}
        </button>
      </form>

      <p class="back-home">
        <RouterLink to="/">返回首页</RouterLink>
      </p>

      <LoginTypeSwitch active="admin" />
    </div>
  </div>
</template>

<style scoped>
.sign-shell--dark {
  background: radial-gradient(ellipse 100% 80% at 50% 0%, rgba(79, 146, 203, 0.2), transparent 55%),
    radial-gradient(ellipse 60% 40% at 100% 80%, rgba(217, 119, 6, 0.08), transparent 50%),
    linear-gradient(175deg, #f1f8ff 0%, #e3f0ff 50%, #d7eaff 100%);
  background-attachment: fixed;
}
.sign-lead {
  margin-top: 0;
  margin-bottom: 1.2rem;
  font-size: 0.9rem;
}
.back-home {
  margin-top: 1.1rem;
  text-align: center;
  font-size: 0.9rem;
}
</style>
