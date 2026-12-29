import { useRef } from 'react'
import type { Photo } from './photos'

/** A row of photos on a wide screen, and one large photo at a time on a phone. */
export default function PhotoStrip({ photos }: { photos: Photo[] }) {
  const strip = useRef<HTMLUListElement>(null)

  function move(direction: 1 | -1) {
    const list = strip.current
    if (!list) return
    const end = list.scrollWidth - list.clientWidth
    const atEdge = direction === 1 ? list.scrollLeft >= end - 2 : list.scrollLeft <= 2
    // From the last photo, go back to the first, and the other way round.
    if (atEdge) list.scrollTo({ left: direction === 1 ? 0 : end })
    else list.scrollBy({ left: direction * list.clientWidth * 0.8 })
  }

  return (
    <div className="photos" role="region" aria-label="Photos">
      <ul ref={strip} tabIndex={0} aria-label="Photos, scroll sideways for more">
        {photos.map((photo) => (
          <li key={photo.src ?? photo.alt} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
            {photo.src ? (
              // Photos further along only download when a guest scrolls near them.
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: photo.keep }}
              />
            ) : (
              <span>{photo.alt}</span>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="previous" aria-label="Previous photos" onClick={() => move(-1)}>
        ‹
      </button>
      <button type="button" className="next" aria-label="Next photos" onClick={() => move(1)}>
        ›
      </button>
    </div>
  )
}
