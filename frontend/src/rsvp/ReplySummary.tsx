import { seatsFor } from './api'
import type { Guest, Invitation, Reply, WeddingEvent } from './api'

type Props = { reply: Reply; hotels: Invitation['hotels']; events: WeddingEvent[] }

function needs(guest: Guest) {
  return [
    guest.child && 'child',
    guest.vegan && 'vegan',
    guest.glutenFree && 'gluten-free',
    guest.allergyNotes && `allergies: ${guest.allergyNotes}`,
  ]
    .filter(Boolean)
    .join(', ')
}

/** Lists who is attending each event. */
export default function ReplySummary({ reply, hotels, events }: Props) {
  const hotel = hotels.find((option) => option.id === reply.hotelId)

  return (
    <>
      {events.map((event) => {
        const attending = reply.guests.filter((guest) => guest.eventIds.includes(event.id))
        return (
          <section key={event.id}>
            <h2>{event.name}</h2>
            {attending.length === 0 && <p>Not attending</p>}
            <ul>
              {attending.map((guest) => (
                <li key={guest.id}>
                  {guest.name}
                  {needs(guest) && ` (${needs(guest)})`}
                </li>
              ))}
            </ul>
            {attending.length > 0 && hotel && (
              <p>
                {reply.shuttleEventIds.includes(event.id)
                  ? `Shuttle from the ${hotel.name} (${seatsFor(event.id, reply.guests)})`
                  : 'Using your own transport'}
              </p>
            )}
          </section>
        )
      })}
    </>
  )
}
