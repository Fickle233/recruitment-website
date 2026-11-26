<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { fetchPortalHome, fetchCategorySitemap } from '@/api/portalApi'
import {
  fetchAdminHomepage,
  saveAdminHomepage,
  fetchHomepageTagOptions,
  searchHomepageJobs,
  searchHomepageListings,
  createHomepageCustomSubTag,
} from '@/api/adminApi'
import { fetchPublishCategories } from '@/api/portalApi'
import { isAdminLoggedIn } from '@/api/http'
import ListingTypeBadge from '@/components/ListingTypeBadge.vue'

const router = useRouter()
const keyword = ref('')
const sitemap = ref([])
const fullTree = ref([])
const totalSubs = ref(0)
const latestJobs = ref([])
const latestListings = ref([])
const loading = ref(true)
const activeSection = ref('')

const authTick = ref(0)
const editMode = ref(false)
const saving = ref(false)
const saveMsg = ref('')
const saveErr = ref('')

const draftHiddenSubs = ref([])
const draftJobs = ref([])
const draftListings = ref([])
const hiddenTagOptions = ref([])
const publishCategories = ref([])

const showAddTag = ref(false)
const newTagCategory = ref('recruitment')
const newTagLabel = ref('')
const createTagBusy = ref(false)
const createTagErr = ref('')
const showAddJob = ref(false)
const showAddListing = ref(false)
const jobSearchQ = ref('')
const listingSearchQ = ref('')
const jobSearchResults = ref([])
const listingSearchResults = ref([])
const searchBusy = ref(false)

let observer = null

const isAdmin = computed(() => {
  authTick.value
  return isAdminLoggedIn()
})

const hiddenSet = computed(() => new Set(draftHiddenSubs.value))

const displaySitemap = computed(() => {
  const tree = editMode.value && fullTree.value.length ? fullTree.value : sitemap.value
  if (!editMode.value || !draftHiddenSubs.value.length) {
    if (editMode.value && fullTree.value.length) {
      return filterTree(fullTree.value, hiddenSet.value)
    }
    return tree
  }
  return filterTree(fullTree.value.length ? fullTree.value : tree, hiddenSet.value)
})

const displayTotalSubs = computed(() =>
  displaySitemap.value.reduce((n, c) => n + (c.total_subs || 0), 0)
)

function filterTree(tree, hidden) {
  return tree
    .map((cat) => {
      const groups = cat.groups
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => !hidden.has(item.slug)),
        }))
        .filter((g) => g.items.length > 0)
      const total_subs = groups.reduce((n, g) => n + g.items.length, 0)
      return { ...cat, groups, total_subs }
    })
    .filter((cat) => cat.total_subs > 0)
}

function refreshAuth() {
  authTick.value += 1
  if (!isAdminLoggedIn() && editMode.value) {
    editMode.value = false
  }
}

async function loadPublicData() {
  loading.value = true
  try {
    const [home, map] = await Promise.all([fetchPortalHome(), fetchCategorySitemap()])
    sitemap.value = map.tree || []
    totalSubs.value = map.total_subs || 0
    latestJobs.value = home.latest_jobs || []
    latestListings.value = home.latest_listings || []
  } catch {
    /* empty */
  } finally {
    loading.value = false
    setupScrollSpy()
  }
}

async function loadEditDraft() {
  const [config, tagOpts, cats] = await Promise.all([
    fetchAdminHomepage(),
    fetchHomepageTagOptions(),
    fetchPublishCategories(),
  ])
  fullTree.value = tagOpts.full_tree || []
  publishCategories.value = cats || []
  draftHiddenSubs.value = [...(config.hidden_sub_slugs || [])]
  draftJobs.value = [...(config.latest_jobs || latestJobs.value)]
  draftListings.value = [...(config.latest_listings || latestListings.value)]
  hiddenTagOptions.value = tagOpts.hidden || []
}

async function toggleEditMode() {
  saveMsg.value = ''
  saveErr.value = ''
  if (!editMode.value) {
    try {
      await loadEditDraft()
      editMode.value = true
    } catch (e) {
      saveErr.value = e.message
    }
    return
  }
  editMode.value = false
  await loadPublicData()
}

