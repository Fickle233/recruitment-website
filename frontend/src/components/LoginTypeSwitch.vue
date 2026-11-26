<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

defineProps({
  active: {
    type: String,
    required: true,
    validator: (v) => ['personal', 'company', 'admin'].includes(v),
  },
})

const route = useRoute()

const preservedQuery = computed(() => {
  const q = {}
  if (route.query.redirect) q.redirect = route.query.redirect
  if (route.query.portal === '1') q.portal = '1'
  return q
})

const items = [
  { key: 'personal', name: 'user-login', label: '个人登录', desc: '发布信息 · 个人中心' },
  { key: 'company', name: 'company-login', label: '企业登录', desc: '岗位管理 · 企业发布' },
  { key: 'admin', name: 'admin-login', label: '管理员登录', desc: '审核 · 站点配置' },
]
</script>

<template>
  <div class="login-switch">
    <p class="login-switch-title">切换登录类型</p>
    <div class="login-switch-list">
      <template v-for="item in items" :key="item.key">
        <div v-if="active === item.key" class="login-switch-row is-active" aria-current="page">
          <span class="login-switch-label">{{ item.label }}</span>
          <span class="login-switch-desc">{{ item.desc }}</span>
        </div>
        <RouterLink
          v-else
          :to="{ name: item.name, query: preservedQuery }"
          class="login-switch-row"
        >
          <span class="login-switch-label">{{ item.label }}</span>
          <span class="login-switch-desc">{{ item.desc }}</span>
        </RouterLink>
      </template>
    </div>
  </div>
</template>

<style scoped>
.login-switch {
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-border);
}

.login-switch-title {
  margin: 0 0 0.65rem;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-tertiary);
  text-align: center;
}

.login-switch-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.login-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
  text-decoration: none;
  color: inherit;
  transition:
    border-color 0.2s,
    background 0.2s,
    box-shadow 0.2s;
}

.login-switch-row:hover {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
  text-decoration: none;
}

.login-switch-row.is-active {
  border-color: var(--color-brand);
  background: linear-gradient(90deg, var(--color-brand-soft), #fff);
  box-shadow: inset 3px 0 0 var(--color-accent-green);
  cursor: default;
}

.login-switch-label {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-navy-900);
  white-space: nowrap;
}

.login-switch-desc {
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  text-align: right;
  line-height: 1.35;
}

.login-switch-row.is-active .login-switch-desc {
  color: var(--color-brand);
  font-weight: 600;
}
</style>
