/**
 * Panel settings shared between the view (`panel.tsx`) and the client wiring
 * (`index.ts`), kept in a module so the tab-type `canOpen` — evaluated inside
 * the Cordis effect at open time — sees the live value without a re-registration.
 *
 * Persisted in localStorage like the send mode and custom actions (there is no
 * public client-side Host-Config read surface).
 */

/** When true, the panel takes over every `.md`/`.txt` file open across the product. */
const REPLACE_KEY = 'just-edit-review:replace'
let replacePreview = false
const listeners = new Set<() => void>()

/** Read the persisted takeover flag into the module value (call once at activation). */
export function loadReplacePreview(): boolean {
  try { replacePreview = localStorage.getItem(REPLACE_KEY) === '1' } catch { replacePreview = false }
  return replacePreview
}

export function getReplacePreview(): boolean {
  return replacePreview
}

/** Flip the takeover flag and persist it. */
export function setReplacePreview(value: boolean): void {
  replacePreview = value
  try {
    if (value) localStorage.setItem(REPLACE_KEY, '1')
    else localStorage.removeItem(REPLACE_KEY)
  } catch { /* storage best-effort */ }
  // Keep every surface (panel gear, plugin settings page) in step.
  for (const listener of listeners) listener()
}

/** Observe takeover-flag changes from any surface. */
export function subscribeReplace(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Live file watching (the `changes` streams): off means no long-lived stream is
 * held open. Worth having because the Remote mux shares one socket for every
 * stream, and a congested tunnel (an frp link) pauses **all** streams once its
 * write queue backs up — a user on such a link can trade automatic refresh for a
 * responsive panel.
 */
const WATCH_KEY = 'just-edit-review:watch'
let watchEnabled = true
const watchListeners = new Set<() => void>()

/** Read the persisted watching flag into the module value (call once at activation). */
export function loadWatchEnabled(): boolean {
  try { watchEnabled = localStorage.getItem(WATCH_KEY) !== '0' } catch { watchEnabled = true }
  return watchEnabled
}

export function getWatchEnabled(): boolean {
  return watchEnabled
}

/** Flip watching and persist it. */
export function setWatchEnabled(value: boolean): void {
  watchEnabled = value
  try {
    if (value) localStorage.removeItem(WATCH_KEY)
    else localStorage.setItem(WATCH_KEY, '0')
  } catch { /* storage best-effort */ }
  for (const listener of watchListeners) listener()
}

/** Observe watching changes from any surface. */
export function subscribeWatch(listener: () => void): () => void {
  watchListeners.add(listener)
  return () => { watchListeners.delete(listener) }
}

/**
 * Shift-click window. A `dsh-resource://file/...` open fired by a click runs
 * `canOpen` synchronously inside that click, so a timestamp captured on a
 * document-level capture listener is still fresh when the claim is decided.
 * This lets a Shift+click open a manuscript in the panel even when the takeover
 * flag is off, with no need to read the path back out of the DOM.
 */
let lastShiftClickAt = 0

export function noteShiftClick(): void {
  lastShiftClickAt = Date.now()
}

/** Whether a Shift-click happened within `windowMs` (covers the synchronous open). */
export function shiftClickActive(windowMs = 400): boolean {
  return Date.now() - lastShiftClickAt <= windowMs
}
