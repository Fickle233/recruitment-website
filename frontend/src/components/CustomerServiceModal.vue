<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchCustomerService, sendCustomerMessage, fetchMyCustomerMessages } from '@/api/portalApi'
import { isPortalLoggedIn } from '@/api/http'
import { portalLoginRoute } from '@/utils/portalAuth'

const emit = defineEmits(['close'])

const cs = ref({ phone: '', wechat: '', note: '' })
const content = ref('')
const err = ref('')
const ok = ref('')
const busy = ref(false)
const history = ref([])

const loggedIn = computed(() => isPortalLoggedIn())
const charCount = computed(() => [...content.value].length)

onMounted(async () => {
  try {
    cs.value = await fetchCustomerService()
  } catch {
    /* fallback */
  }
  if (loggedIn.value) {
    try {
      history.value = await fetchMyCustomerMessages()
    } catch {
      /* ignore */
    }
  }
})

async function submit() {
  if (!loggedIn.value) {
    emit('close')
    return
  }
  err.value = ''
  ok.value = ''
  const text = content.value.trim()
  if (!text) {
    err.value = '请填写留言内容'
    return
  }
  if ([...text].length > 100) {
    err.value = '留言最多 100 字'
    return
  }
  busy.value = true
  try {
    const data = await sendCustomerMessage(text)
    ok.value = data.message || '发送成功'
    content.value = ''
    history.value = await fetchMyCustomerMessages()
  } catch (e) {
    err.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="modal card">
      <button type="button" class="close" aria-label="关闭" @click="emit('close')">×</button>
      <h2>联系客服</h2>
      <p class="lead">问题咨询 · 推广合作 · 信息申诉</p>

      <template v-if="loggedIn">
        <form class="msg-form" @submit.prevent="submit">
          <label class="label">向客服留言（最多 100 字）</label>
          <textarea
            v-model="content"
            rows="4"
            maxlength="100"
            placeholder="请简要描述您的问题或诉求…"
          />
          <p class="char-count">{{ charCount }} / 100</p>
          <p class="hint publish-hint">
            也可通过「信息发布」提交信息，管理员将在 1～2 个工作日内审核。
          </p>
          <p v-if="err" class="err">{{ err }}</p>
          <p v-if="ok" class="ok">{{ ok }}</p>
          <button type="submit" class="btn btn-primary" :disabled="busy">
            {{ busy ? '发送中…' : '发送给客服' }}
          </button>
        </form>
        <div v-if="history.length" class="history">
          <h3>我的近期留言</h3>
          <ul>
            <li v-for="m in history" :key="m.message_id">
              <p class="hist-content">{{ m.content }}</p>
              <p class="hist-meta">
                {{ String(m.create_time).slice(0, 16).replace('T', ' ') }}
                · {{ m.status === 1 ? '已处理' : '待处理' }}
              </p>
            </li>
          </ul>
        </div>
      </template>

      <template v-else>
        <dl class="info">
          <dt>客服电话</dt>
          <dd><a :href="'tel:' + cs.phone">{{ cs.phone }}</a></dd>
          <dt>微信客服</dt>
          <dd>{{ cs.wechat }}</dd>
          <dt v-if="cs.note">说明</dt>
          <dd v-if="cs.note">{{ cs.note }}</dd>
        </dl>
        <p class="hint login-hint">
          <RouterLink :to="portalLoginRoute('/')" @click="emit('close')">登录</RouterLink>
          后可向客服后台发送留言（最多 100 字）。
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(15, 39, 68, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.modal {
  position: relative;
  max-width: 440px;
  width: 100%;
  padding: 1.5rem;
  max-height: 90vh;
  overflow-y: auto;
}
.close {
  position: absolute;
  top: 0.75rem;
  right: 0.85rem;
  border: none;
  background: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--color-text-tertiary);
}
.lead {
  color: var(--color-text-secondary);
  margin: 0 0 1rem;
  font-size: 0.9rem;
}
.label {
  display: block;
  font-size: 0.88rem;
  font-weight: 600;
  margin-bottom: 0.4rem;
}
.msg-form textarea {
  width: 100%;
  padding: 0.65rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
  resize: vertical;
  min-height: 88px;
}
.char-count {
  margin: 0.25rem 0 0;
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  text-align: right;
}
.publish-hint {
  margin: 0.75rem 0 1rem;
  padding: 0.65rem 0.75rem;
  background: var(--color-brand-soft);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  line-height: 1.55;
}
.ok {
  color: var(--color-accent-green);
  font-size: 0.9rem;
}
.info {
  margin: 0;
}
.info dt {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-tertiary);
  margin-top: 0.75rem;
}
.info dd {
  margin: 0.2rem 0 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--color-navy-900);
}
.login-hint {
  margin-top: 1.25rem;
  font-size: 0.88rem;
  color: var(--color-text-secondary);
}
.history {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}
.history h3 {
  font-size: 0.92rem;
  margin: 0 0 0.65rem;
}
.history ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.hist-content {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.5;
}
.hist-meta {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
}
</style>
