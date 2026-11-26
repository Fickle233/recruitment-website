<script setup>
import { onMounted, ref } from 'vue'
import { fetchSettings, updateSettings } from '@/api/adminApi'

const settings = ref({
  custom_tags_enabled: '1',
  site_name: '',
  customer_service_phone: '',
  customer_service_wechat: '',
  customer_service_note: '',
  sensitive_words: '',
  publish_rate_limit_count: '3',
  publish_rate_limit_minutes: '10',
  publish_duplicate_window_hours: '168',
  pin_price_yuan: '29.9',
  pin_duration_days: '7',
  pin_payment_qr_url: '',
})
const msg = ref('')
const err = ref('')

onMounted(async () => {
  try {
    const s = await fetchSettings()
    settings.value = { ...settings.value, ...s }
  } catch (e) {
    err.value = e.message
  }
})

async function save() {
  msg.value = ''
  err.value = ''
  try {
    await updateSettings(settings.value)
    msg.value = '已保存'
  } catch (e) {
    err.value = e.message
  }
}
</script>

<template>
  <div>
    <h1>站点设置</h1>
    <form class="card" @submit.prevent="save">
      <h2 class="form-section">基础信息</h2>
      <div class="field">
        <label>站点名称</label>
        <input v-model="settings.site_name" />
      </div>
      <div class="field">
        <label>自定义标签功能</label>
        <select v-model="settings.custom_tags_enabled">
          <option value="1">开启</option>
          <option value="0">关闭</option>
        </select>
      </div>
      <div class="field">
        <label>客服电话</label>
        <input v-model="settings.customer_service_phone" />
      </div>
      <div class="field">
        <label>客服微信</label>
        <input v-model="settings.customer_service_wechat" />
      </div>
      <div class="field">
        <label>客服说明</label>
        <textarea v-model="settings.customer_service_note" rows="3" />
      </div>

      <h2 class="form-section">内容安全</h2>
      <div class="field">
        <label>敏感词库（逗号或换行分隔，发布时自动检测）</label>
        <textarea
          v-model="settings.sensitive_words"
          rows="4"
          placeholder="例如：赌博,色情,诈骗（系统已内置常见违禁词）"
        />
      </div>

      <h2 class="form-section">防刷屏</h2>
      <div class="field-row">
        <div class="field">
          <label>时间窗口内最多发布条数</label>
          <input v-model="settings.publish_rate_limit_count" type="number" min="1" />
        </div>
        <div class="field">
          <label>时间窗口（分钟）</label>
          <input v-model="settings.publish_rate_limit_minutes" type="number" min="1" />
        </div>
        <div class="field">
          <label>重复内容检测窗口（小时）</label>
          <input v-model="settings.publish_duplicate_window_hours" type="number" min="1" />
        </div>
      </div>

      <h2 class="form-section">岗位置顶付费</h2>
      <div class="field-row">
        <div class="field">
          <label>置顶价格（元）</label>
          <input v-model="settings.pin_price_yuan" />
        </div>
        <div class="field">
          <label>置顶时长（天）</label>
          <input v-model="settings.pin_duration_days" type="number" min="1" />
        </div>
      </div>
      <div class="field">
        <label>收款二维码图片地址</label>
        <input
          v-model="settings.pin_payment_qr_url"
          placeholder="/uploads/pin-qr.png 或 https://..."
        />
        <p class="hint">上传二维码到 uploads 目录后填写路径，企业发布时可扫码付款</p>
      </div>

      <p v-if="msg" class="ok">{{ msg }}</p>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary">保存设置</button>
    </form>
  </div>
</template>

<style scoped>
.ok {
  color: var(--color-accent-green);
}
.form-section {
  font-size: 1rem;
  margin: 1.25rem 0 0.75rem;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--color-border);
}
.form-section:first-child {
  margin-top: 0;
}
.field-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}
.hint {
  margin: 0.35rem 0 0;
  font-size: 0.8rem;
  color: var(--color-text-tertiary);
}
@media (max-width: 768px) {
  .field-row {
    grid-template-columns: 1fr;
  }
}
</style>
