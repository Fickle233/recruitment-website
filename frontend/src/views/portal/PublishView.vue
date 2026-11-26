<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { fetchPublishCategories } from '@/api/portalApi'
import {
  redirectIfNotPortalLoggedIn,
  redirectIfNotCompanyLoggedIn,
  redirectIfNotPersonalLoggedIn,
} from '@/utils/portalAuth'

const route = useRoute()
const router = useRouter()

const step = ref(1)
const categories = ref([])
const selectedCategory = ref('')
const selectedSub = ref('')
const customSubLabel = ref('')
const showCustomSub = ref(false)
const recruitType = ref('') // hire | seek
const err = ref('')

const isRecruitment = computed(() => selectedCategory.value === 'recruitment')

const currentCategory = computed(() =>
  categories.value.find((c) => c.slug === selectedCategory.value)
)

const subOptions = computed(() => currentCategory.value?.sub_categories || [])

const subGroups = computed(() => {
  const map = new Map()
  for (const s of subOptions.value) {
    const g = s.group || '其他'
    if (!map.has(g)) map.set(g, [])
    map.get(g).push(s)
  }
  return [...map.entries()]
})

onMounted(async () => {
  try {
    categories.value = await fetchPublishCategories()
  } catch (e) {
    err.value = e.message
  }
  syncFromRoute()
})

function syncFromRoute() {
  if (!route.query.category) return
  selectedCategory.value = route.query.category
  selectedSub.value = ''
  customSubLabel.value = ''
  showCustomSub.value = false
  recruitType.value = ''
  if (route.query.category === 'recruitment') {
    step.value = route.query.type === 'seek' || route.query.type === 'hire' ? 2 : 2
    if (route.query.type === 'seek' || route.query.type === 'hire') {
      recruitType.value = route.query.type
      step.value = 3
    }
  } else {
    step.value = route.query.sub ? 3 : 2
    if (route.query.sub) selectedSub.value = route.query.sub
    if (route.query.custom_sub) customSubLabel.value = String(route.query.custom_sub)
  }
}

watch(
  () => route.query.category,
  () => {
    if (route.name !== 'publish') return
    syncFromRoute()
  }
)

function charLen(s) {
  return [...String(s ?? '')].length
}

function pickCategory(slug) {
  selectedCategory.value = slug
  selectedSub.value = ''
  customSubLabel.value = ''
  showCustomSub.value = false
  recruitType.value = ''
  if (slug === 'recruitment') {
    step.value = 2
  } else {
    step.value = 2
  }
}

function pickRecruitType(type) {
  recruitType.value = type
  step.value = 3
}

function pickSub(slug) {
  selectedSub.value = slug
  customSubLabel.value = ''
  showCustomSub.value = false
  step.value = 3
}

function openCustomSub() {
  showCustomSub.value = true
  selectedSub.value = ''
}

function confirmCustomSub() {
  const t = customSubLabel.value.trim()
  if (charLen(t) < 1 || charLen(t) > 4) {
    err.value = '自定义二级标签为 1～4 个字'
    return
  }
  err.value = ''
  showCustomSub.value = false
  step.value = 3
}

function cancelCustomSub() {
  showCustomSub.value = false
  customSubLabel.value = ''
}

const displaySubLabel = computed(() => {
  if (customSubLabel.value.trim()) return `${customSubLabel.value.trim()}（待审核）`
  return subOptions.value.find((s) => s.slug === selectedSub.value)?.label || ''
})

function goPublish() {
  if (isRecruitment.value && recruitType.value === 'hire') {
    if (redirectIfNotCompanyLoggedIn(router, '/company/jobs/new')) return
    router.push({ name: 'company-job-new' })
    return
  }
  if (isRecruitment.value && recruitType.value === 'seek') {
    if (redirectIfNotPersonalLoggedIn(router, '/publish?category=recruitment&type=seek')) return
    router.push({ name: 'publish-job-seeker' })
    return
  }
  const formPath = customSubLabel.value.trim()
    ? `/publish/form?category=${selectedCategory.value}&custom_sub=${encodeURIComponent(customSubLabel.value.trim())}`
    : `/publish/form?category=${selectedCategory.value}&sub=${selectedSub.value}`
  if (redirectIfNotPortalLoggedIn(router, formPath)) return
  const query = { category: selectedCategory.value }
  if (customSubLabel.value.trim()) {
    query.custom_sub = customSubLabel.value.trim()
  } else {
    query.sub = selectedSub.value
  }
  router.push({
    name: 'publish-listing-form',
    query,
  })
}
</script>

