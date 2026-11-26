<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createJob, fetchMyJob, updateJob, fetchPinConfig, confirmPinOrder } from '@/api/companyApi'
import { fetchPublishCategories } from '@/api/portalApi'
import { resolveMediaUrl } from '@/utils/media'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => route.name === 'company-job-edit')
const jobId = computed(() => route.params.jobId)

const publishCategories = ref([])
const pinConfig = ref({ price_yuan: 29.9, duration_days: 7, qr_url: '' })
const form = ref({
  publish_category: 'recruitment',
  sub_category: 'enterprise_hire',
  custom_sub_label: '',
  use_custom_sub: false,
  job_name: '',
  salary: '',
  hire_count: 1,
  job_address: '',
  job_status: 1,
  job_detail: '',
  request_pin: false,
})
const err = ref('')
const loading = ref(isEdit.value)
const busy = ref(false)
const showPinModal = ref(false)
const pinOrder = ref(null)
const pinConfirming = ref(false)
const pinDone = ref(false)

const subOptions = computed(() => {
  const cat = publishCategories.value.find((c) => c.slug === form.value.publish_category)
  return cat?.sub_categories || []
})

const subGroups = computed(() => {
  const map = new Map()
  for (const s of subOptions.value) {
    const g = s.group || '其他'
    if (!map.has(g)) map.set(g, [])
    map.get(g).push(s)
  }
  return [...map.entries()]
})

const pinQrSrc = computed(() => {
  const url = pinOrder.value?.qr_url || pinConfig.value.qr_url
  return resolveMediaUrl(url)
})

watch(
  () => form.value.publish_category,
  () => {
    const subs = subOptions.value
    if (!subs.some((s) => s.slug === form.value.sub_category)) {
      form.value.sub_category = subs[0]?.slug || 'enterprise_hire'
    }
    form.value.use_custom_sub = false
    form.value.custom_sub_label = ''
  }
)

watch(
  () => form.value.request_pin,
  (on) => {
    if (on && !isEdit.value) {
      showPinModal.value = true
    }
    if (!on) {
      pinOrder.value = null
      pinDone.value = false
    }
  }
)

function charLen(s) {
  return [...String(s ?? '')].length
}

function toggleCustomSub() {
  form.value.use_custom_sub = !form.value.use_custom_sub
  if (form.value.use_custom_sub) {
    form.value.custom_sub_label = ''
  }
}

function onHireInput(e) {
  const d = String(e.target.value ?? '')
    .replace(/\D/g, '')
    .slice(0, 5)
  if (d === '') {
    form.value.hire_count = ''
    return
  }
  form.value.hire_count = parseInt(d, 10)
}

function closePinModal() {
  if (pinOrder.value && !pinDone.value) {
    const ok = window.confirm('岗位已提交，但置顶尚未确认。确定关闭付款窗口？')
    if (!ok) return
  }
  showPinModal.value = false
  if (pinDone.value || !pinOrder.value) {
    router.push({ name: 'company-posts' })
  }
}

async function confirmPayment() {
  if (!pinOrder.value?.order_id) return
  pinConfirming.value = true
  err.value = ''
  try {
    await confirmPinOrder(pinOrder.value.order_id)
    pinDone.value = true
  } catch (e) {
    err.value = e.message
  } finally {
    pinConfirming.value = false
  }
}

onMounted(async () => {
  try {
    const [cats, pin] = await Promise.all([fetchPublishCategories(), fetchPinConfig()])
    publishCategories.value = cats
    pinConfig.value = pin
  } catch (e) {
    err.value = e.message
  }
  if (!isEdit.value) {
    loading.value = false
    return
  }
  try {
    const j = await fetchMyJob(jobId.value)
    form.value = {
      publish_category: j.publish_category || 'recruitment',
      sub_category: j.sub_category || 'enterprise_hire',
      job_name: j.job_name,
      salary: j.salary || '',
      hire_count: j.hire_count,
      job_address: j.job_address || '',
      job_status: j.job_status,
      job_detail: j.job_detail || '',
      use_custom_sub: false,
      custom_sub_label: '',
      request_pin: false,
    }
  } catch (e) {
    err.value = e.message
  } finally {
    loading.value = false
  }
})

