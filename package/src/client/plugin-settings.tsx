/**
 * The plugin detail page's 设置 entry (slot `plugins.row.config`).
 *
 * It exposes the same manuscript-takeover switch the panel's gear popover
 * shows, over the same store, so the two surfaces can never disagree. The slot
 * also hands the page's Host-backed `form`, but that requires the entry to
 * register a settings namespace on the Host with a Schemastery schema — an
 * import that cannot resolve from a directory-link install, and a profile-level
 * value that would then diverge from the per-browser panel setting. Keeping our
 * own store is deliberate; see docs/DESIGN.md.
 */
import React, { useEffect, useState } from 'react'
import { getReplacePreview, setReplacePreview, subscribeReplace } from './settings.ts'

const ROW: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }
const BUTTON: React.CSSProperties = {
  padding: '2px 10px',
  fontSize: 12,
  color: 'inherit',
  background: 'transparent',
  border: '1px solid var(--dsw-alias-border-color, rgba(255, 255, 255, 0.2))',
  borderRadius: 999,
  cursor: 'pointer',
}
// Only background/color/boxShadow differ, so React never diffs a shorthand
// border against a longhand border-color across rerenders.
const BUTTON_ON: React.CSSProperties = {
  ...BUTTON,
  background: 'var(--dsw-alias-primary-bg-color, #247bbf)',
  color: '#fff',
  boxShadow: 'inset 0 0 0 1px var(--dsw-alias-primary-bg-color, #247bbf)',
}
const HINT: React.CSSProperties = { fontSize: 12, opacity: 0.7, lineHeight: 1.5 }

/**
 * @param props - `t` bound to this namespace by `apply`, and the page's view.
 * @returns the summary one-liner or the settings row.
 */
export function PluginSettings({ t, view }: { t: (key: string) => string; view: 'summary' | 'page' }): React.ReactElement {
  const [replace, setReplace] = useState(getReplacePreview)
  useEffect(() => subscribeReplace(() => setReplace(getReplacePreview())), [])
  if (view === 'summary') {
    return <span style={HINT}>{`${t('settings.replace')}: ${replace ? t('settings.on') : t('settings.off')}`}</span>
  }
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={ROW}>
        <span>{t('settings.replace')}</span>
        <button type="button" style={replace ? BUTTON : BUTTON_ON} onClick={() => setReplacePreview(false)}>{t('settings.off')}</button>
        <button type="button" style={replace ? BUTTON_ON : BUTTON} onClick={() => setReplacePreview(true)}>{t('settings.on')}</button>
      </div>
      <div style={HINT}>{t('settings.replaceHint')}</div>
    </div>
  )
}
