import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Party, PartyInput } from './api'

type Props = { party?: Party; onSave: (input: PartyInput) => Promise<void> }

export default function PartyForm({ party, onSave }: Props) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setStatus('saving')
    setError('')
    try {
      await onSave({
        name: String(values.get('name')),
        inviteeName: String(values.get('inviteeName')),
        email: String(values.get('email')) || null,
        seatLimit: Number(values.get('seatLimit')),
        note: String(values.get('note')) || null,
      })
      setStatus('saved')
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
      setStatus('idle')
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setStatus('idle')}>
      <label className="field">
        Party name
        <input name="name" required maxLength={200} defaultValue={party?.name} placeholder="The Patel family" />
      </label>
      <label className="field">
        Invitation issued to
        <input name="inviteeName" required maxLength={100} defaultValue={party?.inviteeName} placeholder="Asha Patel" />
      </label>
      <label className="field">
        Email (optional)
        <input name="email" type="email" maxLength={200} defaultValue={party?.email ?? ''} />
      </label>
      <label className="field">
        Seats
        <input name="seatLimit" type="number" required min={1} max={50} defaultValue={party?.seatLimit ?? 2} />
      </label>
      <label className="field">
        Private note (only admins see this)
        <input name="note" maxLength={500} defaultValue={party?.note ?? ''} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={status === 'saving'}>
        {party ? 'Save changes' : 'Add party'}
      </button>
      {status === 'saved' && <span role="status"> Saved</span>}
    </form>
  )
}
