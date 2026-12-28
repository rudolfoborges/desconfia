import { toEnglish } from './wire'

// This browser may still have the first names of the keys, in Portuguese. They are copied once, so that nobody types the name or turns the music off again; the old ones stay, in case the previous version comes back.

function copy(store: Storage, before: string, now: string, convert = (value: string) => value) {
  const value = store.getItem(`desconfia:${before}`)
  if (value !== null && store.getItem(`desconfia:${now}`) === null) store.setItem(`desconfia:${now}`, convert(value))
}

copy(localStorage, 'nome', 'name')
copy(localStorage, 'mudo', 'muted')
copy(localStorage, 'sem-musica', 'no-music')
copy(localStorage, 'microfone', 'microphone')
copy(localStorage, 'tela-reta', 'steady-view')
copy(localStorage, 'enredos', 'plays', toEnglish)
copy(sessionStorage, 'riscos', 'struck', toEnglish)
