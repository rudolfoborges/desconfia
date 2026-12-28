import { chairState, crossing, inAirlock } from './hospital-airlock'
import { patientIn } from './gestures'
import { CAREFUL, heartFree, heartHolder } from './hospital-heart'
import { patientOf } from './hospital-hiccups'
import { FLYING, flying, onJelly, sideOf, STUCK } from './hospital-jelly'
import { byGenerator } from './hospital-laughter'
import { endOf, holderOf } from './hospital-mummy'
import { aroundRam, LANE } from './hospital-ram'
import { aisleOf, inAisle, openAisle } from './hospital-shelves'
import { surgeryState } from './hospital-surgery'
import { counterOf, inLine, RUNNING } from './hospital-ticket'
import type { PlayerState, Spot, Thing, ThingState } from './types'

// What the puzzles of the hospital change in how this person walks, and in what can be done now.

type Pieces = Map<string, ThingState>

/** The same as tremorReach, in surgery.go. */
const HEARD = 5

export const hospitalPuzzles = {
  /** This person is in the aisle that is open: the one that closes, if somebody turns the crank. */
  squeezed: false,

  /** Undefined for what has nothing to do with these puzzles. */
  offers(o: Thing, me: Spot, pieces: Pieces, you: number, done: Set<string>, self?: PlayerState): boolean | undefined {
    if (o.kind === 'vials') return !done.has('guinea') || !!self?.build // after that, only for who still needs the opposite one
    if (o.kind === 'hiccups') return !!patientOf(pieces) && patientOf(pieces) !== you
    if (o.kind === 'airlock') return !crossing(pieces, [], you)
    if (o.kind === 'airlock-lever') return !!crossing(pieces, [], you) && inAirlock(me)
    if (o.kind === 'quarantine-chair') {
      const { on, by } = chairState(pieces.get(o.id))
      return on && (by === you || !by && !this.pushing(pieces, you))
    }
    if (o.kind === 'consult-desk') return !patientIn(pieces)
    if (o.kind === 'bandage') {
      const by = holderOf(o.id, pieces)
      return pieces.has(o.id) && (by === you || !by && !endOf(you, pieces))
    }
    // Whoever comes to push finds the gurney taken, and the button only gets in the way.
    if (o.kind === 'ram') return !this.rider(pieces) || this.rider(pieces) === you
    if (o.kind === 'clutter') return Math.abs((pieces.get(o.id)?.z ?? LANE) - LANE) < 0.2
    if (o.kind === 'ticket-machine') return !inLine(you, pieces)
    if (o.kind === 'jelly') return !this.bouncing(pieces, you) && (sideOf(me) < 0 || o.id === `jelly-${sideOf(me)}`)
    if (o.kind === 'rubber-heart') return heartFree(pieces) || heartHolder(pieces) === you
    if (o.kind === 'folder') return aisleOf(o.id) === openAisle(pieces) && inAisle(me, pieces)
    return undefined
  },

  /** Where a step ends, with what the server moves in the way. */
  step(me: Spot, pieces: Pieces, done: Set<string>, body: number): Spot {
    this.squeezed = inAisle(me, pieces)
    const ram = pieces.get('ram')
    return ram && ram.f === 0 && me.f === 0 && !done.has('ram') ? aroundRam(me, ram, body) : me
  },

  /** In the air, or stuck up to the knees: there is no walking, and nothing to press. */
  bouncing(pieces: Pieces, you: number) {
    const pose = onJelly(you, pieces)?.pose
    return flying(you) || pose === FLYING || pose === STUCK
  },

  /** The fastest that this person can go now. */
  pace(pieces: Pieces, you: number) {
    if (this.bouncing(pieces, you)) return 0
    return heartHolder(pieces) === you ? CAREFUL : Infinity
  },

  /** Around the generator, with everything else done, there is only one thing to do. */
  laughs: (me: Spot, done: Set<string>) => byGenerator(me) && done.has('jelly') && done.has('heart') && !done.has('laughter'),

  /** This person has the handles of a wheelchair. */
  pushing: (pieces: Pieces, you: number) => [...pieces.values()].some((t) => t.id.startsWith('chair-') && chairState(t).by === you),

  /** How much sooner than the rest this one comes to the button. */
  eager(o: Thing, me: Spot, pieces: Pieces, you: number, spotted: boolean) {
    if (o.kind === 'hiccups') return spotted ? 0.4 : -0.6 // a scare does not wait, and from behind it is no scare
    if (o.kind === 'airlock-lever') return 0.5
    if (o.kind === 'bandage' && holderOf(o.id, pieces) === you) return -0.45 // it is in the hand, wherever the eyes are
    if (heartHolder(pieces) === you) return o.kind === 'heart-dummy' ? 0.6 : o.kind === 'rubber-heart' ? 0.35 : 0 // in the hand, too
    if (o.kind === 'jelly' && sideOf(me) >= 0) return 0.6 // it is under the feet
    if (o.kind === 'quarantine-chair' && this.pushing(pieces, you)) return -0.3 // it is always ahead of who pushes it
    return 0
  },

  /** Who is lying on the gurney, or 0. */
  rider: (pieces: Pieces) => pieces.get('ram')?.n ?? 0,

  /** Close to somebody who is operating, or in the row with a ticket, every noise counts. Around the generator, that is the idea. */
  hushed(me: Spot, pieces: Pieces, you: number, done: Set<string>) {
    if (inLine(you, pieces) && counterOf(pieces).stage === RUNNING || this.laughs(me, done)) return true
    const t = pieces.get('dummy')
    return me.f === 2 && surgeryState(t?.n).busy && Math.hypot(me.x - 20.2, me.z - 3.9) < HEARD
  },

  lampOn: (id: string, pieces: Pieces) => !!(surgeryState(pieces.get('dummy')?.n).lit & (1 << Number(id.split('-')[2]))),
}
