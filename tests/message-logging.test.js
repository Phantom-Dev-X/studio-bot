import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { attachSessionEvents } from '../src/sessions/sessionEvents.js'

const tick = () => new Promise((resolve) => setImmediate(resolve))
let nextId = 0

function makeMessage({ text = '.hey', fromMe = false, chat = 'example@s.whatsapp.net', timestamp = Math.floor(Date.now() / 1000), id = String(++nextId) } = {}) {
  return { key: { remoteJid: chat, fromMe, id }, message: { conversation: text }, messageTimestamp: timestamp }
}

async function captureLogs(run) {
  const logs = []
  const original = console.log
  console.log = (...args) => logs.push(args)
  try { await run(logs) } finally { console.log = original }
}

test('dot commands from self and others in individuals and groups are answered', async () => {
  await captureLogs(async (logs) => {
    const sent = []
    const socket = { ev: new EventEmitter(), async sendMessage(chat, body) { sent.push({ chat, body }) } }
    attachSessionEvents(socket, { status: 'ready' })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [
      makeMessage(), makeMessage({ fromMe: true }), makeMessage({ chat: 'group@g.us' }),
    ] })
    await tick()
    assert.equal(sent.length, 3)
    assert.ok(sent.every((entry) => entry.body.text === 'Hey! I received your message.'))
    assert.equal(logs.filter((entry) => entry[1].outcome === 'send-accepted').length, 3)
    assert.equal(JSON.stringify(logs).includes('example@s.whatsapp.net'), false)
    assert.equal(JSON.stringify(logs).includes('.hey'), false)
  })
})

test('non-dot messages, unsupported chats and own bot replies are ignored', async () => {
  await captureLogs(async (logs) => {
    let sends = 0
    const socket = { ev: new EventEmitter(), async sendMessage() { sends++ } }
    attachSessionEvents(socket, { status: 'ready' })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [
      makeMessage({ text: 'hello' }),
      makeMessage({ text: 'Hey! I received your message.', fromMe: true }),
      makeMessage({ chat: 'status@broadcast' }),
    ] })
    await tick()
    assert.equal(sends, 0)
    const reasons = logs.map((entry) => entry[1].reason).filter(Boolean)
    assert.equal(reasons.filter((reason) => reason === 'not-a-dot-command').length, 2)
    assert.ok(reasons.includes('unsupported-chat'))
  })
})

test('fresh append commands can be answered but stale history and duplicates are ignored', async () => {
  await captureLogs(async (logs) => {
    let sends = 0
    const socket = { ev: new EventEmitter(), async sendMessage() { sends++ } }
    attachSessionEvents(socket, { status: 'ready' })
    const fresh = makeMessage({ fromMe: true })
    const old = makeMessage({ timestamp: Math.floor(Date.now() / 1000) - 3600 })
    socket.ev.emit('messages.upsert', { type: 'append', messages: [fresh, old] })
    socket.ev.emit('messages.upsert', { type: 'notify', messages: [fresh] })
    await tick()
    assert.equal(sends, 1)
    const reasons = logs.map((entry) => entry[1].reason).filter(Boolean)
    assert.ok(reasons.includes('append-not-current'))
    assert.ok(reasons.includes('duplicate'))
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
      socket.ev.emit('messages.upsert', { type: 'notify', messages: [makeMessage({ text: '.private sample text' })] })
      await tick()
      assert.equal(logs[0][1].text, '.private sample text')
    })
  } finally {
    if (previous === undefined) delete process.env.DEBUG_MESSAGE_TEXT
    else process.env.DEBUG_MESSAGE_TEXT = previous
  }
})
