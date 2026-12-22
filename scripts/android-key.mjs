// Makes the key that signs Crimson's Android app and stores it as GitHub Actions secrets. Run it once: npm run android-key
// Needs keytool (it comes with Java and Android Studio) and the GitHub CLI, signed in with `gh auth login`.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const REPO = 'TimurCravtov/Crimson'
const folder = join(homedir(), 'crimson-android-key')
const keystore = join(folder, 'crimson.jks')
const passwordFile = join(folder, 'password.txt')

const javaHome = process.env.JAVA_HOME
const inJavaHome = javaHome && join(javaHome, 'bin', process.platform === 'win32' ? 'keytool.exe' : 'keytool')
const keytool = inJavaHome && existsSync(inJavaHome) ? inJavaHome : 'keytool'

function run(command, args, options = {}) {
  try {
    execFileSync(command, args, { stdio: ['pipe', 'inherit', 'inherit'], ...options })
  } catch (e) {
    console.error(e.code === 'ENOENT' ? `\n${command} was not found. Install it and run this again.` : `\n${command} failed.`)
    process.exit(1)
  }
}

// Check first, so a key is never made without a place to put it.
run('gh', ['auth', 'status'])

if (existsSync(keystore)) {
  console.log(`Using the key that is already in ${folder}`)
} else {
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const password = randomBytes(24).toString('hex')
  writeFileSync(passwordFile, password, { mode: 0o600 })
  // The password goes through the environment, so it does not show in the list of running programs.
  run(
    keytool,
    ['-genkeypair', '-keystore', keystore, '-storetype', 'PKCS12', '-alias', 'crimson', '-keyalg', 'RSA', '-keysize', '4096',
      '-validity', '36500', '-dname', 'CN=Crimson', '-storepass:env', 'CRIMSON_KEY_PASSWORD'],
    { env: { ...process.env, CRIMSON_KEY_PASSWORD: password } },
  )
}

const secret = (name, input) => run('gh', ['secret', 'set', name, '--repo', REPO], { input })
secret('ANDROID_KEYSTORE_BASE64', readFileSync(keystore).toString('base64'))
secret('ANDROID_KEYSTORE_PASSWORD', readFileSync(passwordFile, 'utf8').trim())

console.log(`
Done. Back up this folder somewhere safe and private: ${folder}
Without it you can never update the app on phones that already have it.`)
