/**
 * Build the browser client module: `src/client/index.ts` → `package/client.js`.
 *
 * Output is one file in the DSH web module-loader format:
 *   window.__ModuleLoader__.load({ id, factory(require) { … return { inject, apply } } })
 * `react` is resolved from the host's browser module table; everything else is bundled.
 * CSS is imported as a plain string (`.css` → default export) and injected by components
 * as scoped <style> elements, so the artifact stays a single JS file.
 *
 * Usage: node build.mjs [--watch]
 */
import { build } from 'esbuild'
import path from 'node:path'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const pkgDir = path.join(root, 'package')
// The module id the browser loader registers is the published package name, and
// the version the panel reports is the same file's `version`: one source of
// truth, so a rename or a release never leaves a stale identity behind.
const pkg = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8'))
const moduleId = pkg.name

/**
 * Import `*.css` as a JS module with the stylesheet text as default export.
 *
 * The module key is deliberately a repo-relative, forward-slash path: esbuild
 * prints that key as a `// <path>` header in the bundle, and an absolute path
 * would bake this machine into the artifact — the committed `client.js` could
 * then never match a build made elsewhere (the CI "bundle matches its source"
 * check compares bytes, and it caught exactly that: `css-text:D:\Code\…` here
 * against `css-text:/home/runner/…` on the runner).
 */
const cssKeys = new Map()
const cssTextPlugin = {
  name: 'css-text',
  setup(b) {
    b.onResolve({ filter: /\.css$/ }, (args) => {
      const abs = path.resolve(args.resolveDir, args.path)
      const key = path.relative(root, abs).split(path.sep).join('/')
      cssKeys.set(key, abs)
      return { path: key, namespace: 'css-text' }
    })
    b.onLoad({ filter: /.*/, namespace: 'css-text' }, async (args) => ({
      contents: `export default ${JSON.stringify(await import('node:fs/promises').then(fs => fs.readFile(cssKeys.get(args.path), 'utf8')))}`,
      loader: 'js',
    }))
  },
}

const banner = `window.__ModuleLoader__.load({\n  id: ${JSON.stringify(moduleId)},\n  factory(require) {\n    const module = { exports: {} }; const exports = module.exports;\n`
const footer = `\n    return module.exports;\n  },\n});\n`

const options = {
  entryPoints: [path.join(pkgDir, 'src/client/index.ts')],
  outfile: path.join(pkgDir, 'client.js'),
  bundle: true,
  format: 'cjs',
  target: 'es2022',
  platform: 'browser',
  jsx: 'transform',
  banner: { js: banner },
  footer: { js: footer },
  external: ['react'],
  legalComments: 'none',
  sourcemap: false,
  minify: false,
  // Stamped into the bundle; `src/client/version.ts` reads it. Source tests
  // compile without esbuild, where that module falls back to "dev".
  define: { __PLUGIN_VERSION__: JSON.stringify(pkg.version) },
  plugins: [cssTextPlugin],
}

if (process.argv.includes('--watch')) {
  const ctx = await import('esbuild').then(m => m.context(options))
  await ctx.watch()
  console.log('[just-edit-dsh] watching src/client → package/client.js')
} else {
  await build(options)
  console.log('[just-edit-dsh] built package/client.js')
}
