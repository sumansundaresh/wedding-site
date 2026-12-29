// Run from check-image.sh against its disposable local PostgreSQL database.
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

const port = Number(process.argv[2])
assert(Number.isInteger(port) && port > 0 && port < 65536)
const url = `http://127.0.0.1:${port}`
const concurrency = 12
const parties = Array.from({ length: 80 }, (_, i) => ({
  name: `Test Party ${i}`,
  inviteeName: `Guest ${i}-0`,
  seatLimit: [1, 2, 2, 3][i % 4],
  email: i % 5 ? `party${i}@example.invalid` : null,
}))
const fields = `partyName inviteeName seatLimit canReply rsvpDeadline hotels { id name }
  reply { hotelId shuttleEventIds guests { id name child vegan glutenFree allergyNotes eventIds } }`
const open = `query ($code: String!) {
  invitation(code: $code) { ${fields} } events { id name date location }
}`
const save = `mutation ($code: String!, $input: RsvpInput!) {
  submitRsvp(code: $code, input: $input) { ${fields} }
}`
const timings = new Map()

async function graphql(query, variables, cookie) {
  const start = performance.now()
  const response = await fetch(url + '/graphql', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify({ query, variables }),
  })
  assert.equal(response.status, 200)
  const { data, errors } = await response.json()
  assert.equal(errors, undefined, JSON.stringify(errors))
  if (!cookie) {
    const operation = query === open ? 'Invitation reads' : 'RSVP writes'
    if (!timings.has(operation)) timings.set(operation, [])
    timings.get(operation).push(performance.now() - start)
  }
  return data
}

const login = await fetch(url + '/auth/login', {
  method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
  body: new URLSearchParams({ username: 'admin', password: 'image-test-only' }),
})
assert.equal(login.status, 204)
const cookie = login.headers.get('set-cookie').split(';')[0]
const dashboard = async () => (await graphql(`{
  parties { id name inviteeName email seatLimit hasAccess note invitation { ${fields} } }
  events { id name date location }
}`, {}, cookie)).parties

assert.equal((await dashboard()).length, 0)
const imported = await graphql('mutation ($input: [PartyInput!]!) { importParties(input: $input) }',
  { input: parties }, cookie)
assert.equal(imported.importParties, parties.length)
const codes = new Map()
for (const party of await dashboard()) {
  const { createAccess } = await graphql(
    'mutation ($id: ID!) { createAccess(partyId: $id) { linkCode password } }',
    { id: party.id }, cookie)
  codes.set(party.name, createAccess)
}

async function respond(party, i) {
  const { linkCode, password } = codes.get(party.name)
  const code = i % 2 ? linkCode : password
  const { invitation, events } = await graphql(open, { code })
  assert.equal(invitation.partyName, party.name)
  assert.equal(invitation.reply, null)
  assert.equal(invitation.canReply, true)
  const attending = i % 10 !== 0
  const hotelId = attending && i % 3 ? invitation.hotels[i % 2].id : null
  const guests = Array.from({ length: party.seatLimit }, (_, j) => ({
    name: `Guest ${i}-${j}`, child: j === 2, vegan: (i + j) % 7 === 0,
    glutenFree: (i + j) % 11 === 0, allergyNotes: i % 9 ? null : 'Peanuts',
    eventIds: attending ? events.slice((i + j) % 2).map(e => e.id).sort() : [],
  }))
  const input = { guests, hotelId, shuttleEventIds: hotelId && i % 4 ? [events[1].id] : [] }
  let { reply } = (await graphql(save, { code, input })).submitRsvp
  assert.deepEqual({ ...reply, guests: reply.guests.map(({ id, ...g }) => g) }, input)
  if (i % 4 === 1) {
    // Return later with the original guest IDs and update a dietary preference.
    const edit = structuredClone(reply)
    edit.guests[0].vegan = !edit.guests[0].vegan
    reply = (await graphql(save, { code, input: edit })).submitRsvp.reply
    assert.deepEqual(reply, edit)
  }
  const reopened = await graphql(open, { code: i % 2 ? password : linkCode })
  assert.deepEqual(reopened.invitation.reply, reply)
  return [party.name, reply]
}

const start = performance.now()
const expected = new Map()
for (let i = 0; i < parties.length; i += concurrency) {
  const batch = parties.slice(i, i + concurrency)
  const replies = await Promise.all(batch.map((party, j) => respond(party, i + j)))
  for (const [name, reply] of replies) expected.set(name, reply)
  const rows = await dashboard()
  assert.equal(rows.length, parties.length)
  for (const row of rows) assert.deepEqual(row.invitation.reply, expected.get(row.name) ?? null)
}
console.log(`${expected.size} parties verified in ${((performance.now() - start) / 1000).toFixed(2)}s`)
for (const [operation, times] of timings) {
  times.sort((a, b) => a - b)
  const p95 = times[Math.ceil(times.length * 0.95) - 1]
  console.log(`${operation}: ${times.length}, p95 ${p95.toFixed(0)} ms, max ${times.at(-1).toFixed(0)} ms`)
}
