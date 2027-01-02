import type { Party, PartyInput } from './api'

/** One row of the import preview. */
export type SheetRow = PartyInput & {
  key: string
  /** Where it came from, such as "Family list, Tier 1". Rows are ticked and unticked by group. */
  group: string
  include: boolean
  /** Why the row needs a look, if it does. */
  flag?: string
}

/** Splits CSV text into cells. Quoted cells can contain commas, quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const input = text.replace(/^\uFEFF/, '')

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (input[i + 1] === '"') cell += input[++i]
      else quoted = false
    } else if (char === '"') {
      quoted = true
    } else if (char === ',' || char === '\n') {
      rows[rows.length - 1].push(cell.trim())
      cell = ''
      if (char === '\n') rows.push([])
    } else {
      cell += char
    }
  }
  rows[rows.length - 1].push(cell.trim())
  return rows
}

/**
 * Turns shorthand like "Asha (climber)+Ravi" into "Asha & Ravi", because guests see the party name
 * on their RSVP page. The original goes in the private note.
 */
export function guestFacingName(who: string) {
  const name = who
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\?/g, ' ')
    .replace(/\+\s*1\b/g, ' ')
    .replace(/\+\s*fam(ily)?\b/gi, ' & family')
    .replace(/\s*[+&]\s*/g, ' & ')
    .replace(/(\s*&\s*)+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return name || who
}

const SEPARATOR = ' | '

/** The note for the guest list, such as "Source: Friends | Side: Sam". The party's page shows all of it. */
export const shortNote = (note: string) =>
  note
    .split(SEPARATOR)
    .filter((part) => !/^(From|Sheet entry): /.test(part))
    .join(SEPARATOR)

/** Google names a downloaded tab "Spreadsheet name - Tab name.csv". */
const tabName = (fileName: string) => fileName.replace(/\.csv$/i, '').split(' - ').at(-1) ?? fileName

function readTab(fileName: string, text: string) {
  const rows: (SheetRow & { declined: boolean })[] = []
  let headings: string[] = []

  parseCsv(text).forEach((cells, index) => {
    const lower = cells.map((cell) => cell.toLowerCase())
    // A tab can repeat its headings further down, so keep using the latest ones.
    if (lower.includes('who')) {
      headings = lower
      return
    }
    const value = (...names: string[]) => cells[headings.findIndex((heading) => names.includes(heading))] ?? ''
    const who = value('who')
    if (!who || /^total/i.test(who)) return

    const name = guestFacingName(who)
    const size = value('# party', '# in party')
    const side = value('whose friend/family')
    const from = value('coming from')
    const seatLimit = Number.parseInt(size, 10)
    const declined = value('attending?').toLowerCase() === 'no' || value('rsvp (green)') === '0'
    rows.push({
      key: `${fileName}:${index}`,
      group: [tabName(fileName), value('category')].filter(Boolean).join(', '),
      name,
      inviteeName: name.split(' & ')[0],
      email: value('email') || null,
      seatLimit: seatLimit > 0 ? seatLimit : 1,
      note: [`Source: ${tabName(fileName)}`, side && `Side: ${side}`, from && `From: ${from}`, `Sheet entry: ${who}`]
        .filter(Boolean)
        .join(SEPARATOR),
      include: !declined,
      declined,
      flag: declined ? 'Not coming, according to the sheet' : seatLimit > 0 ? undefined : 'No party size in the sheet',
    })
  })
  return rows
}

/** Reads the downloaded tabs and flags rows that are probably repeats. */
export function readSheet(files: { name: string; text: string }[], existing: Party[]): SheetRow[] {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const seen: SheetRow[] = []

  for (const { declined, ...row } of files.flatMap((file) => readTab(file.name, file.text))) {
    if (existing.some((party) => party.note === row.note || same(party.name, row.name))) {
      seen.push({ ...row, include: false, flag: 'Already in the guest list' })
    } else if (!declined && seen.some((other) => same(other.name, row.name))) {
      seen.push({ ...row, flag: 'Same name as another row' })
    } else {
      seen.push(row)
    }
  }
  return seen
}
