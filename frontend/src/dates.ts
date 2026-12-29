/** Turns "2027-05-22" into "Saturday, May 22, 2027". */
export function formatDate(isoDate: string) {
  // Adding a time makes the browser read the date as local, not UTC.
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Turns "2027-05-22" into "Sat, May 22". */
export function formatShortDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
