/**
 * Sync build output into the profile's installed copy of the bundle.
 *
 * The plugin manager installs a local package by real files (junctions are
 * blocked by reparse trust in this environment), so iterating means:
 *   node build.mjs && node sync.mjs   # then set_plugin enabled:true to recompose
 * pnpm's store files are hard links and read-only, so each target is chmod'ed
 * before the bytes are written.
 *
 * Note: DSH Desktop's "Add plugin" links this workspace via a junction and
 * recreates it on restart; its own runtime resolves junctions fine, so the
 * desktop profile needs NO sync — rebuilds are live there after a page reload.
 */
import { chmod, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import process from 'node:process'

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const src = path.join(root, 'package')
const profileIndex = process.argv.indexOf('--profile')
const profile = profileIndex >= 0 ? process.argv[profileIndex + 1] : 'web'
// The installed directory mirrors the package name (scoped names nest one level).
const pkg = JSON.parse(await readFile(path.join(src, 'package.json'), 'utf8'))
const dest = path.join(os.homedir(), '.dsh', 'profiles', profile, 'node_modules', ...pkg.name.split('/'))

/** Runtime paths copied on sync; source/test files stay in the repo. */
const SYNC_ITEMS = ['client.js', 'index.js', 'cordis.patch.yml', 'package.json', 'icon.svg', 'locale', 'docs']

async function copyFile(from, to) {
  const bytes = await readFile(from)
  try {
    await stat(to)
    await chmod(to, 0o666)
  } catch { /* new file */ }
  await writeFile(to, bytes)
}

async function copyTree(from, to) {
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name)
    const b = path.join(to, entry.name)
    if (entry.isDirectory()) {
      await mkdir(b, { recursive: true })
      await copyTree(a, b)
    } else if (entry.isFile()) {
      await copyFile(a, b)
    }
  }
}

async function differs(from, to) {
  try {
    const [a, b] = [await readFile(from, 'utf8'), await readFile(to, 'utf8')]
    return a !== b
  } catch {
    return true
  }
}

if (process.argv.includes('--check')) {
  const issues = []
  for (const item of SYNC_ITEMS) {
    const a = path.join(src, item)
    const b = path.join(dest, item)
    const s = await stat(a).catch(() => undefined)
    if (s?.isFile() && await differs(a, b)) issues.push(`${item} (differs)`)
    else if (s?.isDirectory()) {
      const walk = async (dir) => {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
          const sub = path.join(dir, entry.name)
          if (entry.isDirectory()) await walk(sub)
          else if (entry.isFile() && await differs(sub, path.join(b, path.relative(a, sub)))) issues.push(`${path.relative(a, sub)} (differs)`)
        }
      }
      await walk(a)
    } else if (s === undefined) issues.push(`${item} (missing in source)`)
  }
  console.log(issues.length === 0 ? 'in sync' : issues.join('\n'))
} else {
  await copyTree(src, dest)
  console.log(`synced → ${dest}`)
}