async function submit() {
  err.value = ''
  busy.value = true
  try {
    const payload = {
      ...form.value,
      hire_count:
        form.value.hire_count === '' || form.value.hire_count == null
          ? ''
          : Number(form.value.hire_count),
      request_pin: form.value.request_pin && !isEdit.value,
    }
    if (form.value.use_custom_sub && form.value.custom_sub_label.trim()) {
      payload.custom_sub_label = form.value.custom_sub_label.trim()
      delete payload.sub_category
    }
    delete payload.use_custom_sub
    if (isEdit.value) {
      await updateJob(jobId.value, payload)
      router.push({ name: 'company-posts' })
      return
    }
    const res = await createJob(payload)
    if (res.pin_order) {
      pinOrder.value = res.pin_order
      showPinModal.value = true
      return
    }
    router.push({ name: 'company-posts' })
  } catch (e) {
    err.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <h1>{{ isEdit ? '编辑岗位' : '发布岗位' }}</h1>
    <p class="page-lead">
      {{ isEdit ? '保存后将重新进入审核队列。' : '提交后由管理员审核，通过后将展示在对应栏目。' }}
      请先选择一级分类与二级标签，再填写岗位详情。
    </p>
    <p v-if="loading" class="loading-hint">加载中…</p>
    <form v-else class="card" @submit.prevent="submit">
      <div class="field">
        <label>一级分类（必填）</label>
        <select v-model="form.publish_category" required>
          <option v-for="c in publishCategories" :key="c.slug" :value="c.slug">{{ c.label }}</option>
        </select>
      </div>
      <div class="field">
        <label>二级标签（必填）</label>
        <template v-if="!form.use_custom_sub">
          <select v-model="form.sub_category" required>
            <optgroup v-for="[group, items] in subGroups" :key="group" :label="group">
              <option v-for="s in items" :key="s.slug" :value="s.slug">{{ s.label }}</option>
            </optgroup>
          </select>
          <button type="button" class="btn btn-ghost btn-sm custom-toggle" @click="toggleCustomSub">
            + 添加自定义二级标签
          </button>
        </template>
        <template v-else>
          <input
            v-model="form.custom_sub_label"
            maxlength="4"
            placeholder="1～4 字，需管理员审核"
            required
          />
          <p class="char-hint">{{ charLen(form.custom_sub_label) }} / 4 · 审核通过后将作为二级标签展示</p>
          <button type="button" class="btn btn-ghost btn-sm custom-toggle" @click="toggleCustomSub">
            改用预设标签
          </button>
        </template>
      </div>
      <div class="field">
        <label>岗位名称（最多 50 字）</label>
        <input v-model="form.job_name" maxlength="50" required />
      </div>
      <div class="field">
        <label>薪资（如 10k 或 10k-15k，不区分大小写）</label>
        <input v-model="form.salary" maxlength="20" placeholder="10k" required />
      </div>
      <div class="field">
        <label>招聘名额（正整数数字）</label>
        <input
          :value="form.hire_count"
          inputmode="numeric"
          maxlength="5"
          required
          @input="onHireInput"
        />
      </div>
      <div class="field">
        <label>工作地点（最多 30 字）</label>
        <input v-model="form.job_address" maxlength="30" />
      </div>
      <div class="field">
        <label>招聘状态</label>
        <select v-model.number="form.job_status">
          <option :value="1">招聘中</option>
          <option :value="2">招聘结束</option>
        </select>
      </div>
      <div class="field">
        <label>岗位详情（最多 100 字）</label>
        <textarea v-model="form.job_detail" maxlength="100" rows="4" />
        <p class="char-hint">{{ (form.job_detail || '').length }} / 100</p>
      </div>

      <div v-if="!isEdit" class="field pin-field">
        <label class="pin-check">
          <input v-model="form.request_pin" type="checkbox" />
          <span>
            付费置顶
            <em class="pin-price">¥{{ pinConfig.price_yuan }} / {{ pinConfig.duration_days }} 天</em>
          </span>
        </label>
        <p class="char-hint">审核通过后在列表优先展示；勾选后将弹出付款二维码</p>
      </div>

      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy">
        {{ busy ? '提交中…' : isEdit ? '保存并重新送审' : '提交审核' }}
      </button>
    </form>

    <div v-if="showPinModal" class="pin-overlay" @click.self="closePinModal">
      <div class="pin-modal card">
        <button type="button" class="pin-close" aria-label="关闭" @click="closePinModal">×</button>
        <h2>付费置顶</h2>
        <p v-if="pinDone" class="pin-success">付款已确认，岗位置顶已生效！</p>
        <template v-else>
          <p class="pin-desc">
            请使用微信/支付宝扫描下方二维码，支付
            <strong>¥{{ pinOrder?.amount_yuan || pinConfig.price_yuan }}</strong>
            ，置顶 {{ pinOrder?.duration_days || pinConfig.duration_days }} 天
          </p>
          <div class="pin-qr-wrap">
            <img v-if="pinQrSrc" :src="pinQrSrc" alt="付款二维码" class="pin-qr" />
            <div v-else class="pin-qr-placeholder">
              管理员尚未配置收款二维码，请联系客服完成置顶
            </div>
          </div>
          <p v-if="pinOrder?.order_id" class="pin-order">订单号：{{ pinOrder.order_id }}</p>
          <p class="char-hint">完成转账后点击下方按钮确认，系统将立即开启置顶</p>
          <button
            type="button"
            class="btn btn-primary pin-confirm"
            :disabled="pinConfirming || !pinOrder?.order_id"
            @click="confirmPayment"
          >
            {{ pinConfirming ? '确认中…' : '我已完成付款' }}
          </button>
        </template>
        <button v-if="pinDone" type="button" class="btn btn-primary" @click="closePinModal">返回我的发布</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.char-hint {
  margin: 0.25rem 0 0;
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
}
.custom-toggle {
  margin-top: 0.5rem;
}
.pin-field {
  padding: 0.85rem 1rem;
  background: linear-gradient(135deg, #fffbeb 0%, #fff 100%);
  border: 1px solid #fcd34d;
  border-radius: var(--radius-sm);
}
.pin-check {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  cursor: pointer;
  font-weight: 600;
}
.pin-check input {
  margin-top: 0.2rem;
}
.pin-price {
  display: block;
  font-style: normal;
  font-size: 0.82rem;
  font-weight: 500;
  color: #b45309;
  margin-top: 0.15rem;
}
.pin-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(15, 39, 68, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.pin-modal {
  position: relative;
  width: min(100%, 380px);
  padding: 1.5rem;
  text-align: center;
}
.pin-close {
  position: absolute;
  top: 0.5rem;
  right: 0.65rem;
  border: none;
  background: none;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
  color: var(--color-text-tertiary);
}
.pin-modal h2 {
  margin: 0 0 0.5rem;
  font-size: 1.15rem;
}
.pin-desc {
  font-size: 0.9rem;
  color: var(--color-text-secondary);
  margin: 0 0 1rem;
}
.pin-qr-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 0.75rem;
}
.pin-qr {
  width: 200px;
  height: 200px;
  object-fit: contain;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
}
.pin-qr-placeholder {
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
}
.pin-order {
  font-size: 0.82rem;
  color: var(--color-text-tertiary);
  margin: 0 0 0.5rem;
}
.pin-confirm {
  width: 100%;
  margin-top: 0.5rem;
}
.pin-success {
  color: var(--color-accent-green);
  font-weight: 600;
  margin: 1rem 0;
}
</style>
