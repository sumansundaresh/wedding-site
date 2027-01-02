import { graphql } from '../graphql'

/** The parts of the Registry page that only invited guests see. */
export type Private = { partyName: string; zelle: string | null; catSittingWeeks: number | null }

const PRIVATE_FIELDS = 'partyName zelle catSittingWeeks'

export const loadVenmo = () => graphql<{ venmo: string | null }>('{ venmo }').then((data) => data.venmo)

export const loadPrivate = (code: string) =>
  graphql<{ invitation: Private | null }>(
    `query ($code: String!) { invitation(code: $code) { ${PRIVATE_FIELDS} } }`,
    { code },
  ).then((data) => data.invitation)

/** Leave "weeks" empty to withdraw the offer. */
export const offerCatSitting = (code: string, weeks: number | null) =>
  graphql<{ offerCatSitting: Private }>(
    `mutation ($code: String!, $weeks: Int) { offerCatSitting(code: $code, weeks: $weeks) { ${PRIVATE_FIELDS} } }`,
    { code, weeks },
  ).then((data) => data.offerCatSitting)
