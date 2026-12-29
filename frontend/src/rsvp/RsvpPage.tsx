import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { formatDate } from '../dates'
import { openInvitation, submitRsvp } from './api'
import type { Invitation, WeddingEvent } from './api'
import ReplySummary from './ReplySummary'
import RsvpForm from './RsvpForm'

type Opened = { code: string; invitation: Invitation; events: WeddingEvent[] }

// A private link looks like /rsvp#CODE. Browsers never send the part after "#"
// to a server, which keeps the code out of server logs.
const codeFromLink = () => window.location.hash.slice(1)

export default function RsvpPage() {
  const [opened, setOpened] = useState<Opened>()
  const [loading, setLoading] = useState(codeFromLink() !== '')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

  const open = useCallback(async (code: string) => {
    setLoading(true)
    setError('')
    try {
      const { invitation, events } = await openInvitation(code)
      if (invitation) {
        setOpened({ code, invitation, events })
        setEditing(invitation.canReply && !invitation.reply)
      } else {
        setOpened(undefined)
        setError("That invitation wasn't found. Please check the password in the invitation email.")
      }
    } catch {
      setError("The invitation couldn't be opened. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const openLink = () => {
      if (codeFromLink()) open(codeFromLink())
    }
    openLink()
    window.addEventListener('hashchange', openLink)
    return () => window.removeEventListener('hashchange', openLink)
  }, [open])

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    open(String(new FormData(event.currentTarget).get('password')))
  }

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
        <p>Use the private link in the invitation email, or enter the password from it.</p>
        <form onSubmit={submitPassword}>
          <label className="field">
            Password
            <input name="password" required autoComplete="off" autoCapitalize="characters" />
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="submit">Open invitation</button>
        </form>
      </main>
    )
  }

  const { code, invitation, events } = opened
  const deadline = formatDate(invitation.rsvpDeadline)
  const attending = invitation.reply?.guests.some((guest) => guest.eventIds.length > 0)

  return (
    <main>
      <p>
        <a href="/">Back to the wedding site</a>
      </p>
      <h1>{invitation.partyName}</h1>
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
              window.scrollTo(0, 0)
            }}
            onCancel={invitation.reply ? () => setEditing(false) : undefined}
          />
        </>
      ) : (
        <>
          {!invitation.reply && <p>No reply has been received.</p>}
          {invitation.reply && !attending && <p role="status">Thank you for replying. You'll be missed!</p>}
          {invitation.reply && attending && (
            <>
              <p role="status">Thank you! Your reply has been received.</p>
              <ReplySummary reply={invitation.reply} hotels={invitation.hotels} events={events} />
            </>
          )}
          {invitation.canReply ? (
            <>
              <p>This reply can be changed until {deadline}.</p>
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
