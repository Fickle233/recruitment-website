<script setup>
import { onMounted, ref } from 'vue'
import { fetchUserProfile, updateUserProfile } from '@/api/portalApi'
import { sanitizePhoneInput } from '@/utils/formatters'

const form = ref({ nickname: '', contact_phone: '' })
const msg = ref('')
const err = ref('')

onMounted(async () => {
  try {
    const data = await fetchUserProfile()
    form.value.nickname = data.user.nickname || ''
    form.value.contact_phone = data.user.contact_phone || ''
  } catch (e) {
    err.value = e.message
  }
})

function onPhoneInput(e) {
  form.value.contact_phone = sanitizePhoneInput(e.target.value)
}

async function save() {
  msg.value = ''
  err.value = ''
  try {
    await updateUserProfile({
      nickname: form.value.nickname,
      contact_phone: sanitizePhoneInput(form.value.contact_phone),
    })
    msg.value = '已保存'
    window.dispatchEvent(new Event('portal-auth-change'))
  } catch (e) {
    err.value = e.message
  }
}
</script>

<template>
  <div class="page user-page">
    <h1>账号设置</h1>
    <form class="card" @submit.prevent="save">
      <div class="field">
        <label>昵称</label>
        <input v-model="form.nickname" maxlength="50" />
      </div>
      <div class="field">
        <label>联系电话</label>
        <input :value="form.contact_phone" inputmode="numeric" maxlength="11" @input="onPhoneInput" />
      </div>
      <p v-if="msg" class="ok">{{ msg }}</p>
      <p v-if="err" class="err">{{ err }}</p>
      <button type="submit" class="btn btn-primary">保存</button>
    </form>
  </div>
</template>

<style scoped>
.user-page { max-width: 480px; }
.ok { color: var(--color-accent-green); }
</style>
