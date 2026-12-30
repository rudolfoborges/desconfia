import { readdirSync, statSync } from 'node:fs'
import { defineConfig } from 'vite'

const server = 'http://localhost:8080'

// The loading screen downloads everything in these folders, except the images that it already shows.
const assets = Object.fromEntries(['audio', 'img', 'models'].flatMap((dir) => {
  const folder = new URL(`public/${dir}/`, import.meta.url)
  return readdirSync(folder)
    .filter((file) => !file.startsWith('.') && !/^(cover\.|invitation\.|entrance|peek)/.test(file))
    .map((file) => [`/${dir}/${file}`, statSync(new URL(file, folder)).size])
}))

export default defineConfig(({ mode }) => ({
  input: { index: 'index.html', privacy: 'privacy.html', terms: 'terms.html' },
  define: { __ASSETS__: JSON.stringify(assets) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    // The maps of the published page go to Sentry, and not to the site. The `-s1` says that the file has the mark of tools/source-maps.mjs.
    ...(mode === 'published' && {
      sourcemap: 'hidden' as const,
      rolldownOptions: { output: { entryFileNames: 'assets/[name]-[hash]-s1.js', chunkFileNames: 'assets/[name]-[hash]-s1.js' } },
    }),
  },
  server: {
    host: true, // for the phone to open it on the home network
    proxy: { '/api': server, '/ws': { target: server, ws: true } },
  },
}))
