import * as THREE from 'three'
import { alone, moving } from './gadgets'
import { ball, box, paint, part, tube } from './models'
import { blob, bone, gold, ink, iron, lettering } from './props'
import type { Prop } from './scenarios'

// Cotton in the ears: the desk of the doctor and the file at the reception. The rules are in consult.go.

/** The desk is between the patient, to the north, and whoever makes the gestures. The chair is behind it. */
export function consultDesk(g: THREE.Group): Prop {
  const plate = lettering('Doutor da vez', 0.95, 0.22, { back: '#eab13c', front: '#20141f' })
  plate.position.set(0, -0.36, 0.6)
  g.add(plate)
  // A jar of cotton that nobody has counted
  g.add(part(tube(0.1, 0.09, 0.2, 10), paint(0x9fd0c4, 0.25), [-0.36, -0.04, 0.42]))
  for (const [x, y, z] of [[-0.38, 0.07, 0.4], [-0.32, 0.08, 0.45], [-0.36, 0.12, 0.42], [-0.18, -0.11, 0.32]]) blob(g, 0xf4f1ea, x, y, z, 0.055)
  g.add(part(box(0.26, 0.012, 0.34), bone(), [0.12, -0.14, 0.12], [0, 0.2, 0]), part(box(0.02, 0.02, 0.2), gold(), [0.32, -0.13, 0.12], [0, -0.5, 0]))
  // The chair, at the point where the server puts the patient
  const chair = new THREE.Group()
  chair.position.set(0, -0.8, -0.65)
  chair.add(part(box(0.5, 0.06, 0.46), paint(0xa8323f, 0.1), [0, 0.4, -0.06]), part(box(0.5, 0.5, 0.06), paint(0xa8323f, 0.1), [0, 0.72, -0.3]))
  for (const x of [-0.2, 0.2]) for (const z of [-0.26, 0.12]) chair.add(part(tube(0.02, 0.02, 0.4, 5), iron(), [x, 0.2, z]))
  g.add(chair)
  const bell = moving(g, 0.76, -0.14, 0.42)
  bell.add(part(tube(0.07, 0.08, 0.02, 10), ink()), part(ball(0.06, 1), gold(), [0, 0.03, 0]))
  const [free, busy] = [['Próximo!', '#1f3d37', '#8fe0b0'], ['Em consulta', '#a8323f', '#ffffff']].map(([text, back, front]) => {
    const sign = lettering(text, 0.6, 0.15, { back, front })
    sign.position.set(-0.66, 0.2, 0.42)
    return alone(g, sign, part(tube(0.012, 0.012, 0.36, 5), iron(), [-0.66, 0, 0.4]))
  })
  return {
    turn: 0,
    gadget: {
      update({ things, done }) {
        busy.visible = !!things.get('consult-desk')?.n
        free.visible = !busy.visible && !done.has('cotton')
      },
    },
  }
}

/** The file with the complaint of now, that whoever is in the chair cannot read. */
export function consultFile(g: THREE.Group): Prop {
  g.add(part(box(0.36, 0.03, 0.46), paint(0xc79257, 0.15), [0, 0.02, 0], [0, 0.2, 0]), part(box(0.3, 0.01, 0.38), bone(), [0, 0.042, 0], [0, 0.2, 0]), part(box(0.14, 0.03, 0.05), iron(), [-0.04, 0.05, -0.18], [0, 0.2, 0]))
  for (let i = 0; i < 4; i++) g.add(part(box(0.2, 0.006, 0.014), ink(), [0.01, 0.05, -0.06 + i * 0.05], [0, 0.2, 0]))
  const flag = moving(g, 0, 0.36, 0)
  flag.add(lettering('Queixa', 0.4, 0.13, { back: '#a8323f', front: '#ffffff' }))
  const back = lettering('Queixa', 0.4, 0.13, { back: '#a8323f', front: '#ffffff' })
  back.rotation.y = Math.PI
  flag.add(back)
  return {
    turn: 0,
    gadget: {
      update({ time, done }) {
        flag.visible = !done.has('cotton')
        flag.position.y = 0.34 + Math.sin(time * 2) * 0.02
        flag.rotation.y = Math.sin(time * 0.8) * 0.5
      },
    },
  }
}
