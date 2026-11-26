<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { personalLogin } from '@/api/auth'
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
    await personalLogin(username.value, password.value)
    const redirect = route.query.redirect || '/user/center'
    router.push(typeof redirect === 'string' ? redirect : '/user/center')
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
      <h1>个人登录</h1>
      <p class="page-lead sign-lead">登录后可发布信息、联系客服留言与管理个人资料。</p>

      <p v-if="isPortalGate" class="portal-banner">
        发布信息需先登录，请选择下方对应账号类型。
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
        <RouterLink to="/register">没有账号？去注册</RouterLink>
        <span class="sep">·</span>
        <RouterLink to="/">返回首页</RouterLink>
      </p>

      <LoginTypeSwitch active="personal" />
    </div>
  </div>
</template>

<style scoped>
.sign-lead {
  margin-bottom: 1rem;
  font-size: 0.9rem;
}
.hint {
  margin-top: 1rem;
  font-size: 0.88rem;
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
