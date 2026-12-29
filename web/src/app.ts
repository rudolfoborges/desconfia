import { roomIn } from './net'

/** The game installed as an app, with the same files as the site. Capacitor puts this object in the page before any script, and no browser has it. */
export const inApp = !!(window as { Capacitor?: { isNativePlatform?(): boolean } }).Capacitor?.isNativePlatform?.()

const LAUNCHED = 'desconfia:launched'

/** Hears the back button and the invitations. `back` answers false when there is nothing left to go back from. */
export async function attend(back: () => boolean) {
  const { App } = await import('@capacitor/app')
  const open = (url: string) => {
    const code = roomIn(url)
    if (code && code !== roomIn(location.pathname)) location.href = `/s/${code}`
  }
  void App.addListener('backButton', () => back() || void App.minimizeApp())
  void App.addListener('appUrlOpen', ({ url }) => open(url))
  // The app repeats this address every time the page loads, even after the person leaves that room.
  const url = (await App.getLaunchUrl())?.url
  if (!url || sessionStorage.getItem(LAUNCHED) === url) return
  sessionStorage.setItem(LAUNCHED, url)
  open(url)
}

/** The page inside an Android app has no `navigator.share`. */
export const canShare = () => inApp || !!navigator.share

export async function share(data: { title: string; text: string; url: string }) {
  if (!inApp) return navigator.share(data)
  const { Share } = await import('@capacitor/share')
  await Share.share(data).catch((e: Error) => {
    if (e.message !== 'Share canceled') throw e
  })
}
