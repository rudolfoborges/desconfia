// The key that signs what goes to Google Play. It runs once, and lives out of the project, because the repository is public.
// Google keeps the final key of the app. This one only proves who sends each version, and Play Console changes it if it gets lost.
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const folder = join(homedir(), '.desconfia')
const key = join(folder, 'upload.jks')
const settings = join(folder, 'upload.properties')

if (existsSync(key) || existsSync(settings)) {
  console.log(`There is already a key in ${folder}.`)
  process.exit()
}
mkdirSync(folder, { recursive: true, mode: 0o700 })
const password = randomBytes(24).toString('hex')
writeFileSync(settings, `storeFile=${key}\nstorePassword=${password}\nkeyAlias=upload\nkeyPassword=${password}\n`, { mode: 0o600, flag: 'wx' })
// The password goes by the environment: an argument would show up in the list of processes.
const { status } = spawnSync('keytool', ['-genkeypair', '-keystore', key, '-storetype', 'PKCS12', '-alias', 'upload', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000', '-dname', 'CN=(Des)Confia', '-storepass:env', 'KEY_PASSWORD', '-keypass:env', 'KEY_PASSWORD'], { env: { ...process.env, KEY_PASSWORD: password }, stdio: 'inherit' })
if (status) process.exit(status)
chmodSync(key, 0o600)
console.log(`The key is in ${folder}. Keep a copy of this folder in a safe place.`)
