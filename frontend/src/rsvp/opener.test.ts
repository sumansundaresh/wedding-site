import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Invitation } from './api.ts'
import { createOpener } from './opener.ts'
import type { OpenState } from './opener.ts'

type Answer = { invitation: Invitation | null; events: [] }

/** An opener whose lookups finish when the test says so. */
function setUp() {
  const lookups = new Map<string, { resolve: (answer: Answer) => void; reject: (problem: Error) => void }>()
  const page = { state: { loading: false } as OpenState, saved: '' }
  const open = createOpener({
    load: (code) => new Promise((resolve, reject) => lookups.set(code, { resolve, reject })),
    show: (state) => (page.state = state),
    save: (code) => (page.saved = code),
    forget: () => (page.saved = ''),
  })
  const found = (code: string) =>
    lookups.get(code)!.resolve({ invitation: { partyName: code } as Invitation, events: [] })
  const notFound = (code: string) => lookups.get(code)!.resolve({ invitation: null, events: [] })
  const fail = (code: string) => lookups.get(code)!.reject(new Error('offline'))
  return { page, open, found, notFound, fail }
}

test('a failed switch never leaves the previous party on screen', async () => {
  for (const outcome of ['notFound', 'fail'] as const) {
    const { page, open, found, ...others } = setUp()
    const first = open('A')
    found('A')
    await first
    assert.equal(page.state.opened?.invitation.partyName, 'A')

    const second = open('B')
    assert.deepEqual(page.state, { loading: true })
    others[outcome]('B')
    await second

    assert.equal(page.state.opened, undefined)
    assert.ok(page.state.error)
    assert.equal(page.saved, '')
  }
})

test('a slow answer for an earlier link is ignored', async () => {
  for (const outcome of ['found', 'notFound', 'fail'] as const) {
    const { page, open, ...answers } = setUp()
    const first = open('A')
    const second = open('B')
    answers.found('B')
    await second
    answers[outcome]('A')
    await first

    assert.equal(page.state.opened?.invitation.partyName, 'B')
    assert.equal(page.state.loading, false)
    assert.equal(page.saved, 'B')
  }
})

test('an earlier answer does not end the wait for the latest link', async () => {
  const { page, open, found } = setUp()
  const first = open('A')
  void open('B')
  found('A')
  await first

  assert.deepEqual(page.state, { loading: true })
  assert.equal(page.saved, '')
})
