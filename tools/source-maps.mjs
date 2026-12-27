// Sends the maps of the published page to Sentry, for an error there to show the real file and line.
// Then it deletes them, so that they do not go to the site. `npm run publica` calls this between the build and the deploy.
import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const folder = fileURLToPath(new URL('../web/dist-publicado/assets/', import.meta.url))
const { SENTRY_AUTH_TOKEN, PATH, HOME } = process.env

if (SENTRY_AUTH_TOKEN) {
  // Only this key goes along: the same file has the ones of other services.
  const env = { PATH, HOME, SENTRY_AUTH_TOKEN, SENTRY_CLI_NO_TELEMETRY: '1' }
  const { status } = spawnSync('npx', ['--yes', '@sentry/cli@4.9.0', 'sourcemap', 'upload', 'desconfia/game', folder, '--wait=60'], { env, stdio: 'inherit' })
  if (status !== 0) console.warn('The maps did not reach Sentry. The page can go on, but its errors will be hard to read.')
} else {
  console.warn('No SENTRY_AUTH_TOKEN: the errors of this version will be hard to read in Sentry.')
}

for (const file of readdirSync(folder)) if (file.endsWith('.map')) rmSync(join(folder, file))
