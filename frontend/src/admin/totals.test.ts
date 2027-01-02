import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Party } from './api.ts'
import { seatTotals } from './totals.ts'

/** A party with these seats. Each entry in "guests" is the events one person is going to. */
function party(seatLimit: number, guests?: string[][]) {
  return { seatLimit, invitation: { reply: guests ? { guests: guests.map((eventIds) => ({ eventIds })) } : null } } as Party
}

test('counts where every offered seat stands', () => {
  const totals = seatTotals([
    party(4, [['ceremony'], ['ceremony', 'welcome-dinner'], ['welcome-dinner']]), // one seat unused
    party(2, [[]]), // not coming
    party(3, [['ceremony'], []]), // one of two people is coming, and one seat is unused
    party(5), // no reply yet
  ])

  assert.deepEqual(totals, { offered: 14, accepted: 4, declined: 5, waiting: 5 })
})

test('works before any parties are added', () => {
  assert.deepEqual(seatTotals([]), { offered: 0, accepted: 0, declined: 0, waiting: 0 })
})
