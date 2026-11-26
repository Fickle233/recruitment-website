<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { fetchUserProfile } from '@/api/portalApi'
import { companyLogout, personalLogout } from '@/api/auth'
import { isCompanySession } from '@/api/http'

const router = useRouter()
const open = ref(false)
const menuRef = ref(null)
const username = ref('')
const isCompany = ref(false)

function onDocumentClick(e) {
  if (menuRef.value && !menuRef.value.contains(e.target)) {
    open.value = false
  }
}

function loadCompanyLabel() {
  try {
    const raw = localStorage.getItem('company_user')
    if (raw) {
      const u = JSON.parse(raw)
      username.value = u.company_name || u.username || '企业用户'
    } else {
      username.value = '企业用户'
    }
  } catch {
    username.value = '企业用户'
  }
}

async function loadProfile() {
  isCompany.value = isCompanySession()
  if (isCompany.value) {
    loadCompanyLabel()
    return
  }
  try {
    const data = await fetchUserProfile()
    username.value = data.user.nickname || data.user.username
  } catch {
    username.value = '用户'
  }
}

function onAuthChange() {
  loadProfile()
}

onMounted(async () => {
  document.addEventListener('click', onDocumentClick)
  window.addEventListener('portal-auth-change', onAuthChange)
  await loadProfile()
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  window.removeEventListener('portal-auth-change', onAuthChange)
})

function logout() {
  if (isCompany.value) {
    companyLogout()
  } else {
    personalLogout()
  }
  open.value = false
  router.push('/')
}
</script>

<template>
  <div ref="menuRef" class="user-menu">
    <button type="button" class="user-trigger" @click.stop="open = !open">
      {{ username }}
      <span class="caret">▾</span>
    </button>
    <div v-if="open" class="dropdown">
      <div class="dropdown-panel">
        <template v-if="isCompany">
          <RouterLink to="/company/profile" @click="open = false">企业资料</RouterLink>
          <RouterLink to="/company/posts" @click="open = false">我的发布</RouterLink>
          <RouterLink to="/publish" @click="open = false">信息发布</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/user/center" @click="open = false">个人中心</RouterLink>
          <RouterLink to="/user/posts" @click="open = false">我的发布</RouterLink>
          <RouterLink to="/user/favorites" @click="open = false">我的收藏</RouterLink>
          <RouterLink to="/user/settings" @click="open = false">账号设置</RouterLink>
        </template>
        <button type="button" class="logout" @click="logout">退出登录</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
}
.user-trigger {
  padding: 0.42rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-brand);
  cursor: pointer;
}
.caret {
  font-size: 0.7rem;
  opacity: 0.6;
}
.dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  padding-top: 4px;
  min-width: 140px;
  z-index: 50;
}
.dropdown-panel {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  box-shadow: var(--shadow-md);
  padding: 0.35rem;
}
.dropdown-panel a,
.logout {
  display: block;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: none;
  background: none;
  text-align: left;
  font-size: 0.88rem;
  color: var(--color-text);
  text-decoration: none;
  border-radius: 6px;
  cursor: pointer;
}
.dropdown-panel a:hover,
.logout:hover {
  background: var(--color-brand-soft);
  color: var(--color-brand);
}
.logout {
  border-top: 1px solid var(--color-border);
  margin-top: 0.25rem;
  padding-top: 0.65rem;
  color: var(--color-danger);
}
</style>
