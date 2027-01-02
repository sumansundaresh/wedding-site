import { useEffect, useState } from 'react'
import { forgetCode, savedCode } from '../rsvp/savedLink'
import SiteNav from '../SiteNav'
import { loadPrivate, loadVenmo, offerCatSitting } from './api'
import type { Private } from './api'
import CatSitting from './CatSitting'
import TripSketch from './TripSketch'
import type { Trip } from './TripSketch'

const TRIPS: { id: Trip; place: string; plan: string }[] = [
  { id: 'slovenia', place: 'Slovenia', plan: 'Bikepacking' },
  { id: 'peru', place: 'Peru', plan: 'Culture and treks' },
  { id: 'cape-verde', place: 'Cape Verde', plan: 'Hiking off the grid' },
]

const CHARITIES = [
  {
    name: 'Rainforest Trust',
    link: 'https://www.rainforesttrust.org/',
    about:
      'Protects the habitats of endangered species, connects wildlife corridors, and helps Indigenous and local communities secure rights to their land.',
  },
  {
    name: 'Equal Justice Initiative',
    link: 'https://eji.org/',
    about:
      'Works to end mass incarceration and excessive punishment across the US. It defends people who were wrongly convicted or unfairly sentenced, and challenges racial and economic injustice.',
  },
  {
    name: 'Access Fund',
    link: 'https://www.accessfund.org/',
    about:
      'Keeps climbing areas across the US open, speaks up for public lands, and looks after the land around the climbs.',
  },
]

export default function RegistryPage() {
  const [code] = useState(savedCode)
  const [loading, setLoading] = useState(true)
  const [venmo, setVenmo] = useState<string | null>(null)
  const [invited, setInvited] = useState<Private | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([loadVenmo(), code ? loadPrivate(code) : null])
      .then(([username, invitation]) => {
        if (code && !invitation) forgetCode()
        setVenmo(username)
        setInvited(invitation)
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [code])

  return (
    <div className="home registry">
      <SiteNav />
      <main>
        <header>
          <h1>Registry</h1>
          <p>No physical gifts needed. Pick whichever feels right.</p>
        </header>

        <section aria-labelledby="give-trip">
          <h2 id="give-trip">Give a trip</h2>
          <p>Help send Suman and Paul on a honeymoon. They're dreaming of up to two weeks in one of these places.</p>
          <ul className="trips">
            {TRIPS.map(({ id, place, plan }) => (
              <li key={id}>
                <TripSketch trip={id} />
                <h3>{place}</h3>
                <p>{plan}</p>
              </li>
            ))}
          </ul>
          {loading && <p>Loading…</p>}
          {failed && <p role="alert">Some of this page couldn't be loaded. Please refresh to try again.</p>}
          {!loading && !failed && (
            <>
              <ul className="ways">
                {venmo && (
                  <li>
                    <a
                      className="button"
                      href={`https://venmo.com/u/${encodeURIComponent(venmo)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Venmo
                    </a>
                    <small>@{venmo}</small>
                  </li>
                )}
                {invited?.zelle && (
                  <li>
                    <strong>Zelle</strong>
                    <small>{invited.zelle}</small>
                  </li>
                )}
                <li>
                  <strong>Cash</strong>
                  <small>In person</small>
                </li>
              </ul>
              {!invited && (
                <p className="hint">Invited? Open your private link first, then come back here to see every option.</p>
              )}
            </>
          )}
        </section>

        {invited && (
          <CatSitting
            weeks={invited.catSittingWeeks}
            onOffer={async (weeks) => setInvited(await offerCatSitting(code, weeks))}
          />
        )}

        <section aria-labelledby="give-back">
          <h2 id="give-back">Give back</h2>
          <p>Or support a cause close to Suman and Paul's hearts.</p>
          <ul className="charities">
            {CHARITIES.map(({ name, link, about }) => (
              <li key={name}>
                <div>
                  <h3>{name}</h3>
                  <p>{about}</p>
                </div>
                <a href={link} target="_blank" rel="noreferrer" aria-label={`Donate to ${name}`}>
                  Donate
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
