import { formatShortDate } from '../dates'
import { seatsFor } from './api'
import type { Guest, Invitation, Reply, WeddingEvent } from './api'

type Props = { reply: Reply; hotels: Invitation['hotels']; events: WeddingEvent[] }

const dietaryNeeds = (guest: Guest) =>
  [guest.vegan && 'vegan', guest.glutenFree && 'gluten-free', guest.allergyNotes && `allergies: ${guest.allergyNotes}`]
    .filter(Boolean)
    .join(', ')

/** A reply in a few lines. Leaves out anything that doesn't apply. */
export default function ReplySummary({ reply, hotels, events }: Props) {
  const coming = reply.guests.filter((guest) => guest.eventIds.length > 0)
  const hotel = hotels.find((option) => option.id === reply.hotelId)
  const shuttles = events.filter((event) => reply.shuttleEventIds.includes(event.id))
  const withNeeds = coming.filter(dietaryNeeds)

  return (
    <dl className="summary">
      {events.map((event) => {
        const names = reply.guests
          .filter((guest) => guest.eventIds.includes(event.id))
          .map((guest) => (guest.child ? `${guest.name} (child)` : guest.name))
        return (
          <div key={event.id}>
            <dt>
              {event.name}
              <small>{formatShortDate(event.date)}</small>
            </dt>
            <dd>{names.length > 0 ? names.join(', ') : 'Not attending'}</dd>
          </div>
        )
      })}
      {withNeeds.length > 0 && (
        <div>
          <dt>Dietary needs</dt>
          <dd>
            {withNeeds.map((guest) => (
              <span key={guest.id}>
                {guest.name} ({dietaryNeeds(guest)})
              </span>
            ))}
          </dd>
        </div>
      )}
      {coming.length > 0 && (
        <div>
          <dt>Hotel</dt>
          <dd>{hotel?.name ?? 'Not at a suggested hotel'}</dd>
        </div>
      )}
      {coming.length > 0 && hotel && (
        <div>
          <dt>Shuttle</dt>
          <dd>
            {shuttles.length === 0 && 'Not needed'}
            {shuttles.map((event) => (
              <span key={event.id}>
                {event.name}: {seatsFor(event.id, reply.guests)}
              </span>
            ))}
          </dd>
        </div>
      )}
    </dl>
  )
}
