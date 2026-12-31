/**
 * The bundle's own version, for the panel's 设置 view — so a user on a phone
 * browser can tell which build is actually loaded after an update.
 *
 * `build.mjs` stamps it with an esbuild `define` from `package/package.json`
 * (the same file that names the module id). A source test compiles this file
 * without that define, so the read is guarded: `typeof` on a bare identifier
 * yields `"undefined"` instead of throwing.
 */
declare const __PLUGIN_VERSION__: string | undefined

export const PLUGIN_VERSION: string =
  typeof __PLUGIN_VERSION__ === 'string' && __PLUGIN_VERSION__ !== '' ? __PLUGIN_VERSION__ : 'dev'
