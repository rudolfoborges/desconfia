import { BrowserClient, defaultStackParser, httpContextIntegration, linkedErrorsIntegration, makeFetchTransport, Scope } from '@sentry/browser'
import type { Send } from './report'

/** Hides the addresses of the network, which may come in an error of the voice. */
const clean = (text: string) => text.replace(/\b\d{1,3}(\.\d{1,3}){3}\b|\b([\da-f]{1,4}:){3,}[\da-f:]*/gi, '…')

/** Turns Sentry on by hand, only for errors: the ready-made way wraps every timer and every frame, and watches the clicks. */
export function connect(dsn: string, file: string): Send {
  const client = new BrowserClient({
    dsn,
    // The name that the build gives to the file says which version this is.
    release: `page@${/index-([\w-]+)\.js/.exec(file)?.[1] ?? 'dev'}`,
    environment: 'production',
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [httpContextIntegration(), linkedErrorsIntegration()],
    // Without this, version 11 collects everything, even the address of the person on the network.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: { request: { allow: ['user-agent'] }, response: false }, httpBodies: [], urlQueryParams: false },
    beforeSend(event) {
      if (event.request?.url) event.request.url = event.request.url.replace(/[?#].*/, '')
      delete event.request?.headers?.Referer
      for (const x of event.exception?.values ?? []) x.value = clean(x.value ?? '')
      return event
    },
  })
  const scope = new Scope()
  scope.setClient(client)
  client.init()
  return (error, tags) => {
    const own = scope.clone()
    own.setTags(tags)
    own.captureException(error, { mechanism: { type: 'generic', handled: tags.where !== 'page' && tags.where !== 'promise' } })
  }
}
