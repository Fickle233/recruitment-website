<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { publishListing, fetchPublishCategories } from '@/api/portalApi'
import { isCompanySession } from '@/api/http'
import { redirectIfNotPortalLoggedIn } from '@/utils/portalAuth'
import { sanitizePhoneInput } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const category = route.query.category || 'convenience'
const subCategory = route.query.sub || ''
const customSub = route.query.custom_sub || ''

const categoryMeta = ref(null)
const subLabel = computed(() => {
  if (customSub) return `${customSub}（待审核）`
  const subs = categoryMeta.value?.sub_categories || []
  return subs.find((s) => s.slug === subCategory)?.label || subCategory
})

const form = ref({
  title: '',
  summary: '',
  content: '',
  contact_name: '',
  contact_phone: '',
  address: '',
  price: '',
  custom_tags: '',
})
const err = ref('')
const busy = ref(false)

onMounted(async () => {
  try {
    const list = await fetchPublishCategories()
    categoryMeta.value = list.find((c) => c.slug === category) || null
  } catch {
    /* ignore */
  }
})

function onPhoneInput(e) {
  form.value.contact_phone = sanitizePhoneInput(e.target.value)
}

async function submit() {
  if (redirectIfNotPortalLoggedIn(router, route.fullPath)) return
  if (!subCategory && !customSub) {
    err.value = '请先选择二级标签'
    router.push({ name: 'publish', query: { category } })
    return
  }
  err.value = ''
  busy.value = true
  try {
    const tags = form.value.custom_tags
      ? form.value.custom_tags.split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
      : []
    const payload = {
      publish_category: category,
      title: form.value.title,
      summary: form.value.summary,
      content: form.value.content,
      contact_name: form.value.contact_name,
      contact_phone: form.value.contact_phone,
      address: form.value.address,
      price: form.value.price,
      custom_tags: tags,
    }
    if (customSub) {
      payload.custom_sub_label = customSub
    } else {
      payload.sub_category = subCategory
    }
    await publishListing(payload)
    router.push(isCompanySession() ? { name: 'company-posts' } : { name: 'user-posts' })
  } catch (e) {
    err.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <h1>发布信息</h1>
    <p class="page-lead">
      {{ categoryMeta?.label || category }}
      <template v-if="subLabel"> · {{ subLabel }}</template>
      — 填写基本信息，提交后等待审核。
    </p>
    <form class="card" @submit.prevent="submit">
      <div class="field">
        <label>标题（必填）</label>
        <input v-model="form.title" maxlength="100" required />
      </div>
      <div class="field">
        <label>摘要</label>
        <input v-model="form.summary" maxlength="255" />
      </div>
      <div class="field">
        <label>详细描述</label>
        <textarea v-model="form.content" rows="5" />
      </div>
      <div class="field">
        <label>价格/薪资（选填）</label>
        <input v-model="form.price" maxlength="50" placeholder="如 3000元/月 或 面议" />
      </div>
      <div class="field">
        <label>联系人</label>
        <input v-model="form.contact_name" maxlength="50" />
      </div>
      <div class="field">
        <label>联系电话（必填，11位）</label>
        <input
          :value="form.contact_phone"
          inputmode="numeric"
          maxlength="11"
          required
          @input="onPhoneInput"
        />
      </div>
      <div class="field">
        <label>地址</label>
        <input v-model="form.address" maxlength="255" />
      </div>
      <div class="field">
        <label>自定义标签（选填，最多2个，2-8字，逗号分隔）</label>
        <input v-model="form.custom_tags" placeholder="如：急招,包吃住" maxlength="20" />
        <p class="char-hint">自定义标签需管理员审核通过后展示</p>
      </div>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy">{{ busy ? '提交中…' : '提交审核' }}</button>
    </form>
  </div>
</template>

<style scoped>
.char-hint {
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  margin: 0.25rem 0 0;
}
</style>
