<script setup>
// The optional Thread Log lock (design §4.1). When the log is locked this is
// the unlock form, with a way out for a forgotten passcode; otherwise it is a
// panel to set or remove the passcode, or to lock now.
import { computed, nextTick, ref } from 'vue'
import { useI18n } from '../i18n/index.js'
import { useLogLock, AUTO_LOCK_MINUTES } from '../composables/useLogLock.js'
import { MIN_PASSCODE_LENGTH, WrongPasscodeError, isAcceptablePasscode } from '../services/lock.js'
import { clearThreads } from '../services/storage.js'

const emit = defineEmits(['message', 'cleared'])
const { t } = useI18n()
const lock = useLogLock()

const mode = ref(null) // null, 'set', 'remove' or 'forgot'
const current = ref('')
const first = ref('')
const second = ref('')
const reveal = ref(false)
const busy = ref(false)
const error = ref('')
const firstField = ref(null)
const inputType = computed(() => (reveal.value ? 'text' : 'password'))

function reset() {
  current.value = first.value = second.value = ''
  error.value = ''
}

function open(next) {
  reset()
  mode.value = next
  nextTick(() => firstField.value?.focus())
}

function close() {
  reset()
  mode.value = null
}

async function run(task) {
  busy.value = true
  error.value = ''
  try {
    await task()
    return true
  } catch (e) {
    error.value = e instanceof WrongPasscodeError ? t('lock.wrong') : String(e?.message ?? e)
    return false
  } finally {
    busy.value = false
  }
}

async function submitUnlock() {
  if (!current.value) return
  if (await run(() => lock.unlock(current.value))) reset()
}

async function submitSet() {
  if (!isAcceptablePasscode(first.value)) error.value = t('lock.tooShort', { n: MIN_PASSCODE_LENGTH })
  else if (first.value !== second.value) error.value = t('lock.mismatch')
  else if (await run(() => lock.enable(first.value))) {
    close()
    emit('message', t('lock.enabled'))
  }
}

async function submitRemove() {
  if (!current.value) return
  if (await run(() => lock.disable(current.value))) {
    close()
    emit('message', t('lock.removed'))
  }
}

async function confirmForgot() {
  if (
    await run(async () => {
      await clearThreads()
      lock.reset()
    })
  ) {
    close()
    emit('cleared')
    emit('message', t('lock.forgotDone'))
  }
}
</script>

<template>
  <!-- Locked: the only way in is the passcode, or deleting the thread. -->
  <section v-if="lock.state.status === 'locked'" class="panel" aria-labelledby="unlock-title">
    <h2 id="unlock-title">{{ t('lock.lockedTitle') }}</h2>
    <p class="muted">{{ t('lock.lockedIntro') }}</p>
    <form class="fields" @submit.prevent="submitUnlock">
      <label>
        <span>{{ t('lock.passcode') }}</span>
        <input v-model="current" :type="inputType" autocomplete="current-password" :disabled="busy" />
      </label>
      <label class="small check"><input v-model="reveal" type="checkbox" /> {{ t('lock.show') }}</label>
      <p v-if="error" class="error small" role="alert">{{ error }}</p>
      <p v-if="busy" class="muted small" role="status">{{ t('lock.working') }}</p>
      <div class="row">
        <button type="submit" class="primary" :disabled="busy || !current">{{ t('lock.unlock') }}</button>
      </div>
    </form>

    <div class="forgot">
      <button v-if="mode !== 'forgot'" type="button" class="quiet" @click="open('forgot')">{{ t('lock.forgot') }}</button>
      <div v-else role="group" :aria-label="t('lock.forgot')">
        <p class="small">{{ t('lock.forgotIntro') }}</p>
        <p class="small">{{ t('lock.forgotConfirm') }}</p>
        <div class="row">
          <button type="button" class="danger" :disabled="busy" @click="confirmForgot">{{ t('lock.forgotYes') }}</button>
          <button type="button" @click="close">{{ t('common.cancel') }}</button>
        </div>
      </div>
    </div>
  </section>

  <section v-else class="panel" aria-labelledby="lock-title">
    <h2 id="lock-title">{{ t('lock.title') }}</h2>
    <p>{{ t('lock.intro') }}</p>
    <p class="small muted">{{ t('lock.honest') }}</p>

    <template v-if="lock.state.status === 'none'">
      <button v-if="mode !== 'set'" type="button" @click="open('set')">{{ t('lock.set') }}</button>
      <form v-else class="fields" @submit.prevent="submitSet">
        <label>
          <span>{{ t('lock.passcode') }}</span>
          <input ref="firstField" v-model="first" :type="inputType" autocomplete="new-password" :disabled="busy" />
        </label>
        <label>
          <span>{{ t('lock.confirm') }}</span>
          <input v-model="second" :type="inputType" autocomplete="new-password" :disabled="busy" />
        </label>
        <label class="small check"><input v-model="reveal" type="checkbox" /> {{ t('lock.show') }}</label>
        <p class="small muted">{{ t('lock.autoLock', { minutes: AUTO_LOCK_MINUTES }) }}</p>
        <p v-if="error" class="error small" role="alert">{{ error }}</p>
        <div class="row">
          <button type="submit" class="primary" :disabled="busy">{{ t('lock.enable') }}</button>
          <button type="button" @click="close">{{ t('common.cancel') }}</button>
        </div>
      </form>
    </template>

    <template v-else>
      <p class="small muted">{{ t('lock.autoLock', { minutes: AUTO_LOCK_MINUTES }) }}</p>
      <div v-if="mode !== 'remove'" class="row">
        <button type="button" @click="lock.lockNow()">{{ t('lock.lockNow') }}</button>
        <button type="button" class="quiet" @click="open('remove')">{{ t('lock.remove') }}</button>
      </div>
      <form v-else class="fields" @submit.prevent="submitRemove">
        <p class="small">{{ t('lock.removeIntro') }}</p>
        <label>
          <span>{{ t('lock.passcode') }}</span>
          <input ref="firstField" v-model="current" :type="inputType" autocomplete="current-password" :disabled="busy" />
        </label>
        <p v-if="error" class="error small" role="alert">{{ error }}</p>
        <div class="row">
          <button type="submit" class="danger" :disabled="busy || !current">{{ t('lock.remove') }}</button>
          <button type="button" @click="close">{{ t('common.cancel') }}</button>
        </div>
      </form>
    </template>
  </section>
</template>

<style scoped>
.fields { display: grid; gap: 0.75rem; }
.fields label:not(.check) { display: grid; gap: 0.25rem; }
.check { display: inline-flex; align-items: center; gap: 0.5rem; }
.row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.forgot { margin-top: 1rem; }
</style>
