import type { WeddingEvent } from '../rsvp/api'
import type { Party } from './api'

/** Everyone attending an event, with their party. */
export function attendees(event: WeddingEvent, parties: Party[]) {
  return parties.flatMap((party) =>
    (party.invitation.reply?.guests ?? [])
      .filter((guest) => guest.eventIds.includes(event.id))
      .map((guest) => ({ party, guest })),
  )
}

/** Counts for one event, worked out from the replies each time so they are never out of date. */
export function eventTotals(event: WeddingEvent, parties: Party[]) {
  const people = attendees(event, parties)
  const count = (test: (person: (typeof people)[number]) => boolean) => people.filter(test).length

  return {
    total: people.length,
    children: count(({ guest }) => guest.child),
    vegan: count(({ guest }) => guest.vegan && !guest.glutenFree),
    glutenFree: count(({ guest }) => guest.glutenFree && !guest.vegan),
    veganAndGlutenFree: count(({ guest }) => guest.vegan && guest.glutenFree),
    allergies: people.filter(({ guest }) => guest.allergyNotes),
    shuttles: (parties[0]?.invitation.hotels ?? []).map((hotel) => ({
      hotel: hotel.name,
      seats: count(({ party }) => {
        const reply = party.invitation.reply
        return reply?.hotelId === hotel.id && reply.shuttleEventIds.includes(event.id)
      }),
    })),
  }
}

/**
 * Where every offered seat stands. Someone coming to either event has accepted their seat. The rest
 * of a party's seats count as declined once it replies, so these always add up to "offered".
 */
export function seatTotals(parties: Party[]) {
  let offered = 0
  let accepted = 0
  let waiting = 0
  for (const { seatLimit, invitation } of parties) {
    offered += seatLimit
    if (invitation.reply) accepted += invitation.reply.guests.filter((guest) => guest.eventIds.length > 0).length
    else waiting += seatLimit
  }
  return { offered, accepted, declined: offered - accepted - waiting, waiting }
}

function csvCell(value: string) {
  // Guests type these values. A leading quote stops a spreadsheet running one as a formula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

/** One row per person per event, for the caterer. */
export function catererCsv(events: WeddingEvent[], parties: Party[]) {
  const yes = (value: boolean) => (value ? 'Yes' : '')
  const rows = events.flatMap((event) =>
    attendees(event, parties).map(({ party, guest }) => [
      event.name,
      event.date,
      party.name,
      guest.name,
      guest.child ? 'Child' : 'Adult',
      yes(guest.vegan),
      yes(guest.glutenFree),
      guest.allergyNotes ?? '',
    ]),
  )
  const header = ['Event', 'Date', 'Party', 'Guest', 'Adult or child', 'Vegan', 'Gluten-free', 'Allergies']
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}
