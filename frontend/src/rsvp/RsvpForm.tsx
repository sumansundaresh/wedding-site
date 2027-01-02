import { useState } from 'react'
import type { FormEvent } from 'react'
import { formatDate } from '../dates'
import { seatsFor } from './api'
import type { Guest, Invitation, Reply, WeddingEvent } from './api'

type Props = {
  invitation: Invitation
  events: WeddingEvent[]
  /** Saves the reply. If it fails, the form shows the error's message. */
  onSubmit: (reply: Reply) => Promise<void>
  onCancel?: () => void
}

// React uses the key to tell people apart while the list is edited.
type GuestRow = Guest & { key: number }

let nextKey = 0

function newGuest(name = ''): GuestRow {
  return { key: nextKey++, name, child: false, vegan: false, glutenFree: false, allergyNotes: '', eventIds: [] }
}

/** Leaves out "key", which the API doesn't know about. */
function toInput(guest: GuestRow, eventIds: string[]): Guest {
  const { id, name, child, vegan, glutenFree, allergyNotes } = guest
  return { id, name, child, vegan, glutenFree, allergyNotes, eventIds }
}

const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]

export default function RsvpForm({ invitation, events, onSubmit, onCancel }: Props) {
  const { reply, hotels, seatLimit, inviteeName } = invitation
  const [guests, setGuests] = useState<GuestRow[]>(
    () => reply?.guests.map((guest) => ({ ...guest, key: nextKey++ })) ?? [newGuest(inviteeName)],
  )
  const [coming, setComing] = useState<boolean | undefined>(
    () => reply?.guests.some((guest) => guest.eventIds.length > 0),
  )
  const [hotelId, setHotelId] = useState(reply?.hotelId ?? '')
  const [shuttleEventIds, setShuttleEventIds] = useState(reply?.shuttleEventIds ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // If nobody is coming, one name is enough to know who replied.
  const shownGuests = coming ? guests : guests.slice(0, 1)
  const attendedEvents = events.filter((event) => guests.some((guest) => guest.eventIds.includes(event.id)))

  // Nothing to send until they decline, or choose an event.
  const ready = coming === false || (coming === true && attendedEvents.length > 0)

  const hotelNames = new Intl.ListFormat('en-US').format(hotels.map((hotel) => hotel.name))

  function update(key: number, changes: Partial<Guest>) {
    setError('')
    setGuests((current) => current.map((guest) => (guest.key === key ? { ...guest, ...changes } : guest)))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const undecided = coming && guests.find((guest) => guest.eventIds.length === 0)
    if (undecided) {
      setError(`Please choose at least one event for ${undecided.name}, or remove them if they can't come.`)
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSubmit({
        hotelId: (coming && hotelId) || null,
        guests: shownGuests.map((guest) => toInput(guest, coming ? guest.eventIds : [])),
        shuttleEventIds:
          coming && hotelId
            ? attendedEvents.map(({ id }) => id).filter((id) => shuttleEventIds.includes(id))
            : [],
      })
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend>Will you be attending?</legend>
        <label>
          <input type="radio" name="coming" required checked={coming === true} onChange={() => setComing(true)} />
          Yes, to one or both events
        </label>
        <label>
          <input type="radio" name="coming" checked={coming === false} onChange={() => setComing(false)} />
          No, unable to attend
        </label>
      </fieldset>

      {coming !== undefined &&
        shownGuests.map((guest, index) => (
          <fieldset key={guest.key} className="card">
            <legend>{!coming ? 'Who is replying?' : seatLimit === 1 ? 'Guest details' : `Person ${index + 1}`}</legend>
            <label className="field">
              Full name
              <input
                required
                maxLength={100}
                value={guest.name}
                onChange={(e) => update(guest.key, { name: e.target.value })}
              />
            </label>
            {coming && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={guest.child}
                    onChange={(e) => update(guest.key, { child: e.target.checked })}
                  />
                  This is a child
                </label>
                <fieldset>
                  <legend>Attending</legend>
                  {events.map((event) => (
                    <label key={event.id}>
                      <input
                        type="checkbox"
                        checked={guest.eventIds.includes(event.id)}
                        onChange={() => update(guest.key, { eventIds: toggle(guest.eventIds, event.id) })}
                      />
                      <span>
                        {event.name}
                        <small>
                          {formatDate(event.date)}, {event.location}
                        </small>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>Dietary needs</legend>
                  <label>
                    <input
                      type="checkbox"
                      checked={guest.vegan}
                      onChange={(e) => update(guest.key, { vegan: e.target.checked })}
                    />
                    Vegan
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={guest.glutenFree}
                      onChange={(e) => update(guest.key, { glutenFree: e.target.checked })}
                    />
                    Gluten-free
                  </label>
                </fieldset>
                <label className="field">
                  Allergies (optional)
                  <input
                    maxLength={500}
                    value={guest.allergyNotes ?? ''}
                    onChange={(e) => update(guest.key, { allergyNotes: e.target.value })}
                  />
                </label>
                {guests.length > 1 && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setError('')
                      setGuests(guests.filter((other) => other.key !== guest.key))
                    }}
                  >
                    Remove {guest.name.trim() || `person ${index + 1}`}
                  </button>
                )}
              </>
            )}
          </fieldset>
        ))}

      {coming && guests.length < seatLimit && (
        <button type="button" className="secondary" onClick={() => setGuests([...guests, newGuest()])}>
          Add another person
        </button>
      )}

      {coming && attendedEvents.length > 0 && (
        <fieldset>
          <legend>Hotel and shuttle</legend>
          <label className="field">
            Where are you staying?
            <select value={hotelId} onChange={(e) => setHotelId(e.target.value)}>
              <option value="">Somewhere else, or not sure yet</option>
              {hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>
                  {hotel.name}
                </option>
              ))}
            </select>
          </label>
          {!hotelId && <p>Shuttle service is only offered from the {hotelNames}.</p>}
          {hotelId &&
            attendedEvents.map((event) => (
              <label key={event.id}>
                <input
                  type="checkbox"
                  checked={shuttleEventIds.includes(event.id)}
                  onChange={() => setShuttleEventIds(toggle(shuttleEventIds, event.id))}
                />
                Shuttle needed to and from the {event.name.toLowerCase()} ({seatsFor(event.id, guests)})
              </label>
            ))}
        </fieldset>
      )}

      {error && <p role="alert">{error}</p>}
      {coming && !ready && <p id="send-hint">Choose at least one event to send the reply.</p>}
      <div className="actions">
        <button type="submit" disabled={saving || !ready} aria-describedby={coming && !ready ? 'send-hint' : undefined}>
          {saving ? 'Sending…' : 'Send reply'}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
