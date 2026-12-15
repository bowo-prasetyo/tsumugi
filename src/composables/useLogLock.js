// The Thread Log lock's state (design §4.1). Whether the log is unlocked
// lives only in this module's memory: a reload, a closed tab or ten minutes
// out of sight locks it again.
import { reactive, readonly } from 'vue'
import { checkPasscode, forgetLock, readLock, removePasscode, setPasscode } from '../services/lock.js'

/** Minutes a hidden tab stays unlocked before the log locks itself. */
export const AUTO_LOCK_MINUTES = 10

const state = reactive({
  // 'none' (no passcode), 'locked' or 'unlocked'
  status: readLock() ? 'locked' : 'none',
})
let hiddenTimer = null
let hiddenAt = null

function lockNow() {
  if (state.status === 'unlocked') state.status = 'locked'
}

if (typeof document !== 'undefined') {
  const limit = AUTO_LOCK_MINUTES * 60_000
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hiddenTimer)
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      if (state.status === 'unlocked') hiddenTimer = setTimeout(lockNow, limit)
    } else {
      // Timers in background tabs can be delayed, so check the clock as well.
      if (hiddenAt !== null && Date.now() - hiddenAt >= limit) lockNow()
      hiddenAt = null
    }
  })
}

export function useLogLock() {
  return {
    state: readonly(state),
    lockNow,
    async unlock(passcode) {
      await checkPasscode(passcode)
      state.status = 'unlocked'
    },
    async enable(passcode) {
      await setPasscode(passcode)
      state.status = 'unlocked'
    },
    async disable(passcode) {
      await removePasscode(passcode)
      state.status = 'none'
    },
    /** After the thread was deleted because the passcode was forgotten, or after clear-all. */
    reset() {
      forgetLock()
      state.status = 'none'
    },
    /** Re-read the stored lock, e.g. in tests. */
    refresh() {
      state.status = readLock() ? 'locked' : 'none'
    },
  }
}
