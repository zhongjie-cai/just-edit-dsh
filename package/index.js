/**
 * Host half of the bundle: intentionally inert.
 *
 * All product logic lives in the browser client module (`client.js`, built from
 * `src/client/`), so a DSH-compatible Go host (dsh-go) that serves the web
 * client and the same Remote wire contracts can load this plugin without any
 * JavaScript running on the host. This row exists only so the Loader activates
 * the package and registers its `dsh.client` module into the web boot graph.
 */
export function apply() {}
