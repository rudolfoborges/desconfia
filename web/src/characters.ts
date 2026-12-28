/** The characters of the players, with the same ids as server/internal/game/characters.go. */
export interface Character {
  id: string
  label: string
  /** Shown when choosing. It tells the manner, never an advantage: everybody plays the same. */
  trait: string
  /** The color of the name, of the notices and of the dot in the list. */
  tint: string
  /** From the floor to the top of the hat, in meters. */
  height: number
}

export const characters: Character[] = [
  { id: 'tourist', label: 'Turista', trait: 'Chegou achando que era hotel com piscina.', tint: '#ff6fa8', height: 1.7 },
  { id: 'actress', label: 'Atriz', trait: 'Faz pose até para se esconder.', tint: '#f2bd45', height: 1.85 },
  { id: 'detective', label: 'Detetive', trait: 'Desconfia de todo mundo, até dos móveis.', tint: '#8c9dff', height: 1.7 },
  { id: 'chef', label: 'Chef', trait: 'Cheira tudo antes de tocar.', tint: '#ff9447', height: 2 },
  { id: 'magician', label: 'Mágico', trait: 'Nenhum truque deu certo até hoje.', tint: '#4fc4ac', height: 1.9 },
  { id: 'strongman', label: 'Fortão', trait: 'Tem medo do escuro.', tint: '#a5d455', height: 1.75 },
]

export const characterOf = (id = '') => characters.find((c) => c.id === id) ?? characters[0]
