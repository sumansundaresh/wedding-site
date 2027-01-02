import { weeksText } from '../weeks'
import type { Party } from './api'

/** Everyone who offered to cat sit on the Registry page. */
export default function CatSitters({ parties, onOpen }: { parties: Party[]; onOpen: (partyId: string) => void }) {
  const offers = parties.filter((party) => party.invitation.catSittingWeeks)

  return (
    <section className="card cat-offers">
      <h2>Cat sitting offers ({offers.length})</h2>
      {offers.length === 0 && <p>None yet</p>}
      <ul>
        {offers.map((party) => (
          <li key={party.id}>
            <button type="button" className="link" onClick={() => onOpen(party.id)}>
              {party.name}
            </button>
            : {weeksText(party.invitation.catSittingWeeks!)}
          </li>
        ))}
      </ul>
    </section>
  )
}
