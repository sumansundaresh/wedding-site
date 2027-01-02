import { useState } from 'react'
import { weeksText } from '../weeks'

type Props = { weeks: number | null; onOffer: (weeks: number | null) => Promise<void> }

/** Only shown to invited guests, because it says the house will be empty. */
export default function CatSitting({ weeks, onOffer }: Props) {
  const [choice, setChoice] = useState(weeks ?? 1)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(offer: number | null) {
    setSaving(true)
    setError('')
    try {
      await onOffer(offer)
      setEditing(false)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Not saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="cats" aria-labelledby="give-time">
      {/* Replace with a photo of the cats. */}
      <div className="cat-photo">Cat photo coming soon</div>
      <div>
        <h2 id="give-time">Give time</h2>
        <h3>Most wanted: a live-in cat sitter</h3>
        <p>
          Move into Suman and Paul's home for one or two weeks while they travel. The cats need company day and night,
          not just a quick visit to fill the bowl.
        </p>
        <p>
          <strong>Meet the fluff balls:</strong> professional nappers, part-time acrobats and full-time supervisors of
          whoever is holding the treats.
        </p>
        {weeks && !editing ? (
          <>
            <p role="status">
              <strong>Thank you! You've offered to cat sit for {weeksText(weeks)}.</strong> Suman and Paul will be in
              touch about dates.
            </p>
            <div className="actions">
              <button type="button" className="secondary" disabled={saving} onClick={() => setEditing(true)}>
                Change
              </button>
              <button type="button" className="secondary" disabled={saving} onClick={() => save(null)}>
                I can't any more
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void save(choice)
            }}
          >
            <fieldset>
              <legend>How long could you stay?</legend>
              {[1, 2].map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="weeks"
                    checked={choice === option}
                    onChange={() => setChoice(option)}
                  />
                  {weeksText(option)}
                </label>
              ))}
            </fieldset>
            <button type="submit" disabled={saving}>
              I can cat sit
            </button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  )
}
