/**
 * What breaks on the device of whoever plays goes to Sentry, because nobody opens the console on a phone.
 * Only the published page has VITE_SENTRY. In the others, none of this exists.
 * This file is the first import of main.ts, so that it also hears what breaks while the others load.
 */

type Tags = Record<string, string | number | boolean>
export type Send = (error: Error, tags: Tags) => void

const DSN = import.meta.env.VITE_SENTRY as string | undefined
/** The free plan has 5,000 errors a month for everybody, and a failure in the drawing repeats 60 times a second. */
const MOST = 10

const seen = new Set<string>()
const waiting: [Error, Tags][] = []
let send: Send | undefined
let about: () => Tags = () => ({})

/** Says what goes along with each error: how the match was. Never the name of the person or the secret role. */
export function describe(tags: () => Tags) {
  about = tags
}

/** Tells Sentry about an error that the game already dealt with. */
export function report(where: string, error: unknown) {
  if (!DSN) return
  // Without permission, or giving up halfway, nothing broke.
  if (!(error instanceof Error) || error.name === 'NotAllowedError' || error.name === 'AbortError') return
  if (/-extension:\/\//.test(error.stack ?? '')) return
  const key = `${error.name}: ${error.message}`
  if (seen.has(key) || seen.size >= MOST) return
  seen.add(key)
  let tags: Tags = { where }
  try {
    tags = { ...about(), where }
  } catch {
    // The error matters more than what goes along with it.
  }
  if (send) send(error, tags)
  else waiting.push([error, tags])
}

if (DSN) {
  addEventListener('error', (e) => report('page', e.error))
  addEventListener('unhandledrejection', (e) => report('promise', e.reason))
  document.querySelector('#view')?.addEventListener('webglcontextlost', () => report('screen', new Error('WebGL context lost')))
  // A file apart: whoever plays does not wait for it.
  import('./sentry').then(({ connect }) => {
    send = connect(DSN, import.meta.url)
    for (const [error, tags] of waiting.splice(0)) send(error, tags)
  }, () => {})
}
