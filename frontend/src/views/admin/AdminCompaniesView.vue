<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { certifyCompany, fetchCompanies } from '@/api/adminApi'

const list = ref([])
const err = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  err.value = ''
  try {
    list.value = await fetchCompanies()
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function setAuth(row, is_auth) {
  try {
    await certifyCompany(row.company_id, is_auth)
    await load()
  } catch (e) {
    alert(e.message)
  }
}
</script>

<template>
  <div>
    <h1>企业管理与认证</h1>
    <p class="page-lead">查看注册企业并通过认证，认证后企业方可发布岗位。</p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <p v-else-if="err" class="err">{{ err }}</p>
    <table v-else class="simple">
      <thead>
        <tr>
          <th>ID</th>
          <th>企业名</th>
          <th>账号</th>
          <th>电话</th>
          <th>认证</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in list" :key="c.company_id">
          <td>{{ c.company_id }}</td>
          <td>{{ c.company_name }}</td>
          <td>{{ c.username }}</td>
          <td>{{ c.contact_phone }}</td>
          <td>{{ c.is_auth === 1 ? '已认证' : '未认证' }}</td>
          <td>
            <RouterLink :to="{ name: 'company-public', params: { companyId: c.company_id } }">主页</RouterLink>
            ·
            <button
              v-if="c.is_auth !== 1"
              type="button"
              class="btn btn-primary btn-sm"
              @click="setAuth(c, 1)"
            >
              通过认证
            </button>
            <button v-else type="button" class="btn btn-ghost btn-sm" @click="setAuth(c, 0)">
              取消认证
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.btn-sm {
  margin-left: 0.35rem;
}
</style>
