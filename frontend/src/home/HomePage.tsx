import { useEffect, useState } from 'react'
import { formatDate, formatShortDate } from '../dates'
import { graphql } from '../graphql'
import WhatToWear from '../WhatToWear'
import PhotoStrip from './PhotoStrip'
import { photos } from './photos'

type Event = {
  id: string
  name: string
  date: string
  time: string | null
  location: string
  dressCode: string | null
}

type Schedule = { events: Event[]; rsvpDeadline: string }

const SCHEDULE_QUERY = `{ events { id name date time location dressCode } rsvpDeadline }`

export default function HomePage() {
  const [schedule, setSchedule] = useState<Schedule>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    graphql<Schedule>(SCHEDULE_QUERY)
      .then(setSchedule)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="home">
      <nav aria-label="Main">
        <a href="/rsvp">RSVP</a>
      </nav>
      <main>
        <header>
          <h1>Suman & Paul</h1>
          <p>May 22–23, 2027 · San Francisco Bay Area</p>
        </header>

        <PhotoStrip photos={photos} />

        <div className="intro">
          <p>
            We met at the climbing gym. One day, when none of his other friends were available, Paul invited me to
            "trad" climb outside, a style I was less familiar with. I feigned knowledge, though Paul saw through my
            ruse. After a few months of not dropping each other, we moved on to scarier events: swimming for Paul,
            mountain biking for me. Paul made it to the end of the pool, and I survived 70% of the roots and rocks.
            Next up, we're tackling marriage!
          </p>
          <p>– Suman</p>
        </div>

        <div className="schedule">
          {failed && <p role="alert">The schedule couldn't be loaded. Please try again.</p>}
          {!failed && !schedule && <p>Loading…</p>}
          {schedule?.events.map((event) => (
            <section key={event.id}>
              <h2>{event.name}</h2>
              <p>{formatShortDate(event.date)}</p>
              <p>{event.time ?? 'Time to be confirmed'}</p>
              <p>{event.location}</p>
            </section>
          ))}
        </div>

        {schedule && <WhatToWear events={schedule.events} />}

        <div className="cta">
          <a className="button" href="/rsvp">
            RSVP
          </a>
          {schedule && <p>By {formatDate(schedule.rsvpDeadline)}</p>}
        </div>
      </main>
    </div>
  )
}
