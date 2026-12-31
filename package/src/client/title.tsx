/** The tab chip title: static localized label. */
import React from 'react'

/**
 * Tab chip renderer.
 * @param props - framework-injected locale copy.
 * @returns the chip label content.
 */
export function ReviewTitle(props: any): React.ReactNode {
  return <>{props.t('tab.title')}</>
}
