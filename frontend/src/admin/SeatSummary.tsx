import type { Party } from './api'
import { seatTotals } from './totals'

/** Shows at a glance how many seats are taken and how many are still open. */
export default function SeatSummary({ parties }: { parties: Party[] }) {
  const replied = parties.filter((party) => party.invitation.reply).length
  const { offered, accepted, declined, waiting } = seatTotals(parties)
  const counts = [
    { name: 'accepted', label: 'Accepted', seats: accepted },
    { name: 'declined', label: 'Declined', seats: declined },
    { name: 'waiting', label: 'Waiting', seats: waiting },
  ]

  return (
    <section className="seats-summary" aria-label="Replies so far">
      <p>
        {replied} of {parties.length} parties have replied | Seats offered: {offered}
      </p>
      {/* The labels below give the same numbers, so screen readers skip the bar. */}
      <div className="bar" aria-hidden="true">
        {counts.map(({ name, seats }) => (
          <span key={name} className={name} style={{ flexGrow: seats }} />
        ))}
      </div>
      <ul>
        {counts.map(({ name, label, seats }) => (
          <li key={name} className={name}>
            {label}: <strong>{seats}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
