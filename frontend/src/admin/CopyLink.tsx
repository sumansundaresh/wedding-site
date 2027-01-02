import { useState } from 'react'
import { guestLink } from './guestLink'

export default function CopyLink({ linkCode, partyName }: { linkCode: string; partyName: string }) {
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
    <button type="button" className="secondary" aria-label={`${label} for ${partyName}`} onClick={copy}>
      {label}
    </button>
  )
}
