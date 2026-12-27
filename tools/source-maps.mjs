// For an error of the published page to show the real file and line in Sentry. `npm run publica` calls this between the build and the deploy.
// It marks each file, sends the maps to Sentry and deletes them, so that they do not go to the site.
import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The browser keeps each file for a year by its name, so a name can never have two contents.
// The mark comes after the name is chosen: if this version changes, change `-s1` in vite.config.ts too.
const CLI = '@sentry/cli@4.9.0'
const folder = fileURLToPath(new URL('../web/dist-publicado/assets/', import.meta.url))
const { SENTRY_AUTH_TOKEN, PATH, HOME } = process.env

/** Only the key of Sentry goes along: the same file has the ones of other services. */
function sentry(args, key = {}) {
  return spawnSync('npx', ['--yes', CLI, 'sourcemap', ...args], { env: { PATH, HOME, SENTRY_CLI_NO_TELEMETRY: '1', ...key }, stdio: 'inherit' }).status === 0
}

// Always, even without the key, for the same name to have the same content.
if (!sentry(['inject', folder])) process.exit(1)
if (!SENTRY_AUTH_TOKEN) console.warn('No SENTRY_AUTH_TOKEN: the errors of this version will be hard to read in Sentry.')
else if (!sentry(['upload', 'desconfia/game', folder, '--wait=60'], { SENTRY_AUTH_TOKEN })) console.warn('The maps did not reach Sentry: the errors of this version will be hard to read there.')

for (const file of readdirSync(folder)) if (file.endsWith('.map')) rmSync(join(folder, file))
