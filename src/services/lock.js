// The optional Thread Log lock (design §4.1, §6). A privacy screen against
// someone who picks up the device, NOT encryption: the entries themselves
// stay readable to anyone with access to the browser's storage, and the
// interface says so.
//
// Only a salted PBKDF2 hash of the passcode is kept, under tsumugi:logLock.
import { readSetting, removeSetting, writeSetting } from './settings.js'

export const MIN_PASSCODE_LENGTH = 4
export const ITERATIONS = 200_000
const KEY = 'logLock'

export class WrongPasscodeError extends Error {
  constructor() {
    super('Wrong passcode')
    this.name = 'WrongPasscodeError'
  }
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.codePointAt(0))

export const isAcceptablePasscode = (passcode) => typeof passcode === 'string' && passcode.length >= MIN_PASSCODE_LENGTH

async function derive(passcode, salt, iterations) {
  const subtle = globalThis.crypto.subtle
  const key = await subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits'])
  return toBase64(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256))
}

/** A stored lock record, or null when there is none (or it is unreadable). */
export function readLock() {
  const lock = readSetting(KEY)
  const ok =
    lock &&
    typeof lock === 'object' &&
    typeof lock.salt === 'string' &&
    typeof lock.hash === 'string' &&
    Number.isInteger(lock.iterations) &&
    lock.iterations > 0
  return ok ? lock : null
}

export async function setPasscode(passcode, iterations = ITERATIONS) {
  if (!isAcceptablePasscode(passcode)) throw new Error('Passcode too short')
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const lock = { salt: toBase64(salt), hash: await derive(passcode, salt, iterations), iterations }
  if (!writeSetting(KEY, lock)) throw new Error('This browser blocked saving the lock')
  return lock
}

/** Resolves when the passcode matches the stored lock; rejects otherwise. */
export async function checkPasscode(passcode, lock = readLock()) {
  if (!lock) return
  const hash = await derive(String(passcode), fromBase64(lock.salt), lock.iterations)
  if (hash !== lock.hash) throw new WrongPasscodeError()
}

export async function removePasscode(passcode) {
  await checkPasscode(passcode)
  removeSetting(KEY)
}

/** Remove the lock without the passcode: only together with deleting the thread. */
export function forgetLock() {
  removeSetting(KEY)
}
