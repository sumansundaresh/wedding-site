import ceremony from './assets/outfits/ceremony.svg'
import dinner from './assets/outfits/dinner.svg'

type Props = { events: { id: string; name: string; dressCode?: string | null }[] }

// The words come from application.yml. The sketches are only examples of the style.
const OUTFITS: Record<string, { sketch: string; alt: string; colors: string[] }> = {
  'welcome-dinner': {
    sketch: dinner,
    alt: 'Sketch of two people in long tunics and loose trousers, one green and one blue',
    colors: ['#4b2673', '#1f3a78', '#0f5f4d', '#7a1f3d'],
  },
  ceremony: {
    sketch: ceremony,
    alt: 'Sketch of a purple sari with a gold border, and a gold kurta with cream trousers',
    colors: ['#ee8f86', '#f0c98a', '#a9d3b5', '#a9cbe6'],
  },
}

/** The dress code for each event that has one. Shown on Home, and to guests who are coming. */
export default function WhatToWear({ events }: Props) {
  const shown = events.filter((event) => event.dressCode)
  if (shown.length === 0) return null

  return (
    <div className="wear">
      <h2>What to wear</h2>
      <ul>
        {shown.map((event) => {
          const outfit = OUTFITS[event.id]
          return (
            <li key={event.id}>
              {outfit && <img src={outfit.sketch} alt={outfit.alt} width={145} height={180} />}
              <div>
                <h3>{event.name}</h3>
                <p>{event.dressCode}</p>
                {outfit && (
                  <div className="swatches" aria-hidden="true">
                    {outfit.colors.map((color) => (
                      <span key={color} style={{ background: color }} />
                    ))}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <p>Traditional dress from your own culture is very welcome{shown.length > 1 ? ' on both days' : ''}.</p>
    </div>
  )
}
