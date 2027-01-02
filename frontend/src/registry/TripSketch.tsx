export type Trip = 'slovenia' | 'peru' | 'cape-verde'

const INK = { fill: 'none', stroke: '#3a332c', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** A small drawing for each honeymoon idea, in the same loose style as the outfits. */
export default function TripSketch({ trip }: { trip: Trip }) {
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true">
      {trip === 'slovenia' && (
        <>
          <path d="M0 78 38 34l20 22 34-42 36 44 18-20 54 40v32H0Z" fill="#cfdccb" />
          <path d="M0 88q50-14 100-4t100-4v30H0Z" fill="#a9c9a4" />
          <path d="m81 28 11-14 12 15-7 4-6-5-5 5Z" fill="#fff" />
          <g {...INK}>
            <path d="m0 78 38-44 20 22 34-42 36 44 18-20 54 40" />
            <circle cx="78" cy="88" r="13" />
            <circle cx="122" cy="88" r="13" />
            <path d="M78 88 88 68h24l10 20M88 68l12 20h-22M100 88l12-20-3-7h8M84 64h9" />
          </g>
          <path d="M92 70h15l-6 11Z" fill="#c8553d" />
          <rect x="109" y="53" width="15" height="7" rx="3" fill="#dfa83c" />
        </>
      )}
      {trip === 'peru' && (
        <>
          <path d="M0 74 46 40l24 18 42-50 30 46 20-12 38 30v38H0Z" fill="#d9d3e6" />
          <path d="M0 110V88h34v-8h34v-8h64v8h34v8h34v22Z" fill="#dcc08c" />
          <g {...INK}>
            <path d="m0 74 46-34 24 18 42-50 30 46 20-12 38 30" />
            <path d="M0 88h34v-8h34v-8h64v8h34v8h34M0 99h200" />
          </g>
          <path d="M91 72V60q0-4 5-4h13V40q0-5 5-5l7 3v5h-6v29h-5V64h-13v8Z" fill="#fff" stroke="#3a332c" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M96 56h10v7H96Z" fill="#c8553d" />
        </>
      )}
      {trip === 'cape-verde' && (
        <>
          <circle cx="156" cy="28" r="13" fill="#f0c063" />
          <path d="M14 82q34-10 50-46 8-16 20-2 12 22 30 30 24 12 44 18Z" fill="#d8a982" />
          <path d="M0 82h200v28H0Z" fill="#a9cde0" />
          <g {...INK}>
            <path d="M14 82q34-10 50-46 8-16 20-2 12 22 30 30 24 12 44 18M0 82h200" />
            <path d="M20 94q8-5 16 0t16 0M88 99q8-5 16 0t16 0M146 93q8-5 16 0t16 0" />
          </g>
          <path d="M60 82q16-8 10-18t8-20" fill="none" stroke="#fffdf9" strokeWidth="2.5" strokeDasharray="4 4" />
        </>
      )}
    </svg>
  )
}
