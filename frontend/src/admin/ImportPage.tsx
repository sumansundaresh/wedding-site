import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { importParties } from './api'
import type { Party } from './api'
import { readSheet } from './sheet'
import type { SheetRow } from './sheet'

type Props = { parties: Party[]; onImported: () => Promise<void> }

export default function ImportPage({ parties, onImported }: Props) {
  const [rows, setRows] = useState<SheetRow[]>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const chosen = rows?.filter((row) => row.include) ?? []
  const seats = chosen.reduce((sum, row) => sum + row.seatLimit, 0)
  const flagged = rows?.filter((row) => row.flag).length ?? 0
  const groups = [...new Set(rows?.map((row) => row.group))]

  async function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = await Promise.all(
      [...(event.target.files ?? [])].map(async (file) => ({ name: file.name, text: await file.text() })),
    )
    const found = readSheet(files, parties)
    setRows(found.length > 0 ? found : undefined)
    setError(found.length > 0 ? '' : 'No parties found. The sheet needs a "Who" column and a "# party" column.')
  }

  function update(key: string, changes: Partial<SheetRow>) {
    setRows((current) => current?.map((row) => (row.key === key ? { ...row, ...changes } : row)))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await importParties(
        chosen.map(({ name, inviteeName, email, seatLimit, note }) => ({ name, inviteeName, email, seatLimit, note })),
      )
      await onImported()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong. Please try again.')
      setSaving(false)
    }
  }

  return (
    <>
      <h2>Import from Google Sheets</h2>
      <ol>
        <li>In the sheet, open a tab and choose File, Download, Comma-separated values (.csv).</li>
        <li>Repeat for each tab to import.</li>
        <li>Choose the downloaded files here. Nothing is added or sent until the list has been checked.</li>
      </ol>
      <label className="field">
        CSV files
        <input type="file" accept=".csv,text/csv" multiple onChange={chooseFiles} />
      </label>

      {rows && (
        <form onSubmit={submit}>
          <p>
            Guests see the party name on their RSVP page. Private details from the sheet are kept in a note that only
            admins see.
          </p>
          {flagged > 0 && <p>Rows to check: {flagged}</p>}
          {groups.map((group) => {
            const members = rows.filter((row) => row.group === group)
            const allIncluded = members.every((row) => row.include)
            return (
              <section key={group}>
                <h3>{group}</h3>
                <label>
                  <input
                    type="checkbox"
                    checked={allIncluded}
                    onChange={() =>
                      setRows(rows.map((row) => (row.group === group ? { ...row, include: !allIncluded } : row)))
                    }
                  />
                  Include all {members.length} in {group}
                </label>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Add</th>
                        <th>Party name</th>
                        <th>Issued to</th>
                        <th>Seats</th>
                        <th>Private note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((row) => (
                        <tr key={row.key}>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Add ${row.name}`}
                              checked={row.include}
                              onChange={(e) => update(row.key, { include: e.target.checked })}
                            />
                          </td>
                          <td className="field">
                            <input
                              aria-label={`Party name for ${row.name}`}
                              required={row.include}
                              maxLength={200}
                              value={row.name}
                              onChange={(e) => update(row.key, { name: e.target.value })}
                            />
                          </td>
                          <td className="field">
                            <input
                              aria-label={`Issued to for ${row.name}`}
                              required={row.include}
                              maxLength={100}
                              value={row.inviteeName}
                              onChange={(e) => update(row.key, { inviteeName: e.target.value })}
                            />
                          </td>
                          <td className="field seats">
                            <input
                              type="number"
                              aria-label={`Seats for ${row.name}`}
                              required={row.include}
                              min={1}
                              max={50}
                              value={row.seatLimit || ''}
                              onChange={(e) => update(row.key, { seatLimit: Number(e.target.value) })}
                            />
                          </td>
                          <td>
                            {row.flag && <strong>{row.flag}</strong>}
                            <small>{row.note}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          })}
          <div className="sticky">
            {error && <p role="alert">{error}</p>}
            <button type="submit" disabled={saving || chosen.length === 0}>
              Add parties
            </button>{' '}
            <span role="status">
              Parties: {chosen.length}, seats: {seats}
            </span>
          </div>
        </form>
      )}
      {!rows && error && <p role="alert">{error}</p>}
    </>
  )
}
