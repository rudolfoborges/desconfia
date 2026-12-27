/** How long, in ms, an offer stays good after it is gone, and a press waits for the next one. */
export const GRACE = 300

/**
 * What the action button is worth right now.
 * A thumb takes a moment to land, and by then someone in a hurry has already passed the object. So the offer that is just gone still counts,
 * and a press just before an offer waits for it.
 */
export class Offer<T> {
  private last?: T
  private seen = -Infinity
  private early = -Infinity

  /** Every frame, with what is on offer. Returns true when a press was waiting for this. */
  show(thing: T | undefined, at: number) {
    if (!thing) return false
    this.last = thing
    this.seen = at
    const waited = at - this.early < GRACE
    this.early = -Infinity
    return waited
  }

  /** The button went down with nothing on offer. Returns what was there a moment ago, if it is still good. */
  recall(at: number, good: (thing: T) => boolean) {
    if (this.last && at - this.seen < GRACE && good(this.last)) return this.last
    this.early = at
    return undefined
  }
}
