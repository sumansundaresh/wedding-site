import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../graphql'
import type { WeddingEvent } from '../rsvp/api'
import { addParty, loadParties, logIn, logOut, setLinkShared } from './api'
import type { Party } from './api'
import CopyLink from './CopyLink'
import Dashboard from './Dashboard'
import ImportPage from './ImportPage'
import LinkShared from './LinkShared'
import PartyDetails from './PartyDetails'
import PartyForm from './PartyForm'
import { shortNote } from './sheet'

type Data = { parties: Party[]; events: WeddingEvent[] }
type View = { page: 'dashboard' } | { page: 'parties' } | { page: 'new' } | { page: 'import' } | { page: 'party'; id: string }

function replyStatus(party: Party) {
  const guests = party.invitation.reply?.guests
  if (!guests) return 'No reply'
  const attending = guests.filter((guest) => guest.eventIds.length > 0).length
  return attending === 0 ? 'Not attending' : `${attending} attending`
}

export default function AdminPage() {
  const [data, setData] = useState<Data>()
  const [needsLogin, setNeedsLogin] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>({ page: 'dashboard' })

  const load = useCallback(async () => {
    try {
      setData(await loadParties())
      setNeedsLogin(false)
      setError('')
    } catch (problem) {
      if (problem instanceof ApiError && problem.type === 'PERMISSION_DENIED') {
        setData(undefined)
        setNeedsLogin(true)
      } else {
        setError("The guest list couldn't be loaded. Please refresh the page.")
      }
    }
  }, [])

  useEffect(() => {
    void (async () => {
      await load()
    })()
  }, [load])

  async function changeShared(partyId: string, shared: boolean) {
    await setLinkShared(partyId, shared)
    await load()
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    try {
      await logIn(password)
      await load()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
    }
  }

  if (needsLogin) {
    return (
      <main>
        <h1>Wedding admin</h1>
        <form onSubmit={submitLogin}>
          <label className="field">
            Admin password
            <input name="password" type="password" required autoComplete="current-password" />
          </label>
          {error && <p role="alert">{error}</p>}
          <button type="submit">Log in</button>
        </form>
      </main>
    )
  }

  if (!data) {
    return <main>{error ? <p role="alert">{error}</p> : <p>Loading…</p>}</main>
  }

  const { parties, events } = data
  const openParty = view.page === 'party' && parties.find((party) => party.id === view.id)

  return (
    <main className="wide">
      <h1>Wedding admin</h1>
      <nav>
        <button type="button" className="link" onClick={() => setView({ page: 'dashboard' })}>
          Dashboard
        </button>
        <button type="button" className="link" onClick={() => setView({ page: 'parties' })}>
          Parties
        </button>
        <button type="button" className="link" onClick={() => logOut().then(load)}>
          Log out
        </button>
      </nav>
      {error && <p role="alert">{error}</p>}

      {view.page === 'dashboard' && (
        <Dashboard
          parties={parties}
          events={events}
          onOpen={(id) => setView({ page: 'party', id })}
          onSetShared={changeShared}
        />
      )}

      {view.page === 'new' && (
        <>
          <h2>Add a party</h2>
          <PartyForm
            onSave={async (input) => {
              const id = await addParty(input)
              await load()
              setView({ page: 'party', id })
            }}
          />
        </>
      )}

      {view.page === 'import' && (
        <ImportPage
          parties={parties}
          onImported={async () => {
            await load()
            setView({ page: 'parties' })
          }}
        />
      )}

      {openParty && (
        <PartyDetails
          key={openParty.id}
          party={openParty}
          events={events}
          onChanged={load}
          onClose={() => setView({ page: 'parties' })}
        />
      )}

      {view.page === 'parties' && (
        <>
          <h2>Parties ({parties.length})</h2>
          <button type="button" onClick={() => setView({ page: 'new' })}>
            Add a party
          </button>{' '}
          <button type="button" className="secondary" onClick={() => setView({ page: 'import' })}>
            Import from Google Sheets
          </button>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Party</th>
                  <th>Issued to</th>
                  <th>Seats</th>
                  <th>Reply</th>
                  <th>Link</th>
                </tr>
              </thead>
              <tbody>
                {parties.map((party) => (
                  <tr key={party.id}>
                    <td>
                      <button type="button" className="link" onClick={() => setView({ page: 'party', id: party.id })}>
                        {party.name}
                      </button>
                      {party.note && <small>{shortNote(party.note)}</small>}
                    </td>
                    <td>{party.inviteeName}</td>
                    <td>{party.seatLimit}</td>
                    <td>{replyStatus(party)}</td>
                    <td className="link-cell">
                      <CopyLink icon linkCode={party.linkCode} partyName={party.name} />
                      <LinkShared party={party} onChange={changeShared} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  )
}
