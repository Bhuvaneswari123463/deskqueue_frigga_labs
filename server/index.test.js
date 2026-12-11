import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { createApp, startServer } from './index.js'

const ticketTitles = []
let client
let collection
let server
let apiUrl

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'MONGODB_URI must be configured for server tests')

  client = new MongoClient(process.env.MONGODB_URI)
  await client.connect()
  collection = client.db('deskqueue').collection('tickets')

  server = createApp(collection).listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })

  const address = server.address()
  apiUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  if (ticketTitles.length && collection) {
    await collection.deleteMany({ title: { $in: ticketTitles } })
  }
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
  await client?.close()
})

test('requires MONGODB_URI when starting the API', async () => {
  await assert.rejects(startServer({ uri: '' }), /MONGODB_URI environment variable is required/)
})

test('saves valid tickets and returns them from GET /api/tickets', async () => {
  const title = `DeskQueue persistence test ${randomUUID()}`
  ticketTitles.push(title)

  const response = await fetch(`${apiUrl}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      description: 'Verifying MongoDB persistence.',
      category: 'Technical',
      priority: 'High',
    }),
  })

  assert.equal(response.status, 201)
  const savedTicket = await response.json()
  assert.ok(savedTicket.id)
  assert.equal(savedTicket.title, title)
  assert.equal(typeof savedTicket.createdAt, 'string')

  const listResponse = await fetch(`${apiUrl}/api/tickets`)
  assert.equal(listResponse.status, 200)
  const tickets = await listResponse.json()
  assert.ok(tickets.some((ticket) => ticket.id === savedTicket.id))
})

test('rejects invalid ticket fields without saving them', async () => {
  const title = `DeskQueue persistence test ${randomUUID()}`
  ticketTitles.push(title)

  const invalidCases = [
    { title, description: 'Details', category: 'Other', priority: 'Normal' },
    { title, description: 'Details', category: 'General', priority: 'Urgent' },
    { title: '   ', description: 'Details', category: 'General', priority: 'Normal' },
    {
      title,
      description: 'x'.repeat(2001),
      category: 'General',
      priority: 'Normal',
    },
  ]

  for (const body of invalidCases) {
    const response = await fetch(`${apiUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, 400)
  }

  assert.equal(await collection.countDocuments({ title }), 0)
})
