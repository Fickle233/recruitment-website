<script setup>
import { onMounted, ref } from 'vue'
import { fetchMyPosts } from '@/api/portalApi'
import AuditStatusBadge from '@/components/AuditStatusBadge.vue'

const list = ref([])
const err = ref('')

onMounted(async () => {
  try {
    list.value = await fetchMyPosts()
  } catch (e) {
    err.value = e.message
  }
})
</script>

<template>
  <div class="page user-page">
    <h1>我的发布</h1>
    <p v-if="err" class="err">{{ err }}</p>
    <p v-else-if="!list.length" class="card empty">暂无发布</p>
    <table v-else class="simple">
      <thead>
        <tr><th>标题</th><th>类型</th><th>审核</th><th>时间</th></tr>
      </thead>
      <tbody>
        <tr v-for="item in list" :key="item.post_type + item.id">
          <td>{{ item.title }}</td>
          <td>{{ item.post_type === 'job_seeker' ? '求职' : '信息' }}</td>
          <td><AuditStatusBadge :status="item.audit_status" /></td>
          <td>{{ String(item.create_time).slice(0, 10) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.user-page { max-width: 800px; }
.empty { text-align: center; padding: 2rem; }
</style>
