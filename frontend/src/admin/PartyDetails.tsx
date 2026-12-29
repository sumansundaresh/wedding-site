import { useState } from 'react'
import type { WeddingEvent } from '../rsvp/api'
import ReplySummary from '../rsvp/ReplySummary'
import RsvpForm from '../rsvp/RsvpForm'
import { createAccess, deleteParty, submitRsvpForParty, updateParty } from './api'
import type { AccessDetails, Party } from './api'
import PartyForm from './PartyForm'

type Props = {
  party: Party
  events: WeddingEvent[]
  onChanged: () => Promise<void>
  onClose: () => void
}

export default function PartyDetails({ party, events, onChanged, onClose }: Props) {
  const [access, setAccess] = useState<AccessDetails>()
  const [copied, setCopied] = useState(false)
  const [editingReply, setEditingReply] = useState(false)
  const [error, setError] = useState('')
  const { reply, hotels } = party.invitation

  const link = access && `${window.location.origin}/rsvp#${access.linkCode}`

  async function attempt(action: () => Promise<void>) {
    setError('')
    try {
      await action()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
    }
  }

  function makeAccess() {
    const warning = `Replace the link and password for ${party.name}? The old ones will stop working.`
    if (party.hasAccess && !window.confirm(warning)) return
    attempt(async () => {
      setAccess(await createAccess(party.id))
      setCopied(false)
      await onChanged()
    })
  }

  function copyAccess() {
    attempt(async () => {
      await navigator.clipboard.writeText(`RSVP link: ${link}\nPassword: ${access?.password}`)
      setCopied(true)
    })
  }

  function remove() {
    const warning = `Delete ${party.name}${reply ? ' and their reply' : ''}? This can't be undone.`
    if (!window.confirm(warning)) return
    attempt(async () => {
      await deleteParty(party.id)
      onClose()
      await onChanged()
    })
  }

  return (
    <>
      <button type="button" className="link" onClick={onClose}>
        Back to all parties
      </button>
      <h2>{party.name}</h2>
      {error && <p role="alert">{error}</p>}

      <section>
        <h3>Details</h3>
        <PartyForm
          party={party}
          onSave={async (input) => {
            await updateParty(party.id, input)
            await onChanged()
          }}
        />
      </section>

      <section>
        <h3>Private link and password</h3>
        {access ? (
          <>
            <p>Copy these now. They can't be shown again, only replaced.</p>
            <dl>
              <dt>Link</dt>
              <dd className="code">{link}</dd>
              <dt>Password</dt>
              <dd className="code">{access.password}</dd>
            </dl>
            <button type="button" onClick={copyAccess}>
              {copied ? 'Copied' : 'Copy link and password'}
            </button>
          </>
        ) : (
          <>
            <p>
              {party.hasAccess
                ? 'Already created. They can be replaced if they were lost.'
                : 'Not created yet, so this party cannot reply online.'}
            </p>
            <button type="button" className="secondary" onClick={makeAccess}>
              {party.hasAccess ? 'Replace link and password' : 'Create link and password'}
            </button>
          </>
        )}
      </section>

      <section>
        <h3>Reply</h3>
        {editingReply ? (
          <RsvpForm
            invitation={party.invitation}
            events={events}
            onSubmit={async (input) => {
              await submitRsvpForParty(party.id, input)
              await onChanged()
              setEditingReply(false)
            }}
            onCancel={() => setEditingReply(false)}
          />
        ) : (
          <>
            {reply ? <ReplySummary reply={reply} hotels={hotels} events={events} /> : <p>No reply yet.</p>}
            <button type="button" className="secondary" onClick={() => setEditingReply(true)}>
              {reply ? 'Change reply' : 'Enter reply for this party'}
            </button>
          </>
        )}
      </section>

      <section>
        <button type="button" className="secondary" onClick={remove}>
          Delete party
        </button>
      </section>
    </>
  )
}
