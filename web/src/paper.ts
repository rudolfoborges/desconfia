import { box, color, paint, part } from './models'

// Paper and ink, for the clues that hang on the wall.

export const paper = (w: number, h: number, tint: number = color.bone) => part(box(w, h, 0.02), paint(tint, 0.35))
export const stroke = (w: number, x: number, y: number, tilt = 0, tint: number = color.wine) => part(box(w, 0.025, 0.012), paint(tint, 0.5), [x, y, 0.02], [0, 0, tilt])
