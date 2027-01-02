import { useState } from 'react'
import { formatShortDate } from '../dates'
import type { Party } from './api'

export type SetShared = (partyId: string, shared: boolean) => Promise<void>

/** Ticked by an admin once the link has been sent, because copying a link doesn't mean it was. */
export default function LinkShared({ party, onChange }: { party: Party; onChange: SetShared }) {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function change(shared: boolean) {
    setSaving(true)
    setFailed(false)
    try {
      await onChange(party.id, shared)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <label className="shared">
      <input
        type="checkbox"
        aria-label={`Link shared with ${party.name}`}
        checked={party.linkSharedOn !== null}
        disabled={saving}
        onChange={(e) => change(e.target.checked)}
      />
      {party.linkSharedOn ? `Shared ${formatShortDate(party.linkSharedOn)}` : 'Shared'}
      {failed && <span role="alert">Not saved</span>}
    </label>
  )
}
