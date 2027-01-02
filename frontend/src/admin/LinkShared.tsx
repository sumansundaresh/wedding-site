import { useState } from 'react'
import { formatShortDate } from '../dates'
import type { Party } from './api'

export type SetShared = (party: Party, shared: boolean) => Promise<void>

/** Ticked by an admin once the link has been sent, because copying a link doesn't mean it was. */
export default function LinkShared({ party, onChange }: { party: Party; onChange: SetShared }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function change(shared: boolean) {
    setSaving(true)
    setError('')
    try {
      await onChange(party, shared)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Not saved. Please try again.')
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
      {error && <span role="alert">{error}</span>}
    </label>
  )
}
