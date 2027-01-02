import { useCallback, useEffect, useState } from 'react'
import { formatDate } from '../dates'
import { openInvitation, submitRsvp } from './api'
import type { Invitation, WeddingEvent } from './api'
import ReplySummary from './ReplySummary'
import RsvpForm from './RsvpForm'
import { forgetCode, saveCode, savedCode } from './savedLink'

type Opened = { code: string; invitation: Invitation; events: WeddingEvent[] }

// A private link looks like /rsvp#CODE. Browsers never send the part after "#"
// to a server, which keeps the code out of server logs.
const findCode = () => window.location.hash.slice(1) || savedCode()

export default function RsvpPage() {
  const [opened, setOpened] = useState<Opened>()
  const [loading, setLoading] = useState(findCode() !== '')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [justSent, setJustSent] = useState(false)

  const open = useCallback(async (code: string) => {
    setLoading(true)
    setError('')
    try {
      const { invitation, events } = await openInvitation(code)
      if (invitation) {
        saveCode(code)
        setOpened({ code, invitation, events })
        setJustSent(false)
        setEditing(invitation.canReply && !invitation.reply)
      } else {
        forgetCode()
        setOpened(undefined)
        setError("That invitation wasn't found. Please check the link, or ask the hosts to send it again.")
      }
    } catch {
      setError("The invitation couldn't be opened. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [])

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

  const { code, invitation, events } = opened
  const deadline = formatDate(invitation.rsvpDeadline)
  const attending = invitation.reply?.guests.some((guest) => guest.eventIds.length > 0)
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
              const saved = await submitRsvp(code, reply)
              setOpened({ ...opened, invitation: saved })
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
            <ReplySummary reply={invitation.reply} invitation={invitation} events={events} />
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
