import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Party } from './api.ts'
import { guestFacingName, parseCsv, readSheet, shortNote } from './sheet.ts'

const friends = {
  name: 'Guest list - Friends.csv',
  text: [
    'Who,# party,Whose friend/family,Category,Coming from,Invited?,Attending?,Hotel?,Notes',
    'Asha (climber)+Ravi,3,Sam,Tier 1,"Portland, OR",Yes,Yes,,"Says ""maybe""',
    'on the baby"',
    'Jin+1?,2,Sam,Tier 3,Norway,,,,',
    'Mia,1,Sam,Tier 1,France,Yes,No,,',
    ',,,,,,,,',
    ',6,,,,,,,',
    'Who,# party,Whose friend/family,Category,Coming from,,,,Notes',
    'Dev+fam,,Alex,Tier 1,Italy,,,,',
  ].join('\r\n'),
}
const family = {
  name: 'Guest list - Family.csv',
  text: 'Who,# in party,Category,RSVP (green)\nLee & Kim,2,Tier 1,2\nMira &,2,Tier 2,\nOmar & Zoe,2,Tier 1,0\nJin,1,Tier 1,\nTotal,7,,',
}
const existing = (name: string, note: string | null) => ({ name, note }) as Party

test('reads quoted cells with commas, quotes and line breaks', () => {
  assert.deepEqual(parseCsv('a,"b, ""c""\nd"\r\n1,2'), [
    ['a', 'b, "c"\nd'],
    ['1', '2'],
  ])
})

test('keeps private shorthand out of the name guests see', () => {
  const names = {
    'Asha (climber)+Ravi': 'Asha & Ravi',
    'Noor (pottery)+1': 'Noor',
    'Jin+1?': 'Jin',
    'Dev+fam': 'Dev & family',
    'Mira &': 'Mira',
    'Olu (work) & Tess': 'Olu & Tess',
    "Pip's cousins + uncle": "Pip's cousins & uncle",
  }
  for (const [who, name] of Object.entries(names)) assert.equal(guestFacingName(who), name)
})

test('reads both kinds of tab and skips blanks, totals and repeated headings', () => {
  const rows = readSheet([friends, family], [])
  assert.deepEqual(
    rows.map((row) => [row.name, row.inviteeName, row.seatLimit, row.group]),
    [
      ['Asha & Ravi', 'Asha', 3, 'Friends, Tier 1'],
      ['Jin', 'Jin', 2, 'Friends, Tier 3'],
      ['Mia', 'Mia', 1, 'Friends, Tier 1'],
      ['Dev & family', 'Dev', 1, 'Friends, Tier 1'],
      ['Lee & Kim', 'Lee', 2, 'Family, Tier 1'],
      ['Mira', 'Mira', 2, 'Family, Tier 2'],
      ['Omar & Zoe', 'Omar', 2, 'Family, Tier 1'],
      ['Jin', 'Jin', 1, 'Family, Tier 1'],
    ],
  )
  assert.equal(rows[0].note, 'Source: Friends | Side: Sam | From: Portland, OR | Sheet entry: Asha (climber)+Ravi')
  assert.equal(rows[4].note, 'Source: Family | Sheet entry: Lee & Kim')
})

test('shortens notes in the guest list without hiding what an admin wrote', () => {
  assert.equal(shortNote('Source: Friends | Side: Sam | From: Norway | Sheet entry: Jin+1?'), 'Source: Friends | Side: Sam')
  assert.equal(shortNote('Source: Friends | Sheet entry: Jin | Call Jin first'), 'Source: Friends | Call Jin first')
  assert.equal(shortNote('Needs a ramp'), 'Needs a ramp')
})

test('flags rows to check, and leaves out people who declined', () => {
  const rows = readSheet([friends, family], [])
  const flagged = rows.filter((row) => row.flag).map((row) => [row.name, row.include, row.flag])
  assert.deepEqual(flagged, [
    ['Mia', false, 'Not coming, according to the sheet'],
    ['Dev & family', true, 'No party size in the sheet'],
    ['Omar & Zoe', false, 'Not coming, according to the sheet'],
    ['Jin', true, 'Same name as another row'],
  ])
})

test('does not add a party twice, even if it was renamed', () => {
  const rows = readSheet([family], [existing('lee & kim', null), existing('Mira Rao', 'Source: Family | Sheet entry: Mira &')])
  assert.deepEqual(
    rows.filter((row) => row.flag === 'Already in the guest list').map((row) => [row.name, row.include]),
    [
      ['Lee & Kim', false],
      ['Mira', false],
    ],
  )
})
