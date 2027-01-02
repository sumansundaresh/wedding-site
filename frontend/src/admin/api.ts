import { graphql } from '../graphql'
import { INVITATION_FIELDS } from '../rsvp/api'
import type { Invitation, Reply, WeddingEvent } from '../rsvp/api'

export type PartyInput = {
  name: string
  inviteeName: string
  email: string | null
  seatLimit: number
  /** Private. Never shown to guests. */
  note: string | null
}

export type Party = PartyInput & { id: string; linkCode: string; linkSharedOn: string | null; invitation: Invitation }

export async function logIn(password: string) {
  const response = await fetch('/auth/login', {
    method: 'POST',
    body: new URLSearchParams({ username: 'admin', password }),
  })
  if (response.status === 401) throw new Error("That password isn't right.")
  if (response.status === 429) throw new Error('Too many tries. Please wait 15 minutes, then try again.')
  if (!response.ok) throw new Error('Something went wrong. Please try again.')
}

export const logOut = () => fetch('/auth/logout', { method: 'POST' })

export const loadParties = () =>
  graphql<{ parties: Party[]; events: WeddingEvent[] }>(`{
    parties { id name inviteeName email seatLimit linkCode linkSharedOn note invitation { ${INVITATION_FIELDS} } }
    events { id name date location dressCode }
  }`)

export const addParty = (input: PartyInput) =>
  graphql<{ addParty: { id: string } }>(
    'mutation ($input: PartyInput!) { addParty(input: $input) { id } }',
    { input },
  ).then((data) => data.addParty.id)

export const importParties = (input: PartyInput[]) =>
  graphql('mutation ($input: [PartyInput!]!) { importParties(input: $input) }', { input })

export const updateParty = (id: string, input: PartyInput) =>
  graphql('mutation ($id: ID!, $input: PartyInput!) { updateParty(id: $id, input: $input) { id } }', { id, input })

export const deleteParty = (id: string) => graphql('mutation ($id: ID!) { deleteParty(id: $id) }', { id })

export const replaceLink = (partyId: string) =>
  graphql('mutation ($partyId: ID!) { replaceLink(partyId: $partyId) { id } }', { partyId })

/** Sends the link the admin saw, so the API can refuse if it has since been replaced. */
export const setLinkShared = ({ id, linkCode }: Party, shared: boolean) =>
  graphql(
    `mutation ($id: ID!, $linkCode: String!, $shared: Boolean!) {
      setLinkShared(partyId: $id, linkCode: $linkCode, shared: $shared) { id }
    }`,
    { id, linkCode, shared },
  )

export const submitRsvpForParty = (partyId: string, input: Reply) =>
  graphql(
    'mutation ($partyId: ID!, $input: RsvpInput!) { submitRsvpForParty(partyId: $partyId, input: $input) { id } }',
    { partyId, input },
  )
