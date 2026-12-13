import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { attachSessionEvents } from '../src/sessions/sessionEvents.js'

const tick = () => new Promise((resolve) => setImmediate(resolve))

function makeMessage(overrides = {}) {
  return {
    key: { remoteJid: 'example@s.whatsapp.net', fromMe: false, ...overrides.key },
    message: overrides.message === undefined ? { conversation: 'private sample text' } : overrides.message,
  }
}

async function captureLogs(run) {
  const logs = []
  const original = console.log
  console.log = (...args) => logs.push(args)
  try {
    await run(logs)
  } finally {
    console.log = original
  }
}

test('eligible message reports processing and send accepted without private text', async () => {
  await captureLogs(async (logs) => {
    let sends = 0
    const socket = { ev: new EventEmitter(), async sendMessage() { sends++ } }
    attachSessionEvents(socket, { status: 'ready' })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage()] })
    await tick()
    assert.equal(sends, 1)
    assert.deepEqual(logs.map((entry) => entry[1].outcome), ['processing', 'send-accepted'])
    assert.equal(JSON.stringify(logs).includes('private sample text'), false)
    assert.equal(JSON.stringify(logs).includes('example@s.whatsapp.net'), false)
  })
})

test('append, own messages and groups are ignored for different reasons', async () => {
  await captureLogs(async (logs) => {
    let sends = 0
    const socket = { ev: new EventEmitter(), async sendMessage() { sends++ } }
    attachSessionEvents(socket, { status: 'ready' })
    socket.ev.emit('messages.upsert', { type: 'append', messages: [makeMessage()] })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage({ key: { fromMe: true } })] })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage({ key: { remoteJid: 'example@g.us' } })] })
    await tick()
    assert.equal(sends, 0)
    const reasons = logs.map((entry) => entry[1].reason).filter(Boolean)
    assert.deepEqual(reasons.sort(), ['not-an-individual-chat', 'not-notify', 'sent-by-linked-account'].sort())
  })
})

test('send failures report a sanitized error name', async () => {
  await captureLogs(async (logs) => {
    const socket = { ev: new EventEmitter(), async sendMessage() { throw new Error('private phone or message') } }
    attachSessionEvents(socket, { status: 'ready' })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage()] })
    await tick()
    const failure = logs.find((entry) => entry[1].outcome === 'failed')
    assert.equal(failure[1].errorName, 'Error')
    assert.equal(JSON.stringify(logs).includes('private phone or message'), false)
  })
})

test('message text is visible only with explicit opt-in', async () => {
  const previous = process.env.DEBUG_MESSAGE_TEXT
  process.env.DEBUG_MESSAGE_TEXT = 'true'
  try {
    await captureLogs(async (logs) => {
      const socket = { ev: new EventEmitter(), async sendMessage() {} }
      attachSessionEvents(socket, { status: 'ready' })
      socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage()] })
      await tick()
      assert.equal(logs[0][1].text, 'private sample text')
    })
  } finally {
    if (previous === undefined) delete process.env.DEBUG_MESSAGE_TEXT
    else process.env.DEBUG_MESSAGE_TEXT = previous
  }
})
