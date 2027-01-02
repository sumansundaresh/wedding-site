import { useEffect, useState } from 'react'
import { formatDate } from '../dates'
import WhatToWear from '../WhatToWear'
import { openInvitation, submitRsvp } from './api'
import { createOpener } from './opener'
import type { Opened, OpenState } from './opener'
import ReplySummary from './ReplySummary'
import RsvpForm from './RsvpForm'
import { forgetCode, saveCode, savedCode } from './savedLink'

// A private link looks like /rsvp#CODE. Browsers never send the part after "#"
// to a server, which keeps the code out of server logs.
const findCode = () => window.location.hash.slice(1) || savedCode()

export default function RsvpPage() {
  const [{ loading, opened, error }, setState] = useState<OpenState>(() => ({ loading: findCode() !== '' }))
  const [open] = useState(() =>
    createOpener({ load: openInvitation, show: setState, save: saveCode, forget: forgetCode }),
  )

  useEffect(() => {
    const openLink = () => {
      const code = findCode()
      if (code) open(code)
    }
    openLink()
    window.addEventListener('hashchange', openLink)
    return () => window.removeEventListener('hashchange', openLink)
  }, [open])

  if (loading) {
    return (
      <main>
        <p>Opening the invitation…</p>
      </main>
    )
  }

  if (!opened) {
    return (
      <main>
        <h1>RSVP</h1>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>To reply, open the private link sent with the invitation. Each party has its own.</p>
        )}
        <p>
          <a href="/">Back to the wedding site</a>
        </p>
      </main>
    )
  }

  // Opening another link removes this first, so nothing from one party carries over to the next.
  return <InvitationPage {...opened} />
}

function InvitationPage({ code, events, invitation: loaded }: Opened) {
  const [invitation, setInvitation] = useState(loaded)
  const [editing, setEditing] = useState(loaded.canReply && !loaded.reply)
  const [justSent, setJustSent] = useState(false)
  const deadline = formatDate(invitation.rsvpDeadline)
  const attendedEvents = events.filter((event) =>
    invitation.reply?.guests.some((guest) => guest.eventIds.includes(event.id)),
  )
  const attending = attendedEvents.length > 0
  // "See you there, Sample Family!" reads better than "See you there, The Sample Family!"
  const shortName = invitation.partyName.replace(/^the /i, '')
  const greeting = attending ? `See you there, ${shortName}!` : `You'll be missed, ${shortName}!`

  return (
    <main>
      <p>
        <a href="/">Back to the wedding site</a>
      </p>
      <h1>{invitation.reply && !editing ? greeting : invitation.partyName}</h1>
      {editing ? (
        <>
          <p>
            {invitation.seatLimit === 1 ? '1 seat is' : `${invitation.seatLimit} seats are`} reserved. Please reply by{' '}
            {deadline}.
          </p>
          <RsvpForm
            invitation={invitation}
            events={events}
            onSubmit={async (reply) => {
              setInvitation(await submitRsvp(code, reply))
              setEditing(false)
              setJustSent(true)
              window.scrollTo(0, 0)
            }}
            onCancel={invitation.reply ? () => setEditing(false) : undefined}
          />
        </>
      ) : (
        <>
          {justSent && <p role="status">Your reply has been saved. Thank you!</p>}
          {invitation.reply ? (
            <>
              <ReplySummary reply={invitation.reply} invitation={invitation} events={events} />
              <WhatToWear events={attendedEvents} />
            </>
          ) : (
            <p>No reply has been received.</p>
          )}
          {invitation.canReply ? (
            <>
              <p>Your reply can be changed until {deadline}.</p>
              <button type="button" onClick={() => setEditing(true)}>
                Change reply
              </button>
            </>
          ) : (
            <p>The RSVP deadline was {deadline}. Please contact the hosts to make a change.</p>
          )}
        </>
      )}
    </main>
  )
}
