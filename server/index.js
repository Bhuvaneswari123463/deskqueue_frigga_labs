import 'dotenv/config'
import express from 'express'
import { MongoClient } from 'mongodb'
import { pathToFileURL } from 'node:url'

const port = Number(process.env.PORT ?? 3001)
const categories = new Set(['General', 'Technical', 'Billing', 'Account'])
const priorities = new Set(['Low', 'Normal', 'High'])

function validateTicket(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be an object.'
  }

  const { title, description, category, priority } = body
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
    return 'Title is required and must be at most 120 characters.'
  }
  if (
    typeof description !== 'string' ||
    !description.trim() ||
    description.trim().length > 2000
  ) {
    return 'Description is required and must be at most 2000 characters.'
  }
  if (!categories.has(category)) {
    return 'Category must be General, Technical, Billing, or Account.'
  }
  if (!priorities.has(priority)) {
    return 'Priority must be Low, Normal, or High.'
  }

  return {
    title: title.trim(),
    description: description.trim(),
    category,
    priority,
  }
}

function serializeTicket(ticket) {
  const { _id, ...fields } = ticket
  return { ...fields, id: _id.toString() }
}

export function createApp(ticketsCollection) {
  const app = express()

  app.use(express.json({ limit: '16kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.get('/api/tickets', async (_req, res) => {
    try {
      const tickets = await ticketsCollection
        .find({})
        .sort({ createdAt: -1, _id: -1 })
        .toArray()
      res.json(tickets.map(serializeTicket))
    } catch (error) {
      console.error('Failed to load tickets:', error)
      res.status(500).json({ error: 'Unable to load tickets.' })
    }
  })

  app.post('/api/tickets', async (req, res) => {
    const ticket = validateTicket(req.body)
    if (typeof ticket === 'string') {
      return res.status(400).json({ error: ticket })
    }

    const record = { ...ticket, createdAt: new Date().toISOString() }
    try {
      const result = await ticketsCollection.insertOne(record)
      res.status(201).json(serializeTicket({ ...record, _id: result.insertedId }))
    } catch (error) {
      console.error('Failed to save ticket:', error)
      res.status(500).json({ error: 'Unable to save ticket.' })
    }
  })

  return app
}

export async function startServer({ uri = process.env.MONGODB_URI } = {}) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required.')
  }

  const client = new MongoClient(uri)
  await client.connect()
  const ticketsCollection = client.db('deskqueue').collection('tickets')
  const app = createApp(ticketsCollection)

  return app.listen(port, '127.0.0.1', () => {
    console.log(`DeskQueue API running at http://127.0.0.1:${port}`)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((error) => {
    console.error('Failed to start DeskQueue API:', error.message)
    process.exitCode = 1
  })
}