function hideTag(slug) {
  if (!draftHiddenSubs.value.includes(slug)) {
    draftHiddenSubs.value = [...draftHiddenSubs.value, slug]
  }
  const item = findTagInTree(slug)
  if (item && !hiddenTagOptions.value.some((t) => t.slug === slug)) {
    hiddenTagOptions.value = [...hiddenTagOptions.value, item]
  }
}

function restoreTag(slug) {
  draftHiddenSubs.value = draftHiddenSubs.value.filter((s) => s !== slug)
  hiddenTagOptions.value = hiddenTagOptions.value.filter((t) => t.slug !== slug)
}

async function createCustomTag() {
  const label = newTagLabel.value.trim()
  if (!label) {
    createTagErr.value = '请填写标签名称'
    return
  }
  createTagBusy.value = true
  createTagErr.value = ''
  try {
    const res = await createHomepageCustomSubTag({
      label,
      publish_category: newTagCategory.value,
    })
    fullTree.value = res.full_tree || fullTree.value
    draftHiddenSubs.value = draftHiddenSubs.value.filter((s) => s !== res.tag?.slug)
    hiddenTagOptions.value = hiddenTagOptions.value.filter((t) => t.slug !== res.tag?.slug)
    newTagLabel.value = ''
    createTagErr.value = ''
  } catch (e) {
    createTagErr.value = e.message
  } finally {
    createTagBusy.value = false
  }
}

function openAddTagModal() {
  createTagErr.value = ''
  newTagLabel.value = ''
  showAddTag.value = true
}

function findTagInTree(slug) {
  for (const cat of fullTree.value) {
    for (const group of cat.groups) {
      const item = group.items.find((i) => i.slug === slug)
      if (item) {
        return {
          slug: item.slug,
          label: item.label,
          icon: item.icon,
          path: item.path,
          category: cat.label,
          group: group.name,
        }
      }
    }
  }
  return null
}

function removeJob(jobId) {
  draftJobs.value = draftJobs.value.filter((j) => j.job_id !== jobId)
}

function removeListing(listingId) {
  draftListings.value = draftListings.value.filter((l) => l.listing_id !== listingId)
}

function addJob(job) {
  if (draftJobs.value.some((j) => j.job_id === job.job_id)) return
  draftJobs.value = [...draftJobs.value, job]
  showAddJob.value = false
}

function addListing(listing) {
  if (draftListings.value.some((l) => l.listing_id === listing.listing_id)) return
  draftListings.value = [...draftListings.value, listing]
  showAddListing.value = false
}

async function runJobSearch() {
  searchBusy.value = true
  try {
    jobSearchResults.value = await searchHomepageJobs(jobSearchQ.value.trim())
  } catch {
    jobSearchResults.value = []
  } finally {
    searchBusy.value = false
  }
}

async function runListingSearch() {
  searchBusy.value = true
  try {
    listingSearchResults.value = await searchHomepageListings(listingSearchQ.value.trim())
  } catch {
    listingSearchResults.value = []
  } finally {
    searchBusy.value = false
  }
}

watch(showAddJob, (open) => {
  if (open) {
    jobSearchQ.value = ''
    runJobSearch()
  }
})

watch(showAddListing, (open) => {
  if (open) {
    listingSearchQ.value = ''
    runListingSearch()
  }
})

async function saveHomepage() {
  saving.value = true
  saveMsg.value = ''
  saveErr.value = ''
  try {
    const res = await saveAdminHomepage({
      hidden_sub_slugs: draftHiddenSubs.value,
      featured_job_ids: draftJobs.value.map((j) => j.job_id),
      featured_listing_ids: draftListings.value.map((l) => l.listing_id),
    })
    draftJobs.value = res.latest_jobs || draftJobs.value
    draftListings.value = res.latest_listings || draftListings.value
    draftHiddenSubs.value = res.hidden_sub_slugs || draftHiddenSubs.value
    latestJobs.value = draftJobs.value
    latestListings.value = draftListings.value
    sitemap.value = filterTree(fullTree.value, new Set(draftHiddenSubs.value))
    totalSubs.value = sitemap.value.reduce((n, c) => n + c.total_subs, 0)
    saveMsg.value = '已保存'
    editMode.value = false
    await loadPublicData()
  } catch (e) {
    saveErr.value = e.message
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadPublicData()
  window.addEventListener('admin-auth-change', refreshAuth)
  window.addEventListener('storage', refreshAuth)
})

onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('admin-auth-change', refreshAuth)
  window.removeEventListener('storage', refreshAuth)
})

watch(displaySitemap, () => {
  if (!loading.value) setupScrollSpy()
})

function setupScrollSpy() {
  observer?.disconnect()
  const sections = document.querySelectorAll('.sitemap-section[id]')
  if (!sections.length) return
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          activeSection.value = e.target.id.replace('cat-', '')
        }
      }
    },
    { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
  )
  sections.forEach((el) => observer.observe(el))
}

function scrollToSection(slug) {
  const el = document.getElementById(`cat-${slug}`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function submitSearch() {
  const q = keyword.value.trim()
  if (!q) return
  router.push({ name: 'portal-search', query: { q } })
}
</script>

<template>
  <div class="portal-home" :class="{ 'is-editing': editMode }">
    <div v-if="isAdmin" class="admin-home-bar">
      <template v-if="!editMode">
        <button type="button" class="btn btn-admin-edit" @click="toggleEditMode">编辑首页</button>
      </template>
      <template v-else>
        <span class="edit-badge">编辑模式</span>
        <button type="button" class="btn btn-primary btn-sm" :disabled="saving" @click="saveHomepage">
          {{ saving ? '保存中…' : '保存更改' }}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="saving" @click="toggleEditMode">取消</button>
        <span v-if="saveMsg" class="save-ok">{{ saveMsg }}</span>
        <span v-if="saveErr" class="save-err">{{ saveErr }}</span>
      </template>
    </div>

    <div class="home-layout page-wide">
      <div class="home-main">
        <section class="hero card">
          <div class="hero-content">
            <h1>承德本地综合门户</h1>
            <p class="hero-lead">
              招聘求职 · 文旅美食 · 便民服务 · 同城交易 — 一站式本地生活服务平台
            </p>
            <form class="hero-search" @submit.prevent="submitSearch">
              <input
                v-model="keyword"
                type="search"
                placeholder="搜索岗位、服务、美食…"
                maxlength="50"
                autocomplete="off"
              />
              <button type="submit" class="btn btn-primary">搜索</button>
            </form>
            <div class="hero-actions">
              <RouterLink to="/publish" class="btn btn-primary">立即发布信息</RouterLink>
              <RouterLink to="/recruitment" class="btn btn-ghost">浏览招聘</RouterLink>
            </div>
          </div>
        </section>

        <section class="sitemap-head">
          <div class="sitemap-head-row">
            <div>
              <h2 class="section-head">全部功能</h2>
              <p class="section-sub">
                共 {{ displayTotalSubs || '—' }} 个二级类目，按一级分类分组，点击直达对应栏目
              </p>
            </div>
            <button
              v-if="editMode"
              type="button"
              class="btn btn-ghost btn-sm"
              @click="openAddTagModal"
            >
              + 添加标签
            </button>
          </div>
        </section>

        <p v-if="loading" class="loading-hint">加载功能导航…</p>
        <div v-else class="sitemap-sections">
          <article
            v-for="cat in displaySitemap"
            :id="`cat-${cat.slug}`"
            :key="cat.slug"
            class="sitemap-section card"
            :class="{ 'section-editable': editMode }"
          >
            <header class="sitemap-cat-head">
              <RouterLink :to="cat.path" class="sitemap-cat-title">
                <span class="cat-icon" aria-hidden="true">{{ cat.icon }}</span>
                {{ cat.label }}
              </RouterLink>
              <span class="cat-count">{{ cat.total_subs }} 项</span>
            </header>
            <div v-for="group in cat.groups" :key="`${cat.slug}-${group.name}`" class="sub-group">
              <h3 class="sub-group-name">{{ group.name }}</h3>
              <div class="sub-tags">
                <div
                  v-for="sub in group.items"
                  :key="sub.slug"
                  class="sub-tag-wrap"
                >
                  <RouterLink
                    :to="editMode ? '#' : sub.path"
                    class="sub-tag"
                    :class="{ 'sub-tag--custom': sub.is_custom, 'sub-tag--edit': editMode }"
                    @click="editMode && $event.preventDefault()"
                  >
                    <span class="sub-tag-icon" aria-hidden="true">{{ sub.icon }}</span>
                    {{ sub.label }}
                  </RouterLink>
                  <button
                    v-if="editMode"
                    type="button"
                    class="tag-del"
                    title="从首页移除"
                    @click="hideTag(sub.slug)"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>

        <section class="dual-section" :class="{ 'section-editable': editMode }">
          <div class="dual-header">
            <div class="dual-title-wrap">
              <h2 class="dual-title">最新招聘</h2>
              <button v-if="editMode" type="button" class="btn btn-ghost btn-sm" @click="showAddJob = true">
                + 添加
              </button>
            </div>
            <div class="dual-title-wrap">
              <h2 class="dual-title">最新信息</h2>
              <button v-if="editMode" type="button" class="btn btn-ghost btn-sm" @click="showAddListing = true">
                + 添加
              </button>
            </div>
            <RouterLink to="/convenience" class="dual-more">更多 →</RouterLink>
          </div>
          <div class="dual-columns">
            <div class="col">
              <p v-if="loading" class="loading-hint">加载中…</p>
              <ul v-else-if="!(editMode ? draftJobs : latestJobs).length" class="card empty">暂无招聘</ul>
              <ul v-else class="mini-list">
                <li
                  v-for="j in editMode ? draftJobs : latestJobs"
                  :key="j.job_id"
                  class="card mini-card"
                  :class="{ 'mini-card--edit': editMode }"
                >
                  <RouterLink
                    :to="editMode ? '#' : { name: 'job-detail', params: { jobId: j.job_id } }"
                    class="mini-title"
                    @click="editMode && $event.preventDefault()"
                  >
                    <span v-if="j.is_pinned" class="pin-badge">置顶</span>
                    <ListingTypeBadge :type="j.listing_type || 1" />
                    {{ j.job_name }}
                  </RouterLink>
                  <p class="mini-meta">{{ j.salary }} · {{ j.company_name || '个人求职' }}</p>
                  <button
                    v-if="editMode"
                    type="button"
                    class="item-del"
                    title="移除"
                    @click="removeJob(j.job_id)"
                  >
                    移除
                  </button>
                </li>
              </ul>
            </div>
            <div class="col">
              <p v-if="loading" class="loading-hint">加载中…</p>
              <ul v-else-if="!(editMode ? draftListings : latestListings).length" class="card empty">暂无信息</ul>
              <ul v-else class="mini-list">
                <li
                  v-for="l in editMode ? draftListings : latestListings"
                  :key="l.listing_id"
                  class="card mini-card"
                  :class="{ 'mini-card--edit': editMode }"
                >
                  <RouterLink
                    :to="editMode ? '#' : { name: 'listing-detail', params: { listingId: l.listing_id } }"
                    class="mini-title"
                    @click="editMode && $event.preventDefault()"
                  >
                    {{ l.title }}
                  </RouterLink>
                  <p class="mini-meta">{{ l.price || '面议' }}</p>
                  <button
                    v-if="editMode"
                    type="button"
                    class="item-del"
                    title="移除"
                    @click="removeListing(l.listing_id)"
                  >
                    移除
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      <aside v-if="displaySitemap.length" class="home-sidenav" aria-label="功能分类导航">
        <div class="sidenav-inner card">
          <p class="sidenav-title">快速导航</p>
          <nav class="sidenav-list">
            <button
              v-for="cat in displaySitemap"
              :key="cat.slug"
              type="button"
              class="sidenav-item"
              :class="{ active: activeSection === cat.slug }"
              @click="scrollToSection(cat.slug)"
            >
              <span class="sidenav-icon" aria-hidden="true">{{ cat.icon }}</span>
              <span class="sidenav-label">{{ cat.label }}</span>
              <span class="sidenav-count">{{ cat.total_subs }}</span>
            </button>
          </nav>
        </div>
      </aside>
    </div>

    <!-- 添加标签 -->
    <div v-if="showAddTag" class="modal-overlay" @click.self="showAddTag = false">
      <div class="modal card modal-wide">
        <h3>添加二级标签</h3>

        <section class="modal-section">
          <h4>新建自定义标签</h4>
          <p class="modal-hint">1～4 个字，选择所属一级分类后立即创建并展示在首页</p>
          <div class="create-tag-form">
            <select v-model="newTagCategory" class="create-tag-select">
              <option v-for="c in publishCategories" :key="c.slug" :value="c.slug">
                {{ c.label }}
              </option>
            </select>
            <input
              v-model="newTagLabel"
              maxlength="4"
              placeholder="标签名称"
              class="create-tag-input"
            />
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="createTagBusy"
              @click="createCustomTag"
            >
              {{ createTagBusy ? '创建中…' : '创建' }}
            </button>
          </div>
          <p v-if="createTagErr" class="create-tag-err">{{ createTagErr }}</p>
        </section>

        <section v-if="hiddenTagOptions.length" class="modal-section">
          <h4>恢复已隐藏标签</h4>
          <p class="modal-hint">点击即可重新展示在首页</p>
          <ul class="picker-list">
            <li v-for="t in hiddenTagOptions" :key="t.slug">
              <button type="button" class="picker-item" @click="restoreTag(t.slug)">
                <span>{{ t.icon }} {{ t.label }}</span>
                <small>{{ t.category }} · {{ t.group }}</small>
              </button>
            </li>
          </ul>
        </section>

        <button type="button" class="btn btn-ghost" @click="showAddTag = false">关闭</button>
      </div>
    </div>

    <!-- 添加招聘 -->
    <div v-if="showAddJob" class="modal-overlay" @click.self="showAddJob = false">
      <div class="modal card">
        <h3>添加最新招聘</h3>
        <form class="modal-search" @submit.prevent="runJobSearch">
          <input v-model="jobSearchQ" type="search" placeholder="搜索岗位名称或企业…" />
          <button type="submit" class="btn btn-primary btn-sm">搜索</button>
        </form>
        <p v-if="searchBusy" class="loading-hint">搜索中…</p>
        <ul v-else class="picker-list">
          <li v-for="j in jobSearchResults" :key="j.job_id">
            <button type="button" class="picker-item" @click="addJob(j)">
              <span>{{ j.job_name }}</span>
              <small>{{ j.salary }} · {{ j.company_name || '个人求职' }}</small>
            </button>
          </li>
        </ul>
        <button type="button" class="btn btn-ghost" @click="showAddJob = false">关闭</button>
      </div>
    </div>

    <!-- 添加信息 -->
    <div v-if="showAddListing" class="modal-overlay" @click.self="showAddListing = false">
      <div class="modal card">
        <h3>添加最新信息</h3>
        <form class="modal-search" @submit.prevent="runListingSearch">
          <input v-model="listingSearchQ" type="search" placeholder="搜索信息标题…" />
          <button type="submit" class="btn btn-primary btn-sm">搜索</button>
        </form>
        <p v-if="searchBusy" class="loading-hint">搜索中…</p>
        <ul v-else class="picker-list">
          <li v-for="l in listingSearchResults" :key="l.listing_id">
            <button type="button" class="picker-item" @click="addListing(l)">
              <span>{{ l.title }}</span>
              <small>{{ l.price || '面议' }}</small>
            </button>
          </li>
        </ul>
        <button type="button" class="btn btn-ghost" @click="showAddListing = false">关闭</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-home-bar {
  position: sticky;
  top: 3.5rem;
  z-index: 90;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.5rem 1rem;
  background: linear-gradient(90deg, #fff7ed, #ffedd5);
  border-bottom: 1px solid #fdba74;
}
.btn-admin-edit {
  padding: 0.4rem 0.85rem;
  border-radius: 8px;
  border: 1px solid #fdba74;
  background: #fff;
  color: #c2410c;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
}
.btn-admin-edit:hover {
  background: #ffedd5;
}
.edit-badge {
  font-size: 0.78rem;
  font-weight: 700;
  color: #c2410c;
  background: #fff;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}
.btn-sm {
  padding: 0.35rem 0.65rem;
  font-size: 0.82rem;
}
.save-ok {
  font-size: 0.82rem;
  color: var(--color-accent-green);
}
.save-err {
  font-size: 0.82rem;
  color: #dc2626;
}
.is-editing .section-editable {
  outline: 2px dashed #fdba74;
  outline-offset: 4px;
  border-radius: var(--radius-md);
}
.sitemap-head-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}
.sub-tag-wrap {
  position: relative;
  display: inline-flex;
}
.sub-tag--edit {
  padding-right: 1.5rem;
}
.tag-del {
  position: absolute;
  top: -0.35rem;
  right: -0.25rem;
  width: 1.1rem;
  height: 1.1rem;
  border: none;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  font-size: 0.85rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-card--edit {
  position: relative;
  padding-bottom: 2rem;
}
.item-del {
  position: absolute;
  right: 0.75rem;
  bottom: 0.5rem;
  padding: 0.15rem 0.45rem;
  font-size: 0.72rem;
  border: 1px solid #fca5a5;
  background: #fef2f2;
  color: #dc2626;
  border-radius: 4px;
  cursor: pointer;
}
.dual-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  background: rgba(15, 39, 68, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.modal {
  width: min(100%, 420px);
  max-height: 80vh;
  overflow-y: auto;
  padding: 1.25rem;
}
.modal h3 {
  margin: 0 0 0.75rem;
}
.modal-wide {
  width: min(100%, 460px);
}
.modal-section {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}
.modal-section:last-of-type {
  border-bottom: none;
  margin-bottom: 0.75rem;
}
.modal-section h4 {
  margin: 0 0 0.35rem;
  font-size: 0.92rem;
}
.create-tag-form {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.create-tag-select {
  flex: 1 1 120px;
  min-width: 100px;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
}
.create-tag-input {
  flex: 1 1 80px;
  min-width: 72px;
  max-width: 100px;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
}
.create-tag-err {
  margin: 0.4rem 0 0;
  font-size: 0.82rem;
  color: #dc2626;
}
.modal-hint {
  font-size: 0.85rem;
  color: var(--color-text-tertiary);
  margin: 0 0 0.75rem;
}
.modal-search {
  display: flex;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
}
.modal-search input {
  flex: 1;
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
}
.picker-list {
  list-style: none;
  padding: 0;
  margin: 0 0 0.75rem;
  max-height: 280px;
  overflow-y: auto;
}
.picker-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
  text-align: left;
  cursor: pointer;
  margin-bottom: 0.35rem;
  font: inherit;
}
.picker-item:hover {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
}
.picker-item small {
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  margin-top: 0.15rem;
}

.page-wide {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.25rem 1rem 2.5rem;
}
.home-layout {
  display: grid;
  grid-template-columns: 1fr 200px;
  gap: 1.25rem;
  align-items: start;
}
.home-main {
  min-width: 0;
}
.hero {
  background: linear-gradient(135deg, #fff 0%, var(--color-brand-soft) 100%);
  padding: 2rem 1.75rem;
  margin-bottom: 1.25rem;
  border: 1px solid var(--color-brand-muted);
}
.hero h1 {
  font-size: 1.85rem;
  margin-bottom: 0.5rem;
}
.hero-lead {
  color: var(--color-text-secondary);
  max-width: 52ch;
  margin: 0 0 1rem;
  line-height: 1.6;
}
.hero-search {
  display: flex;
  gap: 0.5rem;
  max-width: 520px;
  margin-bottom: 1rem;
}
.hero-search input {
  flex: 1;
  min-width: 0;
  padding: 0.6rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
  background: #fff;
}
.hero-actions {
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
}
.section-head {
  font-size: 1.15rem;
  margin-bottom: 0.25rem;
}
.section-sub {
  font-size: 0.88rem;
  color: var(--color-text-tertiary);
  margin: 0;
}
.sitemap-sections {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
}
.sitemap-section {
  padding: 1.1rem 1.25rem;
  scroll-margin-top: 5rem;
}
.sitemap-cat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.85rem;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--color-border);
}
.sitemap-cat-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.05rem;
  font-weight: 700;
  text-decoration: none;
  color: var(--color-navy-800);
}
.sitemap-cat-title:hover {
  color: var(--color-brand);
}
.cat-icon {
  font-size: 1.35rem;
  line-height: 1;
}
.cat-count {
  font-size: 0.78rem;
  color: var(--color-text-tertiary);
  background: var(--color-brand-soft);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}
.sub-group {
  margin-bottom: 0.85rem;
}
.sub-group:last-child {
  margin-bottom: 0;
}
.sub-group-name {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  margin: 0 0 0.45rem;
}
.sub-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.sub-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.65rem;
  font-size: 0.82rem;
  font-weight: 500;
  text-decoration: none;
  color: var(--color-navy-800);
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  transition: border-color 0.15s, background 0.15s;
}
.sub-tag:hover {
  border-color: var(--color-brand);
  background: var(--color-brand-soft);
  color: var(--color-brand);
}
.sub-tag--custom {
  border-style: dashed;
}
.sub-tag-icon {
  font-size: 0.95rem;
  line-height: 1;
}
.home-sidenav {
  position: sticky;
  top: 5rem;
  max-height: calc(100vh - 6rem);
  overflow-y: auto;
}
.sidenav-inner {
  padding: 0.75rem 0.5rem;
}
.sidenav-title {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0 0.5rem 0.5rem;
}
.sidenav-list {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}
.sidenav-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  padding: 0.45rem 0.5rem;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font: inherit;
  font-size: 0.82rem;
  text-align: left;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: background 0.15s, color 0.15s;
}
.sidenav-item:hover,
.sidenav-item.active {
  background: var(--color-brand-soft);
  color: var(--color-brand);
}
.sidenav-icon {
  font-size: 1rem;
  flex-shrink: 0;
}
.sidenav-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sidenav-count {
  font-size: 0.68rem;
  color: var(--color-text-tertiary);
  background: rgba(0, 0, 0, 0.05);
  padding: 0.1rem 0.35rem;
  border-radius: 999px;
}
.dual-section {
  margin-bottom: 2rem;
}
.dual-header {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}
.dual-title {
  font-size: 1.05rem;
  margin: 0;
}
.dual-more {
  font-size: 0.9rem;
  font-weight: 600;
  white-space: nowrap;
}
.dual-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}
.mini-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.mini-card {
  padding: 0.75rem 1rem;
}
.mini-title {
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.pin-badge {
  font-size: 0.68rem;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #f59e0b, #ef4444);
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}
.mini-meta {
  margin: 0.3rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-secondary);
}
.empty {
  text-align: center;
  padding: 1.5rem;
  color: var(--color-text-tertiary);
}

@media (max-width: 960px) {
  .home-layout {
    grid-template-columns: 1fr;
  }
  .home-sidenav {
    position: static;
    max-height: none;
    order: -1;
  }
  .sidenav-list {
    flex-direction: row;
    flex-wrap: wrap;
  }
  .sidenav-item {
    width: auto;
    flex: 1 1 calc(33% - 0.5rem);
    min-width: 5.5rem;
  }
  .sidenav-count {
    display: none;
  }
}

@media (max-width: 768px) {
  .dual-header {
    grid-template-columns: 1fr auto;
  }
  .dual-header .dual-title-wrap:last-of-type {
    display: none;
  }
  .dual-columns {
    grid-template-columns: 1fr;
  }
}
</style>
