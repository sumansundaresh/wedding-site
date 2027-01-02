import { graphql } from '../graphql'

export type WeddingEvent = { id: string; name: string; date: string; location: string; dressCode?: string | null }

export type Guest = {
  id?: string
  name: string
  child: boolean
  vegan: boolean
  glutenFree: boolean
  allergyNotes: string | null
  eventIds: string[]
}

export type Reply = { hotelId: string | null; guests: Guest[]; shuttleEventIds: string[] }

export type Invitation = {
  partyName: string
  inviteeName: string
  seatLimit: number
  rsvpDeadline: string
  canReply: boolean
  hotels: { id: string; name: string }[]
  reply: Reply | null
  /** How long the party has offered to cat sit for, if they have. */
  catSittingWeeks: number | null
}

/** Everyone in the party going to an event needs a shuttle seat, for example "1 seat" or "4 seats". */
export function seatsFor(eventId: string, guests: Guest[]) {
  const seats = guests.filter((guest) => guest.eventIds.includes(eventId)).length
  return seats === 1 ? '1 seat' : `${seats} seats`
}

export const INVITATION_FIELDS = `
  partyName inviteeName seatLimit rsvpDeadline canReply catSittingWeeks
  hotels { id name }
  reply {
    hotelId shuttleEventIds
    guests { id name child vegan glutenFree allergyNotes eventIds }
  }`

export function openInvitation(code: string) {
  return graphql<{ invitation: Invitation | null; events: WeddingEvent[] }>(
    `query ($code: String!) {
      invitation(code: $code) { ${INVITATION_FIELDS} }
      events { id name date location dressCode }
    }`,
    { code },
  )
}

export async function submitRsvp(code: string, input: Reply) {
  const data = await graphql<{ submitRsvp: Invitation }>(
    `mutation ($code: String!, $input: RsvpInput!) {
      submitRsvp(code: $code, input: $input) { ${INVITATION_FIELDS} }
    }`,
    { code, input },
  )
  return data.submitRsvp
}
