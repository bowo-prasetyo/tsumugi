import { beforeEach, describe, expect, it } from 'vitest'
import { WrongPasscodeError, checkPasscode, forgetLock, readLock, removePasscode, setPasscode } from '../src/services/lock.js'
import { useLogLock } from '../src/composables/useLogLock.js'

beforeEach(() => {
  localStorage.clear() // test setup only
  useLogLock().refresh()
})

describe('the Thread Log lock (design §4.1)', () => {
  it('keeps only a salted hash of the passcode, under the tsumugi: prefix', async () => {
    await setPasscode('river stone', 1000)
    const raw = localStorage.getItem('tsumugi:logLock')
    expect(raw).not.toContain('river stone')
    expect(readLock()).toMatchObject({ iterations: 1000 })
    expect(Object.keys(localStorage)).toEqual(['tsumugi:logLock'])
  })

  it('checks the passcode', async () => {
    await setPasscode('1234', 1000)
    await expect(checkPasscode('1234')).resolves.toBeUndefined()
    await expect(checkPasscode('4321')).rejects.toBeInstanceOf(WrongPasscodeError)
  })

  it('salts each passcode differently', async () => {
    const a = await setPasscode('1234', 1000)
    const b = await setPasscode('1234', 1000)
    expect(a.salt).not.toBe(b.salt)
    expect(a.hash).not.toBe(b.hash)
  })

  it('refuses a short passcode', async () => {
    await expect(setPasscode('123')).rejects.toThrow()
    expect(readLock()).toBeNull()
  })

  it('removes the lock only with the passcode, or by forgetting it with the thread', async () => {
    await setPasscode('1234', 1000)
    await expect(removePasscode('0000')).rejects.toBeInstanceOf(WrongPasscodeError)
    expect(readLock()).not.toBeNull()
    await removePasscode('1234')
    expect(readLock()).toBeNull()
    await setPasscode('1234', 1000)
    forgetLock()
    expect(readLock()).toBeNull()
  })

  it('ignores an unreadable record', () => {
    localStorage.setItem('tsumugi:logLock', '"on"')
    expect(readLock()).toBeNull()
  })

  it('starts locked when a passcode is set, and unlocks only in memory', async () => {
    const lock = useLogLock()
    expect(lock.state.status).toBe('none')
    await lock.enable('1234')
    expect(lock.state.status).toBe('unlocked')
    lock.lockNow()
    expect(lock.state.status).toBe('locked')
    await expect(lock.unlock('nope')).rejects.toBeInstanceOf(WrongPasscodeError)
    expect(lock.state.status).toBe('locked')
    await lock.unlock('1234')
    expect(lock.state.status).toBe('unlocked')
    lock.refresh() // as after a reload
    expect(lock.state.status).toBe('locked')
    lock.reset()
    expect(lock.state.status).toBe('none')
    expect(readLock()).toBeNull()
  })
})
