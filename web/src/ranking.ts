import { characterOf } from './characters'
import { el } from './dom'
import type { End, Rank } from './types'

/** Why each point stayed secret until now, in the order they fall. The last three come together, because any of them gives the saboteur away. */
const secrets: Record<string, string>[] = [
  { informed: 'tinha lido a pista' },
  { right: 'acertou o crime' },
  { sharp: 'acusou a pessoa certa', bell: 'inocente de sino', saboteur: 'sabotou direitinho' },
]
/** The server counts this same time before another match may start: tellTime, in ranking.go. */
const FIRST = 1500
const EACH = 1700
/** The titles wait for the end, because one of them is only for the saboteur. The line keeps its place. */
const QUIET = '\u00a0'

const NS = 'http://www.w3.org/2000/svg'
export function crownIcon() {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', 'crown')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', 'Coroa')
  const p = document.createElementNS(NS, 'path')
  p.setAttribute('d', 'M2 7l5 4.5L12 3l5 8.5L22 7l-2.5 13h-15z')
  svg.append(p)
  return svg
}

const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`

interface Row { rank: Rank; li: HTMLElement; note: HTMLElement; total: HTMLElement; score: number }

/** The ranking opens with the points everybody already knew, and the secret ones fall one kind at a time. `fell` runs at each fall, and `done` when there is nothing else to tell. */
export function rankingList(e: End, you: number, { still = false, fell, done }: { still?: boolean; fell: (points: boolean) => void; done: () => void }) {
  const list = el('ol', 'ranking')
  const rows: Row[] = e.ranking.map((rank) => {
    const kept = (rank.kept ?? []).reduce((sum, k) => sum + k.points, 0)
    const score = rank.score - kept
    const note = el('span', '', QUIET)
    const total = el('b', '', `${score}`)
    const li = el('li', rank.id === you ? 'you' : '', el('strong', '', rank.name), note, total)
    li.style.setProperty('--tint', characterOf(rank.character).tint)
    return { rank, li, note, total, score }
  })
  // The server sends them in the final order, so a tie never changes places for nothing.
  const sort = () => rows.sort((a, b) => b.score - a.score || e.ranking.indexOf(a.rank) - e.ranking.indexOf(b.rank))
  const place = (slide: boolean) => {
    const before = new Map(rows.map((r) => [r, r.li.offsetTop]))
    list.append(...sort().map((r) => r.li))
    if (slide) for (const r of rows) {
      const jump = before.get(r)! - r.li.offsetTop
      if (jump) r.li.animate([{ transform: `translateY(${jump}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    }
  }
  const finish = () => {
    for (const { rank, li, note } of rows) {
      // The icon is for who has just won it. The ones from before are only counted, or it would look like everybody won.
      const { crown, crowns = 0 } = rank
      note.textContent = rank.title + (crowns > (crown ? 1 : 0) ? `, ${crowns} ${crowns > 1 ? 'coroas' : 'coroa'}` : '')
      li.classList.remove('fell')
      li.classList.toggle('culprit', rank.id === (e.saboteur || e.fallen))
      li.classList.toggle('crowned', !!crown)
      if (crown) li.querySelector('strong')!.append(el('i', '', crownIcon()))
    }
    done()
  }
  const steps = secrets.filter((why) => rows.some((r) => r.rank.kept?.some((k) => k.id in why)))
  if (still || !steps.length && !e.saboteur && !e.fallen) {
    for (const r of rows) r.total.textContent = `${r.score = r.rank.score}`
    place(false)
    finish()
    return list
  }
  place(false)
  const drop = (why: Record<string, string>) => {
    for (const r of rows) {
      const now = (r.rank.kept ?? []).filter((k) => k.id in why)
      const points = now.reduce((sum, k) => sum + k.points, 0)
      r.li.classList.toggle('fell', now.length > 0)
      r.note.textContent = now.length ? `${signed(points)}, ${now.map((k) => why[k.id]).join(' e ')}` : QUIET
      if (now.length) r.total.textContent = `${r.score += points}`
    }
    place(true)
    fell(true)
  }
  const next = (i: number) => {
    if (!list.isConnected) return // somebody has already asked for another match
    if (i === steps.length) return finish()
    drop(steps[i])
    setTimeout(() => next(i + 1), EACH)
  }
  setTimeout(() => next(0), FIRST)
  return list
}
