#!/usr/bin/env node
/**
 * The CHANGELOG gate for releases: every published version must have its own
 * written section, and that section becomes the GitHub release notes.
 *
 *   node tooling/changelog.mjs check <version>   exit 1 when CHANGELOG.md has no
 *                                                `## <version>` section
 *   node tooling/changelog.mjs notes <version>   print that section on stdout
 *
 * Sections are written as `## 0.8.5 — 2026-12-31`, so the match allows anything
 * after the version on the heading line.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const changelog = path.join(root, 'CHANGELOG.md')

const [mode, version] = process.argv.slice(2)
if (mode !== 'check' && mode !== 'notes') {
  console.error('usage: node tooling/changelog.mjs <check|notes> <version>')
  process.exit(2)
}
if (typeof version !== 'string' || !/^\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`not a semantic version: ${String(version)}`)
  process.exit(2)
}

const lines = readFileSync(changelog, 'utf8').split(/\r?\n/)
const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const head = new RegExp(`^## ${escaped}(\\s|$)`)
const start = lines.findIndex(line => head.test(line))
if (start === -1) {
  console.error(`CHANGELOG.md has no "## ${version}" section — write it before releasing.`)
  process.exit(1)
}
let end = lines.length
for (let i = start + 1; i < lines.length; i += 1) {
  if (/^## /.test(lines[i])) { end = i; break }
}
const body = lines.slice(start + 1, end).join('\n').trim()
if (body.length === 0) {
  console.error(`the "## ${version}" section is empty.`)
  process.exit(1)
}

if (mode === 'check') {
  console.log(`CHANGELOG entry for ${version}: ${body.split('\n').length} line(s)`)
} else {
  process.stdout.write(`${body}\n`)
}
