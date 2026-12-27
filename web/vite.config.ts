import { readdirSync, statSync } from 'node:fs'
import { defineConfig } from 'vite'

const server = 'http://localhost:8080'

// A tela de carregamento baixa tudo o que estiver nestas pastas. As imagens da entrada ficam de fora, porque já aparecem nela.
const assets = Object.fromEntries(['audio', 'img', 'models'].flatMap((dir) => {
  const folder = new URL(`public/${dir}/`, import.meta.url)
  return readdirSync(folder)
    .filter((file) => !file.startsWith('.') && !/^(capa|entrada|espia)/.test(file))
    .map((file) => [`/${dir}/${file}`, statSync(new URL(file, folder)).size])
}))

export default defineConfig(({ mode }) => ({
  define: { __ASSETS__: JSON.stringify(assets) },
  // The maps of the published page go to Sentry, and not to the site: see tools/source-maps.mjs.
  build: { target: 'es2022', chunkSizeWarningLimit: 900, sourcemap: mode === 'publicado' && 'hidden' },
  server: {
    host: true, // para abrir no celular pela rede de casa
    proxy: { '/api': server, '/ws': { target: server, ws: true } },
  },
}))
