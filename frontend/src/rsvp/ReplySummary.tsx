import { formatShortDate } from '../dates'
import { seatsFor } from './api'
import type { Guest, Invitation, Reply, WeddingEvent } from './api'

type Props = { reply: Reply; invitation: Invitation; events: WeddingEvent[] }

const dietaryNeeds = (guest: Guest) =>
  [guest.vegan && 'vegan', guest.glutenFree && 'gluten-free', guest.allergyNotes && `allergies: ${guest.allergyNotes}`]
    .filter(Boolean)
    .join(', ')

const nameWithChild = (guest: Guest) => (guest.child ? `${guest.name} (child)` : guest.name)

/** One card per event, then food and hotel. Names are left out when there is only one seat. */
export default function ReplySummary({ reply, invitation, events }: Props) {
  const oneSeat = invitation.seatLimit === 1
  const coming = reply.guests.filter((guest) => guest.eventIds.length > 0)
  const withNeeds = coming.filter(dietaryNeeds)
  const dressCodes = events.filter(
    (event) => event.dressCode && coming.some((guest) => guest.eventIds.includes(event.id)),
  )
  const hotel = invitation.hotels.find((option) => option.id === reply.hotelId)

  return (
    <div className="summary">
      <ul>
        {events.map((event) => {
          const attending = coming.filter((guest) => guest.eventIds.includes(event.id))
          const shuttle = reply.shuttleEventIds.includes(event.id)
          return (
            <li key={event.id} className={attending.length > 0 ? 'attending' : undefined}>
              <strong>{event.name}</strong>
              <small>{formatShortDate(event.date)}</small>
              {attending.length === 0 ? (
                <span>Not attending</span>
              ) : (
                <>
                  <span className="status">
                    <span aria-hidden="true">✓ </span>
                    {oneSeat ? `Attending${attending[0].child ? ' (child)' : ''}` : `${attending.length} attending`}
                  </span>
                  {!oneSeat && <span>{attending.map(nameWithChild).join(', ')}</span>}
                  {hotel && <small>Shuttle: {shuttle ? seatsFor(event.id, reply.guests) : 'not needed'}</small>}
                </>
              )}
            </li>
          )
        })}
      </ul>
      {coming.length > 0 && (
        <dl>
          {withNeeds.length > 0 && (
            <div>
              <dt>Food</dt>
              {withNeeds.map((guest) => (
                <dd key={guest.id}>{oneSeat ? dietaryNeeds(guest) : `${guest.name}: ${dietaryNeeds(guest)}`}</dd>
              ))}
            </div>
          )}
          <div>
            <dt>Staying</dt>
            <dd>{hotel?.name ?? 'Somewhere else'}</dd>
          </div>
          {dressCodes.length > 0 && (
            <div>
              <dt>Dress code</dt>
              {dressCodes.map((event) => (
                <dd key={event.id}>
                  {event.name}: {event.dressCode}
                </dd>
              ))}
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