<template>
  <div class="publish-page page">
    <h1>信息发布</h1>
    <p class="page-lead">选择五大一级分类及二级标签，简单几步完成发布。</p>

    <div class="steps">
      <span :class="{ on: step >= 1 }">1. 一级分类</span>
      <span :class="{ on: step >= 2 }">2. {{ isRecruitment ? '招聘/求职' : '二级标签' }}</span>
      <span :class="{ on: step >= 3 }">3. 填写信息</span>
    </div>

    <!-- Step 1: 五大类 -->
    <div v-if="step === 1" class="cat-grid">
      <button
        v-for="c in categories"
        :key="c.slug"
        type="button"
        class="cat-card card"
        @click="pickCategory(c.slug)"
      >
        <strong>{{ c.label }}</strong>
        <small>{{ c.sub_categories?.length || 0 }} 个二级标签</small>
      </button>
    </div>

    <!-- Step 2a: 招聘/求职 -->
    <div v-else-if="step === 2 && isRecruitment" class="type-pick card">
      <h2>请选择信息类型</h2>
      <p class="hint">职场类需区分企业招聘与个人求职</p>
      <div class="type-btns">
        <button type="button" class="type-btn" :class="{ sel: recruitType === 'hire' }" @click="pickRecruitType('hire')">
          <span class="type-icon">企</span>
          <strong>招聘</strong>
          <small>企业发布招工信息</small>
        </button>
        <button type="button" class="type-btn" :class="{ sel: recruitType === 'seek' }" @click="pickRecruitType('seek')">
          <span class="type-icon seek">个</span>
          <strong>求职</strong>
          <small>个人发布求职简历</small>
        </button>
      </div>
      <button type="button" class="btn btn-ghost back" @click="step = 1">← 返回</button>
    </div>

    <!-- Step 2b: 二级标签 -->
    <div v-else-if="step === 2 && !isRecruitment" class="sub-pick card">
      <h2>选择二级标签</h2>
      <p class="hint">大类：{{ currentCategory?.label }}</p>
      <div v-for="[group, items] in subGroups" :key="group" class="sub-group">
        <p class="sub-group-title">{{ group }}</p>
        <div class="sub-grid">
          <button
            v-for="s in items"
            :key="s.slug"
            type="button"
            class="sub-btn"
            :class="{ sel: selectedSub === s.slug }"
            @click="pickSub(s.slug)"
          >
            {{ s.label }}
          </button>
        </div>
      </div>
      <div class="custom-sub-block">
        <button v-if="!showCustomSub" type="button" class="btn btn-ghost custom-add" @click="openCustomSub">
          + 添加自定义二级标签
        </button>
        <div v-else class="custom-sub-form">
          <label>自定义二级标签（1～4 字，需管理员审核）</label>
          <input
            v-model="customSubLabel"
            maxlength="4"
            placeholder="如：家政"
            @input="err = ''"
          />
          <p class="char-hint">{{ charLen(customSubLabel) }} / 4</p>
          <div class="custom-actions">
            <button type="button" class="btn btn-primary btn-sm" @click="confirmCustomSub">使用此标签</button>
            <button type="button" class="btn btn-ghost btn-sm" @click="cancelCustomSub">取消</button>
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-ghost back" @click="step = 1">← 返回</button>
    </div>

    <!-- Step 3 -->
    <div v-else-if="step === 3" class="confirm card">
      <h2>准备填写</h2>
      <p v-if="isRecruitment">
        一级分类：<strong>招聘</strong> · 类型：<strong>{{ recruitType === 'hire' ? '企业招聘' : '个人求职' }}</strong>
      </p>
      <p v-else>
        一级分类：<strong>{{ currentCategory?.label }}</strong>
        · 二级标签：<strong>{{ displaySubLabel }}</strong>
      </p>
      <div class="form-actions">
        <button type="button" class="btn btn-primary" @click="goPublish">进入填写表单</button>
        <button type="button" class="btn btn-ghost" @click="isRecruitment ? (step = 2) : (step = 2)">返回</button>
      </div>
      <p v-if="isRecruitment && recruitType === 'hire'" class="legacy-link">
        企业用户也可前往 <RouterLink to="/company/jobs">企业中心</RouterLink> 管理已有岗位
      </p>
    </div>

    <p v-if="err" class="err">{{ err }}</p>
  </div>
</template>

<style scoped>
.steps {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
  flex-wrap: wrap;
}
.steps .on {
  color: var(--color-brand);
  font-weight: 700;
}
.cat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 0.75rem;
}
.cat-card {
  text-align: left;
  padding: 1.15rem;
  cursor: pointer;
  border: 2px solid transparent;
  transition: border-color 0.2s, transform 0.2s;
}
.cat-card:hover {
  border-color: var(--color-brand);
  transform: translateY(-2px);
}
.cat-card strong {
  display: block;
  font-size: 1rem;
  margin-bottom: 0.25rem;
}
.cat-card small {
  color: var(--color-text-tertiary);
  font-size: 0.8rem;
}
.type-pick,
.sub-pick {
  max-width: 640px;
  padding: 1.5rem;
}
.hint {
  color: var(--color-text-secondary);
  font-size: 0.88rem;
  margin-bottom: 1rem;
}
.type-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
.type-btn {
  padding: 1.25rem 1rem;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  background: #fff;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s;
}
.type-btn.sel {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
}
.type-icon {
  display: inline-flex;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-accent-green-soft);
  color: var(--color-accent-green);
  align-items: center;
  justify-content: center;
  font-weight: 800;
  margin-bottom: 0.5rem;
}
.type-icon.seek {
  background: #eef2ff;
  color: #4338ca;
}
.type-btn strong {
  display: block;
}
.type-btn small {
  color: var(--color-text-tertiary);
  font-size: 0.78rem;
}
.sub-group {
  margin-bottom: 1rem;
}
.sub-group-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  margin: 0 0 0.45rem;
}
.sub-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.sub-btn {
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: #fff;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.15s;
}
.sub-btn.sel,
.sub-btn:hover {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
  color: var(--color-brand);
}
.confirm {
  max-width: 480px;
  padding: 1.5rem;
}
.back {
  margin-top: 1rem;
}
.custom-sub-block {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px dashed var(--color-border);
}
.custom-add {
  width: 100%;
}
.custom-sub-form label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
}
.custom-sub-form input {
  width: 100%;
  max-width: 200px;
}
.char-hint {
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  margin: 0.25rem 0 0.5rem;
}
.custom-actions {
  display: flex;
  gap: 0.5rem;
}
.legacy-link {
  margin-top: 1.25rem;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
}
</style>
