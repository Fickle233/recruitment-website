<script setup>
import { onMounted, ref, watch } from 'vue'
import {
  fetchCustomerMessages,
  updateCustomerMessageStatus,
  deleteCustomerMessage,
} from '@/api/adminApi'

const filter = ref('')
const list = ref([])
const err = ref('')

async function load() {
  err.value = ''
  try {
    list.value = await fetchCustomerMessages(filter.value === '' ? undefined : Number(filter.value))
  } catch (e) {
    err.value = e.message
  }
}

onMounted(load)
watch(filter, load)

function roleLabel(role) {
  if (Number(role) === 1) return '企业'
  if (Number(role) === 3) return '个人'
  return '用户'
}

async function markDone(id) {
  await updateCustomerMessageStatus(id, 1)
  await load()
}

async function markPending(id) {
  await updateCustomerMessageStatus(id, 0)
  await load()
}

async function remove(id) {
  if (!confirm('确定删除该留言？')) return
  await deleteCustomerMessage(id)
  await load()
}
</script>

<template>
  <div>
    <h1>客服留言</h1>
    <p class="page-lead">用户登录后通过「联系客服」发送的留言，请及时处理。</p>
    <div class="toolbar-inline">
      <label for="cs-filter">状态</label>
      <select id="cs-filter" v-model="filter">
        <option value="">全部</option>
        <option value="0">待处理</option>
        <option value="1">已处理</option>
      </select>
    </div>
    <p v-if="err" class="err">{{ err }}</p>
    <p v-else-if="!list.length" class="card empty">暂无留言</p>
    <table v-else class="simple">
      <thead>
        <tr>
          <th>ID</th>
          <th>用户</th>
          <th>类型</th>
          <th>留言</th>
          <th>时间</th>
          <th>状态</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="m in list" :key="m.message_id">
          <td>{{ m.message_id }}</td>
          <td>
            {{ m.nickname || m.username }}
            <br /><small>{{ m.company_name || m.contact_phone || '—' }}</small>
          </td>
          <td>{{ roleLabel(m.user_role) }}</td>
          <td class="content-cell">{{ m.content }}</td>
          <td>{{ String(m.create_time).slice(0, 16).replace('T', ' ') }}</td>
          <td>{{ m.status === 1 ? '已处理' : '待处理' }}</td>
          <td class="ops">
            <button
              v-if="m.status !== 1"
              type="button"
              class="btn btn-primary btn-sm"
              @click="markDone(m.message_id)"
            >
              标记已处理
            </button>
            <button v-else type="button" class="btn btn-ghost btn-sm" @click="markPending(m.message_id)">
              改回待处理
            </button>
            <button type="button" class="link-danger" @click="remove(m.message_id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.page-lead {
  margin-bottom: 1rem;
}
.empty {
  text-align: center;
  padding: 2rem;
}
.content-cell {
  max-width: 280px;
  white-space: pre-wrap;
  line-height: 1.45;
  font-size: 0.9rem;
}
.ops {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}
.btn-sm + .btn-sm {
  margin-left: 0;
}
small {
  color: var(--color-text-tertiary);
}
</style>
