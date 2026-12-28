// This browser may still have the first names of the keys, in Portuguese. They are copied once, so that nobody types the name or turns the music off again; the old ones stay, in case the previous version comes back.

function copy(store: Storage, before: string, now: string, convert = (value: string) => value) {
  const value = store.getItem(`desconfia:${before}`)
  if (value !== null && store.getItem(`desconfia:${now}`) === null) store.setItem(`desconfia:${now}`, convert(value))
}

const plots = { jantar: 'dinner', testamento: 'will', sessao: 'seance', neve: 'snow', casamento: 'wedding', inspetor: 'inspector' }

copy(localStorage, 'nome', 'name')
copy(localStorage, 'mudo', 'muted')
copy(localStorage, 'sem-musica', 'no-music')
copy(localStorage, 'microfone', 'microphone')
copy(localStorage, 'tela-reta', 'steady-view')
copy(localStorage, 'enredos', 'plays', (value) => Object.entries(plots).reduce((all, [before, now]) => all.replace(`"${before}"`, `"${now}"`), value))
