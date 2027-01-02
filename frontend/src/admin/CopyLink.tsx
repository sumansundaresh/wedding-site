import { useState } from 'react'
import { guestLink } from './guestLink'

type Props = {
  linkCode: string
  partyName: string
  /** Shows a small link icon instead of words, for use in lists. */
  icon?: boolean
}

const CHAIN = (
  <>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
  </>
)
const TICK = <path d="M5 13l4 4L19 7" />

export default function CopyLink({ linkCode, partyName, icon }: Props) {
  const [label, setLabel] = useState('Copy link')

  async function copy() {
    try {
      await navigator.clipboard.writeText(guestLink(linkCode))
      setLabel('Copied')
    } catch {
      setLabel("Couldn't copy")
    }
    setTimeout(() => setLabel('Copy link'), 2000)
  }

  return (
    <button
      type="button"
      className={icon ? 'icon' : 'secondary'}
      title={icon ? label : undefined}
      aria-label={`${label} for ${partyName}`}
      onClick={copy}
    >
      {icon && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {label === 'Copied' ? TICK : CHAIN}
        </svg>
      )}
      {(!icon || label !== 'Copy link') && <span>{label}</span>}
    </button>
  )
}
