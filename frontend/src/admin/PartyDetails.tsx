import { useState } from 'react'
import type { WeddingEvent } from '../rsvp/api'
import ReplySummary from '../rsvp/ReplySummary'
import RsvpForm from '../rsvp/RsvpForm'
import { deleteParty, replaceLink, submitRsvpForParty, updateParty } from './api'
import type { Party } from './api'
import CopyLink from './CopyLink'
import { guestLink } from './guestLink'
import PartyForm from './PartyForm'

type Props = {
  party: Party
  events: WeddingEvent[]
  onChanged: () => Promise<void>
  onClose: () => void
}

export default function PartyDetails({ party, events, onChanged, onClose }: Props) {
  const [editingReply, setEditingReply] = useState(false)
  const [error, setError] = useState('')
  const { reply } = party.invitation

  async function attempt(action: () => Promise<void>) {
    setError('')
    try {
      await action()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
    }
  }

  function replace() {
    const warning = `Replace the link for ${party.name}? The old one will stop working, so they'll need the new one.`
    if (!window.confirm(warning)) return
    attempt(async () => {
      await replaceLink(party.id)
      await onChanged()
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
        <h3>Private link</h3>
        <p>This link stays the same. Anyone who has it can see and change this party's reply.</p>
        <p className="code">{guestLink(party.linkCode)}</p>
        <CopyLink linkCode={party.linkCode} partyName={party.name} />{' '}
        <button type="button" className="secondary" onClick={replace}>
          Replace link
        </button>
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
            {reply ? <ReplySummary reply={reply} invitation={party.invitation} events={events} /> : <p>No reply yet.</p>}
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
