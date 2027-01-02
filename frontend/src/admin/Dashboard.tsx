import { formatDate } from '../dates'
import type { WeddingEvent } from '../rsvp/api'
import type { Party } from './api'
import CatSitters from './CatSitters'
import CopyLink from './CopyLink'
import LinkShared from './LinkShared'
import type { SetShared } from './LinkShared'
import SeatSummary from './SeatSummary'
import { catererCsv, eventTotals } from './totals'

type Props = { parties: Party[]; events: WeddingEvent[]; onOpen: (partyId: string) => void; onSetShared: SetShared }

export default function Dashboard({ parties, events, onOpen, onSetShared }: Props) {
  const waiting = parties.filter((party) => !party.invitation.reply)

  function downloadCsv() {
    // The first character tells Excel to read accented letters correctly.
    const file = new Blob(['\uFEFF', catererCsv(events, parties)], { type: 'text/csv' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'caterer-list.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <>
      <SeatSummary parties={parties} />
      <div className="columns">
        {events.map((event) => {
          const totals = eventTotals(event, parties)
          return (
            <section key={event.id} className="card">
              <h2>{event.name}</h2>
              <p>
                {formatDate(event.date)}, {event.location}
              </p>
              <dl>
                <dt>Attending</dt>
                <dd>
                  <strong>{totals.total}</strong> (adults: {totals.total - totals.children}, children: {totals.children})
                </dd>
                <dt>Vegan only</dt>
                <dd>{totals.vegan}</dd>
                <dt>Gluten-free only</dt>
                <dd>{totals.glutenFree}</dd>
                <dt>Vegan and gluten-free</dt>
                <dd>{totals.veganAndGlutenFree}</dd>
                {totals.shuttles.map(({ hotel, seats }) => (
                  <div key={hotel}>
                    <dt>Shuttle seats, {hotel}</dt>
                    <dd>{seats}</dd>
                  </div>
                ))}
              </dl>
              <h3>Allergies</h3>
              {totals.allergies.length === 0 && <p>None reported</p>}
              <ul>
                {totals.allergies.map(({ party, guest }) => (
                  <li key={guest.id}>
                    {guest.name} ({party.name}): {guest.allergyNotes}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <button type="button" onClick={downloadCsv}>
        Download caterer list
      </button>
      <CatSitters parties={parties} onOpen={onOpen} />
      <details className="waiting-list">
        <summary>
          <h2>Waiting for a reply ({waiting.length})</h2>
          <small>
            Links shared: {waiting.filter((party) => party.linkSharedOn).length} of {waiting.length}
          </small>
        </summary>
        <ul>
          {waiting.map((party) => (
            <li key={party.id}>
              <button type="button" className="link" onClick={() => onOpen(party.id)}>
                {party.name}
              </button>
              <CopyLink icon linkCode={party.linkCode} partyName={party.name} />
              <LinkShared party={party} onChange={onSetShared} />
            </li>
          ))}
        </ul>
      </details>
    </>
  )
}
